// Piezas de interfaz compartidas: estado de la pantalla, acciones, hojas (modales), avisos e íconos.

export const ui = { tab: 'lista', mes: null, q: '', qAgregar: '', verCifras: false };
/** true cuando la app corre como vista previa (solo en este navegador, sin conexión a Google). */
export const VISTA_PREVIA = typeof window !== 'undefined' && window.COMPRAS_VISTA_PREVIA === true;

const acciones = {};
export function registrar(obj) { Object.assign(acciones, obj); }
export function ejecutar(nombre, el, ev) {
  const fn = acciones[nombre];
  if (fn) fn(el, ev);
  return !!fn;
}

let renderFn = () => {};
export function setRender(fn) { renderFn = fn; }
export const render = () => renderFn();

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Íconos (trazos, 24x24) ---------- */
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const ico = {
  lista: svg('<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5"/>'),
  productos: svg('<path d="M3.5 9.5h17l-1.8 9.2a2 2 0 0 1-2 1.6H7.3a2 2 0 0 1-2-1.6L3.5 9.5z"/><path d="M8 9.5l4-5.5 4 5.5"/>'),
  gastos: svg('<path d="M5 20v-8M12 20V5M19 20v-5"/>', 'stroke-width="2.6"'),
  ajustes: svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
  mas: svg('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.6"'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="3"'),
  der: svg('<path d="M9.5 5.5L16 12l-6.5 6.5"/>'),
  izq: svg('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
  buscar: svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
  compartir: svg('<path d="M12 3.5v11M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/>'),
  sync: svg('<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4.5v4.8h-4.8"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>')
};

/* ---------- Hojas (modales desde abajo, como en iPhone) ---------- */
let hojaEnHistorial = false;
let alCerrar = null;
let token = 0;

export function hojaAbierta() { return document.getElementById('hojas').classList.contains('activa'); }

/**
 * Abre una hoja. Si ya hay una abierta, la reemplaza sin animación (y sin tocar el historial).
 * El botón "atrás" de Android cierra la hoja en vez de salir de la app.
 */
export function abrirHoja(html, { alta = false, montar = null, cerrar = null } = {}) {
  const cont = document.getElementById('hojas');
  const yaAbierta = hojaAbierta();
  token++;
  cont.innerHTML = `<div class="velo" data-act="cerrarHoja"></div>
    <div class="hoja${alta ? ' alta' : ''}" role="dialog" aria-modal="true"><div class="agarre"></div>${html}</div>`;
  cont.classList.add('activa');
  document.body.classList.add('con-hoja');
  if (yaAbierta) cont.classList.add('abierta', 'sin-anim');
  else {
    cont.classList.remove('sin-anim');
    requestAnimationFrame(() => requestAnimationFrame(() => cont.classList.add('abierta')));
  }
  if (VISTA_PREVIA) { /* sin historial en la vista previa */ }
  else if (esperandoAtras) pushPendiente = true;
  else if (!hojaEnHistorial) { history.pushState({ hoja: true }, ''); hojaEnHistorial = true; }
  alCerrar = cerrar;
  const hoja = cont.querySelector('.hoja');
  arrastrarParaCerrar(hoja);
  if (montar) montar(hoja);
  return hoja;
}

/** Como en iPhone: arrastrar la hoja hacia abajo (desde la barrita o la cabecera) la cierra. */
function arrastrarParaCerrar(hoja) {
  let y0 = null;
  let dy = 0;
  hoja.addEventListener('touchstart', (e) => {
    if (!e.target.closest('.agarre, .hoja-cab') || e.touches.length !== 1) return;
    y0 = e.touches[0].clientY;
    dy = 0;
    hoja.style.transition = 'none';
  }, { passive: true });
  hoja.addEventListener('touchmove', (e) => {
    if (y0 === null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    hoja.style.transform = dy ? `translateY(${dy}px)` : '';
  }, { passive: true });
  const soltar = () => {
    if (y0 === null) return;
    y0 = null;
    hoja.style.transition = '';
    if (dy > 90) {
      hoja.style.transform = 'translateY(105%)';
      cerrarHoja();
    } else {
      hoja.style.transform = '';
    }
  };
  hoja.addEventListener('touchend', soltar);
  hoja.addEventListener('touchcancel', soltar);
}

function cerrarVisual() {
  const cont = document.getElementById('hojas');
  if (!cont.classList.contains('activa')) return;
  cont.classList.remove('abierta', 'sin-anim');
  document.body.classList.remove('con-hoja');
  const mio = ++token;
  setTimeout(() => {
    if (mio !== token) return;
    cont.classList.remove('activa');
    cont.innerHTML = '';
  }, 320);
  const fn = alCerrar;
  alCerrar = null;
  if (fn) fn();
}

let esperandoAtras = false;
let pushPendiente = false;

export function cerrarHoja() {
  if (hojaEnHistorial) { hojaEnHistorial = false; esperandoAtras = true; history.back(); }
  cerrarVisual();
}

window.addEventListener('popstate', () => {
  if (esperandoAtras) {
    // Es el "atrás" que pedimos al cerrar. Si mientras tanto se abrió otra hoja, la registramos.
    esperandoAtras = false;
    if (pushPendiente) { pushPendiente = false; history.pushState({ hoja: true }, ''); hojaEnHistorial = true; }
    return;
  }
  if (hojaEnHistorial) { hojaEnHistorial = false; cerrarVisual(); }
});

export function cabHoja(titulo, { izq = 'Cancelar', der = '', accionDer = '' } = {}) {
  return `<div class="hoja-cab">
    ${izq ? `<button class="link" data-act="cerrarHoja">${izq}</button>` : '<span></span>'}
    <b>${titulo}</b>
    ${der ? `<button class="link der" data-act="${accionDer}">${der}</button>` : '<span></span>'}
  </div>`;
}

/* ---------- Aviso (toast) con "Deshacer" ---------- */
let avisoT = null;
let avisoDeshacer = null;
export function aviso(msg, { deshacer = null, ms = 0 } = {}) {
  const el = document.getElementById('aviso');
  avisoDeshacer = deshacer;
  el.innerHTML = `<span>${msg}</span>${deshacer ? '<button data-act="deshacerAviso">Deshacer</button>' : ''}`;
  el.classList.add('ver');
  clearTimeout(avisoT);
  avisoT = setTimeout(() => { el.classList.remove('ver'); avisoDeshacer = null; }, ms || (deshacer ? 6000 : 3200));
}
registrar({
  deshacerAviso() {
    const fn = avisoDeshacer;
    avisoDeshacer = null;
    document.getElementById('aviso').classList.remove('ver');
    if (fn) fn();
  },
  cerrarHoja() { cerrarHoja(); }
});

export function aplicarLetra(letra) {
  document.documentElement.dataset.letra = letra || 'grande';
}

const COLORES_AVATAR = ['#007AFF', '#34C759', '#FF9500', '#AF52DE', '#FF2D55', '#30B0C7', '#5856D6'];
export function avatar(nombre = '?', clase = '') {
  const n = String(nombre).trim() || '?';
  let h = 0;
  for (const ch of n) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  const color = COLORES_AVATAR[h % COLORES_AVATAR.length];
  return `<span class="avatar ${clase}" style="background:${color}" aria-hidden="true">${String(n[0].toUpperCase()).replace(/[&<>"']/g, '')}</span>`;
}

export function vibrar() { try { navigator.vibrate && navigator.vibrate(12); } catch { /* nada */ } }
