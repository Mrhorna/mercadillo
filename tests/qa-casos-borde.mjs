// QA: casos borde que no cubren las otras pruebas. Uso: node tests/qa-casos-borde.mjs
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const PUERTO = 8771;
const BASE = `http://localhost:${PUERTO}/`;
const srv = spawn(process.execPath, [fileURLToPath(new URL('./servidor-local.mjs', import.meta.url)), String(PUERTO)], {
  stdio: ['ignore', 'pipe', 'inherit'],
  env: { ...process.env, HOJA_INICIAL: fileURLToPath(new URL('./hoja-prueba.json', import.meta.url)) }
});
await new Promise((ok) => srv.stdout.once('data', ok));
const b = await chromium.launch();
const resultados = [];
const caso = (nombre, ok, detalle = '') => { const t = `${ok ? 'OK   ' : 'FALLA'} ${nombre}${detalle ? ' — ' + detalle : ''}`; resultados.push(t); console.log(t); };
const celular = async (disp = 'iPhone 13') => (await b.newContext({ ...devices[disp] })).newPage();
const entrar = async (p, quien, url = `${BASE}api`) => {
  await p.goto(BASE);
  await p.fill('#bvUrl', url);
  await p.click('#bvBtnConectar');
  await p.waitForSelector('.bv-usuario');
  await p.click(`.bv-usuario:has-text("${quien}")`);
  await p.waitForSelector('#vista .item');
};
try {
  // 1) Dos celulares agregan el mismo producto a la vez (sin internet) y luego sincronizan
  const a = await celular();
  await entrar(a, 'Luis');
  await a.click('[data-tab="ajustes"]');
  await a.click('[data-act="abrirCompartir"]');
  const enlace = await a.textContent('#enlaceFam');
  await a.click('.hoja-cab [data-act="cerrarHoja"]');
  const r = await celular('Pixel 7');
  await r.goto(enlace);
  await r.click('.bv-usuario:has-text("Rosa")');
  await r.waitForSelector('#vista .item');
  for (const p of [a, r]) { await p.context().setOffline(true); await p.click('[data-tab="productos"]'); }
  await a.click('.prod:has(.fila-t:text-is("Sal")) .mini');
  await r.click('.prod:has(.fila-t:text-is("Sal")) .mini');
  for (const p of [a, r]) { await p.context().setOffline(false); await p.evaluate(() => window.dispatchEvent(new Event('online'))); }
  await a.waitForTimeout(2500);
  for (const p of [a, r]) await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await a.waitForTimeout(2500);
  await a.click('[data-tab="lista"]');
  const sal = await a.locator('#vista .item .fila-t:text-is("Sal")').count();
  caso('Mismo producto agregado a la vez por dos personas aparece una sola vez', sal === 1, `aparece ${sal} vez/veces`);

  // 2) Texto con HTML en la hoja (ícono de categoría y nombre de usuario) no se ejecuta
  const x = await celular();
  await x.addInitScript(() => {
    const e = { usuarios: { u1: { id: 'u1', nombre: '"><img src=x onerror="window.__xss=1">', rol: 'admin', letra: 'normal', orden: 1 } },
      categorias: { c1: { id: 'c1', nombre: 'Prueba', icono: '<img src=x onerror="window.__xss=2">', orden: 1 } },
      productos: { p1: { id: 'p1', nombre: '<b>Arroz</b>', categoria_id: 'c1', unidad: 'kg' } },
      lista: { l1: { id: 'l1', producto_id: 'p1', cantidad: 1 } }, compras: {} };
    localStorage.setItem('cc.estado', JSON.stringify(e));
    localStorage.setItem('cc.yo', JSON.stringify({ usuarioId: 'u1', letra: 'normal' }));
  });
  await x.goto(BASE);
  await x.click('.bv-usuario');
  await x.waitForSelector('#vista .item');
  await x.click('[data-tab="productos"]');
  await x.waitForTimeout(300);
  const xss = await x.evaluate(() => window.__xss || 0);
  caso('Texto con HTML en la hoja no ejecuta código', xss === 0, xss ? `se ejecutó (${xss})` : '');

  // 3) La app abre siempre en Lista (aunque se haya dejado en otra pestaña)
  await x.click('[data-tab="gastos"]', { force: true });
  await x.reload();
  await x.click('.bv-usuario');
  await x.waitForSelector('#vista');
  const tab = await x.$eval('.tab.on', (t) => t.dataset.tab);
  caso('Al abrir, la app empieza en Lista', tab === 'lista', `abrió en ${tab}`);

  // 4) Celular "nuevo" (como la app del ícono en iPhone): pegar el enlace familiar en la pantalla de inicio
  const n = await celular();
  await n.goto(BASE);
  await n.fill('#bvUrl', enlace);
  await n.click('#bvBtnConectar');
  await n.waitForSelector('.bv-usuario', { timeout: 10000 });
  await n.click('.bv-usuario:has-text("Ana")');
  await n.waitForSelector('#vista .item');
  caso('Pegar el enlace de la familia en la pantalla de inicio conecta', true);
  await n.fill('#bvUrl', '').catch(() => {});

  // 5) Comprado hoy: aparece al marcar y se puede abrir para completar el precio
  await n.click('.item:has(.fila-t:text-is("Quinua")) .check');
  await n.waitForSelector('#hojas.abierta .hoja');
  await n.waitForTimeout(450);
  await n.click('[data-act="guardarCompra"]');
  await n.waitForTimeout(600);
  const hecho = await n.locator('.hecho .fila-t:text-is("Quinua")').count();
  const sinPrecio = await n.locator('.hecho:has-text("Quinua") .sin-precio').count();
  caso('"Comprado hoy" muestra lo comprado (y si falta el precio)', hecho === 1 && sinPrecio === 1);
  await n.click('.hecho:has-text("Quinua")');
  await n.waitForSelector('#hojas.abierta #fPrecio');
  await n.waitForTimeout(450);
  await n.fill('#fPrecio', '12');
  await n.click('[data-act="guardarCompra"]');
  await n.waitForTimeout(600);
  caso('Desde "Comprado hoy" se completa el precio', (await n.textContent('.hecho:has-text("Quinua") .precio')).includes('12.00'));

  // 6) Cantidad sin indicar: agregar una nota no inventa "1 kg"
  await n.click('[data-tab="productos"]');
  await n.click('.prod:has(.fila-t:text-is("Azúcar")) .mini');
  await n.click('[data-tab="lista"]');
  await n.click('.item:has(.fila-t:text-is("Azúcar")) .fila-main');
  await n.waitForSelector('#hojas.abierta #fNota');
  await n.waitForTimeout(450);
  await n.fill('#fNota', 'Rubia');
  await n.click('[data-act="guardarItem"]');
  await n.waitForTimeout(500);
  const detAzucar = await n.textContent('.item:has(.fila-t:text-is("Azúcar")) .fila-s');
  caso('Agregar una nota no inventa la cantidad', detAzucar.trim() === 'Rubia', detAzucar.trim());

  // 7) Fracciones como en papel: 1.5 kg se lee "1½ kg"
  await n.click('.item:has(.fila-t:text-is("Azúcar")) .fila-main');
  await n.waitForSelector('#hojas.abierta #fCant');
  await n.waitForTimeout(450);
  await n.fill('#fCant', '1,5');
  await n.click('[data-act="guardarItem"]');
  await n.waitForTimeout(500);
  const det2 = await n.textContent('.item:has(.fila-t:text-is("Azúcar")) .fila-s');
  caso('1,5 kg se muestra como "1½ kg"', det2.includes('1½ kg'), det2.trim());

  // 8) Deslizar hacia abajo cierra la hoja
  await n.click('[data-act="abrirAgregar"]');
  await n.waitForSelector('#hojas.abierta .hoja');
  await n.waitForTimeout(450);
  await n.evaluate(() => {
    const el = document.querySelector('#hojas .agarre');
    const r = el.getBoundingClientRect();
    const t = (y) => new Touch({ identifier: 1, target: el, clientX: r.x + 5, clientY: y });
    el.dispatchEvent(new TouchEvent('touchstart', { touches: [t(r.y)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchmove', { touches: [t(r.y + 200)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchend', { touches: [], bubbles: true }));
  });
  await n.waitForTimeout(500);
  caso('Deslizar hacia abajo cierra la ventana', (await n.locator('#hojas.activa').count()) === 0);

  // 9) Tocar el estado ("Al día") actualiza en el sitio
  await n.click('.pill-sync');
  await n.waitForSelector('#aviso.ver', { timeout: 8000 });
  const txtAviso = await n.textContent('#aviso');
  caso('Tocar "Al día" actualiza sin salir de la lista', txtAviso.includes('Actualizado') && (await n.$eval('.tab.on', (t) => t.dataset.tab)) === 'lista', txtAviso);

  // 10) Categorización automática: sugerencia del diccionario crea la categoría que falta (Bebé)
  await n.click('[data-act="abrirAgregar"]');
  await n.waitForSelector('#hojas.abierta #qAgregar');
  await n.waitForTimeout(450);
  await n.fill('#qAgregar', 'pañales');
  await n.waitForSelector('[data-act="agregarSugerencia"][data-nombre="Pañales"]');
  await n.click('[data-act="agregarSugerencia"][data-nombre="Pañales"]');
  await n.waitForTimeout(400);
  // 10b) Una marca de algo que ya existe ofrece el producto existente ("ace" → Detergente)
  await n.fill('#qAgregar', 'clorox');
  await n.waitForTimeout(200);
  const primero = await n.textContent('#resAgregar .fila-t');
  await n.fill('#qAgregar', 'ace');
  await n.waitForTimeout(200);
  const conAce = await n.$$eval('#resAgregar .fila-t', (xs) => xs.slice(0, 2).map((x) => x.textContent.trim()));
  caso('Una marca ofrece el producto que ya existe (Clorox → Lejía; "ace" → Aceite y luego Detergente)',
    primero.trim() === 'Lejía' && conAce[0] === 'Aceite' && conAce[1] === 'Detergente', `${primero.trim()} · ${conAce.join(', ')}`);
  // 11) Texto libre con marca: "leche gloria tarro azul" se guarda en Abarrotes sin elegir nada
  await n.fill('#qAgregar', 'leche gloria tarro azul');
  await n.waitForSelector('[data-act="crearRapido"]');
  const pista = await n.textContent('[data-act="crearRapido"] .fila-s');
  await n.click('[data-act="crearRapido"]');
  await n.waitForTimeout(400);
  await n.click('.hoja-cab [data-act="cerrarHoja"]');
  await n.waitForTimeout(400);
  const secciones = await n.$$eval('#vista h2.sec', (xs) => xs.map((x) => x.textContent.trim()));
  const enBebe = await n.locator('.grupo:has(.fila-t:text-is("Pañales"))').count();
  caso('Sugerencia del diccionario crea la categoría que faltaba (Bebé)', secciones.some((t) => t.includes('Bebé')) && enBebe === 1, secciones.join(' | '));
  const enAbarrotes = await n.evaluate(() => {
    const e = JSON.parse(localStorage.getItem('cc.estado'));
    const p = Object.values(e.productos).find((x) => x.nombre === 'Leche gloria tarro azul');
    return p && p.categoria_id;
  });
  caso('Texto libre con marca se categoriza solo', enAbarrotes === 'c-abarrotes' && pista.includes('Abarrotes'), `${enAbarrotes} · ${pista}`);
  // 12) Formulario: la categoría se elige sola al escribir el nombre
  await n.click('[data-tab="productos"]');
  await n.click('#navDer [data-act="nuevoProducto"]');
  await n.waitForSelector('#hojas.abierta #fNombre');
  await n.waitForTimeout(450);
  await n.fill('#fNombre', 'Arena para gato');
  const elegida = await n.textContent('#chipsCat .on');
  const unidad = await n.textContent('#chipsUni .on');
  caso('En el formulario, la categoría y la unidad se eligen solas', elegida.includes('Mascotas') && unidad === 'bolsa', `${elegida.trim()} / ${unidad}`);
  await n.click('.hoja-cab [data-act="cerrarHoja"]');

  // 13) Cada compra guarda fecha y hora de registro; editarla no la cambia
  await n.click('[data-tab="lista"]');
  await n.click('.item:has(.fila-t:text-is("Azúcar")) .check');
  await n.waitForSelector('#hojas.abierta #fPrecio');
  await n.waitForTimeout(450);
  await n.fill('#fPrecio', '4.20');
  await n.click('[data-act="guardarCompra"]');
  await n.waitForTimeout(500);
  const compra = await n.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cc.estado')).compras).find((c) => c.producto === 'Azúcar'));
  const hoy = await n.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  const subHecho = await n.textContent('.hecho:has-text("Azúcar") .fila-s');
  caso('La compra guarda fecha y hora de registro y se muestra la hora', new RegExp(`^${hoy} \\d{2}:\\d{2}:\\d{2}$`).test(compra.registrado) && /(a|p)\. m\./.test(subHecho), `${compra.registrado} · ${subHecho.trim()}`);
  await n.waitForTimeout(1100);
  await n.click('.hecho:has-text("Azúcar")');
  await n.waitForSelector('#hojas.abierta #fPrecio');
  await n.waitForTimeout(450);
  const anotada = await n.textContent('#hojas .pista.centro');
  await n.click('#segFecha [data-v="ayer"]');
  await n.fill('#fPrecio', '4.50');
  await n.click('[data-act="guardarCompra"]');
  await n.waitForTimeout(500);
  const editada = await n.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cc.estado')).compras).find((c) => c.producto === 'Azúcar'));
  caso('Editar la compra (precio y fecha) no cambia su fecha y hora de registro', editada.registrado === compra.registrado && editada.precio === 4.5 && editada.fecha !== hoy, `${editada.fecha} · ${editada.registrado} · ${anotada.trim()}`);
  await n.waitForTimeout(1500);

  // 14) Cada vez que se abre la app pregunta "¿Quién eres?" y registra el ingreso
  const antes = await n.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('cc.estado')).ingresos).length);
  await n.reload();
  await n.waitForSelector('.bv-usuario');
  await n.click('.bv-usuario:has-text("Rosa")');
  await n.waitForSelector('#vista .item');
  const ingresos = await n.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cc.estado')).ingresos));
  const ultimo = ingresos.sort((a, b) => b.registrado.localeCompare(a.registrado))[0];
  caso('Al abrir de nuevo pregunta "¿Quién eres?" y registra el ingreso', ingresos.length === antes + 1 && ultimo.nombre === 'Rosa' && ultimo.dispositivo === 'iPhone', `${ultimo.nombre} · ${ultimo.registrado} · ${ultimo.dispositivo}`);

  // 15) El administrador ve los ingresos recientes (incluye los de otros celulares, vía la hoja)
  await a.reload();
  await a.click('.bv-usuario:has-text("Luis")');
  await a.waitForSelector('#vista .item');
  await a.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await a.waitForTimeout(2500);
  await a.click('[data-tab="ajustes"]');
  await a.click('[data-act="abrirIngresos"]');
  await a.waitForSelector('#hojas.abierta .hoja');
  const nombresIngreso = await a.$$eval('#hojas .fila-t', (xs) => [...new Set(xs.map((x) => x.textContent))]);
  caso('El administrador ve quién entró (de todos los celulares)', ['Luis', 'Rosa', 'Ana'].every((x) => nombresIngreso.includes(x)), nombresIngreso.join(', '));

  // 16) Después de 30 minutos en segundo plano vuelve a preguntar
  const c30 = await (await b.newContext({ ...devices['iPhone 13'] })).newPage();
  await c30.clock.install();
  await c30.addInitScript(() => {
    const e = { usuarios: { u1: { id: 'u1', nombre: 'Luis', rol: 'admin', letra: 'normal', orden: 1 } }, categorias: {}, productos: {}, lista: {}, compras: {}, ingresos: {} };
    localStorage.setItem('cc.estado', JSON.stringify(e));
  });
  await c30.goto(BASE);
  await c30.click('.bv-usuario');
  const vis = (estado) => c30.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, estado);
  await vis('hidden'); await c30.clock.fastForward('10:00'); await vis('visible');
  const a10 = await c30.locator('#bienvenida:not([hidden]) .bv-usuario').count();
  await vis('hidden'); await c30.clock.fastForward('31:00'); await vis('visible');
  const a31 = await c30.locator('#bienvenida:not([hidden]) .bv-usuario').count();
  caso('Tras 30 minutos sin usarla vuelve a preguntar (a los 10 no)', a10 === 0 && a31 > 0, `10 min: ${a10 ? 'pregunta' : 'no'}, 31 min: ${a31 ? 'pregunta' : 'no'}`);
} finally {
  await b.close();
  srv.kill();
}
process.exitCode = resultados.some((t) => t.startsWith('FALLA')) ? 1 : 0;
