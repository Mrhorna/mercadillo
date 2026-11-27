import test from 'node:test';
import assert from 'node:assert/strict';
import { resumenMes, tendencia, statsProducto, porComprar, escala, frecuentes } from '../js/analytics.js';
import { estadoInicial } from '../js/seed.js';
import { parsePrecio, money, moverMes, sumarDias, diasEntre, haceDias, pct, conUnidad } from '../js/util.js';

let n = 0;
function base(compras = [], lista = []) {
  const e = estadoInicial();
  for (const c of compras) {
    const id = 'k' + n++;
    e.compras[id] = { id, cantidad: 1, unidad: 'kg', tienda: '', comprado_por: 'Luis', actualizado: n, ...c };
  }
  for (const l of lista) e.lista[l.id] = l;
  return e;
}

test('utilidades de dinero y fechas', () => {
  assert.equal(parsePrecio('12,50'), 12.5);
  assert.equal(parsePrecio('S/ 7.1'), 7.1);
  assert.equal(parsePrecio(''), null);
  assert.ok(Number.isNaN(parsePrecio('doce')));
  assert.equal(money(1234.5), 'S/ 1,234.50');
  assert.equal(moverMes('2026-01', -1), '2025-12');
  assert.equal(moverMes('2026-11', 2), '2027-01');
  assert.equal(sumarDias('2026-02-27', 2), '2026-03-01');
  assert.equal(diasEntre('2026-10-28', '2026-11-27'), 30);
  assert.equal(haceDias(15), 'Hace 2 semanas');
  assert.equal(pct(0.1234), '12.3%');
  assert.equal(pct(0.1), '10%');
  assert.equal(pct(0.054), '5.4%');
  assert.equal(conUnidad(8, 'filete'), '8 filetes');
  assert.equal(conUnidad(1, 'litro'), '1 litro');
  assert.equal(conUnidad(2.5, 'kg'), '2½ kg');
  assert.equal(conUnidad(0.5, 'litro'), '½ litro');
  assert.equal(conUnidad(0.3, 'kg'), '0.3 kg');
  assert.equal(conUnidad(60, 'unid.'), '60 unid.');
  assert.equal(conUnidad(1, 'atado'), '1 atado');
  assert.equal(conUnidad(1.5, 'kg'), '1½ kg');
});

test('mes en curso se compara con el mes anterior hasta el mismo día', () => {
  const e = base([
    { fecha: '2026-10-05', producto_id: 'p-arroz', precio: 10 },
    { fecha: '2026-10-25', producto_id: 'p-arroz', precio: 90 }, // después del día 10: no cuenta
    { fecha: '2026-11-03', producto_id: 'p-arroz', precio: 15 },
    { fecha: '2026-11-04', producto_id: 'p-pollo', precio: null }
  ]);
  const r = resumenMes(e, '2026-11', '2026-11-10');
  assert.equal(r.esActual, true);
  assert.equal(r.total, 15);
  assert.equal(r.totalPrev, 10);
  assert.equal(r.sinPrecio, 1);
  assert.equal(r.n, 2);
  // Mes cerrado: compara contra el mes completo
  const r2 = resumenMes(e, '2026-11', '2026-12-02');
  assert.equal(r2.esActual, false);
  assert.equal(r2.totalPrev, 100);
});

test('sumas sin errores de decimales', () => {
  const e = base([0.1, 0.2, 0.3].map((precio) => ({ fecha: '2026-11-02', producto_id: 'p-sal', precio })));
  assert.equal(resumenMes(e, '2026-11', '2026-11-30').total, 0.6);
});

test('categorías, más/menos y personas', () => {
  const e = base([
    { fecha: '2026-10-02', producto_id: 'p-pollo', precio: 40 },
    { fecha: '2026-10-03', producto_id: 'p-detergente', precio: 30 },
    { fecha: '2026-11-02', producto_id: 'p-pollo', precio: 70, comprado_por: 'Rosa' },
    { fecha: '2026-11-03', producto_id: 'p-detergente', precio: 10 }
  ]);
  const r = resumenMes(e, '2026-11', '2026-11-30');
  assert.deepEqual(r.porCategoria.map((c) => [c.nombre, c.total, c.previo]), [['Carnes y pescado', 70, 40], ['Limpieza', 10, 30]]);
  assert.deepEqual(r.mas.map((x) => [x.nombre, x.dif]), [['Pollo', 30]]);
  assert.deepEqual(r.menos.map((x) => [x.nombre, x.dif]), [['Detergente', -20]]);
  assert.deepEqual(r.personas.map((x) => x.nombre), ['Rosa', 'Luis']);
});

test('cambio de precio por unidad frente a la compra anterior', () => {
  const e = base([
    { fecha: '2026-09-10', producto_id: 'p-aceite', precio: 9.5, cantidad: 1 },
    { fecha: '2026-11-05', producto_id: 'p-aceite', precio: 21.8, cantidad: 2 }, // 10.90 c/u → +14.7%
    { fecha: '2026-10-01', producto_id: 'p-sal', precio: 2, cantidad: 1 },
    { fecha: '2026-11-01', producto_id: 'p-sal', precio: 2.05, cantidad: 1 } // +2.5%: no se muestra
  ]);
  const r = resumenMes(e, '2026-11', '2026-11-30');
  assert.equal(r.precios.length, 1);
  assert.equal(r.precios[0].nombre, 'Aceite');
  assert.equal(Math.round(r.precios[0].cambio * 1000), 147);
});

test('tendencia de 6 meses y escala del eje', () => {
  const e = base([
    { fecha: '2026-06-01', producto_id: 'p-arroz', precio: 5 },
    { fecha: '2026-11-01', producto_id: 'p-arroz', precio: 7 },
    { fecha: '2026-05-31', producto_id: 'p-arroz', precio: 100 } // fuera de la ventana
  ]);
  const t = tendencia(e, '2026-11');
  assert.deepEqual(t.map((x) => x.ym), ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
  assert.deepEqual(t.map((x) => x.total), [5, 0, 0, 0, 0, 7]);
  assert.deepEqual(escala(820), { tope: 1000, paso: 500 });
  assert.deepEqual(escala(180), { tope: 200, paso: 100 });
  assert.deepEqual(escala(0), { tope: 100, paso: 50 });
  assert.deepEqual(escala(650), { tope: 800, paso: 400 });
});

test('recordatorios: frecuencia automática (mediana) y elegida', () => {
  const hoy = '2026-11-27';
  const e = base([
    ...['2026-10-01', '2026-10-11', '2026-10-21', '2026-11-01'].map((fecha) => ({ fecha, producto_id: 'p-arroz', precio: 5 })),
    { fecha: '2026-11-20', producto_id: 'p-huevos', precio: 12 },
    { fecha: '2026-11-25', producto_id: 'p-pan', precio: 3 }
  ]);
  e.productos['p-huevos'].frecuencia_dias = 7; // toca: hace 7 días
  e.productos['p-pan'].frecuencia_dias = 0; // sin aviso
  const s = statsProducto(e, 'p-arroz', hoy);
  assert.equal(s.intervalo, 10);
  assert.equal(s.automatica, true);
  assert.equal(s.diasDesde, 26);
  const toca = porComprar(e, hoy).map((x) => x.p.nombre);
  assert.deepEqual(toca, ['Arroz', 'Huevos']);
  // Si ya está en la lista, no se recuerda
  e.lista.l1 = { id: 'l1', producto_id: 'p-arroz', cantidad: 1 };
  assert.deepEqual(porComprar(e, hoy).map((x) => x.p.nombre), ['Huevos']);
});

test('con menos de 3 fechas no hay frecuencia automática', () => {
  const e = base([{ fecha: '2026-10-01', producto_id: 'p-sal', precio: 2 }, { fecha: '2026-11-01', producto_id: 'p-sal', precio: 2 }]);
  const s = statsProducto(e, 'p-sal', '2026-11-27');
  assert.equal(s.intervalo, null);
  assert.equal(s.frecuencia, null);
});

test('frecuentes: lo comprado 2 veces o más en 120 días', () => {
  const e = base([
    { fecha: '2026-11-01', producto_id: 'p-pan', precio: 3 }, { fecha: '2026-11-08', producto_id: 'p-pan', precio: 3 },
    { fecha: '2026-11-09', producto_id: 'p-sal', precio: 2 }
  ]);
  assert.deepEqual(frecuentes(e, '2026-11-27').map((p) => p.nombre), ['Pan']);
});
