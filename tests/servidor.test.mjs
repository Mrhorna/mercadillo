import test from 'node:test';
import assert from 'node:assert/strict';
import { crearEntorno } from './gas-fake.mjs';

const K = 'clave-familiar-de-prueba-123';
const semilla = {
  categorias: [{ id: 'c-abarrotes', nombre: 'Abarrotes', icono: '🍚', orden: 1, actualizado: 1 }],
  productos: [
    { id: 'p-arroz', nombre: 'Arroz', categoria_id: 'c-abarrotes', unidad: 'kg', frecuencia_dias: null, archivado: 0, actualizado: 1 },
    { id: 'p-codigo', nombre: '001', categoria_id: 'c-abarrotes', unidad: 'unid.', frecuencia_dias: 7, archivado: 0, actualizado: 1 }
  ],
  lista: [],
  compras: []
};

test('doGet informa si ya hay clave', () => {
  const s = crearEntorno();
  assert.equal(s.get().configurado, false);
  s.post({ a: 'setup', k: K });
  assert.equal(s.get().configurado, true);
});

test('setup registra la clave, crea hojas y siembra solo si está vacío', () => {
  const s = crearEntorno();
  const r = s.post({ a: 'setup', k: K, semilla });
  assert.equal(r.ok, true);
  assert.equal(r.vacio, true);
  assert.equal(r.estado.productos.length, 2);
  assert.deepEqual(r.estado.productos.find((p) => p.id === 'p-codigo').nombre, '001');
  assert.equal(r.estado.productos[0].frecuencia_dias, null);
  for (const n of ['Categorias', 'Productos', 'Lista', 'Compras']) assert.ok(s.libro.getSheetByName(n));

  // Segundo setup con la misma clave: no vuelve a sembrar
  const r2 = s.post({ a: 'setup', k: K, semilla: { productos: [{ id: 'p-x', nombre: 'X' }] } });
  assert.equal(r2.vacio, false);
  assert.equal(r2.estado.productos.length, 2);
});

test('rechaza claves incorrectas o cortas', () => {
  const s = crearEntorno();
  s.post({ a: 'setup', k: K });
  assert.equal(s.post({ a: 'setup', k: 'otra-clave-larga-12345' }).error, 'clave');
  assert.equal(s.post({ a: 'sync', k: 'otra-clave-larga-12345', ops: [] }).error, 'clave');
  assert.equal(s.post({ a: 'sync', k: 'corta', ops: [] }).error, 'clave');
  assert.equal(s.post({ a: 'sync', k: K, ops: [] }).ok, true);
});

test('sync sin setup previo es rechazado', () => {
  const s = crearEntorno();
  assert.equal(s.post({ a: 'sync', k: K, ops: [] }).error, 'clave');
});

test('put, update y del; las fechas quedan como texto', () => {
  const s = crearEntorno();
  s.post({ a: 'setup', k: K, semilla });
  const compra = { id: 'k1', fecha: '2026-11-27', producto_id: 'p-arroz', producto: 'Arroz', categoria: 'Abarrotes',
    cantidad: 2, unidad: 'kg', precio: 9.5, tienda: 'Mercado', comprado_por: 'Luis', actualizado: 5 };
  let r = s.post({ a: 'sync', k: K, ops: [{ t: 'compras', o: 'put', r: compra }] });
  const { registrado, ...sinSello } = r.estado.compras[0];
  assert.deepEqual(sinSello, compra);
  assert.match(registrado, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);

  r = s.post({ a: 'sync', k: K, ops: [{ t: 'compras', o: 'put', r: { ...compra, precio: 10 } }] });
  assert.equal(r.estado.compras.length, 1);
  assert.equal(r.estado.compras[0].precio, 10);
  assert.equal(r.estado.compras[0].fecha, '2026-11-27');

  r = s.post({ a: 'sync', k: K, ops: [{ t: 'compras', o: 'del', id: 'k1' }] });
  assert.equal(r.estado.compras.length, 0);
});

test('precio vacío se guarda como null y la fecha inválida se reemplaza', () => {
  const s = crearEntorno();
  s.post({ a: 'setup', k: K });
  const r = s.post({ a: 'sync', k: K, ops: [{ t: 'compras', o: 'put', r: { id: 'k2', fecha: 'ayer', precio: null, cantidad: 1 } }] });
  assert.equal(r.estado.compras[0].precio, null);
  assert.match(r.estado.compras[0].fecha, /^\d{4}-\d{2}-\d{2}$/);
});

test('un texto que empieza con = no se vuelve fórmula', () => {
  const s = crearEntorno();
  s.post({ a: 'setup', k: K });
  const r = s.post({ a: 'sync', k: K, ops: [{ t: 'productos', o: 'put', r: { id: 'p1', nombre: '=IMPORTXML("x")' } }] });
  assert.equal(r.estado.productos[0].nombre, '=IMPORTXML("x")');
});

test('ops inválidas se cuentan y no bloquean a las válidas', () => {
  const s = crearEntorno();
  s.post({ a: 'setup', k: K });
  const r = s.post({ a: 'sync', k: K, ops: [
    { t: 'hackeo', o: 'put', r: { id: 'x' } },
    { t: 'lista', o: 'put', r: {} },
    null,
    { t: 'lista', o: 'put', r: { id: 'l1', producto_id: 'p-arroz', cantidad: 1 } }
  ] });
  assert.equal(r.rechazados, 3);
  assert.equal(r.estado.lista.length, 1);
});

test('lote con alta y baja del mismo id, y borrar todas las filas', () => {
  const s = crearEntorno();
  s.post({ a: 'setup', k: K });
  let r = s.post({ a: 'sync', k: K, ops: [
    { t: 'lista', o: 'put', r: { id: 'a' } },
    { t: 'lista', o: 'put', r: { id: 'b' } },
    { t: 'lista', o: 'del', id: 'a' }
  ] });
  assert.deepEqual(r.estado.lista.map((x) => x.id), ['b']);
  // hoja casi sin filas libres
  s.libro.getSheetByName('Lista').maxRows = 2;
  r = s.post({ a: 'sync', k: K, ops: [{ t: 'lista', o: 'del', id: 'b' }] });
  assert.deepEqual(r.estado.lista, []);
});

test('crece la hoja cuando faltan filas', () => {
  const s = crearEntorno();
  s.post({ a: 'setup', k: K });
  s.libro.getSheetByName('Compras').maxRows = 3;
  const ops = Array.from({ length: 20 }, (_, i) => ({ t: 'compras', o: 'put', r: { id: 'c' + i, fecha: '2026-11-01', precio: i } }));
  const r = s.post({ a: 'sync', k: K, ops });
  assert.equal(r.estado.compras.length, 20);
});

test('reiniciarClave permite registrar una clave nueva', () => {
  const s = crearEntorno();
  s.post({ a: 'setup', k: K });
  s.ctx.reiniciarClave();
  const nueva = 'clave-nueva-0123456789';
  assert.equal(s.post({ a: 'setup', k: nueva }).ok, true);
  assert.equal(s.post({ a: 'sync', k: K, ops: [] }).error, 'clave');
});

test('recordatorio por correo: frecuencia elegida y automática', () => {
  const s = crearEntorno();
  s.post({ a: 'setup', k: K, semilla });
  const hoy = new Date().toISOString().slice(0, 10);
  const hace = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  const compras = [
    // Arroz: cada ~10 días, última hace 12 → toca
    ...[32, 22, 12].map((d, i) => ({ id: 'a' + i, fecha: hace(d), producto_id: 'p-arroz', cantidad: 1, precio: 5 })),
    // 001: frecuencia 7, última hace 3 → no toca
    { id: 'b0', fecha: hace(3), producto_id: 'p-codigo', cantidad: 1, precio: 1 }
  ];
  s.post({ a: 'sync', k: K, ops: compras.map((r) => ({ t: 'compras', o: 'put', r })) });
  assert.throws(() => s.ctx.enviarRecordatorio(), /CORREOS_RECORDATORIO/);
  s.ctx.CORREOS_RECORDATORIO = 'a@b.com';
  assert.equal(s.ctx.enviarRecordatorio(), 'Enviado');
  assert.equal(s.correos.length, 1);
  assert.match(s.correos[0].body, /Arroz \(lo compraste hace 12 días\)/);
  assert.doesNotMatch(s.correos[0].body, /001/);
  assert.ok(hoy);

  s.ctx.activarRecordatorioSemanal();
  s.ctx.activarRecordatorioSemanal();
  assert.equal(s.disparadores.length, 1);
});

test('hoja ya preparada (con datos y sin formato): se adopta tal cual y se formatea una vez', () => {
  const s = crearEntorno();
  // Así queda una hoja creada desde fuera (por ejemplo, con la API de Sheets)
  const usuarios = s.libro.insertSheet('Usuarios');
  usuarios.getRange(1, 1, 3, 6).setValues([
    ['id', 'nombre', 'rol', 'letra', 'orden', 'actualizado'],
    ['u-ana', 'Ana', 'admin', 'grande', 1, 1],
    ['u-rosa', 'Rosa', 'usuario', 'muygrande', 2, 1]
  ]);
  const prods = s.libro.insertSheet('Productos');
  prods.getRange(1, 1, 2, 7).setValues([
    ['id', 'nombre', 'categoria_id', 'unidad', 'frecuencia_dias', 'archivado', 'actualizado'],
    ['p-1', 'Arroz', 'c-abarrotes', 'kg', '', 0, 1]
  ]);
  const r = s.post({ a: 'setup', k: K, semilla: { productos: [{ id: 'p-x', nombre: 'No debe entrar' }] } });
  assert.equal(r.vacio, false);
  assert.deepEqual(r.estado.usuarios.map((u) => [u.nombre, u.rol, u.letra]), [['Ana', 'admin', 'grande'], ['Rosa', 'usuario', 'muygrande']]);
  assert.deepEqual(r.estado.productos.map((p) => p.nombre), ['Arroz']);
  assert.equal(s.props.FORMATO, '3');
  // Después del formato, una fecha escrita por la app queda como texto
  const c = s.post({ a: 'sync', k: K, ops: [{ t: 'compras', o: 'put', r: { id: 'k1', fecha: '2026-11-27', producto_id: 'p-1', precio: 4.5, cantidad: 1 } }] });
  assert.equal(c.estado.compras[0].fecha, '2026-11-27');
  assert.equal(typeof s.libro.getSheetByName('Compras').celdas[1][1], 'string');
});

test('cada compra guarda fecha y hora de registro, y no se puede cambiar', () => {
  const s = crearEntorno();
  s.post({ a: 'setup', k: K });
  // Llega sin hora (por ejemplo, un celular con una versión vieja): la pone el servidor
  let r = s.post({ a: 'sync', k: K, ops: [{ t: 'compras', o: 'put', r: { id: 'k1', fecha: '2026-11-27', precio: 5, cantidad: 1 } }] });
  const sello = r.estado.compras[0].registrado;
  assert.match(sello, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  // La app manda su hora: se respeta en la primera vez
  r = s.post({ a: 'sync', k: K, ops: [{ t: 'compras', o: 'put', r: { id: 'k2', fecha: '2026-11-26', precio: 3, cantidad: 1, registrado: '2026-11-27 15:42:10' } }] });
  assert.equal(r.estado.compras.find((c) => c.id === 'k2').registrado, '2026-11-27 15:42:10');
  // Editar después (precio, fecha u otra hora) no cambia la hora de registro
  r = s.post({ a: 'sync', k: K, ops: [
    { t: 'compras', o: 'put', r: { id: 'k1', fecha: '2026-11-27', precio: 6, cantidad: 1, registrado: '2030-01-01 00:00:00' } },
    { t: 'compras', o: 'put', r: { id: 'k2', fecha: '2026-11-25', precio: 4, cantidad: 1, registrado: '' } }
  ] });
  assert.equal(r.estado.compras.find((c) => c.id === 'k1').registrado, sello);
  assert.equal(r.estado.compras.find((c) => c.id === 'k1').precio, 6);
  assert.equal(r.estado.compras.find((c) => c.id === 'k2').registrado, '2026-11-27 15:42:10');
  // Un valor con formato inválido se reemplaza por la hora del servidor
  r = s.post({ a: 'sync', k: K, ops: [{ t: 'compras', o: 'put', r: { id: 'k3', fecha: '2026-11-27', registrado: 'ayer en la tarde' } }] });
  assert.match(r.estado.compras.find((c) => c.id === 'k3').registrado, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
});

test('una hoja anterior recibe el título de la columna nueva "registrado"', () => {
  const s = crearEntorno();
  const compras = s.libro.insertSheet('Compras');
  compras.getRange(1, 1, 1, 11).setValues([['id', 'fecha', 'producto_id', 'producto', 'categoria', 'cantidad', 'unidad', 'precio', 'tienda', 'comprado_por', 'actualizado']]);
  s.post({ a: 'setup', k: K });
  assert.equal(compras.getRange(1, 12, 1, 1).getValues()[0][0], 'registrado');
  assert.equal(compras.getRange(1, 1, 1, 1).getValues()[0][0], 'id');
});
