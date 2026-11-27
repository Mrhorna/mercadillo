// Pantallas de entrada: primer uso, conectando con la familia y "¿Quién eres?".
import {
  usuarios, hayUsuarios, usuarioActual, elegirUsuario, getYo, put, conectar, mismaConexion, leerInvitacion,
  comprasLocales, urlValida, syncInfo
} from './store.js';
import { esc, uid, ahoraTexto, tipoDispositivo } from './util.js';
import { registrar, render, aviso, aplicarLetra, avatar } from './ui.js';

const cont = () => document.getElementById('bienvenida');

function abrir(html) {
  const c = cont();
  c.innerHTML = `<div class="bv">${html}</div>`;
  c.hidden = false;
  c.scrollTop = 0;
  document.body.classList.add('con-bienvenida');
}

export function ocultarBienvenida() {
  const c = cont();
  c.hidden = true;
  c.innerHTML = '';
  document.body.classList.remove('con-bienvenida');
}

export const bienvenidaAbierta = () => !cont().hidden;

const cabecera = (sub) => `<img class="bv-ico" src="./icons/icon-192.png" alt="" width="96" height="96">
  <h1>Mercadito del Hogar</h1>${sub ? `<p class="bv-sub">${sub}</p>` : ''}`;

/** Primer uso en un celular sin enlace: conectar la hoja (administrador) o probar solo aquí. */
export function mostrarInicio() {
  abrir(`${cabecera('Las compras de nuestro hogar, en familia.')}
    <section class="tarjeta">
      <p class="parrafo"><b>¿Te invitaron?</b> Abre el enlace que te mandaron por WhatsApp y listo.
        Si abriste la app desde el ícono, copia ese enlace y pégalo abajo.</p>
      <p class="parrafo"><b>¿Eres quien instala la app?</b> Pega abajo la URL de Google Apps Script
        (la que termina en <b>/exec</b>). Después, desde Ajustes, invitas a la familia.</p>
    </section>
    <label class="etq" for="bvUrl">Enlace de WhatsApp o URL de Apps Script</label>
    <input class="campo" id="bvUrl" placeholder="https://…" autocomplete="off" inputmode="url">
    <p class="error" id="bvErrUrl" hidden></p>
    <button class="btn btn-azul btn-grande mt" data-act="bvConectar" id="bvBtnConectar">Conectar</button>
    <button class="link-chico centro" data-act="bvSoloAqui">Probar solo en este celular</button>`);
}

function mostrarConectando(error = '') {
  abrir(`${cabecera(error ? '' : 'Conectando con la familia…')}
    ${error ? `<p class="error centro">${esc(error)}</p><button class="btn btn-azul btn-grande mt2" data-act="bvReintentar">Intentar de nuevo</button>`
    : '<div class="girando" aria-label="Cargando"></div>'}`);
}

/** "¿Quién eres?": botones grandes con cada persona. Si aún no hay usuarios, crea el primero (administrador). */
export function mostrarQuien({ cancelable = false } = {}) {
  const lista = usuarios();
  if (!lista.length) {
    abrir(`${cabecera('Empecemos por ti.')}
      <label class="etq" for="bvNombre">¿Cómo te llamas?</label>
      <input class="campo grande" id="bvNombre" maxlength="30" autocomplete="given-name">
      <p class="error" id="bvErr" hidden>Escribe tu nombre.</p>
      <p class="pista sola">Serás quien administra la app. A los demás los agregas en Ajustes → Usuarios.</p>
      <button class="btn btn-azul btn-grande mt2" data-act="bvCrearPrimero">Empezar</button>`);
    return;
  }
  abrir(`${cabecera('')}
    <h2 class="bv-pregunta">¿Quién eres?</h2>
    <p class="bv-sub">Toca tu nombre para entrar.</p>
    <div class="bv-usuarios">${lista.map((u) => `<button class="bv-usuario" data-act="bvSoy" data-id="${esc(u.id)}">
      ${avatar(u.nombre, 'grande')}<span class="bv-u-txt"><b>${esc(u.nombre)}</b>
      ${u.rol === 'admin' ? '<span>Administrador</span>' : ''}</span></button>`).join('')}</div>
    ${cancelable ? '<button class="btn btn-gris mt2" data-act="bvCancelar">Cancelar</button>' : ''}`);
}

let invitacionPendiente = null;

/** Abre el enlace familiar: conecta y luego pregunta quién es (si hace falta). */
export async function unirse(inv) {
  invitacionPendiente = inv;
  if (mismaConexion(inv)) {
    if (!usuarioActual()) mostrarQuien();
    else aviso('Ya estás conectado con la familia ✓');
    return;
  }
  let subir = false;
  const n = comprasLocales();
  if (n && usuarioActual()) subir = confirm(`Este celular tiene ${n} compras guardadas. ¿Agregarlas a la lista de la familia?`);
  mostrarConectando();
  try {
    await conectar(inv.url, inv.k, { subirCompras: subir });
    invitacionPendiente = null;
    if (usuarioActual()) { ocultarBienvenida(); render(); aviso('¡Listo! Ya estás conectado con la familia ✓', { ms: 4000 }); }
    else mostrarQuien();
  } catch (e) {
    mostrarConectando(e.message === 'clave'
      ? 'Este enlace ya no es válido. Pide uno nuevo a quien administra la app.'
      : 'No se pudo conectar. Revisa tu internet e inténtalo de nuevo.');
  }
}

function entrar(u) {
  elegirUsuario(u);
  // Queda registrado quién entró, cuándo y desde qué equipo (pestaña "Ingresos" de la hoja).
  put('ingresos', { id: uid('i'), usuario_id: u.id, nombre: u.nombre, registrado: ahoraTexto(), dispositivo: tipoDispositivo() });
  aplicarLetra(getYo().letra);
  ocultarBienvenida();
  window.scrollTo(0, 0);
  render();
  aviso(`¡Hola, ${esc(u.nombre)}!`);
}

registrar({
  bvSoy(el) {
    const u = usuarios().find((x) => x.id === el.dataset.id);
    if (u) entrar(u);
  },
  bvCancelar() { ocultarBienvenida(); },
  bvReintentar() { if (invitacionPendiente) unirse(invitacionPendiente); },
  bvSoloAqui() { mostrarQuien(); },
  bvCrearPrimero() {
    const inp = document.getElementById('bvNombre');
    const nombre = inp.value.trim().replace(/\s+/g, ' ').slice(0, 30);
    if (!nombre) { document.getElementById('bvErr').hidden = false; inp.focus(); return; }
    const u = { id: uid('u'), nombre, rol: 'admin', letra: getYo().letra || 'grande', orden: 1 };
    put('usuarios', u);
    entrar(u);
  },
  async bvConectar() {
    const url = document.getElementById('bvUrl').value.trim();
    const err = document.getElementById('bvErrUrl');
    const btn = document.getElementById('bvBtnConectar');
    err.hidden = true;
    // Enlace familiar (con #unir=...) o, para quien administra, la URL de la hoja.
    const inv = leerInvitacion(url.slice(url.indexOf('#')));
    if (inv) { unirse(inv); return; }
    if (!urlValida(url)) {
      err.textContent = 'Ese enlace no sirve aquí. Pega el enlace completo de WhatsApp o la URL de Apps Script que termina en /exec.';
      err.hidden = false;
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Conectando…';
    try {
      await conectar(url, undefined, { subirCompras: false });
      if (usuarioActual()) { ocultarBienvenida(); render(); } else mostrarQuien();
    } catch (e) {
      btn.disabled = false;
      btn.textContent = 'Conectar';
      err.textContent = e.message === 'clave'
        ? 'Esa hoja ya está conectada. Para unirte, abre el enlace familiar.'
        : 'No se pudo conectar. Revisa la URL, que el acceso sea «Cualquier persona» y tu internet.';
      err.hidden = false;
    }
  }
});

/** Revisa en cada cambio de datos que este celular tenga un usuario válido. */
export function revisarUsuario() {
  if (bienvenidaAbierta() || usuarioActual()) return;
  if (hayUsuarios()) mostrarQuien();
  else if (!syncInfo().conectado && !getYo().usuarioId) mostrarInicio();
}
