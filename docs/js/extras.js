/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — recursos de apoio: lembretes de contas, bloqueio do aplicativo, primeiros passos,
   alertas de orçamento, conta da família, PIX automático e registro de erros. */
'use strict';
const Extras = (() => {
  const { $, $$, esc, moeda, moedaTxt, ic, aviso, janela, confirmar, campo, ligarForm, ocupado } = UI;
  const A = App, db = Dados.db;
  const uid = () => db.perfil?.id || 'x';
  const lerLS = (k, padrao = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch { return padrao; } };
  const gravarLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };

  // ====================================================== ERROS DO APLICATIVO
  // Quando algo quebra no aparelho de alguém, o administrador fica sabendo (só a mensagem técnica, nunca valores ou dados financeiros).
  let errosEnviados = 0; const errosVistos = new Set();
  function registrarErro(msg, pilha = '') {
    msg = String(msg || '').trim();
    if (!msg || /^Script error\.?$/i.test(msg) || /ResizeObserver loop|Failed to fetch|NetworkError|Load failed|network/i.test(msg)) return;
    const k = msg + '|' + String(pilha).slice(0, 160);
    if (errosVistos.has(k) || errosEnviados >= 15) return;
    errosVistos.add(k); errosEnviados++;
    Dados.registrarErro({ versao: A.VERSAO, tela: A.estado.tela || location.hash.slice(0, 40), mensagem: msg, pilha: String(pilha || '') });
  }
  addEventListener('error', e => registrarErro(e.message, e.error?.stack || `${e.filename || ''}:${e.lineno || ''}:${e.colno || ''}`));
  addEventListener('unhandledrejection', e => { const r = e.reason; registrarErro(r?.message || r, r?.stack || ''); });

  // ====================================================== LEMBRETES DE CONTAS
  // Avisa no celular/computador as contas que vencem (e as atrasadas). Funciona com o aplicativo aberto
  // e, no celular com o Prumo instalado, também em segundo plano (o navegador acorda o aplicativo de tempos em tempos).
  const prefsLemb = () => ({ ativo: false, dias: 1, ...(db.perfil?.prefs?.lembretes || {}) });
  const podeNotificar = () => 'Notification' in window;
  function aVencer(dias) {
    const lim = UI.somaDias(UI.hoje(), dias);
    return A.pendencias().filter(p => p.data <= lim && p.tipo !== 'transferencia');
  }
  async function mostrarNotificacao(titulo, corpo, tag) {
    const op = { body: corpo, tag, icon: 'img/icone-192.png', badge: 'img/icone-192.png', data: { url: location.pathname + '#/pagar' } };
    try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) return reg.showNotification(titulo, op); } catch { }
    try { new Notification(titulo, op); } catch { }
  }
  async function guardarParaSegundoPlano(lista, cfg) {
    // a lista fica numa área que o service worker consegue ler mesmo com o aplicativo fechado
    try {
      const c = await caches.open('prumo-lembretes');
      await c.put('lembretes.json', new Response(JSON.stringify({ ativo: cfg.ativo, dias: cfg.dias, itens: lista.map(p => ({ id: p.lanc ? p.lanc.id : `f:${p.cartao.id}:${p.fatura.vencimento}`, descricao: p.descricao, valor: p.valor, data: p.data, tipo: p.tipo })) }), { headers: { 'Content-Type': 'application/json' } }));
    } catch { }
  }
  async function pedirSegundoPlano() {
    try {
      const reg = await navigator.serviceWorker?.ready;
      if (!reg?.periodicSync) return;
      const st = await navigator.permissions.query({ name: 'periodic-background-sync' });
      if (st.state === 'granted') await reg.periodicSync.register('prumo-lembretes', { minInterval: 6 * 3600e3 });
    } catch { }
  }
  async function verificarLembretes() {
    if (!db.perfil) return;
    const cfg = prefsLemb();
    const lista = cfg.ativo ? aVencer(cfg.dias) : [];
    guardarParaSegundoPlano(aVencer(Math.max(cfg.dias, 3)), cfg);
    if (!cfg.ativo || !podeNotificar() || Notification.permission !== 'granted' || !lista.length) return;
    const chave = 'prumo_lembrou_' + uid(), h = UI.hoje(), feito = lerLS(chave, {});
    if (feito.dia !== h) { feito.dia = h; feito.ids = []; }
    const id = p => p.lanc ? p.lanc.id : `f:${p.cartao.id}:${p.fatura.vencimento}`;
    const novos = lista.filter(p => !feito.ids.includes(id(p)));
    if (!novos.length) return;
    const atras = novos.filter(p => p.data < h), hoje = novos.filter(p => p.data === h), depois = novos.filter(p => p.data > h);
    const linha = p => `${p.descricao} — ${moedaTxt(p.valor)} (${p.data < h ? 'venceu ' + UI.dataBR(p.data) : p.data === h ? 'hoje' : UI.diaExtenso(p.data).toLowerCase()})`;
    if (novos.length === 1) await mostrarNotificacao(novos[0].tipo === 'receita' ? '💰 Conta a receber' : '🔔 Conta a pagar', linha(novos[0]), 'prumo-' + id(novos[0]));
    else await mostrarNotificacao(`🔔 ${novos.length} contas pedem atenção`, [atras.length ? `${atras.length} atrasada(s)` : '', hoje.length ? `${hoje.length} vencem hoje` : '', depois.length ? `${depois.length} nos próximos dias` : ''].filter(Boolean).join(' · ') + `\nTotal: ${moedaTxt(A.soma(novos))}`, 'prumo-resumo');
    feito.ids.push(...novos.map(id)); gravarLS(chave, feito);
  }
  let tLemb = null;
  function iniciarLembretes() {
    clearInterval(tLemb);
    setTimeout(verificarLembretes, 4000);
    tLemb = setInterval(verificarLembretes, 30 * 60e3);
    if (prefsLemb().ativo) pedirSegundoPlano();
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && db.perfil) verificarLembretes(); });

  async function ligarLembretes(dias) {
    if (!podeNotificar()) { aviso('Este aparelho ou navegador não permite avisos. No iPhone, instale o Prumo na tela inicial (Safari → Compartilhar → Adicionar à Tela de Início).', 'erro'); return false; }
    let p = Notification.permission;
    if (p === 'default') p = await Notification.requestPermission();
    if (p !== 'granted') { aviso('Os avisos estão bloqueados neste aparelho. Libere em: cadeado ao lado do endereço → Notificações → Permitir.', 'erro'); return false; }
    await Dados.salvarPerfil({ prefs: { ...(db.perfil.prefs || {}), lembretes: { ativo: true, dias } } });
    gravarLS('prumo_lembrou_' + uid(), {});
    await pedirSegundoPlano();
    mostrarNotificacao('Prumo', 'Pronto! Você vai receber aqui os avisos das contas a vencer.', 'prumo-teste');
    verificarLembretes();
    return true;
  }

  // Bloco de lembretes na aba Preferências
  function prefsLembretes(box) {
    const cfg = prefsLemb(), perm = podeNotificar() ? Notification.permission : 'indisponivel';
    const el = document.createElement('div'); el.className = 'painel'; el.style.marginTop = '16px';
    el.innerHTML = `<h3>${ic('sino', 18)} Lembretes de contas</h3>
      <p class="peq sub" style="margin-top:0">O Prumo avisa neste aparelho as contas que vencem e as que ficaram atrasadas.${perm === 'denied' ? ' <b class="neg">Os avisos estão bloqueados no navegador: libere no cadeado ao lado do endereço.</b>' : ''}</p>
      <form id="f-lemb" novalidate>${campo({ nome: 'dias', rotulo: 'Avisar com antecedência de', tipo: 'select', valor: String(cfg.dias), opcoes: [['0', 'No dia do vencimento'], ['1', '1 dia antes'], ['2', '2 dias antes'], ['3', '3 dias antes'], ['5', '5 dias antes']] })}
      <div class="acoes" style="justify-content:flex-start">${cfg.ativo ? `<button type="button" class="bt bt-sec" id="lb-des">Desligar lembretes</button><button class="bt bt-pri">Salvar</button><button type="button" class="bt bt-link" id="lb-teste">Enviar um aviso de teste</button>` : `<button class="bt bt-pri">${ic('sino', 18)} Ligar lembretes</button>`}</div></form>`;
    box.appendChild(el);
    const f = el.querySelector('form');
    f.onsubmit = e => { e.preventDefault(); ocupado(f.querySelector('.bt-pri'), async () => { if (await ligarLembretes(+f.dias.value)) { aviso('Lembretes ligados neste aparelho.', 'ok'); A.redesenhar(); } }); };
    const des = el.querySelector('#lb-des'); if (des) des.onclick = async () => { await Dados.salvarPerfil({ prefs: { ...(db.perfil.prefs || {}), lembretes: { ativo: false, dias: cfg.dias } } }); verificarLembretes(); aviso('Lembretes desligados.'); A.redesenhar(); };
    const t = el.querySelector('#lb-teste'); if (t) t.onclick = () => { gravarLS('prumo_lembrou_' + uid(), {}); mostrarNotificacao('Prumo', 'Assim chegam os seus lembretes de contas. 👍', 'prumo-teste'); verificarLembretes(); };
  }

  // ====================================================== BLOQUEIO DO APLICATIVO (PIN ou digital)
  // Vale só para este aparelho. Ao abrir o Prumo (ou voltar a ele depois de 1 minuto), pede o PIN ou a digital/rosto.
  const chaveBlq = () => 'prumo_bloqueio_' + uid();
  const cfgBlq = () => lerLS(chaveBlq(), null);
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function hashPin(pin, sal) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + ':' + pin)); return b64(b); }
  const bioDisponivel = async () => { try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } };
  let travado = false, saiuEm = 0;

  async function pedirBio(cfg) {
    const ass = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: deB64(cfg.cred) }], userVerification: 'required', timeout: 60000 } });
    return !!ass;
  }
  function travar() {
    const cfg = cfgBlq(); if (!cfg || travado || !db.perfil) return;
    travado = true;
    const el = document.createElement('div'); el.className = 'tela-trava'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Aplicativo bloqueado');
    el.innerHTML = `<div class="tt-caixa"><img src="img/logo.svg" alt=""><b>Olá, ${esc(db.perfil.nome.split(' ')[0])}</b><small>Digite seu PIN para continuar</small>
      <form novalidate><input class="entrada tt-pin" name="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="PIN" placeholder="••••"><p class="tt-erro" role="alert"></p>
      <button class="bt bt-pri">Desbloquear</button>${cfg.cred ? `<button type="button" class="bt bt-sec" id="tt-bio">${ic('digital', 18)} Usar digital ou rosto</button>` : ''}</form>
      <button type="button" class="bt bt-link" id="tt-sair">Esqueci o PIN — entrar com a senha</button></div>`;
    document.body.appendChild(el);
    const f = el.querySelector('form'), erro = el.querySelector('.tt-erro'), inp = f.pin;
    const abrir = () => { travado = false; el.remove(); };
    inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); };
    f.onsubmit = async e => {
      e.preventDefault(); const c = cfgBlq(); if (!c) return abrir();
      if (await hashPin(inp.value, c.sal) === c.hash) { c.erros = 0; gravarLS(chaveBlq(), c); return abrir(); }
      c.erros = (c.erros || 0) + 1; gravarLS(chaveBlq(), c); inp.value = ''; inp.focus();
      if (c.erros >= 5) { localStorage.removeItem(chaveBlq()); el.remove(); travado = false; A.sair('Bloqueio: PIN errado 5 vezes'); return; }
      erro.textContent = `PIN incorreto. ${5 - c.erros} tentativa(s) antes de sair da conta.`;
    };
    const bio = el.querySelector('#tt-bio');
    const tentarBio = async () => { try { if (await pedirBio(cfg)) abrir(); } catch { erro.textContent = 'Não foi possível usar a digital agora. Digite o PIN.'; } };
    if (bio) { bio.onclick = tentarBio; setTimeout(tentarBio, 350); } else setTimeout(() => inp.focus(), 50);
    el.querySelector('#tt-sair').onclick = () => { localStorage.removeItem(chaveBlq()); el.remove(); travado = false; A.sair('Saída pela tela de bloqueio'); };
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saiuEm = Date.now();
    else if (saiuEm && Date.now() - saiuEm > 60e3 && db.perfil) travar();
  });

  function prefsBloqueio(box) {
    const cfg = cfgBlq();
    const el = document.createElement('div'); el.className = 'painel'; el.style.marginBottom = '16px';
    box.prepend(el);
    const desenhar = async () => {
      const c = cfgBlq(), bio = await bioDisponivel();
      el.innerHTML = `<h3>${ic('cadeado', 18)} Bloqueio do aplicativo <small>neste aparelho</small></h3>
        <p class="peq sub" style="margin-top:0">Pede um PIN${bio ? ' ou a sua digital/rosto' : ''} sempre que o Prumo for aberto ou ficar mais de 1 minuto em segundo plano. Bom para quando alguém pega o seu celular.</p>
        ${c ? `<p class="peq"><span class="etiqueta verde">Ligado</span> PIN de ${c.tam} dígitos${c.cred ? ' · digital/rosto cadastrada' : ''}</p>
          <div class="acoes" style="justify-content:flex-start">${bio && !c.cred ? `<button class="bt bt-pri" id="bl-bio">${ic('digital', 18)} Usar também a digital ou rosto</button>` : ''}${c.cred ? `<button class="bt bt-sec" id="bl-semb">Parar de usar a digital</button>` : ''}<button class="bt bt-sec" id="bl-troca">Trocar PIN</button><button class="bt bt-sec" id="bl-des" style="color:var(--coral)">Desligar bloqueio</button></div>`
        : `<div class="acoes" style="justify-content:flex-start"><button class="bt bt-pri" id="bl-liga">${ic('cadeado', 18)} Criar PIN de bloqueio</button></div>`}`;
      const on = (id, fn) => { const b = el.querySelector(id); if (b) b.onclick = fn; };
      on('#bl-liga', criarPin); on('#bl-troca', criarPin);
      on('#bl-des', async () => { if (await confirmar('Desligar bloqueio', 'O Prumo deixa de pedir PIN neste aparelho. Continuar?', { ok: 'Desligar' })) { localStorage.removeItem(chaveBlq()); aviso('Bloqueio desligado.'); desenhar(); } });
      on('#bl-semb', () => { const x = cfgBlq(); delete x.cred; gravarLS(chaveBlq(), x); desenhar(); });
      on('#bl-bio', async () => {
        try {
          const cred = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Prumo' }, user: { id: new TextEncoder().encode(uid()), name: db.perfil.email || 'prumo', displayName: db.perfil.nome },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000 } });
          const x = cfgBlq(); x.cred = b64(cred.rawId); gravarLS(chaveBlq(), x); aviso('Digital/rosto cadastrada neste aparelho.', 'ok'); desenhar();
        } catch { aviso('Não foi possível cadastrar a digital agora.', 'erro'); }
      });
    };
    const criarPin = () => janela({ titulo: 'PIN de bloqueio', corpo: `<form novalidate><p class="peq sub" style="margin-top:0">Escolha de 4 a 6 números. Não use a data de nascimento nem números em sequência.</p>
        <div class="grade-2">${campo({ nome: 'pin', rotulo: 'Novo PIN', tipo: 'password', obrig: true, attrs: 'inputmode="numeric" maxlength="6" autocomplete="off"' })}${campo({ nome: 'pin2', rotulo: 'Repita o PIN', tipo: 'password', obrig: true, attrs: 'inputmode="numeric" maxlength="6" autocomplete="off"' })}</div>
        <div class="acoes"><button class="bt bt-pri">Salvar PIN</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form');
        const fraco = x => /^(\d)\1+$/.test(x) || '0123456789'.includes(x) || '9876543210'.includes(x);
        const v = ligarForm(f, { pin: { mascara: x => x.replace(/\D/g, '').slice(0, 6), valida: x => !/^\d{4,6}$/.test(x) ? 'Use de 4 a 6 números.' : fraco(x) ? 'PIN fácil demais. Evite sequências e números repetidos.' : '' },
          pin2: { mascara: x => x.replace(/\D/g, '').slice(0, 6), valida: x => x === f.pin.value ? '' : 'Os PINs não são iguais.' } });
        f.onsubmit = async e => { e.preventDefault(); if (!v.validar()) return;
          const sal = b64(crypto.getRandomValues(new Uint8Array(16))), ant = cfgBlq();
          gravarLS(chaveBlq(), { sal, hash: await hashPin(f.pin.value, sal), tam: f.pin.value.length, cred: ant?.cred || null, erros: 0 });
          Dados.evento('Bloqueio por PIN ligado neste aparelho'); aviso('PIN salvo. O Prumo vai pedir o PIN ao abrir.', 'ok'); fechar(); desenhar(); };
      } });
    desenhar(); void cfg;
  }

  // ====================================================== PRIMEIROS PASSOS (painel)
  function passos(c) {
    const pr = db.perfil?.prefs || {};
    if (pr.passos_fechado) return;
    const itens = [
      ['conta', 'Cadastre sua conta do banco e o saldo de hoje', db.contas.length > 1 || db.contas.some(k => Number(k.saldo_inicial)) || db.lancamentos.some(l => l.descricao === 'Ajuste de saldo'), () => (location.hash = '#/contas')],
      ['receita', 'Lance sua renda (salário ou outra entrada)', db.lancamentos.some(l => l.tipo === 'receita'), () => Telas.novaReceita()],
      ['despesa', 'Lance as contas do mês (aluguel, luz, internet…)', db.lancamentos.some(l => l.tipo === 'despesa'), () => Telas.novaDespesa()],
      ['orc', 'Defina um limite de gasto (orçamento)', db.orcamentos.length > 0, () => (location.hash = '#/orcamentos')],
      ['meta', 'Crie uma meta (reserva de emergência, viagem…)', db.metas.length > 0, () => (location.hash = '#/metas')],
      ['lemb', 'Ligue os lembretes de contas a vencer', !!pr.lembretes?.ativo, () => { location.hash = '#/perfil'; Telas.abaPerfil('pref'); }],
    ];
    const feitos = itens.filter(i => i[2]).length;
    if (feitos === itens.length) return;
    const el = document.createElement('div'); el.className = 'painel prim-passos'; el.style.marginBottom = '16px';
    el.innerHTML = `<div class="ps-cab"><div><b>🚀 Primeiros passos</b><small>${feitos} de ${itens.length} concluídos — leva poucos minutos e deixa o Prumo pronto para você</small></div><button class="bt bt-icone" id="ps-fechar" aria-label="Fechar primeiros passos" title="Não mostrar mais">${ic('fechar', 18)}</button></div>
      <div class="barra" style="margin:10px 0 12px"><i style="width:${feitos / itens.length * 100}%"></i></div>
      <div class="ps-lista">${itens.map(([k, t, ok], i) => `<button type="button" class="ps-item ${ok ? 'ok' : ''}" data-passo="${i}" ${ok ? 'disabled' : ''}><span class="ps-n">${ok ? ic('check', 14) : i + 1}</span><span>${t}</span>${ok ? '' : ic('dir', 16)}</button>`).join('')}</div>`;
    c.prepend(el);
    $$('[data-passo]', el).forEach(b => b.onclick = () => itens[+b.dataset.passo][3]());
    el.querySelector('#ps-fechar').onclick = async () => { el.remove(); try { await Dados.salvarPerfil({ prefs: { ...(db.perfil.prefs || {}), passos_fechado: true } }); } catch { } };
  }

  // ====================================================== ALERTAS DE ORÇAMENTO
  // Ao lançar uma despesa, avisa quando a categoria passa de 80% ou estoura o limite do mês.
  const usoOrc = ym => Object.fromEntries(db.orcamentos.map(o => [o.categoria_id, o.valor ? A.gastoCategoria(ym, o.categoria_id) / o.valor : 0]));
  function compararOrc(ym, antes) {
    const depois = usoOrc(ym);
    for (const [cat, p] of Object.entries(depois)) {
      const a = antes[cat] || 0, nome = A.nomeCat(cat), o = db.orcamentos.find(x => x.categoria_id === cat);
      if (a < 1 && p >= 1) {
        aviso(`⚠️ O orçamento de ${nome} estourou: ${moedaTxt(A.gastoCategoria(ym, cat))} de ${moedaTxt(o.valor)} (${Math.round(p * 100)}%).`, 'erro');
        if (prefsLemb().ativo && podeNotificar() && Notification.permission === 'granted') mostrarNotificacao('⚠️ Orçamento estourado', `${nome}: ${moedaTxt(A.gastoCategoria(ym, cat))} de ${moedaTxt(o.valor)}`, 'prumo-orc-' + cat);
      } else if (a < .8 && p >= .8) aviso(`Atenção: você já usou ${Math.round(p * 100)}% do orçamento de ${nome} neste mês. Restam ${moedaTxt(o.valor - A.gastoCategoria(ym, cat))}.`);
    }
  }
  const origIns = Dados.inserir, origUpd = Dados.atualizar;
  const comAlerta = fn => async (tabela, ...resto) => {
    if (tabela !== 'lancamentos' || !db.orcamentos.length) return fn(tabela, ...resto);
    const ym = UI.hoje().slice(0, 7), antes = usoOrc(ym);
    const r = await fn(tabela, ...resto);
    try { compararOrc(ym, antes); } catch { }
    return r;
  };
  Dados.inserir = comAlerta(origIns); Dados.atualizar = comAlerta(origUpd);

  // ====================================================== CONTA DA FAMÍLIA
  async function familiaTela(box) {
    if (!Dados.familia.disponivel) { box.innerHTML = `<div class="painel">${'<p class="peq sub">A conta da família funciona quando o aplicativo está ligado ao banco de dados na nuvem.</p>'}</div>`; return; }
    box.innerHTML = '<div class="painel">Carregando…</div>';
    let f; try { f = await Dados.familia.info(); } catch (e) { box.innerHTML = `<div class="painel"><p class="neg">${esc(e.message)}</p></div>`; return; }
    if (!f) { box.innerHTML = '<div class="painel"><p class="peq sub">Recurso ainda não disponível. Tente mais tarde.</p></div>'; return; }
    const como = `<div class="renov-passos" style="margin-top:6px">
        <div class="rp"><span class="rp-ic">1</span><div><b>Gere um convite</b><p>Toque em “Convidar alguém” e envie o código para a pessoa (vale por 48 horas).</p></div></div>
        <div class="rp"><span class="rp-ic">2</span><div><b>A pessoa entra com o código</b><p>Ela abre o Prumo dela, vai em Minha conta → Meus dados e segurança → Família e digita o código.</p></div></div>
        <div class="rp"><span class="rp-ic">3</span><div><b>Vocês usam as mesmas finanças</b><p>Contas, cartões, lançamentos, metas e orçamentos ficam iguais para todos. Cada um continua com seu login, senha e plano de acesso usa o seu.</p></div></div></div>`;
    if (f.papel === 'membro') {
      box.innerHTML = `<div class="painel"><h3>👨‍👩‍👧 Você está na família de <span data-sem-traducao>${esc(f.dono_nome || '')}</span></h3>
        <p class="peq">Você vê e lança nas finanças da família. As suas finanças de antes continuam guardadas e voltam se você sair.</p>
        <div class="acoes" style="justify-content:flex-start"><button class="bt bt-sec" id="fm-sair" style="color:var(--coral)">Sair da família</button></div></div>`;
      box.querySelector('#fm-sair').onclick = async () => { if (!await confirmar('Sair da família', 'Você deixa de ver as finanças da família e volta para as suas. Continuar?', { ok: 'Sair da família', perigo: true })) return;
        try { const r = await Dados.familia.sair(); if (!r.ok) return aviso(r.erro, 'erro'); aviso('Você saiu da família.', 'ok'); location.reload(); } catch (e) { aviso(e.message, 'erro'); } };
      return;
    }
    const membros = f.membros || [];
    box.innerHTML = `<div class="painel" style="margin-bottom:16px"><h3>👨‍👩‍👧 Conta da família</h3>
        <p class="peq" style="margin-top:0">Divida as finanças da casa com quem mora com você (até 4 pessoas). Todos lançam e veem as mesmas contas, cada um com o próprio login.</p>
        ${membros.length ? `<div class="lista">${membros.map(m => `<div class="item"><span class="ic" style="background:var(--petroleo-cla)">👤</span><span class="meio"><b data-sem-traducao>${esc(m.nome)}</b><small>na família desde ${UI.dataBR(m.desde)}</small></span><button class="bt bt-sec" data-rm="${m.id}" style="color:var(--coral)">Remover</button></div>`).join('')}</div>` : como}
        <div class="acoes" style="justify-content:flex-start"><button class="bt bt-pri" id="fm-conv">${ic('mais', 18)} Convidar alguém</button></div><div id="fm-cod"></div></div>
      ${membros.length ? '' : `<div class="painel"><h3>Recebeu um convite?</h3><form id="fm-entrar" novalidate>${campo({ nome: 'cod', rotulo: 'Código do convite', obrig: true, attrs: 'autocomplete="off" placeholder="XXXX-XXXX" maxlength="9"' })}
        <p class="peq sub">Ao entrar, você passa a usar as finanças de quem convidou. As suas ficam guardadas e voltam se você sair.</p><div class="acoes" style="justify-content:flex-start"><button class="bt bt-pri">Entrar na família</button></div></form></div>`}`;
    box.querySelector('#fm-conv').onclick = e => ocupado(e.currentTarget, async () => {
      try { const r = await Dados.familia.convidar(); if (!r.ok) return aviso(r.erro, 'erro');
        const msg = `Entre na família do Prumo: abra o app, vá em Minha conta → Meus dados e segurança → Família e digite o código ${r.codigo}. Vale por 48 horas.`;
        box.querySelector('#fm-cod').innerHTML = `<div class="cod-familia"><small>Código do convite (vale 48 horas)</small><b data-sem-traducao>${esc(r.codigo)}</b>
          <div class="acoes" style="justify-content:center"><button class="bt bt-sec" id="fm-cp">${ic('copiar', 18)} Copiar mensagem</button><a class="bt bt-zap" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(msg)}">💬 Enviar pelo WhatsApp</a></div></div>`;
        box.querySelector('#fm-cp').onclick = () => navigator.clipboard.writeText(msg).then(() => aviso('Mensagem copiada.', 'ok'));
      } catch (er) { aviso(er.message, 'erro'); } });
    $$('[data-rm]', box).forEach(b => b.onclick = async () => { if (!await confirmar('Remover da família', 'Essa pessoa deixa de ver as finanças da família. Continuar?', { ok: 'Remover', perigo: true })) return;
      try { const r = await Dados.familia.sair(b.dataset.rm); if (!r.ok) return aviso(r.erro, 'erro'); aviso('Pessoa removida.', 'ok'); familiaTela(box); } catch (e) { aviso(e.message, 'erro'); } });
    const fe = box.querySelector('#fm-entrar');
    if (fe) { const v = ligarForm(fe, { cod: { mascara: x => x.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8).replace(/^(.{4})(.)/, '$1-$2') } });
      fe.onsubmit = e => { e.preventDefault(); if (!v.validar()) return; ocupado(fe.querySelector('button'), async () => {
        if (!await confirmar('Entrar na família', 'Você vai passar a ver e lançar nas finanças de quem convidou. Continuar?', { ok: 'Entrar' })) return;
        try { const r = await Dados.familia.entrar(fe.cod.value); if (!r.ok) return v.erro('cod', r.erro); aviso('Bem-vindo(a) à família!', 'ok'); setTimeout(() => location.reload(), 800); } catch (er) { aviso(er.message, 'erro'); } }); }; }
  }

  // ====================================================== PIX AUTOMÁTICO (Mercado Pago)
  // Mostra o QR Code gerado pelo Mercado Pago e confere sozinho quando o pagamento cai.
  let tPix = null;
  async function pixAutomatico(alvo, aoPagar) {
    clearInterval(tPix);
    alvo.innerHTML = '<p class="peq sub">Gerando o PIX…</p>';
    const r = await Dados.pixAuto('criar');
    if (!r?.ok) { alvo.innerHTML = `<p class="peq neg">${esc(r?.erro || 'Não foi possível gerar o PIX agora.')}</p>`; return false; }
    if (r.pago) { aoPagar(); return true; }
    alvo.innerHTML = `<div class="pix-caixa"><div class="pix-qr">${r.img ? `<img src="data:image/png;base64,${esc(r.img)}" alt="QR Code do PIX" width="170" height="170">` : Pix.qrSvg(r.qr, 170)}</div><div><div class="num val-grande">${esc(moedaTxt(r.valor))}</div>
      <p class="peq sub">Pague pelo aplicativo do seu banco. <b>A liberação é automática</b>, em poucos segundos — não precisa avisar ninguém.</p>
      <button class="bt bt-sec" id="px-cp">${ic('copiar', 18)} Copiar código PIX</button><p class="peq pix-espera"><span class="girando"></span> Aguardando o pagamento…</p></div></div>`;
    alvo.querySelector('#px-cp').onclick = () => navigator.clipboard.writeText(r.qr).then(() => aviso('Código PIX copiado! Cole no aplicativo do seu banco.', 'ok'));
    let n = 0;
    tPix = setInterval(async () => {
      if (!document.body.contains(alvo) || ++n > 180) return clearInterval(tPix);
      if (document.visibilityState === 'hidden') return;
      const c = await Dados.pixAuto('conferir').catch(() => null);
      if (c?.pago) { clearInterval(tPix); aoPagar(); }
    }, 5000);
    return true;
  }

  // ====================================================== LOJA (Play Store)
  // Dentro do aplicativo da Play Store, o Google não permite vender o plano por PIX: a compra e a renovação ficam no site.
  const naLoja = (() => {
    try {
      if (document.referrer.startsWith('android-app://')) sessionStorage.setItem('prumo_loja', '1');
      if (/[?&]origem=playstore/.test(location.search)) sessionStorage.setItem('prumo_loja', '1');
      return sessionStorage.getItem('prumo_loja') === '1';
    } catch { return false; }
  })();
  if (naLoja) document.documentElement.classList.add('na-loja');

  return { registrarErro, verificarLembretes, iniciarLembretes, prefsLembretes, travar, prefsBloqueio, passos, familiaTela, pixAutomatico, naLoja };
})();
window.Extras = Extras;
