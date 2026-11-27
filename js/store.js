// Datos de la app. Todo se guarda primero en el celular (funciona sin internet) y, si hay
// conexión con Google Sheets, los cambios viajan en cola y se recibe el estado de la familia.
import { estadoInicial } from './seed.js';
import { claveAleatoria, b64urlEncode, b64urlDecode } from './util.js';

export const TABLAS = ['usuarios', 'categorias', 'productos', 'lista', 'compras', 'ingresos'];
const LS = { estado: 'cc.estado', pend: 'cc.pendientes', con: 'cc.conexion', yo: 'cc.yo', sync: 'cc.ultimaSync' };

function leer(k, def) {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; }
}
function escribir(k, v) {
  try { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin espacio o modo privado */ }
}

// En la vista previa, la página puede traer datos de partida (por si el navegador no guarda nada).
let estado = leer(LS.estado, null)
  || (typeof window !== 'undefined' && window.COMPRAS_ESTADO_INICIAL && JSON.parse(JSON.stringify(window.COMPRAS_ESTADO_INICIAL)))
  || estadoInicial();
for (const t of TABLAS) if (!estado[t]) estado[t] = {};
let pendientes = leer(LS.pend, []);
let enviando = [];
let conexion = leer(LS.con, null);
let ultimaSync = leer(LS.sync, 0);
// Preferencias de este celular: quién lo usa y su tamaño de letra.
let yo = { usuarioId: '', nombre: '', letra: 'grande', ...leer(LS.yo, {}) };
// local | guardando | ok | pendiente (sin internet) | clave (enlace inválido)
let estadoSync = conexion ? (pendientes.length ? 'pendiente' : 'ok') : 'local';
let ocupado = false;
let otraVez = false;
let temporizador = null;
let reintentoMs = 0;
let silenciar = 0;
let cambioPendiente = false;
const oyentes = new Set();

/* ---- Lectura ---- */
export const getEstado = () => estado;
export const todos = (t) => Object.values(estado[t]);
export const uno = (t, id) => estado[t][id];
export const getYo = () => yo;
export function setYo(cambios) { yo = { ...yo, ...cambios }; escribir(LS.yo, yo); }

/* ---- Usuarios ---- */
export const usuarios = () => Object.values(estado.usuarios)
  .sort((a, b) => (a.orden || 0) - (b.orden || 0) || a.nombre.localeCompare(b.nombre));
export const hayUsuarios = () => Object.keys(estado.usuarios).length > 0;
export const usuarioActual = () => (yo.usuarioId && estado.usuarios[yo.usuarioId]) || null;
export const miNombre = () => (usuarioActual() || {}).nombre || yo.nombre || '';
/** Sin usuarios creados (primer uso en un solo celular) se actúa como administrador. */
export function esAdmin() {
  if (!hayUsuarios()) return true;
  const u = usuarioActual();
  return !!u && u.rol === 'admin';
}
/** Elige quién usa el celular. La letra es la que esa persona dejó en este celular, o la suya por defecto. */
export function elegirUsuario(u) {
  const letra = (yo.letras && yo.letras[u.id]) || u.letra || 'grande';
  setYo({ usuarioId: u.id, nombre: u.nombre, letra });
}
export function guardarLetra(letra) {
  setYo({ letra, letras: { ...(yo.letras || {}), ...(yo.usuarioId ? { [yo.usuarioId]: letra } : {}) } });
}
export const syncInfo = () => ({
  estado: estadoSync, conectado: !!conexion, ultima: ultimaSync,
  pendientes: pendientes.length + enviando.length
});

export function suscribir(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }
function emitir(tipo) {
  if (tipo === 'datos' && silenciar) { cambioPendiente = true; return; }
  oyentes.forEach((f) => f(tipo));
}
function setSync(s) { if (s !== estadoSync) { estadoSync = s; emitir('sync'); } }

/* ---- Escritura ---- */
function aplicar(op) {
  if (op.o === 'put') estado[op.t][op.r.id] = op.r;
  else delete estado[op.t][op.id];
}
function guardarLocal() {
  escribir(LS.estado, estado);
  escribir(LS.pend, enviando.concat(pendientes));
}
const idDe = (op) => (op.o === 'put' ? op.r.id : op.id);

function encolar(op) {
  aplicar(op);
  if (conexion) {
    pendientes = pendientes.filter((p) => !(p.t === op.t && idDe(p) === idDe(op)));
    pendientes.push(op);
    programarSync(400);
  }
  guardarLocal();
  emitir('datos');
}
export function put(t, r) { encolar({ t, o: 'put', r: { ...r, actualizado: Date.now() } }); }
export function del(t, id) { encolar({ t, o: 'del', id }); }

/** Agrupa varios cambios en un solo repintado. */
export function lote(fn) {
  silenciar++;
  try { fn(); } finally {
    silenciar--;
    if (!silenciar && cambioPendiente) { cambioPendiente = false; emitir('datos'); }
  }
}

/* ---- Sincronización ---- */
async function llamar(cuerpo, con = conexion) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  try {
    // Sin cabeceras propias: así Apps Script responde sin bloqueo CORS.
    const res = await fetch(con.url, { method: 'POST', body: JSON.stringify(cuerpo), signal: ctrl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

function adoptar(remoto) {
  const nuevo = {};
  for (const t of TABLAS) {
    nuevo[t] = {};
    for (const r of remoto[t] || []) nuevo[t][r.id] = r;
  }
  const antes = JSON.stringify(estado);
  estado = nuevo;
  for (const op of enviando.concat(pendientes)) aplicar(op);
  return JSON.stringify(estado) !== antes;
}

export function programarSync(ms = 400) {
  clearTimeout(temporizador);
  temporizador = setTimeout(sincronizar, ms);
}

export async function sincronizar() {
  if (!conexion) return;
  if (ocupado) { otraVez = true; return; }
  ocupado = true;
  clearTimeout(temporizador);
  enviando = pendientes;
  pendientes = [];
  if (enviando.length) setSync('guardando');
  let cambio = false;
  try {
    const r = await llamar({ a: 'sync', k: conexion.k, ops: enviando });
    if (!r || !r.ok) {
      pendientes = enviando.concat(pendientes);
      enviando = [];
      if (r && r.error === 'clave') setSync('clave');
      else reintentar();
    } else {
      enviando = [];
      cambio = adoptar(r.estado);
      ultimaSync = Date.now();
      escribir(LS.sync, ultimaSync);
      reintentoMs = 0;
      if (pendientes.length) otraVez = true;
      setSync(pendientes.length ? 'guardando' : 'ok');
    }
  } catch {
    pendientes = enviando.concat(pendientes);
    enviando = [];
    reintentar();
  } finally {
    ocupado = false;
    guardarLocal();
    if (cambio) emitir('datos');
    emitir('sync');
    if (otraVez) { otraVez = false; programarSync(50); }
  }
}

function reintentar() {
  setSync('pendiente');
  reintentoMs = Math.min(reintentoMs ? reintentoMs * 2 : 5000, 60000);
  programarSync(reintentoMs);
}

const URL_VALIDA = /^https:\/\/script\.google\.com\/(macros|a\/macros\/[^/]+)\/s\/[\w-]+\/exec$/;
const URL_PRUEBA = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//;
export const urlValida = (u) => URL_VALIDA.test(u) || URL_PRUEBA.test(u);

export const comprasLocales = () => Object.keys(estado.compras).length;

/**
 * Conecta este celular con la hoja de Google.
 * Si la hoja está vacía, sube todo lo de este celular. Si ya tiene datos, adopta los de la
 * familia y (si subirCompras) agrega las compras que solo estaban en este celular.
 */
export async function conectar(url, k = claveAleatoria(), { subirCompras = true } = {}) {
  url = String(url || '').trim();
  if (!urlValida(url)) throw new Error('url');
  const con = { url, k };
  const semilla = {};
  for (const t of TABLAS) semilla[t] = Object.values(estado[t]);
  const r = await llamar({ a: 'setup', k, semilla }, con);
  if (!r || !r.ok) throw new Error((r && r.error) || 'servidor');

  const anterior = estado;
  conexion = con;
  escribir(LS.con, con);
  enviando = [];
  pendientes = [];
  adoptar(r.estado);

  let subidas = 0;
  if (!r.vacio && subirCompras) {
    for (const c of Object.values(anterior.compras)) {
      if (estado.compras[c.id]) continue;
      const p = anterior.productos[c.producto_id];
      if (p && !estado.productos[p.id]) {
        const cat = anterior.categorias[p.categoria_id];
        if (cat && !estado.categorias[cat.id]) pendientes.push({ t: 'categorias', o: 'put', r: cat });
        pendientes.push({ t: 'productos', o: 'put', r: p });
      }
      pendientes.push({ t: 'compras', o: 'put', r: c });
      subidas++;
    }
    pendientes.forEach(aplicar);
  }
  ultimaSync = Date.now();
  escribir(LS.sync, ultimaSync);
  guardarLocal();
  setSync(pendientes.length ? 'guardando' : 'ok');
  emitir('datos');
  if (pendientes.length) sincronizar();
  return { vacio: r.vacio, subidas };
}

export function desconectar() {
  conexion = null;
  pendientes = [];
  enviando = [];
  escribir(LS.con, null);
  guardarLocal();
  setSync('local');
  emitir('datos');
}

export function mismaConexion(inv) {
  return !!conexion && !!inv && conexion.url === inv.url && conexion.k === inv.k;
}

export function enlaceFamiliar() {
  if (!conexion) return '';
  const base = location.origin + location.pathname;
  return base + '#unir=' + b64urlEncode(JSON.stringify({ u: conexion.url, k: conexion.k }));
}

export function leerInvitacion(hash) {
  const m = /[#&]unir=([\w-]+)/.exec(hash || '');
  if (!m) return null;
  try {
    const o = JSON.parse(b64urlDecode(m[1]));
    return o && urlValida(o.u) && typeof o.k === 'string' && o.k.length >= 16 ? { url: o.u, k: o.k } : null;
  } catch {
    return null;
  }
}
