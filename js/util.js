// Utilidades: texto seguro, dinero, fechas (siempre como 'AAAA-MM-DD' en hora local).

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'setiembre', 'octubre', 'noviembre', 'diciembre'];
export const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export const UNIDADES = ['unid.', 'kg', 'litro', 'paquete', 'bolsa', 'botella', 'lata', 'caja',
  'docena', 'frasco', 'filete', 'atado', 'balón', 'bidón'];
const PLURALES = { litro: 'litros', paquete: 'paquetes', bolsa: 'bolsas', botella: 'botellas', lata: 'latas', caja: 'cajas',
  docena: 'docenas', frasco: 'frascos', filete: 'filetes', atado: 'atados', 'balón': 'balones', 'bidón': 'bidones' };

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Normaliza para buscar: sin tildes ni mayúsculas.
export const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/* ---- Dinero (en céntimos para sumar sin errores) ---- */
export const cents = (n) => Math.round(Number(n) * 100);
const fmtSoles = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function money(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const s = fmtSoles.format(Math.abs(n));
  return (n < 0 ? '−' : '') + 'S/ ' + s;
}
export function parsePrecio(txt) {
  const t = String(txt ?? '').replace(/s\/|\s/gi, '').replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n < 100000 ? Math.round(n * 100) / 100 : NaN;
}
export function parseCantidad(txt) {
  const n = Number(String(txt ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n < 10000 ? Math.round(n * 1000) / 1000 : NaN;
}
/** Para campos de texto: número simple con punto decimal ("1.5"). */
export const fmtCant = (n) => String(Math.round(Number(n) * 1000) / 1000);
const FRACCIONES = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
/** Para leer: "½", "1½", "2¼"; si no es una fracción común, con punto ("0.3"). */
export function cantTexto(n) {
  n = Number(n);
  const entero = Math.floor(n);
  const resto = Math.round((n - entero) * 100) / 100;
  if (FRACCIONES[resto]) return (entero || '') + FRACCIONES[resto];
  return fmtCant(n);
}
/** "8 filetes", "1 litro", "½ kg", "1½ kg". */
export function conUnidad(cant, unidad) {
  const n = Number(cant) || 1;
  const u = unidad || '';
  return `${cantTexto(n)} ${n > 1 && PLURALES[u] ? PLURALES[u] : u}`.trim();
}
export function pct(n) {
  const v = Math.round(Math.abs(n * 100) * 10) / 10;
  return v.toString() + '%';
}

/* ---- Fechas ---- */
const pad = (n) => String(n).padStart(2, '0');
export function hoyStr(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
const aUTC = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
export function diasEntre(a, b) { return Math.round((aUTC(b) - aUTC(a)) / 86400000); }
export function sumarDias(s, n) {
  const d = new Date(aUTC(s) + n * 86400000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
export const mesDe = (fecha) => fecha.slice(0, 7);
/** Fecha y hora local para registrar: "2026-11-27 15:42:10". */
export function ahoraTexto(d = new Date()) {
  return `${hoyStr(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
/** "3:42 p. m." a partir de "2026-11-27 15:42:10". */
export function horaTexto(reg) {
  const m = /\d{4}-\d{2}-\d{2} (\d{2}):(\d{2})/.exec(reg || '');
  if (!m) return '';
  const h = +m[1];
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
/** "27 nov 2026, 3:42 p. m." */
export function fechaHoraTexto(reg) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(reg || '')) return '';
  return `${+reg.slice(8, 10)} ${MESES_CORTOS[+reg.slice(5, 7) - 1]} ${reg.slice(0, 4)}, ${horaTexto(reg)}`;
}
export function tipoDispositivo(ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '')) {
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua)) return 'iPad';
  if (/Android/.test(ua)) return 'Android';
  return 'Computadora';
}
export function moverMes(ym, n) {
  const y = +ym.slice(0, 4);
  const m = +ym.slice(5, 7) - 1 + n;
  const d = new Date(Date.UTC(y, m, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}
export const nombreMes = (ym) => MESES[+ym.slice(5, 7) - 1];
export const mesCorto = (ym) => MESES_CORTOS[+ym.slice(5, 7) - 1];
export const tituloMes = (ym) => `${cap(nombreMes(ym))} ${ym.slice(0, 4)}`;

export function fechaCorta(s) { // 24 nov
  return `${+s.slice(8, 10)} ${MESES_CORTOS[+s.slice(5, 7) - 1]}`;
}
export function fechaLarga(s, hoy = hoyStr()) { // Hoy, Ayer, lunes 24 de noviembre
  const d = diasEntre(s, hoy);
  if (d === 0) return 'Hoy';
  if (d === 1) return 'Ayer';
  const dia = DIAS[new Date(aUTC(s)).getUTCDay()];
  return `${cap(dia)} ${+s.slice(8, 10)} de ${MESES[+s.slice(5, 7) - 1]}`;
}
export function haceDias(n) {
  if (n <= 0) return 'Hoy';
  if (n === 1) return 'Ayer';
  if (n < 14) return `Hace ${n} días`;
  if (n < 60) return `Hace ${Math.floor(n / 7)} semanas`;
  return `Hace ${Math.floor(n / 30)} meses`;
}
export function cadaCuanto(dias) {
  if (dias === 7) return 'cada semana';
  if (dias === 15 || dias === 14) return 'cada 2 semanas';
  if (dias === 30) return 'cada mes';
  if (dias === 60) return 'cada 2 meses';
  return `cada ${dias} días`;
}

/* ---- Ids y claves ---- */
export function uid(prefijo = '') {
  const r = crypto.getRandomValues(new Uint8Array(6));
  return prefijo + Date.now().toString(36) + Array.from(r, (b) => (b % 36).toString(36)).join('');
}
export function claveAleatoria() {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64urlEncode(txt) {
  const bytes = new TextEncoder().encode(txt);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64urlDecode(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)));
}
