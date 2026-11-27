// QA visual: cada pantalla en varios equipos, temas y tamaños de letra. Mide desbordes y toques chicos.
// Uso: node tests/qa-visual.mjs <carpeta-capturas>
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { demo } from './demo.mjs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const PUERTO = 8773;
const srv = spawn(process.execPath, [fileURLToPath(new URL('./servidor-local.mjs', import.meta.url)), String(PUERTO)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => srv.stdout.once('data', ok));
const b = await chromium.launch();
const estado = demo('2026-11-27');
const EQUIPOS = [
  ['se-muygrande', { ...devices['iPhone SE'] }, 'muygrande', 'light'],
  ['iphone13-grande', { ...devices['iPhone 13'] }, 'grande', 'light'],
  ['pixel7-normal-oscuro', { ...devices['Pixel 7'] }, 'normal', 'dark'],
  ['escritorio-normal', { viewport: { width: 1280, height: 820 } }, 'normal', 'light']
];
const problemas = [];
async function revisar(p, nombre) {
  const r = await p.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const fuera = [];
    for (const el of document.querySelectorAll('#app *, #hojas *, .tabbar *')) {
      const b = el.getBoundingClientRect();
      if (b.width && (b.right > W + 1 || b.left < -1) && getComputedStyle(el).position !== 'fixed') fuera.push(el.className || el.tagName);
    }
    const chicos = [];
    for (const el of document.querySelectorAll('button, a, input')) {
      const b = el.getBoundingClientRect();
      if (b.width && b.height && el.offsetParent !== null && (b.height < 40 || b.width < 40) && !el.classList.contains('link-chico') && !el.classList.contains('pill-sync'))
        chicos.push(`${el.className || el.tagName}:${Math.round(b.width)}x${Math.round(b.height)}`);
    }
    return { scroll: document.documentElement.scrollWidth - W, fuera: [...new Set(fuera)].slice(0, 5), chicos: [...new Set(chicos)].slice(0, 6) };
  });
  if (r.scroll > 0 || r.fuera.length) problemas.push(`${nombre}: desborde ${r.scroll}px ${r.fuera.join(', ')}`);
  if (r.chicos.length) problemas.push(`${nombre}: toques chicos ${r.chicos.join(', ')}`);
}
try {
  for (const [id, disp, letra, tema] of EQUIPOS) {
    const ctx = await b.newContext({ ...disp, colorScheme: tema });
    const p = await ctx.newPage();
    const errores = [];
    p.on('pageerror', (e) => errores.push(e.message));
    await p.addInitScript(([e, l]) => {
      localStorage.setItem('cc.estado', JSON.stringify(e));
      localStorage.setItem('cc.yo', JSON.stringify({ usuarioId: 'u-rosa', nombre: 'Rosa', letra: l, letras: { 'u-rosa': l } }));
    }, [estado, letra]);
    await p.clock.setFixedTime(new Date('2026-11-27T15:00:00-05:00'));
    await p.goto(`http://localhost:${PUERTO}/`);
    await p.click('.bv-usuario:has-text("Rosa")');
    await p.waitForSelector('#vista .item');
    await p.waitForTimeout(3300);
    const foto = async (n) => { await p.waitForTimeout(350); await revisar(p, `${id}/${n}`); await p.screenshot({ path: `${OUT}/${id}-${n}.png` }); };
    await foto('1-lista');
    await p.click('.item .check');
    await p.waitForSelector('#hojas.abierta .hoja'); await foto('2-comprado');
    await p.click('.hoja-cab [data-act="cerrarHoja"]'); await p.waitForTimeout(400);
    await p.click('[data-act="abrirAgregar"]'); await p.waitForSelector('#hojas.abierta .hoja'); await foto('3-agregar');
    await p.click('.hoja-cab [data-act="cerrarHoja"]'); await p.waitForTimeout(400);
    await p.click('[data-tab="productos"]'); await foto('4-productos');
    await p.click('.prod .fila-main'); await p.waitForSelector('#hojas.abierta .hoja'); await foto('5-detalle');
    await p.click('.hoja-cab [data-act="cerrarHoja"]'); await p.waitForTimeout(400);
    await p.click('[data-tab="gastos"]'); await foto('6-gastos');
    await p.evaluate(() => window.scrollTo(0, document.querySelector('.cats')?.getBoundingClientRect().top + scrollY - 80)); await foto('7-gastos-categorias');
    await p.click('[data-tab="ajustes"]'); await foto('8-ajustes');
    await p.click('.btn-usuario'); await p.waitForSelector('.bv-usuario'); await foto('9-quien');
    if (errores.length) problemas.push(`${id}: errores ${errores.join(' | ')}`);
    await ctx.close();
  }
} finally {
  await b.close();
  srv.kill();
}
console.log(problemas.length ? problemas.join('\n') : 'Sin desbordes ni toques chicos');
