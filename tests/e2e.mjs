// Prueba de punta a punta: dos celulares (Luis, administrador, y Rosa) comparten la lista por la hoja simulada.
// Uso: node tests/e2e.mjs [carpeta-capturas]   (levanta su propio servidor local en :8766)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { demo } from './demo.mjs';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const PUERTO = 8766;
const BASE = `http://localhost:${PUERTO}/`;
const servidor = spawn(process.execPath, [fileURLToPath(new URL('./servidor-local.mjs', import.meta.url)), String(PUERTO)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => servidor.stdout.once('data', ok));
const SHOTS = process.argv[2] || null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const errores = [];
async function celular(b, extra = {}) {
  const ctx = await b.newContext({ ...devices['iPhone 13'], ...extra });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('ERR_INTERNET_DISCONNECTED')) errores.push(m.text()); });
  return p;
}
const foto = async (p, nombre, full = false) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${nombre}.png`, fullPage: full }); };
const quien = async (p, nombre) => { await p.waitForSelector('.bv-usuario'); await p.click(`.bv-usuario:has-text("${nombre}")`); await p.waitForTimeout(250); };
const esperarHoja = (p) => p.waitForSelector('#hojas.abierta .hoja', { state: 'visible' }).then(() => p.waitForTimeout(450));

const b = await chromium.launch();
try {
  /* ---- Luis (administrador) empieza en su celular ---- */
  const jose = await celular(b);
  await jose.goto(BASE);
  await foto(jose, '01-inicio');
  await jose.click('[data-act="bvSoloAqui"]');
  await jose.fill('#bvNombre', 'Luis');
  await jose.click('[data-act="bvCrearPrimero"]');

  await jose.click('text=Agregar productos');
  await esperarHoja(jose);
  for (const n of ['Arroz', 'Huevos', 'Leche', 'Pollo', 'Detergente', 'Papel higiénico']) {
    await jose.click(`#resAgregar [data-act="toggleAgregar"]:has(.fila-t:text-is("${n}"))`);
  }
  await foto(jose, '03-agregar');
  // Crear un producto nuevo desde la búsqueda (sugerencia del diccionario)
  // Quinua no está en el catálogo, pero sí en el diccionario: un toque y queda en Abarrotes
  await jose.fill('#qAgregar', 'Quinua');
  await jose.click('[data-act="agregarSugerencia"][data-nombre="Quinua"]');
  await esperarHoja(jose);
  await jose.click('.hoja-cab [data-act="cerrarHoja"]');
  await jose.waitForTimeout(400);
  assert.equal(await jose.locator('#vista .item').count(), 7, 'Luis tiene 7 productos en la lista');
  await foto(jose, '04-lista');

  /* ---- Luis crea a Ana y a Rosa (letra muy grande) ---- */
  await jose.click('[data-tab="ajustes"]');
  for (const [nombre, letra] of [['Ana', 'grande'], ['Rosa', 'muygrande']]) {
    await jose.click('[data-act="abrirUsuarios"]');
    await esperarHoja(jose);
    await jose.click('.hoja-cab [data-act="nuevoUsuario"]');
    await jose.fill('#fUsuNombre', nombre);
    await jose.click(`#segUsuLetra [data-v="${letra}"]`);
    await jose.click('.hoja-cuerpo [data-act="guardarUsuario"]');
    await jose.waitForSelector(`.hoja .fila-t:text-is("${nombre}")`);
    await jose.click('.hoja-cab [data-act="cerrarHoja"]');
    await jose.waitForTimeout(400);
  }

  /* ---- Luis conecta con la hoja ---- */
  await jose.click('text=Conectar con Google Sheets');
  await esperarHoja(jose);
  await jose.fill('#fUrl', `${BASE}api`);
  await jose.click('#btnConectar');
  await jose.waitForSelector('#enlaceFam');
  const enlace = await jose.textContent('#enlaceFam');
  assert.match(enlace, /#unir=/);
  await foto(jose, '05-invitar');
  await jose.click('.hoja-cab [data-act="cerrarHoja"]');

  /* ---- Rosa abre el enlace y elige su nombre ---- */
  const mama = await celular(b);
  await mama.goto(enlace);
  await mama.waitForSelector('.bv-usuario');
  assert.deepEqual(await mama.$$eval('.bv-usuario b', (xs) => xs.map((x) => x.textContent)), ['Luis', 'Ana', 'Rosa']);
  await foto(mama, '06-quien-eres');
  await mama.click('.bv-usuario:has-text("Rosa")');
  assert.equal(await mama.evaluate(() => document.documentElement.dataset.letra), 'muygrande', 'Rosa entra con letra muy grande');
  await mama.waitForFunction(() => document.querySelectorAll('#vista .item').length === 7, null, { timeout: 8000 });
  assert.ok(await mama.locator('.pill-sync.ok').count(), 'Rosa queda conectada');
  assert.equal(await mama.evaluate(() => location.hash), '', 'el enlace se limpia de la barra');
  // Rosa no es administradora
  await mama.click('[data-tab="ajustes"]');
  assert.equal(await mama.locator('text=Invitar a la familia').count(), 0);
  assert.equal(await mama.locator('text=Administración').count(), 0);
  await foto(mama, '06b-ajustes-usuaria');
  await mama.click('[data-tab="productos"]');
  assert.equal(await mama.locator('text=Editar categorías').count(), 0);
  await mama.click('[data-tab="lista"]');

  /* ---- Rosa compra el arroz ---- */
  await mama.click('.item:has(.fila-t:text-is("Arroz")) .check');
  await esperarHoja(mama);
  assert.equal(await mama.isVisible('#fFecha'), false, 'con "Hoy" no se muestra el calendario');
  assert.equal(await mama.isVisible('#errPrecio'), false, 'sin mensaje de error al abrir');
  await mama.fill('#fPrecio', 'doce');
  await mama.click('[data-act="guardarCompra"]');
  assert.equal(await mama.isVisible('#errPrecio'), true, 'avisa si el precio no es un número');
  await mama.click('#segFecha [data-v="otra"]');
  assert.equal(await mama.isVisible('#fFecha'), true);
  await mama.click('#segFecha [data-v="hoy"]');
  await mama.fill('#fPrecio', '21,50');
  await mama.click('[data-act="pasoMas"]');
  await mama.click('[data-act="pasoMas"]');
  await mama.click('[data-act="pasoMas"]');
  await mama.click('[data-act="pasoMas"]');
  await mama.click('#chipsTienda [data-v="Mercado"]');
  await foto(mama, '07-comprado-mama');
  await mama.click('[data-act="guardarCompra"]');
  await mama.waitForTimeout(600);
  assert.equal(await mama.locator('#vista .item').count(), 6);
  await foto(mama, '08-lista-mama');

  // Rosa agrega algo y Luis lo ve tras sincronizar
  await mama.click('[data-tab="productos"]');
  await mama.click('.prod:has(.fila-t:text-is("Pan")) .mini');
  await mama.waitForTimeout(1200);

  await jose.click('[data-tab="lista"]');
  await jose.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await jose.waitForFunction(() => [...document.querySelectorAll('#vista .item .fila-t')].some((x) => x.textContent === 'Pan'), null, { timeout: 8000 });
  const nombresJose = await jose.$$eval('#vista .item .fila-t', (xs) => xs.map((x) => x.textContent));
  assert.ok(!nombresJose.includes('Arroz'), 'el arroz comprado por Rosa ya no está en la lista de Luis');
  assert.ok(await jose.locator('text=Lo pidió Rosa').count(), 'se ve quién lo pidió');

  await jose.click('[data-tab="gastos"]');
  await jose.waitForSelector('.cifra');
  assert.equal((await jose.textContent('.cifra')).replace(/\s/g, ' '), 'S/ 21.50');
  assert.ok(await jose.locator('text=5 kg · Mercado · Rosa').count());

  // Deshacer
  await jose.click('[data-tab="lista"]');
  await jose.click('.item:has(.fila-t:text-is("Huevos")) .check');
  await esperarHoja(jose);
  await jose.click('[data-act="guardarCompra"]');
  await jose.waitForSelector('#aviso.ver button');
  await jose.click('#aviso button');
  await jose.waitForTimeout(300);
  assert.ok(await jose.locator('.item .fila-t:text-is("Huevos")').count(), 'deshacer devuelve el producto a la lista');

  /* ---- Sin internet: queda en cola y se envía al volver ---- */
  await mama.context().setOffline(true);
  await mama.click('[data-tab="lista"]');
  await mama.click('.item:has(.fila-t:text-is("Leche")) .check');
  await esperarHoja(mama);
  await mama.fill('#fPrecio', '11');
  await mama.click('[data-act="guardarCompra"]');
  await mama.waitForSelector('.pill-sync.pendiente', { timeout: 8000 });
  await mama.context().setOffline(false);
  await mama.evaluate(() => window.dispatchEvent(new Event('online')));
  await mama.waitForSelector('.pill-sync.ok', { timeout: 10000 });

  console.log('Flujo familiar: OK');

  /* ---- Capturas con datos de ejemplo (modo local) ---- */
  if (SHOTS) {
    const estado = demo('2026-11-27');
    const prep = (letra) => async (p) => {
      await p.addInitScript(([e, l]) => {
        localStorage.setItem('cc.estado', JSON.stringify(e));
        localStorage.setItem('cc.yo', JSON.stringify({ usuarioId: 'u-luis', nombre: 'Luis', letra: l }));
      }, [estado, letra]);
    };
    const d = await celular(b);
    await prep('grande')(d);
    await d.clock?.setFixedTime?.(new Date('2026-11-27T15:00:00-05:00'));
    await d.goto(BASE);
    await quien(d, 'Luis');
    await d.waitForSelector('#vista .item');
    await foto(d, '10-lista-demo');
    await d.click('[data-tab="gastos"]');
    await d.waitForTimeout(300);
    await foto(d, '11-gastos-demo');
    await foto(d, '12-gastos-demo-completo', true);
    await d.click('[data-tab="productos"]');
    await d.waitForTimeout(200);
    await foto(d, '13-productos-demo');
    await d.click('.prod:has(.fila-t:text-is("Arroz")) .fila-main');
    await esperarHoja(d);
    await foto(d, '14-detalle-demo');
    await d.click('.hoja-cab [data-act="cerrarHoja"]');
    await d.waitForTimeout(400);
    await d.click('[data-tab="lista"]');
    await d.click('.item:has(.fila-t:text-is("Arroz")) .check');
    await esperarHoja(d);
    await foto(d, '15-comprado-demo');
    await d.click('.hoja-cab [data-act="cerrarHoja"]');
    await d.click('[data-tab="ajustes"]');
    await d.waitForTimeout(200);
    await foto(d, '16-ajustes', true);

    const oscuro = await celular(b, { colorScheme: 'dark' });
    await prep('normal')(oscuro);
    await oscuro.clock?.setFixedTime?.(new Date('2026-11-27T15:00:00-05:00'));
    await oscuro.goto(BASE);
    await quien(oscuro, 'Luis');
    await oscuro.waitForSelector('#vista .item');
    await foto(oscuro, '17-lista-oscuro');
    await oscuro.click('[data-tab="gastos"]');
    await oscuro.waitForTimeout(300);
    await foto(oscuro, '18-gastos-oscuro');

    const grande = await celular(b, { ...devices['iPhone SE'] });
    await prep('muygrande')(grande);
    await grande.clock?.setFixedTime?.(new Date('2026-11-27T15:00:00-05:00'));
    await grande.goto(BASE);
    await quien(grande, 'Luis');
    await grande.waitForSelector('#vista .item');
    await foto(grande, '19-lista-muygrande-se');
    await grande.click('[data-tab="gastos"]');
    await grande.waitForTimeout(300);
    await foto(grande, '20-gastos-muygrande-se', true);
    const ancho = await grande.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(ancho <= 0, 'sin desplazamiento horizontal en pantalla chica');
  }

  assert.deepEqual(errores, [], 'sin errores en la consola');
  console.log('Todo OK');
} finally {
  await b.close();
  servidor.kill();
}
