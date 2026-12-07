/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — service worker: guarda só os arquivos do aplicativo (nunca os dados financeiros) para abrir rápido e funcionar sem internet.
   Os dados ficam numa cópia no próprio aparelho (feita pelo app) e vão para o banco quando a internet volta. */
const VERSAO = 'prumo-2.2.2';
const V = '?v=2.2.2';
const BIBLIOTECA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
const ARQUIVOS = ['./', 'index.html', 'css/app.css' + V, 'js/config.js' + V, 'js/idioma.js' + V, 'js/valida.js' + V, 'js/ui.js' + V, 'js/listas.js' + V, 'js/vendor/qrcode.js' + V, 'js/pix.js' + V, 'js/dados.js' + V,
  'js/app.js' + V, 'js/telas.js' + V, 'js/inicio.js' + V, 'fontes/inter.woff2', 'fontes/manrope.woff2', 'img/logo.svg', 'img/icone-192.png', 'manifest.webmanifest'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(async c => {
  await c.addAll(ARQUIVOS);
  try { await c.add(new Request(BIBLIOTECA, { mode: 'cors', credentials: 'omit' })); } catch { }   // a biblioteca do banco, para abrir sem internet
}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // biblioteca do banco (versão fixa, nunca muda): primeiro a cópia guardada
  if (u.href === BIBLIOTECA) {
    e.respondWith(caches.match(BIBLIOTECA).then(r => r || fetch(e.request).then(x => { if (x.ok) { const cp = x.clone(); caches.open(VERSAO).then(c => c.put(BIBLIOTECA, cp)); } return x; })));
    return;
  }
  if (u.origin !== location.origin) return;   // banco de dados e consultas: sempre direto da rede
  if (u.pathname.endsWith('/versao.json')) return;   // aviso de versão nova: sempre direto da rede, sem guardar
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(r => r || caches.match('index.html'))));
});
