/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — service worker: guarda só os arquivos do aplicativo (nunca os dados financeiros) para abrir rápido e funcionar sem internet.
   Os dados ficam numa cópia no próprio aparelho (feita pelo app) e vão para o banco quando a internet volta. */
const VERSAO = 'prumo-2.3.0';
const V = '?v=2.3.0';
const BIBLIOTECA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
const ARQUIVOS = ['./', 'index.html', 'css/app.css' + V, 'js/config.js' + V, 'js/idioma.js' + V, 'js/termos-idioma.js' + V, 'js/valida.js' + V, 'js/ui.js' + V, 'js/listas.js' + V, 'js/vendor/qrcode.js' + V, 'js/pix.js' + V, 'js/dados.js' + V,
  'js/app.js' + V, 'js/telas.js' + V, 'js/extras.js' + V, 'js/inicio.js' + V, 'fontes/inter.woff2', 'fontes/manrope.woff2', 'img/logo.svg', 'img/icone-192.png', 'manifest.webmanifest'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSAO).then(async c => {
  await c.addAll(ARQUIVOS);
  try { await c.add(new Request(BIBLIOTECA, { mode: 'cors', credentials: 'omit' })); } catch { }   // a biblioteca do banco, para abrir sem internet
}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO && k !== 'prumo-lembretes').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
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

// Lembretes de contas com o aplicativo fechado (celular com o Prumo instalado).
// O aplicativo deixa a lista de vencimentos guardada; aqui só lemos e avisamos (nenhum dado vai para fora do aparelho).
async function lembrar() {
  const c = await caches.open('prumo-lembretes');
  const r = await c.match('lembretes.json'); if (!r) return;
  const { ativo, dias, itens } = await r.json(); if (!ativo || !itens?.length) return;
  const d = new Date(), iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const hoje = iso(d), lim = iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + (dias || 0)));
  const feitoR = await c.match('avisados.json'); let feito = feitoR ? await feitoR.json() : {};
  if (feito.dia !== hoje) feito = { dia: hoje, ids: [] };
  const novos = itens.filter(i => i.data <= lim && !feito.ids.includes(i.id)); if (!novos.length) return;
  const reais = v => 'R$ ' + Number(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const titulo = novos.length === 1 ? (novos[0].tipo === 'receita' ? '💰 Conta a receber' : '🔔 Conta a pagar') : `🔔 ${novos.length} contas pedem atenção`;
  const corpo = novos.length === 1 ? `${novos[0].descricao} — ${reais(novos[0].valor)}` : novos.slice(0, 4).map(i => `${i.descricao} — ${reais(i.valor)}`).join('\n');
  await self.registration.showNotification(titulo, { body: corpo, tag: 'prumo-resumo', icon: 'img/icone-192.png', badge: 'img/icone-192.png', data: { url: './#/pagar' } });
  feito.ids.push(...novos.map(i => i.id));
  await c.put('avisados.json', new Response(JSON.stringify(feito)));
}
self.addEventListener('periodicsync', e => { if (e.tag === 'prumo-lembretes') e.waitUntil(lembrar().catch(() => { })); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const alvo = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ls => {
    const aberto = ls.find(w => w.url.startsWith(self.registration.scope));
    if (aberto) { aberto.focus(); return aberto.navigate ? aberto.navigate(alvo).catch(() => { }) : null; }
    return self.clients.openWindow(alvo);
  }));
});
