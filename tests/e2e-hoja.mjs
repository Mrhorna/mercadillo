// La hoja ya viene preparada (usuarios, categorías y lista): el administrador solo pega la URL.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const PUERTO = 8768;
const BASE = `http://localhost:${PUERTO}/`;
const SHOTS = process.argv[2] || null;
const srv = spawn(process.execPath, [fileURLToPath(new URL('./servidor-local.mjs', import.meta.url)), String(PUERTO)], {
  stdio: ['ignore', 'pipe', 'inherit'],
  env: { ...process.env, HOJA_INICIAL: fileURLToPath(new URL('./hoja-prueba.json', import.meta.url)) }
});
await new Promise((ok) => srv.stdout.once('data', ok));
const b = await chromium.launch();
const errores = [];
const celular = async (disp = 'iPhone 13') => {
  const p = await (await b.newContext({ ...devices[disp] })).newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  return p;
};
try {
  const admin = await celular();
  await admin.goto(BASE);
  await admin.fill('#bvUrl', `${BASE}api`);
  await admin.click('#bvBtnConectar');
  await admin.waitForSelector('.bv-usuario');
  assert.deepEqual(await admin.$$eval('.bv-usuario b', (xs) => xs.map((x) => x.textContent)), ['Luis', 'Ana', 'Rosa']);
  await admin.click('.bv-usuario:has-text("Luis")');
  await admin.waitForSelector('#vista .item');
  assert.deepEqual(await admin.$$eval('#vista .item .fila-t', (xs) => xs.map((x) => x.textContent)), ['Arroz', 'Quinua', 'Comida de gato']);
  assert.ok(await admin.locator('h2.sec:has-text("Mascotas")').count());
  assert.ok(await admin.locator('text=2 kg').count(), 'respeta la cantidad de la lista');
  if (SHOTS) await admin.screenshot({ path: `${SHOTS}/h1-lista-preparada.png` });
  await admin.click('[data-tab="ajustes"]');
  await admin.click('[data-act="abrirCompartir"]');
  await admin.waitForSelector('#enlaceFam');
  const enlace = await admin.textContent('#enlaceFam');

  const rosa = await celular('Pixel 7');
  await rosa.goto(enlace);
  await rosa.waitForSelector('.bv-usuario');
  if (SHOTS) await rosa.screenshot({ path: `${SHOTS}/h2-quien-eres.png` });
  await rosa.click('.bv-usuario:has-text("Rosa")');
  assert.equal(await rosa.evaluate(() => document.documentElement.dataset.letra), 'muygrande');
  await rosa.waitForSelector('#vista .item');
  if (SHOTS) await rosa.screenshot({ path: `${SHOTS}/h3-lista-rosa.png` });

  // Cambiar de usuario desde Ajustes
  await rosa.click('[data-tab="ajustes"]');
  await rosa.click('[data-act="cambiarUsuario"]');
  await rosa.click('.bv-usuario:has-text("Ana")');
  assert.equal(await rosa.evaluate(() => document.documentElement.dataset.letra), 'grande');
  assert.ok(await rosa.locator('.yo-fila b:text-is("Ana")').count());

  assert.deepEqual(errores, []);
  console.log('Hoja preparada: OK');
} finally {
  await b.close();
  srv.kill();
}
