// Servidor de desarrollo: sirve la app y simula Google Apps Script en POST /api.
// Uso: node tests/servidor-local.mjs [puerto]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearEntorno } from './gas-fake.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const puerto = Number(process.argv[2] || 8765);
const gas = crearEntorno();
// HOJA_INICIAL=archivo.json simula una hoja que ya trae datos (usuarios, categorías, lista).
if (process.env.HOJA_INICIAL) {
  const datos = JSON.parse(fs.readFileSync(process.env.HOJA_INICIAL, 'utf8'));
  gas.ctx.prepararHojas_();
  gas.ctx.aplicarOps_(gas.ctx.semillaAOps_(datos));
}
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.gs': 'text/plain; charset=utf-8' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api') {
    if (req.method === 'GET') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(gas.get())); }
    let cuerpo = '';
    req.on('data', (c) => { cuerpo += c; });
    req.on('end', () => {
      const r = gas.ctx.doPost({ postData: { contents: cuerpo } });
      setTimeout(() => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(r.contenido); }, 150);
    });
    return;
  }
  let f = path.join(raiz, decodeURIComponent(url.pathname));
  if (!f.startsWith(raiz)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(res);
}).listen(puerto, () => console.log(`http://localhost:${puerto}/`));
