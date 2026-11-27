// Flujos secundarios en modo local: categorías, productos, registrar desde Gastos, frecuencia y CSV.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const PUERTO = 8767;
const srv = spawn(process.execPath, [fileURLToPath(new URL('./servidor-local.mjs', import.meta.url)), String(PUERTO)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => srv.stdout.once('data', ok));
const b = await chromium.launch();
const errores = [];
try {
  const ctx = await b.newContext({ ...devices['Pixel 7'], acceptDownloads: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  const hoja = () => p.waitForSelector('#hojas.abierta .hoja').then(() => p.waitForTimeout(420));
  await p.goto(`http://localhost:${PUERTO}/`);
  await p.click('[data-act="bvSoloAqui"]');
  await p.fill('#bvNombre', 'Ana');
  await p.click('[data-act="bvCrearPrimero"]');

  // Categoría nueva
  await p.click('[data-tab="productos"]');
  await p.click('text=Editar categorías');
  await hoja();
  await p.click('.hoja-cab [data-act="nuevaCategoria"]');
  await p.fill('#fCatNombre', 'Mascotas');
  await p.click('#chipsIco [data-v="🐶"]');
  await p.click('.hoja-cuerpo [data-act="guardarCategoria"]');
  await p.waitForSelector('.hoja .fila-t:text-is("Mascotas")');
  await p.click('.hoja-cab [data-act="cerrarHoja"]');
  await p.waitForTimeout(400);

  // Producto nuevo en esa categoría, luego editar
  await p.click('#navDer [data-act="nuevoProducto"]');
  await hoja();
  await p.fill('#fNombre', 'Comida de perro');
  await p.click('#chipsCat .chip:has-text("Mascotas")');
  await p.click('#chipsUni [data-v="bolsa"]');
  await p.click('.hoja-cuerpo [data-act="guardarProducto"]');
  await p.waitForTimeout(400);
  assert.ok(await p.locator('h2.sec:has-text("Mascotas")').count(), 'aparece la categoría con su producto');
  // Duplicado: no se crea dos veces
  await p.click('#navDer [data-act="nuevoProducto"]');
  await hoja();
  await p.fill('#fNombre', 'comida de PERRO');
  await p.click('.hoja-cuerpo [data-act="guardarProducto"]');
  await p.waitForTimeout(400);
  assert.equal(await p.locator('.prod .fila-t:text-is("Comida de perro")').count(), 1);

  // Buscar
  await p.fill('#qProd', 'perr');
  await p.waitForTimeout(100);
  assert.equal(await p.locator('#listaProd .prod').count(), 1);
  await p.fill('#qProd', '');

  // Registrar compra desde Gastos
  await p.click('[data-tab="gastos"]');
  await p.click('#navDer [data-act="registrarCompra"]');
  await hoja();
  await p.fill('#qAgregar', 'perro');
  await p.click('[data-act="elegirParaCompra"]');
  await hoja();
  await p.fill('#fPrecio', '89.9');
  await p.click('#segFecha [data-v="ayer"]');
  await p.click('[data-act="guardarCompra"]');
  await p.waitForTimeout(500);
  assert.equal((await p.textContent('.cifra')).replace(/\s/g, ' '), 'S/ 89.90');

  // Editar la compra y quitarle el precio
  await p.click('[data-act="editarCompraGastos"]');
  await hoja();
  await p.fill('#fPrecio', '');
  await p.click('[data-act="guardarCompra"]');
  await p.waitForTimeout(500);
  assert.ok(await p.locator('text=1 sin precio (no suman)').count());

  // Frecuencia del producto
  await p.click('[data-tab="productos"]');
  await p.click('.prod:has(.fila-t:text-is("Comida de perro")) .fila-main');
  await hoja();
  await p.click('#chipsFrec [data-v="30"]');
  await p.waitForTimeout(300);
  assert.ok(await p.locator('text=Te lo recordamos cada mes').count());
  await p.click('.hoja-cab [data-act="cerrarHoja"]');
  await p.waitForTimeout(400);

  // Eliminar producto con compras: se archiva y la compra sigue en Gastos
  await p.click('.prod:has(.fila-t:text-is("Comida de perro")) .fila-main');
  await hoja();
  await p.click('.hoja-cab [data-act="editarProducto"]');
  await hoja();
  await p.click('[data-act="borrarProducto"]');
  await p.waitForTimeout(400);
  assert.equal(await p.locator('.prod .fila-t:text-is("Comida de perro")').count(), 0);
  await p.click('[data-tab="gastos"]');
  assert.ok(await p.locator('.fila-t:text-is("Comida de perro")').count(), 'la compra conserva el nombre');

  // Eliminar la categoría: sus productos pasan a Otros
  await p.click('[data-tab="ajustes"]');
  await p.click('[data-act="abrirCategorias"]');
  await hoja();
  await p.click('.hoja .fila-btn:has-text("Mascotas")');
  await hoja();
  await p.click('[data-act="borrarCategoria"]');
  await p.waitForTimeout(300);
  assert.equal(await p.locator('.hoja .fila-t:text-is("Mascotas")').count(), 0);
  await p.click('.hoja-cab [data-act="cerrarHoja"]');
  await p.waitForTimeout(400);

  // Botón atrás de Android cierra la hoja sin salir
  await p.click('[data-tab="lista"]');
  await p.click('text=Agregar productos');
  await hoja();
  await p.goBack();
  await p.waitForTimeout(500);
  assert.equal(await p.locator('#hojas.activa').count(), 0, 'atrás cierra la hoja');
  assert.equal(new URL(p.url()).port, String(PUERTO), 'sigue en la app');

  // CSV
  await p.click('[data-tab="ajustes"]');
  const [descarga] = await Promise.all([p.waitForEvent('download'), p.click('[data-act="exportarCsv"]')]);
  const ruta = await descarga.path();
  const csv = (await import('node:fs')).readFileSync(ruta, 'utf8');
  assert.match(csv, /fecha;producto;categoria/);
  assert.match(csv, /Comida de perro/);

  assert.deepEqual(errores, []);
  console.log('Flujos extra: OK');
} finally {
  await b.close();
  srv.kill();
}
