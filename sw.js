// Permite abrir la app sin internet. Primero intenta la red (para recibir mejoras al instante)
// y, si no hay conexión, usa la copia guardada. No toca las llamadas a Google.
const CACHE = 'mercadito-v6';
const ARCHIVOS = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/main.js', './js/bienvenida.js', './js/ui.js', './js/vistas.js', './js/hojas.js', './js/store.js', './js/analytics.js',
  './js/util.js', './js/seed.js', './js/diccionario.js', './icons/icon-192.png', './icons/apple-touch-icon.png', './icons/icon.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then((r) => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
