/* Prumo — service worker: guarda só os arquivos do aplicativo (nunca os dados financeiros) para abrir rápido e funcionar com internet fraca */
const VERSAO = 'prumo-2.0.1';
const ARQUIVOS = ['./', 'index.html', 'css/app.css?v=2.0.1', 'js/config.js?v=2.0.1', 'js/valida.js?v=2.0.1', 'js/ui.js?v=2.0.1', 'js/vendor/qrcode.js?v=2.0.1', 'js/pix.js?v=2.0.1', 'js/dados.js?v=2.0.1',
  'js/app.js?v=2.0.1', 'js/telas.js?v=2.0.1', 'js/inicio.js?v=2.0.1', 'fontes/inter.woff2', 'fontes/manrope.woff2', 'img/logo.svg', 'img/icone-192.png', 'manifest.webmanifest'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // banco de dados e bibliotecas: sempre direto da rede
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
