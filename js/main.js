// Arranque: pestañas, bienvenida, enlace familiar y sincronización periódica.
import { getEstado, getYo, suscribir, syncInfo, sincronizar, leerInvitacion, todos, usuarioActual, hayUsuarios } from './store.js';
import { porComprar } from './analytics.js';
import { hoyStr, esc } from './util.js';
import { ui, registrar, ejecutar, setRender, ico, hojaAbierta, aplicarLetra, avatar, aviso, VISTA_PREVIA } from './ui.js';
import { vistaLista, vistaProductos, vistaGastos, vistaAjustes, listaProductos } from './vistas.js';
import { itemsDeLista } from './hojas.js';
import { unirse, revisarUsuario, mostrarQuien, bienvenidaAbierta } from './bienvenida.js';

const VISTAS = { lista: vistaLista, productos: vistaProductos, gastos: vistaGastos, ajustes: vistaAjustes };
const TABS = [['lista', 'Lista', ico.lista], ['productos', 'Productos', ico.productos], ['gastos', 'Gastos', ico.gastos], ['ajustes', 'Ajustes', ico.ajustes]];


/* ---------- Pintado ---------- */
function pillSync() {
  const s = syncInfo();
  const txt = {
    local: VISTA_PREVIA ? 'Vista previa' : 'En este celular', ok: 'Al día', guardando: 'Guardando…', pendiente: 'Sin conexión', clave: 'Revisar conexión'
  }[s.estado];
  return `<button class="pill-sync ${s.estado}" data-act="tocarEstado" aria-label="${txt}. Tocar para actualizar"><span class="punto"></span><span class="pill-txt">${txt}</span></button>`;
}

function render() {
  const vista = VISTAS[ui.tab]();
  const main = document.getElementById('vista');
  // Conserva el foco y el cursor si se estaba escribiendo (p. ej. llega una actualización de la familia).
  const act = document.activeElement;
  const foco = act && act.id && main.contains(act) ? { id: act.id, ini: act.selectionStart, fin: act.selectionEnd } : null;

  document.getElementById('navIzq').innerHTML = pillSync();
  document.getElementById('navTitulo').textContent = vista.corto;
  // Arriba a la derecha: quién usa este celular (un toque para cambiar) y la acción de la pestaña.
  const u = usuarioActual();
  const quien = u ? `<button class="btn-usuario" data-act="cambiarUsuario" aria-label="Estás como ${esc(u.nombre)}. Tocar para cambiar de usuario" title="Cambiar de usuario">${avatar(u.nombre)}</button>` : '';
  document.getElementById('navDer').innerHTML = quien + (vista.der || '');
  main.innerHTML = `<header class="titulo-grande"><h1 id="h1">${vista.titulo}</h1>${vista.sub ? `<p class="sub">${vista.sub}</p>` : ''}</header>${vista.html}`;
  document.title = `${vista.corto} · Mercadito`;

  if (foco) {
    const el = document.getElementById(foco.id);
    if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(foco.ini, foco.fin); } catch { /* no aplica */ } }
  }
  pintarTabs();
  observarTitulo();
}

function pintarTabs() {
  const e = getEstado();
  const n = itemsDeLista().length;
  const toca = porComprar(e, hoyStr()).length;
  document.getElementById('tabbar').innerHTML = `<div class="tabbar-in" role="tablist">${TABS.map(([id, txt, icono]) => {
    const badge = id === 'lista' && (n || toca) ? `<span class="badge${!n ? ' naranja' : ''}">${n || '!'}</span>` : '';
    return `<button class="tab${ui.tab === id ? ' on' : ''}" role="tab" aria-selected="${ui.tab === id}" data-act="irTab" data-tab="${id}">${icono}<span>${txt}</span>${badge}</button>`;
  }).join('')}</div>`;
}

let observador = null;
function observarTitulo() {
  const nav = document.getElementById('nav');
  const h1 = document.getElementById('h1');
  if (observador) observador.disconnect();
  if (!('IntersectionObserver' in window)) return;
  observador = new IntersectionObserver(([en]) => nav.classList.toggle('compacta', !en.isIntersecting), { rootMargin: '-56px 0px 0px 0px' });
  observador.observe(h1);
}

setRender(render);

/* ---------- Eventos ---------- */
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (ejecutar(el.dataset.act, el, ev)) ev.preventDefault();
});

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'qProd') {
    ui.q = ev.target.value;
    document.getElementById('listaProd').innerHTML = listaProductos();
  }
});

registrar({
  irTab(el) {
    const t = el.dataset.tab;
    if (t === ui.tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    ui.tab = t;
    render();
    window.scrollTo(0, 0);
  },
  tocarEstado() {
    const s = syncInfo();
    if (!s.conectado || s.estado === 'clave') { ejecutar('irAjustes'); return; }
    sincronizar().then(() => aviso(syncInfo().estado === 'ok' ? 'Actualizado ✓' : 'Sin conexión. Se enviará al volver el internet.'));
  },
  irAjustes() {
    ui.tab = 'ajustes';
    render();
    window.scrollTo(0, 0);
  }
});

suscribir((tipo) => {
  if (tipo === 'datos') { render(); revisarUsuario(); }
  else {
    const izq = document.getElementById('navIzq');
    if (izq) izq.innerHTML = pillSync();
    if (ui.tab === 'ajustes' && !document.activeElement?.closest('#vista')) render();
  }
});

/* ---------- Arranque ---------- */
aplicarLetra(getYo().letra);
const invitacion = leerInvitacion(location.hash);
if (location.hash.includes('unir=')) history.replaceState(null, '', location.pathname + location.search);
render();
// Cada vez que se abre la app se pregunta "¿Quién eres?" y queda registrado el ingreso.
if (invitacion) unirse(invitacion);
else if (hayUsuarios()) mostrarQuien();
else revisarUsuario();

if (syncInfo().conectado) sincronizar();
// Si la app quedó en segundo plano 30 minutos o más, al volver se pregunta otra vez quién la usa.
const PREGUNTAR_TRAS_MS = 30 * 60 * 1000;
let ocultaDesde = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { ocultaDesde = Date.now(); return; }
  sincronizar();
  if (ocultaDesde && Date.now() - ocultaDesde >= PREGUNTAR_TRAS_MS && hayUsuarios() && !bienvenidaAbierta()) mostrarQuien();
});
window.addEventListener('online', () => sincronizar());
setInterval(() => {
  if (document.visibilityState === 'visible' && !hojaAbierta()) sincronizar();
}, 45000);

// Al cambiar de día con la app abierta, recalcula recordatorios y "Hoy/Ayer".
let dia = hoyStr();
setInterval(() => { if (hoyStr() !== dia) { dia = hoyStr(); render(); } }, 60000);

if (!VISTA_PREVIA && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
