// Capturas por sección de la pestaña Gastos con datos de ejemplo.
// Uso: node tests/servidor-local.mjs &  y luego  node tests/capturas-secciones.mjs <carpeta> [dark]
import { createRequire } from 'node:module';
import { demo } from './demo.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const [dir, tema] = process.argv.slice(2);
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices['iPhone 13'], colorScheme: tema === 'dark' ? 'dark' : 'light' });
const p = await ctx.newPage();
await p.addInitScript((e) => {
  localStorage.setItem('cc.estado', JSON.stringify(e));
  localStorage.setItem('cc.yo', JSON.stringify({ usuarioId: 'u-luis', nombre: 'Luis', letra: 'grande' }));
  localStorage.setItem('cc.tab', 'gastos');
}, demo('2026-11-27'));
await p.goto('http://localhost:8765/');
await p.click('.bv-usuario:has-text("Luis")');
await p.waitForSelector('.cifra');
const secciones = ['Últimos 6 meses', 'Por categoría', 'Comparado con', 'Cambios de precio', 'Quién compró'];
let i = 0;
for (const s of secciones) {
  const h = p.locator('h2.sec', { hasText: s }).first();
  if (!(await h.count())) continue;
  await h.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 70));
  await p.waitForTimeout(250);
  await p.screenshot({ path: `${dir}/g${tema || ''}-${++i}.png` });
}
await b.close();
