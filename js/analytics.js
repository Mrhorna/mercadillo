// Cálculos de la analítica. Funciones puras: reciben el estado y la fecha de hoy.
import { cents, diasEntre, mesDe, moverMes } from './util.js';

export const tienePrecio = (c) => c.precio !== null && c.precio !== undefined && c.precio !== '' && !Number.isNaN(Number(c.precio));
const sumar = (arr) => arr.reduce((s, c) => s + (tienePrecio(c) ? cents(c.precio) : 0), 0) / 100;
const porFechaDesc = (a, b) => b.fecha.localeCompare(a.fecha) || (b.actualizado || 0) - (a.actualizado || 0);

export function nombreDe(estado, c) {
  const p = estado.productos[c.producto_id];
  return p ? p.nombre : (c.producto || 'Producto');
}

export function categoriaDe(estado, c) {
  const p = estado.productos[c.producto_id];
  if (p && estado.categorias[p.categoria_id]) return estado.categorias[p.categoria_id];
  const porNombre = Object.values(estado.categorias).find((k) => k.nombre === c.categoria);
  return porNombre || { id: '_otros', nombre: c.categoria || 'Otros', icono: '📦', orden: 999 };
}

export function indicePorProducto(estado) {
  const idx = new Map();
  for (const c of Object.values(estado.compras)) {
    if (!idx.has(c.producto_id)) idx.set(c.producto_id, []);
    idx.get(c.producto_id).push(c);
  }
  for (const arr of idx.values()) arr.sort(porFechaDesc);
  return idx;
}

function mediana(nums) {
  const a = [...nums].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
}

/** Estadísticas de un producto. `compras` viene ordenado de la más reciente a la más antigua. */
export function statsProducto(estado, pid, hoy, compras = null) {
  compras = compras || Object.values(estado.compras).filter((c) => c.producto_id === pid).sort(porFechaDesc);
  const ultima = compras[0] || null;
  const conPrecio = compras.filter((c) => tienePrecio(c) && Number(c.cantidad) > 0);
  const ultimoP = conPrecio[0] || null;
  const promUnit = conPrecio.length
    ? conPrecio.reduce((s, c) => s + Number(c.precio) / Number(c.cantidad), 0) / conPrecio.length : null;
  const fechas = [...new Set(compras.map((c) => c.fecha))].sort();
  let intervalo = null;
  if (fechas.length >= 3) {
    const inter = [];
    for (let i = Math.max(1, fechas.length - 6); i < fechas.length; i++) inter.push(diasEntre(fechas[i - 1], fechas[i]));
    intervalo = mediana(inter) || null;
  }
  const p = estado.productos[pid];
  const fd = p ? p.frecuencia_dias : null;
  const frecuencia = fd === 0 ? 0 : (fd || intervalo || null);
  const diasDesde = ultima ? diasEntre(ultima.fecha, hoy) : null;
  const faltan = frecuencia && diasDesde !== null ? frecuencia - diasDesde : null;
  return {
    compras, ultima, ultimoP, promUnit, veces: compras.length, intervalo, frecuencia,
    automatica: !fd && fd !== 0 && !!intervalo, diasDesde, faltan
  };
}

/** Productos a los que ya les toca compra (y que no están en la lista). */
export function porComprar(estado, hoy) {
  const enLista = new Set(Object.values(estado.lista).map((i) => i.producto_id));
  const idx = indicePorProducto(estado);
  return Object.values(estado.productos)
    .filter((p) => !p.archivado && !enLista.has(p.id) && idx.has(p.id))
    .map((p) => ({ p, s: statsProducto(estado, p.id, hoy, idx.get(p.id)) }))
    .filter((x) => x.s.frecuencia > 0 && x.s.faltan !== null && x.s.faltan <= 0)
    .sort((a, b) => a.s.faltan - b.s.faltan);
}

/** Lo más comprado en los últimos 120 días, para tenerlo a la mano. */
export function frecuentes(estado, hoy, n = 8) {
  const cuenta = new Map();
  for (const c of Object.values(estado.compras)) {
    if (diasEntre(c.fecha, hoy) > 120) continue;
    cuenta.set(c.producto_id, (cuenta.get(c.producto_id) || 0) + 1);
  }
  return [...cuenta].filter(([pid, k]) => k >= 2 && estado.productos[pid] && !estado.productos[pid].archivado)
    .sort((a, b) => b[1] - a[1]).slice(0, n).map(([pid]) => estado.productos[pid]);
}

export function tiendasRecientes(estado, n = 6) {
  const vistas = [];
  for (const c of Object.values(estado.compras).sort(porFechaDesc)) {
    const t = (c.tienda || '').trim();
    if (t && !vistas.some((v) => v.toLowerCase() === t.toLowerCase())) vistas.push(t);
    if (vistas.length >= n) break;
  }
  return vistas;
}

/**
 * Resumen de un mes. Si es el mes en curso, se compara con el mes anterior hasta el mismo día
 * (comparar un mes a medias con uno completo exagera la baja).
 */
export function resumenMes(estado, ym, hoy) {
  const esActual = ym === mesDe(hoy);
  const dia = +hoy.slice(8, 10);
  const prevYm = moverMes(ym, -1);
  const todas = Object.values(estado.compras);
  const delMes = todas.filter((c) => mesDe(c.fecha) === ym);
  let previas = todas.filter((c) => mesDe(c.fecha) === prevYm);
  if (esActual) previas = previas.filter((c) => +c.fecha.slice(8, 10) <= dia);

  const total = sumar(delMes);
  const totalPrev = sumar(previas);
  const sinPrecio = delMes.filter((c) => !tienePrecio(c)).length;

  const cats = new Map();
  const prods = new Map();
  const acumular = (c, campo) => {
    const k = categoriaDe(estado, c);
    if (!cats.has(k.id)) cats.set(k.id, { id: k.id, nombre: k.nombre, icono: k.icono, orden: k.orden, total: 0, previo: 0, n: 0 });
    if (!prods.has(c.producto_id)) prods.set(c.producto_id, { id: c.producto_id, nombre: nombreDe(estado, c), total: 0, previo: 0, veces: 0, vecesPrev: 0 });
    const vc = tienePrecio(c) ? cents(c.precio) : 0;
    const kc = cats.get(k.id);
    const pr = prods.get(c.producto_id);
    if (campo === 'total') { kc.total += vc; kc.n++; pr.total += vc; pr.veces++; } else { kc.previo += vc; pr.previo += vc; pr.vecesPrev++; }
  };
  delMes.forEach((c) => acumular(c, 'total'));
  previas.forEach((c) => acumular(c, 'previo'));

  const aSoles = (o) => ({ ...o, total: o.total / 100, previo: o.previo / 100 });
  const porCategoria = [...cats.values()].map(aSoles).filter((x) => x.total > 0 || x.previo > 0)
    .sort((a, b) => b.total - a.total || b.previo - a.previo);
  const productos = [...prods.values()].map(aSoles).map((x) => ({ ...x, dif: Math.round((x.total - x.previo) * 100) / 100 }));
  const hayPrev = totalPrev > 0;
  const mas = hayPrev ? productos.filter((x) => x.dif > 0).sort((a, b) => b.dif - a.dif).slice(0, 3) : [];
  const menos = hayPrev ? productos.filter((x) => x.dif < 0).sort((a, b) => a.dif - b.dif).slice(0, 3) : [];

  // Cambios de precio por unidad: última compra del mes vs la compra anterior del mismo producto.
  const idx = indicePorProducto(estado);
  const precios = [];
  for (const pid of new Set(delMes.map((c) => c.producto_id))) {
    const hist = (idx.get(pid) || []).filter((c) => tienePrecio(c) && Number(c.cantidad) > 0);
    const i = hist.findIndex((c) => mesDe(c.fecha) === ym);
    if (i < 0 || !hist[i + 1]) continue;
    const ahora = Number(hist[i].precio) / Number(hist[i].cantidad);
    const antes = Number(hist[i + 1].precio) / Number(hist[i + 1].cantidad);
    if (!antes) continue;
    const cambio = (ahora - antes) / antes;
    if (Math.abs(cambio) >= 0.05) {
      precios.push({ id: pid, nombre: nombreDe(estado, hist[i]), unidad: hist[i].unidad, antes, ahora, cambio, fechaAntes: hist[i + 1].fecha });
    }
  }
  precios.sort((a, b) => Math.abs(b.cambio) - Math.abs(a.cambio));

  const personas = new Map();
  for (const c of delMes) {
    const n = (c.comprado_por || '').trim() || 'Sin nombre';
    if (!personas.has(n)) personas.set(n, { nombre: n, total: 0, n: 0 });
    const x = personas.get(n);
    x.total += tienePrecio(c) ? cents(c.precio) : 0;
    x.n++;
  }

  const dias = new Map();
  for (const c of [...delMes].sort(porFechaDesc)) {
    if (!dias.has(c.fecha)) dias.set(c.fecha, { fecha: c.fecha, compras: [], total: 0 });
    const d = dias.get(c.fecha);
    d.compras.push(c);
    d.total += tienePrecio(c) ? cents(c.precio) : 0;
  }

  return {
    ym, esActual, prevYm, total, totalPrev, hayPrev, sinPrecio, n: delMes.length,
    porCategoria, mas, menos, precios: precios.slice(0, 5),
    personas: [...personas.values()].map((x) => ({ ...x, total: x.total / 100 })).sort((a, b) => b.total - a.total),
    dias: [...dias.values()].map((d) => ({ ...d, total: d.total / 100 }))
  };
}

/** Total de los últimos n meses terminando en ym. */
export function tendencia(estado, ym, n = 6) {
  const meses = [];
  for (let i = n - 1; i >= 0; i--) meses.push(moverMes(ym, -i));
  const tot = new Map(meses.map((m) => [m, 0]));
  for (const c of Object.values(estado.compras)) {
    const m = mesDe(c.fecha);
    if (tot.has(m) && tienePrecio(c)) tot.set(m, tot.get(m) + cents(c.precio));
  }
  return meses.map((m) => ({ ym: m, total: tot.get(m) / 100 }));
}

/** Escala "bonita" para el eje: 1, 2 o 5 por potencia de 10. */
export function escala(max) {
  if (max <= 0) return { tope: 100, paso: 50 };
  const exp = Math.pow(10, Math.floor(Math.log10(max)));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
    const tope = m * exp;
    if (tope >= max) return { tope, paso: tope / 2 };
  }
  return { tope: 10 * exp, paso: 5 * exp };
}
