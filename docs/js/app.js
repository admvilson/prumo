/* Prumo — núcleo: acesso (login, cadastro, recuperação, duas etapas), rotas, cálculos financeiros */
'use strict';
const App = (() => {
  const { $, $$, esc, ic, aviso, janela, campo, ligarForm, ocupado } = UI;
  const raiz = () => document.getElementById('raiz');
  const estado = { mes: UI.hoje().slice(0, 7), tela: 'painel', privado: false };
  const db = Dados.db;

  // =================== CÁLCULOS ===================
  const r2 = v => Math.round(v * 100) / 100;
  const soma = (lista, f = x => x.valor) => r2(lista.reduce((s, x) => s + (Number(f(x)) || 0), 0));
  const porId = (tab, id) => db[tab].find(x => x.id === id);

  // Em qual fatura cai uma compra no cartão (compras no dia do fechamento ou depois vão para a próxima)
  function calcFatura(cartao, data) {
    const [a, m, d] = data.split('-').map(Number);
    const ult = (ano, mes) => new Date(ano, mes + 1, 0).getDate();
    let fm = m - 1, fa = a;
    if (d >= Math.min(cartao.dia_fechamento, ult(a, m - 1))) { fm++; if (fm > 11) { fm = 0; fa++; } }
    let vm = fm, va = fa;
    if (cartao.dia_vencimento <= cartao.dia_fechamento) { vm++; if (vm > 11) { vm = 0; va++; } }
    return UI.iso(new Date(va, vm, Math.min(cartao.dia_vencimento, ult(va, vm))));
  }

  // Saldo de uma conta: saldo inicial + tudo o que já foi pago/recebido até a data
  function saldoConta(conta, ate = null, incluirPendentes = false) {
    let s = Number(conta.saldo_inicial) || 0;
    for (const l of db.lancamentos) {
      if (!incluirPendentes && !l.pago) continue;
      const dt = (l.pago && l.data_pagamento) || l.data;
      if (ate && dt > ate) continue;
      if (l.cartao_id && l.tipo === 'despesa') continue;
      if (l.conta_id === conta.id) s += l.tipo === 'receita' ? l.valor : -l.valor;
      if (l.conta_destino_id === conta.id) s += l.valor;
    }
    // dinheiro guardado em metas/investimentos sai da conta (e volta no resgate), mas não é despesa
    for (const a of db.aportes) if (a.conta_id === conta.id && (!ate || a.data <= ate)) s -= a.valor;
    return r2(s);
  }
  const guardadoMetas = () => soma(db.aportes);
  const contasAtivas = () => db.contas.filter(c => c.ativa);
  const saldoTotal = (ate, pend) => r2(contasAtivas().reduce((s, c) => s + saldoConta(c, ate, pend), 0));

  // Faturas de um cartão: { vencimento, itens, total, paga }
  function faturas(cartao) {
    const mapa = {};
    db.lancamentos.filter(l => l.cartao_id === cartao.id && l.tipo === 'despesa').forEach(l => (mapa[l.fatura] ||= []).push(l));
    const pagamentos = db.lancamentos.filter(l => l.cartao_id === cartao.id && l.tipo === 'fatura');
    return Object.keys(mapa).sort().map(v => {
      const itens = mapa[v].sort((a, b) => a.data.localeCompare(b.data));
      const pagos = soma(pagamentos.filter(p => p.fatura === v));
      const total = soma(itens);
      return { vencimento: v, itens, total, pagoValor: pagos, paga: itens.every(i => i.pago), fechamento: fechamentoDe(cartao, v) };
    });
  }
  function fechamentoDe(cartao, venc) {
    let [a, m] = venc.split('-').map(Number); m--;
    if (cartao.dia_vencimento <= cartao.dia_fechamento) { m--; if (m < 0) { m = 11; a--; } }
    return UI.iso(new Date(a, m, Math.min(cartao.dia_fechamento, new Date(a, m + 1, 0).getDate())));
  }
  const limiteUsado = cartao => soma(db.lancamentos.filter(l => l.cartao_id === cartao.id && l.tipo === 'despesa' && !l.pago));
  const faturaAtual = cartao => { const v = calcFatura(cartao, UI.hoje()); return faturas(cartao).find(f => f.vencimento === v) || { vencimento: v, itens: [], total: 0, paga: false, fechamento: fechamentoDe(cartao, v) }; };

  // Lançamentos de um mês (competência = data do lançamento)
  const doMes = (ym, f = () => true) => db.lancamentos.filter(l => l.data.slice(0, 7) === ym && f(l));
  function resumoMes(ym) {
    const rec = doMes(ym, l => l.tipo === 'receita'), desp = doMes(ym, l => l.tipo === 'despesa');
    return { receitas: soma(rec), despesas: soma(desp), recPagas: soma(rec.filter(l => l.pago)), despPagas: soma(desp.filter(l => l.pago || l.cartao_id)), rec, desp };
  }
  const mesesAte = (ym, n) => Array.from({ length: n }, (_, i) => UI.somaMes(ym + '-01', i - n + 1).slice(0, 7));
  const gastoCategoria = (ym, catId) => soma(doMes(ym, l => l.tipo === 'despesa' && l.categoria_id === catId));

  // Pendências: contas a pagar/receber (fora do cartão) + faturas de cartão em aberto
  function pendencias() {
    const lista = db.lancamentos.filter(l => !l.pago && !l.cartao_id && (l.tipo === 'receita' || l.tipo === 'despesa' || l.tipo === 'transferencia'))
      .map(l => ({ tipo: l.tipo, data: l.data, descricao: l.descricao, valor: l.valor, lanc: l }));
    db.cartoes.filter(c => c.ativo).forEach(c => faturas(c).filter(f => !f.paga).forEach(f => {
      const aberto = r2(soma(f.itens.filter(i => !i.pago)));
      if (aberto > 0) lista.push({ tipo: 'despesa', data: f.vencimento, descricao: `Fatura ${c.nome}`, valor: aberto, fatura: f, cartao: c });
    }));
    return lista.sort((a, b) => a.data.localeCompare(b.data));
  }

  // Custo fixo ou variável: vem do cadastro da categoria (sem categoria: o que se repete todo mês conta como fixo)
  function natureza(l) {
    const c = porId('categorias', l.categoria_id);
    if (c?.natureza) return c.natureza;
    if (l.natureza) return l.natureza;
    return l.grupo && !l.parcelas ? 'fixo' : 'variavel';
  }

  const nomeCat = id => porId('categorias', id)?.nome || 'Sem categoria';
  const corCat = id => porId('categorias', id)?.cor || '#8D98A0';
  const iconeCat = id => porId('categorias', id)?.icone || '•';
  function origem(l) {
    if (l.tipo === 'transferencia') return `${porId('contas', l.conta_id)?.nome || '?'} → ${porId('contas', l.conta_destino_id)?.nome || '?'}`;
    if (l.cartao_id) return '💳 ' + (porId('cartoes', l.cartao_id)?.nome || 'Cartão');
    return porId('contas', l.conta_id)?.nome || '';
  }

  // =================== ACESSO ===================
  const ARTE = `<div class="acesso-arte"><a class="marca" href="#" id="ir-vitrine"><img src="img/logo.svg" alt=""><b>prumo<i>.</i></b></a>
    <div><h1>Suas finanças <em>no prumo</em>, de qualquer lugar.</h1>
    <p>Controle de contas, cartões, orçamentos e metas, com proteção de nível bancário.</p>
    <ul><li>Saldo real e previsto, mês a mês</li><li>Custos fixos e variáveis separados</li><li>Faturas de cartão calculadas sozinhas</li><li>Pontuação de saúde financeira</li></ul></div>
    <small style="color:#7D8CA6">🔒 Criptografia de ponta a ponta na conexão · dados protegidos pela LGPD</small><div class="linha-prumo"></div><div class="peso"></div></div>`;
  const AVISO_DEMO = Dados.nuvem ? '' : `<div class="aviso-demo"><b>Modo demonstração.</b> Os dados ficam só neste navegador. Para testar sem pagar, use o código <b>DEMO-PRUM-2026</b>.</div>`;
  const SELO = `<div class="selo-seg">${ic('cadeado', 15)} Conexão protegida · senha criptografada · LGPD</div>`;

  function telaAcesso(conteudo) {
    document.body.classList.remove('privado');
    raiz().innerHTML = `<div class="acesso">${ARTE}<div class="acesso-form"><div class="cartao-acesso entra">${conteudo}</div></div></div>`;
    $('#ir-vitrine').onclick = e => { e.preventDefault(); vitrine(); };
  }

  // =================== PÁGINA DE APRESENTAÇÃO (VENDAS) ===================
  async function vitrine() {
    document.documentElement.dataset.tema = 'claro';
    let cfg = { preco: 0, meses: 12, aberto: false };
    try { cfg = await Dados.configPublica(); } catch { }
    const preco = UI.moedaTxt(cfg.preco || 0), periodo = !cfg.meses ? 'acesso vitalício' : cfg.meses === 1 ? 'por mês' : cfg.meses === 12 ? 'por 1 ano' : `por ${cfg.meses} meses`;
    const porMes = cfg.meses ? UI.moedaTxt((cfg.preco || 0) / cfg.meses) : null;
    const RECURSOS = [
      ['📊', 'Painel que mostra a verdade', 'Saldo de hoje, saldo previsto para o fim do mês e para onde foi cada real, em gráficos claros.'],
      ['🧱', 'Fixos × variáveis', 'Separe o que é compromisso todo mês do que dá para cortar. Saiba exatamente onde economizar.'],
      ['💳', 'Cartões sem surpresa', 'Faturas calculadas pela data de fechamento, parcelas no lugar certo e limite disponível na hora.'],
      ['🎯', 'Metas que andam', 'Viagem, reserva, carro: o Prumo diz quanto guardar por mês para chegar lá no prazo.'],
      ['🔔', 'Contas a pagar', 'Lista e calendário com o que vence, alerta de atraso e baixa com um toque.'],
      ['🏆', 'Saúde financeira', 'Uma nota de 0 a 100 e conquistas que mostram sua evolução mês a mês.'],
    ];
    const SEG = [
      ['🔐', 'Senha que ninguém vê', 'Guardada só como código irreversível (bcrypt). Nem o administrador consegue ler.'],
      ['🛡️', 'Cofre individual', 'Regras no próprio banco de dados impedem qualquer pessoa de ver os dados de outra.'],
      ['📱', 'Duas etapas', 'Ative o código do aplicativo autenticador: mesmo com sua senha, ninguém entra.'],
      ['🚦', 'Bloqueio de tentativas', 'Depois de 5 senhas erradas o acesso trava por 15 minutos. Saída automática por inatividade.'],
      ['📜', 'Histórico de atividades', 'Cada entrada e alteração fica registrada para você conferir quando quiser.'],
      ['⚖️', 'LGPD de verdade', 'Baixe todos os seus dados ou apague sua conta pelo próprio aplicativo, quando quiser.'],
    ];
    raiz().innerHTML = `<div class="vitrine">
      <header class="vt-topo"><a class="marca" href="#"><img src="img/logo.svg" alt=""><b>prumo<i>.</i></b></a>
        <nav><a class="bt bt-link so-grande" href="#recursos" style="color:#C3CFE2">Recursos</a><a class="bt bt-link so-grande" href="#seguranca" style="color:#C3CFE2">Segurança</a><a class="bt bt-link so-grande" href="#preco" style="color:#C3CFE2">Preço</a>
        <button class="bt bt-claro" data-ir="login">Entrar</button><button class="bt bt-ouro" data-ir="cadastro">Começar</button></nav></header>
      <section class="vt-heroi">
        <div><span class="vt-selo entra">🔒 Proteção de nível bancário</span>
          <h1 class="entra" style="--i:1">Seu dinheiro, <em>no prumo.</em><br>Sem planilha, sem susto.</h1>
          <p class="lead entra" style="--i:2">O Prumo organiza contas, cartões, custos fixos e variáveis, metas e contas a pagar num só lugar, no computador e no celular. Você enxerga o mês inteiro antes dele acontecer.</p>
          <div class="vt-acoes entra" style="--i:3"><button class="bt bt-ouro bt-grande" data-ir="cadastro">Quero organizar minhas finanças</button><button class="bt bt-claro bt-grande" data-ir="codigo">Tenho um código</button></div>${instalado() ? "" : `<button class="bt bt-link vt-instalar entra" style="--i:4" data-instalar>${ic("celular", 18)} Instalar o aplicativo no celular</button>`}
          <div class="vt-confia entra" style="--i:4"><span>✓ Sem anúncios</span><span>✓ Seus dados não são vendidos</span><span>✓ Funciona no celular</span></div></div>
        <div class="vt-tela entra" style="--i:2"><div class="vt-celular"><div class="tela">
          <div class="vt-mini escuro"><small>Saldo em contas</small><b data-conta="24732.39">R$ 0,00</b></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="vt-mini"><small>Receitas</small><b style="color:#0B7A5A;font-size:17px">R$ 8.952</b></div><div class="vt-mini"><small>Despesas</small><b style="color:#C23B33;font-size:17px">R$ 5.670</b></div></div>
          <div class="vt-mini"><small>Fixos × variáveis</small><div class="fixvar" style="margin-top:8px"><i style="width:58%;background:#16325C"></i><i style="width:42%;background:#D4A537"></i></div></div>
          <div class="vt-mini"><small>Saúde financeira</small><b style="font-size:26px">82<small style="display:inline;font-size:13px"> /100 · Muito boa</small></b></div>
          <div class="vt-mini"><small>Meta: Viagem de férias</small><div class="barra" style="margin-top:8px"><i style="width:64%;background:#2458C7"></i></div></div></div></div>
          <div class="vt-flutuante" style="left:-4%;top:18%">✅ Fatura paga!</div><div class="vt-flutuante" style="right:-2%;bottom:20%;animation-delay:-3s">🏆 Nova conquista</div></div>
      </section>
      <section class="vt-secao" id="recursos"><h2 class="revelar">Tudo o que você precisa para ter controle</h2><p class="sub2 revelar">Feito para quem quer clareza, não complicação.</p>
        <div class="vt-grade">${RECURSOS.map(([e, t, d], i) => `<div class="vt-card revelar" style="transition-delay:${i * 60}ms"><div class="ic2">${e}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></section>
      <div class="vt-seg"><section class="vt-secao" id="seguranca"><h2 class="revelar">Segurança em primeiro lugar</h2><p class="sub2 revelar">Seus dados financeiros merecem o mesmo cuidado de um banco.</p>
        <div class="vt-grade">${SEG.map(([e, t, d], i) => `<div class="vt-card revelar" style="transition-delay:${i * 60}ms"><div class="ic2">${e}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></section></div>
      <section class="vt-secao" id="preco"><h2 class="revelar">Um preço justo, sem mensalidade escondida</h2><p class="sub2 revelar">Pague com PIX e comece a usar assim que o pagamento for confirmado.</p>
        <div class="vt-preco revelar"><span class="faixa">Acesso completo</span><div style="color:#9AA8C2;font-weight:600">Plano Prumo</div>
          <div class="valor">${esc(preco)} <small>${esc(periodo)}</small></div>${porMes && cfg.meses > 1 ? `<div style="color:#F3D27A;font-weight:600">equivale a ${esc(porMes)} por mês</div>` : ''}
          <ul><li>Todos os recursos, sem limite de lançamentos</li><li>Computador e celular, onde você estiver</li><li>Relatórios, planilhas e PDF</li><li>Importação de extrato do banco</li><li>Verificação em duas etapas</li></ul>
          <button class="bt bt-ouro bt-grande bt-bloco" data-ir="cadastro">Criar minha conta</button><p style="font-size:13px;color:#8E9CB8;margin:12px 0 0">Recebeu um convite? <a href="#" data-ir="codigo" style="color:#F3D27A">Use seu código</a></p></div></section>
      <section class="vt-secao"><h2 class="revelar" style="margin-bottom:30px">Perguntas frequentes</h2><div class="vt-faq">
        <details class="revelar"><summary>O Prumo acessa minha conta do banco?</summary><p>Não. Você lança os gastos ou importa o extrato que baixou do banco. O Prumo nunca pede senha de banco e não movimenta dinheiro.</p></details>
        <details class="revelar"><summary>Como funciona o pagamento?</summary><p>Você cria a conta, paga via PIX com o QR code que aparece na tela e avisa pelo botão “Já paguei”. Assim que o pagamento é confirmado, o acesso é liberado.</p></details>
        <details class="revelar"><summary>O que é o código de convite?</summary><p>É um código de uso único entregue pelo administrador do Prumo. Com ele, a conta é criada já liberada, sem pagamento.</p></details>
        <details class="revelar"><summary>Quem pode ver meus dados?</summary><p>Só você. Nem o administrador do sistema consegue ver seus lançamentos: as regras de acesso ficam dentro do banco de dados.</p></details>
        <details class="revelar"><summary>E se eu esquecer a senha?</summary><p>Ao criar a conta você recebe um código de recuperação. Com ele e seu CPF você cria uma nova senha a qualquer momento.</p></details></div></section>
      <footer class="vt-rodape"><a class="marca" href="#" style="justify-content:center;margin-bottom:10px"><img src="img/logo.svg" alt=""><b style="color:#fff">prumo<i>.</i></b></a>Suas finanças no prumo. · <a href="#" id="vt-termos">Termos e privacidade</a>${Dados.nuvem ? '' : ' · Modo demonstração'}</footer></div>`;
    raiz().querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); const d = b.dataset.ir; d === 'login' ? telaLogin() : telaCadastro(d === 'codigo' ? 'codigo' : 'pix'); }));
    raiz().querySelectorAll('[data-instalar]').forEach(b => b.addEventListener('click', instalarApp));
    $('#vt-termos').onclick = e => { e.preventDefault(); termos(); };
    const obs = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('visivel'); obs.unobserve(x.target); } }), { threshold: .15 });
    raiz().querySelectorAll('.revelar').forEach(el => obs.observe(el));
    raiz().querySelectorAll('[data-conta]').forEach(el => UI.contar(el, +el.dataset.conta, 1600));
  }

  // =================== PAGAMENTO / ACESSO PENDENTE ===================
  async function telaPagamento(sit) {
    const pg = sit.pagamento, pix = sit.pix || {};
    const vencido = sit.status === 'ativo' && sit.acesso_ate && sit.acesso_ate < UI.hoje();
    let topo;
    if (sit.status === 'bloqueado') topo = `<h2>Acesso bloqueado</h2><p class="sub">Sua conta foi bloqueada pelo administrador. ${pix.whatsapp ? 'Fale com o suporte pelo WhatsApp.' : ''}</p>`;
    else if (pg?.status === 'informado') topo = `<h2><span class="status-ponto"></span> Pagamento em conferência</h2><p class="sub">Recebemos seu aviso. Assim que o PIX for confirmado, seu acesso é liberado. Você pode fechar esta tela e entrar mais tarde.</p>`;
    else topo = `<h2>${vencido ? 'Renove seu acesso' : 'Falta pouco!'}</h2><p class="sub">${vencido ? `Seu acesso venceu em ${UI.dataBR(sit.acesso_ate)}. Seus dados continuam guardados.` : 'Sua conta foi criada. Pague com PIX para liberar o acesso.'}</p>`;
    let pixHtml = '';
    if (sit.status !== 'bloqueado' && pg && pix.chave) {
      const cc = Pix.copiaECola({ chave: pix.chave, nome: pix.recebedor, cidade: pix.cidade, valor: pg.valor, txid: pg.txid });
      pixHtml = `<div class="painel" style="margin:16px 0"><div class="pix-caixa"><div class="pix-qr">${Pix.qrSvg(cc, 190)}</div>
        <div><div class="sub peq">Valor</div><div class="num" style="font:800 30px var(--fonte-tit)">${esc(UI.moedaTxt(pg.valor))}</div>
        <div class="peq sub" style="margin:2px 0 10px">${pg.meses ? `Acesso por ${pg.meses} ${pg.meses === 1 ? 'mês' : 'meses'}` : 'Acesso vitalício'} · identificador <b>${esc(pg.txid)}</b></div>
        <button class="bt bt-sec" id="copiar-pix">${ic('copiar', 18)} Copiar código PIX</button></div></div>
        <details style="margin-top:12px"><summary class="peq sub" style="cursor:pointer">Ver o código “copia e cola”</summary><div class="pix-codigo" style="margin-top:8px">${esc(cc)}</div></details></div>
        ${pg.status === 'aguardando' ? `<form id="f-paguei" novalidate>${campo({ nome: 'obs', rotulo: 'Observação para o administrador', max: 300, ajuda: 'Ex.: paguei pela conta de Maria Souza às 14h.' })}<button class="bt bt-pri bt-bloco">Já paguei</button></form>` : ''}`;
    } else if (sit.status !== 'bloqueado' && !pg) {
      pixHtml = `<button class="bt bt-pri bt-bloco" id="renovar" style="margin:16px 0">Gerar PIX para ${vencido ? 'renovar' : 'liberar'}</button>`;
    } else if (sit.status !== 'bloqueado') pixHtml = `<div class="dica alerta" style="margin:16px 0">O pagamento por PIX ainda não foi configurado pelo administrador. Use um código de acesso ou tente mais tarde.</div>`;
    telaAcesso(`${topo}${pixHtml}
      ${sit.status !== 'bloqueado' ? `<details style="margin-top:6px"><summary class="bt bt-link" style="display:inline-flex">Tenho um código de acesso</summary><form id="f-cod" novalidate style="margin-top:8px">${campo({ nome: 'codigo', rotulo: 'Código de acesso', obrig: true, attrs: 'autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX"' })}<button class="bt bt-sec bt-bloco">Usar código</button></form></details>` : ''}
      ${pix.whatsapp ? `<a class="bt bt-sec bt-bloco" style="margin-top:10px" target="_blank" rel="noopener noreferrer" href="https://wa.me/55${esc(V.dig(pix.whatsapp))}?text=${encodeURIComponent('Olá! Preciso de ajuda com meu acesso ao Prumo.' + (pg ? ' Identificador: ' + pg.txid : ''))}">💬 Falar com o suporte</a>` : ''}
      ${Dados.nuvem || !pg ? '' : `<button class="bt bt-ouro bt-bloco" id="simular" style="margin-top:10px">Simular confirmação do pagamento (só na demonstração)</button>`}
      <div style="display:flex;justify-content:space-between;margin-top:12px"><button class="bt bt-link" id="atualizar">↻ Verificar de novo</button><button class="bt bt-link" id="sair-pg">Sair</button></div>${SELO}`);
    const cp = $('#copiar-pix'); if (cp) cp.onclick = () => navigator.clipboard.writeText(Pix.copiaECola({ chave: pix.chave, nome: pix.recebedor, cidade: pix.cidade, valor: pg.valor, txid: pg.txid })).then(() => aviso('Código PIX copiado! Cole no aplicativo do seu banco.', 'ok'));
    const fp = $('#f-paguei'); if (fp) fp.onsubmit = async e => { e.preventDefault(); await ocupado(fp.querySelector('button'), async () => { await Dados.informarPagamento(fp.obs.value.trim()); aviso('Obrigado! Vamos conferir seu pagamento.', 'ok'); continuar(); }); };
    const rn = $('#renovar'); if (rn) rn.onclick = () => ocupado(rn, async () => { await Dados.renovar(); continuar(); });
    const fc = $('#f-cod'); if (fc) { const v = ligarForm(fc, { codigo: { mascara: x => x.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12).replace(/(.{4})(?=.)/g, '$1-'), valida: x => /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(x) ? '' : 'O código tem 12 letras e números.' } });
      fc.onsubmit = async e => { e.preventDefault(); if (!v.validar()) return; await ocupado(fc.querySelector('button'), async () => { const r = await Dados.usarCodigo(fc.codigo.value); if (!r.ok) return v.erro('codigo', r.erro); UI.confete(); aviso('Acesso liberado! Bem-vindo ao Prumo.', 'ok'); continuar(); }); }; }
    const sm = $('#simular'); if (sm) sm.onclick = async () => { await Dados.adm.confirmar(pg.id, true); UI.confete(); continuar(); };
    $('#atualizar').onclick = () => continuar();
    $('#sair-pg').onclick = () => sair();
  }

  // Decide o que mostrar depois de entrar: aplicativo liberado ou tela de pagamento
  async function continuar() {
    let sit;
    try { sit = await Dados.situacao(); }
    catch (e) {
      if (!navigator.onLine) return telaLogin('Sem internet. Conecte-se para entrar pela primeira vez neste aparelho.');
      await Dados.sair(); return telaLogin(e.message);
    }
    if (!sit || sit.status === 'sem_perfil') { await Dados.sair(); return telaLogin('Esta conta não pertence ao Prumo.'); }
    if (!sit.liberado) return telaPagamento(sit);
    estado.situacao = sit;
    abrirApp();
  }

  function telaLogin(msg) {
    telaAcesso(`<h2>Entrar</h2><p class="sub">Use seu CPF e sua senha.</p>${AVISO_DEMO}
      ${msg ? `<div class="dica alerta" style="margin-bottom:14px">${esc(msg)}</div>` : ''}
      <form id="f-login" novalidate>
        ${campo({ nome: 'cpf', rotulo: 'CPF', obrig: true, attrs: 'inputmode="numeric" autocomplete="username" placeholder="000.000.000-00"' })}
        ${campo({ nome: 'senha', rotulo: 'Senha', tipo: 'senha', obrig: true })}
        <button class="bt bt-pri bt-bloco" type="submit">Entrar</button>
      </form>
      <div style="display:flex;justify-content:space-between;margin-top:12px;flex-wrap:wrap;gap:6px">
        <button class="bt bt-link" id="ir-rec">Esqueci minha senha</button><button class="bt bt-link" id="ir-cad">Criar conta</button></div>${SELO}`);
    const f = $('#f-login');
    const v = ligarForm(f, { cpf: { mascara: V.mascaras.cpf, valida: x => V.cpf(x) ? '' : 'CPF inválido.' } });
    const ult = localStorage.getItem('prumo_ultimo_cpf'); if (ult) { f.cpf.value = V.mascaras.cpf(ult); }
    (ult ? f.senha : f.cpf).focus();
    f.addEventListener('submit', async e => {
      e.preventDefault(); if (!v.validar()) return;
      const b = f.querySelector('button[type=submit]');
      await ocupado(b, async () => {
        const r = await Dados.entrar(f.cpf.value, f.senha.value);
        if (!r.ok) { v.erro('senha', r.erro); f.senha.select(); return; }
        localStorage.setItem('prumo_ultimo_cpf', V.dig(f.cpf.value));
        r.mfa ? telaMfa() : continuar();
      });
    });
    $('#ir-cad').onclick = () => telaCadastro('pix'); $('#ir-rec').onclick = telaRecuperar;
  }

  function telaMfa() {
    telaAcesso(`<h2>Verificação em duas etapas</h2><p class="sub">Abra seu aplicativo autenticador e digite o código de 6 números do Prumo.</p>
      <form id="f-mfa" novalidate>${campo({ nome: 'codigo', rotulo: 'Código', obrig: true, attrs: 'inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"' })}
      <button class="bt bt-pri bt-bloco">Confirmar</button></form>
      <button class="bt bt-link" id="mfa-volta" style="margin-top:10px">Voltar e usar outra conta</button>${SELO}`);
    const f = $('#f-mfa');
    const v = ligarForm(f, { codigo: { mascara: x => V.dig(x).slice(0, 6), valida: x => /^\d{6}$/.test(x) ? '' : 'Digite os 6 números.' } });
    f.codigo.focus();
    f.addEventListener('submit', async e => {
      e.preventDefault(); if (!v.validar()) return;
      await ocupado(f.querySelector('button'), async () => {
        const r = await Dados.verificarMfa(f.codigo.value);
        r.ok ? continuar() : (v.erro('codigo', r.erro), f.codigo.select());
      });
    });
    $('#mfa-volta').onclick = async () => { await Dados.sair(); telaLogin(); };
  }

  async function telaCadastro(modo = 'pix') {
    let cfg = { preco: 0, meses: 12, aberto: true };
    try { cfg = await Dados.configPublica(); } catch { }
    if (!cfg.aberto && modo === 'pix') modo = 'codigo';
    const per = !cfg.meses ? 'vitalício' : cfg.meses === 12 ? '1 ano' : cfg.meses + (cfg.meses === 1 ? ' mês' : ' meses');
    telaAcesso(`<h2>Criar conta</h2><p class="sub">Leva 1 minuto. Todos os dados são conferidos.</p>${AVISO_DEMO}
      <div class="escolha" role="group" aria-label="Forma de acesso">
        <button type="button" data-modo="pix" class="${modo === 'pix' ? 'ativo' : ''}" ${cfg.aberto ? '' : 'disabled title="Vendas pausadas"'}><b>💠 Pagar com PIX</b><small>${esc(UI.moedaTxt(cfg.preco))} · ${esc(per)}</small></button>
        <button type="button" data-modo="codigo" class="${modo === 'codigo' ? 'ativo' : ''}"><b>🎟️ Tenho um código</b><small>Convite gratuito, uso único</small></button></div>
      <form id="f-cad" novalidate>
        <div id="cx-convite" class="${modo === 'codigo' ? '' : 'oculto'}">${campo({ nome: 'convite', rotulo: 'Código de convite', obrig: modo === 'codigo', attrs: 'autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX"' })}</div>
        ${campo({ nome: 'nome', rotulo: 'Nome completo', obrig: true, max: 120, attrs: 'autocomplete="name"' })}
        <div class="grade-2">${campo({ nome: 'cpf', rotulo: 'CPF', obrig: true, attrs: 'inputmode="numeric" autocomplete="username" placeholder="000.000.000-00"' })}
        ${campo({ nome: 'nascimento', rotulo: 'Nascimento', tipo: 'date', obrig: true, attrs: `max="${UI.hoje()}" min="1900-01-01"` })}</div>
        ${campo({ nome: 'email', rotulo: 'E-mail', tipo: 'email', obrig: true, max: 254, attrs: 'autocomplete="email" inputmode="email" placeholder="voce@exemplo.com"' })}
        ${campo({ nome: 'telefone', rotulo: 'Celular', obrig: true, attrs: 'inputmode="tel" autocomplete="tel-national" placeholder="(00) 90000-0000"' })}
        ${campo({ nome: 'senha', rotulo: 'Crie uma senha', tipo: 'senha', obrig: true, auto: 'new-password' })}
        <div class="forca" data-n="0" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="regras" id="regras"></div><div style="height:10px"></div>
        ${campo({ nome: 'senha2', rotulo: 'Repita a senha', tipo: 'senha', obrig: true, auto: 'new-password' })}
        <div data-campo="termos"><label class="check" style="margin-bottom:2px"><input type="checkbox" name="termos"> <span>Li e aceito os <a href="#" id="ver-termos">termos de uso e a política de privacidade</a>.</span></label><small class="msg neg peq"></small></div><div style="height:12px"></div>
        ${Dados.nuvem ? '' : '<label class="check"><input type="checkbox" name="exemplo" checked> <span>Preencher com dados de exemplo (só na demonstração)</span></label>'}
        <button class="bt bt-pri bt-bloco bt-grande" type="submit" id="b-criar">${modo === 'codigo' ? 'Criar minha conta' : 'Criar conta e ir para o pagamento'}</button>
      </form><button class="bt bt-link" id="ir-login" style="margin-top:10px">Já tenho conta — entrar</button>${SELO}`);
    const f = $('#f-cad');
    $$('[data-modo]').forEach(b => b.addEventListener('click', () => {
      modo = b.dataset.modo; $$('[data-modo]').forEach(x => x.classList.toggle('ativo', x === b));
      $('#cx-convite').classList.toggle('oculto', modo !== 'codigo'); f.convite.required = modo === 'codigo';
      $('#b-criar').textContent = modo === 'codigo' ? 'Criar minha conta' : 'Criar conta e ir para o pagamento';
      if (modo === 'codigo') f.convite.focus();
    }));
    const extras = () => [V.dig(f.cpf.value), f.nascimento.value.replace(/-/g, ''), ...f.nome.value.toLowerCase().split(/\s+/).filter(p => p.length >= 4), f.email.value.split('@')[0]];
    const v = ligarForm(f, {
      nome: { valida: x => V.nome(x) ? '' : 'Informe nome e sobrenome, sem números ou símbolos.' },
      cpf: { mascara: V.mascaras.cpf, valida: x => V.cpf(x) ? '' : 'CPF inválido. Confira os números.' },
      nascimento: { valida: x => !V.data(x, { max: UI.hoje() }) ? 'Data inválida.' : V.idade(x) < 12 ? 'É preciso ter pelo menos 12 anos.' : V.idade(x) > 120 ? 'Confira o ano.' : '' },
      email: { valida: x => V.email(x) ? '' : 'E-mail inválido.' },
      telefone: { mascara: V.mascaras.telefone, valida: x => V.celular(x) ? '' : 'Celular inválido. Use DDD + 9 dígitos.' },
      senha: { valida: x => V.senha(x, extras()) ? '' : 'A senha ainda não cumpre todas as regras abaixo.' },
      senha2: { valida: x => x === f.senha.value ? '' : 'As senhas não são iguais.' },
      termos: { sempre: true, valida: () => f.termos.checked ? '' : 'É preciso aceitar os termos.' },
      convite: { mascara: x => x.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12).replace(/(.{4})(?=.)/g, '$1-'), valida: x => modo !== 'codigo' || /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(x) ? '' : 'O código tem 12 letras e números.' },
    });
    const atualizaSenha = () => {
      $('.forca').dataset.n = f.senha.value ? Math.max(1, V.senhaForca(f.senha.value)) : 0;
      $('#regras').innerHTML = V.senhaRegras(f.senha.value, extras()).map(([t, ok]) => `<span class="${ok ? 'ok' : ''}">${t}</span>`).join('');
    };
    f.senha.addEventListener('input', atualizaSenha); atualizaSenha();
    $('#ver-termos').onclick = e => { e.preventDefault(); termos(); };
    $('#ir-login').onclick = () => telaLogin();
    f.addEventListener('submit', async e => {
      e.preventDefault(); if (!v.validar()) return;
      const d = v.valores();
      await ocupado(f.querySelector('button[type=submit]'), async () => {
        if (modo === 'codigo') { const c = await Dados.verificarConvite(d.convite); if (!c.ok) { v.erro('convite', c.erro); f.convite.focus(); return; } }
        const r = await Dados.cadastrar({ ...d, convite: modo === 'codigo' ? d.convite : null, exemplo: !!d.exemplo });
        if (!r.ok) { aviso(r.erro, 'erro'); return; }
        localStorage.setItem('prumo_ultimo_cpf', V.dig(d.cpf));
        if (modo === 'codigo') UI.confete();
        mostrarCodigo(r.codigo, true, () => continuar());
      });
    });
  }

  function mostrarCodigo(codigo, novo, depois) {
    janela({ titulo: novo ? 'Guarde seu código de recuperação' : 'Novo código de recuperação',
      corpo: `<p>Se você esquecer a senha, este código é a <b>única forma</b> de criar uma nova. Ele aparece só agora: anote em papel ou salve num lugar seguro.</p>
        <div class="codigo-rec" id="cod">${esc(codigo || '—')}</div>
        <div class="acoes" style="justify-content:center"><button class="bt bt-sec" id="cp">${ic('copiar', 18)} Copiar</button><button class="bt bt-sec" id="bx">${ic('baixar', 18)} Baixar arquivo</button></div>
        <label class="check" style="margin-top:16px"><input type="checkbox" id="guardei"> <span>Guardei meu código em lugar seguro.</span></label>
        <button class="bt bt-pri bt-bloco" id="cont" disabled>Continuar</button>`,
      aoAbrir: (c, fechar) => {
        c.querySelector('#cp').onclick = () => navigator.clipboard.writeText(codigo).then(() => aviso('Código copiado.', 'ok'));
        c.querySelector('#bx').onclick = () => UI.baixar('prumo-codigo-de-recuperacao.txt', `PRUMO — código de recuperação\r\nCPF: ${V.fmt.cpfOculto(db.perfil?.cpf || localStorage.getItem('prumo_ultimo_cpf'))}\r\nCódigo: ${codigo}\r\nGerado em: ${new Date().toLocaleString('pt-BR')}\r\n\r\nGuarde em lugar seguro. Ele vale uma única vez.`);
        c.querySelector('#guardei').onchange = e => (c.querySelector('#cont').disabled = !e.target.checked);
        c.querySelector('#cont').onclick = fechar;
      },
      aoFechar: () => depois && depois(),
    });
  }

  function telaRecuperar() {
    telaAcesso(`<h2>Criar nova senha</h2><p class="sub">Use o código de recuperação que você guardou ao criar a conta.</p>
      <form id="f-rec" novalidate>
        ${campo({ nome: 'cpf', rotulo: 'CPF', obrig: true, attrs: 'inputmode="numeric" placeholder="000.000.000-00"' })}
        ${campo({ nome: 'codigo', rotulo: 'Código de recuperação', obrig: true, attrs: 'autocapitalize="characters" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX"' })}
        ${campo({ nome: 'senha', rotulo: 'Nova senha', tipo: 'senha', obrig: true, auto: 'new-password' })}
        <div class="regras" id="regras"></div><div style="height:10px"></div>
        ${campo({ nome: 'senha2', rotulo: 'Repita a nova senha', tipo: 'senha', obrig: true, auto: 'new-password' })}
        <button class="bt bt-pri bt-bloco">Salvar nova senha</button></form>
      <p class="peq sub" style="margin-top:14px">Perdeu também o código? Por segurança ninguém consegue ver sua senha. ${Dados.nuvem ? 'Fale com o administrador do Prumo para confirmar sua identidade.' : ''}</p>
      <button class="bt bt-link" id="ir-login">Voltar para entrar</button>${SELO}`);
    const f = $('#f-rec');
    const v = ligarForm(f, {
      cpf: { mascara: V.mascaras.cpf, valida: x => V.cpf(x) ? '' : 'CPF inválido.' },
      codigo: { mascara: V.mascaras.codigo, valida: x => x.replace(/-/g, '').length === 16 ? '' : 'O código tem 16 letras e números.' },
      senha: { valida: x => V.senha(x, [V.dig(f.cpf.value)]) ? '' : 'A senha ainda não cumpre todas as regras.' },
      senha2: { valida: x => x === f.senha.value ? '' : 'As senhas não são iguais.' },
    });
    const regras = () => ($('#regras').innerHTML = V.senhaRegras(f.senha.value, [V.dig(f.cpf.value)]).map(([t, ok]) => `<span class="${ok ? 'ok' : ''}">${t}</span>`).join(''));
    f.senha.addEventListener('input', regras); regras();
    $('#ir-login').onclick = () => telaLogin();
    f.addEventListener('submit', async e => {
      e.preventDefault(); if (!v.validar()) return;
      await ocupado(f.querySelector('button'), async () => {
        const r = await Dados.redefinir(f.cpf.value, f.codigo.value, f.senha.value);
        if (!r.ok) { aviso(r.erro, 'erro'); return; }
        aviso('Senha alterada! Entre com a nova senha e gere um novo código de recuperação no seu perfil.', 'ok');
        telaLogin();
      });
    });
  }

  function termos() {
    janela({ titulo: 'Termos de uso e privacidade', corpo: `<div class="peq" style="display:grid;gap:10px">
      <p><b>O que é o Prumo.</b> Um aplicativo gratuito para organizar suas finanças pessoais. Ele não movimenta dinheiro, não acessa sua conta bancária e não dá recomendação de investimento.</p>
      <p><b>Quais dados guardamos.</b> Nome, CPF, data de nascimento, e-mail e celular (para identificar você), e as informações financeiras que você mesmo cadastrar.</p>
      <p><b>Para que usamos.</b> Só para fazer o aplicativo funcionar para você. Não vendemos, não compartilhamos e não usamos para publicidade.</p>
      <p><b>Como protegemos.</b> Conexão criptografada (HTTPS), senha guardada apenas como código irreversível (hash), regras no banco de dados que impedem qualquer pessoa de ver dados de outra, limite de tentativas de acesso, saída automática por inatividade, verificação em duas etapas opcional e histórico de atividades.</p>
      <p><b>Seus direitos (LGPD — Lei 13.709/2018).</b> Você pode ver, corrigir e baixar todos os seus dados, e excluir sua conta a qualquer momento pela tela "Perfil e segurança". A exclusão apaga tudo de forma definitiva.</p>
      <p><b>Sua parte.</b> Use uma senha forte e só sua, guarde o código de recuperação e saia do aplicativo em aparelhos de outras pessoas.</p></div>` });
  }

  // =================== APLICATIVO ===================
  const MENU = [
    ['painel', 'Painel', 'painel'], ['pagar', 'Contas a pagar', 'pagar'], ['receber', 'Contas a receber', 'receber'], ['contas', 'Contas e cartões', 'contas'],
    ['orcamentos', 'Orçamentos', 'orc'], ['metas', 'Metas e investimentos', 'metas'], ['relatorios', 'Relatórios', 'relat'],
    '-', ['cadastros', 'Categorias e favorecidos', 'cad'], ['importar', 'Importar extrato', 'importar'], ['simuladores', 'Simuladores', 'simul'], ['perfil', 'Perfil e segurança', 'perfil'], ['admin', 'Administração', 'escudo'],
  ];
  // "Perfil e segurança" abre pela foto, no alto da tela, por isso não aparece no menu
  const menuVisivel = () => MENU.filter(m => m === '-' || (m[0] !== 'perfil' && (m[0] !== 'admin' || db.perfil?.admin)));
  const NAV_BAIXO = [['painel', 'Painel', 'painel'], ['pagar', 'A pagar', 'pagar'], ['receber', 'A receber', 'receber'], ['contas', 'Contas', 'contas']];
  const ANTIGAS = { lancamentos: 'pagar', agenda: 'pagar' };   // endereços da versão anterior

  // ---------- Instalar no celular ----------
  // Android/Chrome avisa que dá para instalar (guardamos o aviso para o nosso botão); no iPhone é pelo Safari, à mão.
  let pedidoInstalar = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; });
  addEventListener('appinstalled', () => { pedidoInstalar = null; aviso('Prumo instalado! Procure o ícone na tela do celular.', 'ok'); });
  function instalado() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  async function instalarApp() {
    if (pedidoInstalar) { const p = pedidoInstalar; pedidoInstalar = null; p.prompt(); try { await p.userChoice; } catch { } return; }
    const ua = navigator.userAgent, iphone = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const dentroDeApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)|GSA\//i.test(ua);
    const passo = (n, t) => `<div class="item"><span class="ic" style="background:var(--ouro-cla);color:var(--ouro-esc);font-weight:800">${n}</span><span class="meio"><b>${t}</b></span></div>`;
    const link = location.origin + location.pathname;
    let corpo;
    if (dentroDeApp) corpo = `<div class="dica alerta"><span>⚠️</span><span>Você abriu o Prumo <b>dentro de outro aplicativo</b> (WhatsApp, Instagram…). Por aí não dá para instalar.</span></div>
      <div class="lista">${passo(1, 'Copie o endereço do Prumo no botão abaixo')}${passo(2, iphone ? 'Abra o Safari e cole o endereço' : 'Abra o Google Chrome e cole o endereço')}${passo(3, 'Toque de novo em “Instalar o aplicativo no celular”')}</div>`;
    else if (iphone) corpo = `<p class="sub">No iPhone a instalação é feita pelo <b>Safari</b>:</p><div class="lista">${passo(1, 'Abra este endereço no Safari (não no Chrome)')}${passo(2, 'Toque no botão Compartilhar ⬆️ (embaixo, no meio)')}${passo(3, 'Role e toque em “Adicionar à Tela de Início”')}${passo(4, 'Toque em “Adicionar”, no canto de cima')}</div>`;
    else corpo = `<p class="sub">No Android, pelo <b>Google Chrome</b>:</p><div class="lista">${passo(1, 'Toque nos três pontinhos ⋮ no canto de cima')}${passo(2, 'Toque em “Instalar app” ou “Adicionar à tela inicial”')}${passo(3, 'Confirme em “Instalar”')}</div><p class="peq sub">Se a opção não aparecer, atualize o Chrome na Play Store e abra o endereço de novo.</p>`;
    janela({ titulo: 'Instalar o Prumo no celular', corpo: `${corpo}<div class="acoes"><button class="bt bt-sec" id="copiar-end">${ic('copiar', 18)} Copiar endereço</button></div>`,
      aoAbrir: (cx) => { cx.querySelector('#copiar-end').onclick = async () => { try { await navigator.clipboard.writeText(link); aviso('Endereço copiado.', 'ok'); } catch { aviso(link); } }; } });
  }

  // Botão "+" só onde faz sentido lançar algo
  const FAB = { pagar: ['Nova despesa', 'fab-despesa', () => Telas.novaDespesa()], receber: ['Nova receita', 'fab-receita', () => Telas.novaReceita()],
    painel: ['Lançar despesa ou receita', '', () => escolherLancamento()],
    metas: ['Nova meta ou investimento', 'fab-meta', () => $('#n-meta')?.click()],
    cadastros: ['Novo cadastro', '', () => ($('#n-cat') || $('#n-fav'))?.click()] };
  function escolherLancamento() {
    janela({ titulo: 'O que você quer lançar?', corpo: `<div class="escolha-lanc">
      <button class="cartao-lanc despesa" data-q="d"><span class="ico">${ic('pagar', 26)}</span><b>Despesa</b><small>Conta, compra ou pagamento</small></button>
      <button class="cartao-lanc receita" data-q="r"><span class="ico">${ic('receber', 26)}</span><b>Receita</b><small>Salário, venda ou recebimento</small></button></div>`,
      aoAbrir: (c, fechar) => c.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { fechar(); b.dataset.q === 'd' ? Telas.novaDespesa() : Telas.novaReceita(); }) });
  }

  // Foto (ou inicial) do usuário
  const avatarHtml = (p, cls = '') => p?.prefs?.foto ? `<img class="foto ${cls}" src="${esc(p.prefs.foto)}" alt="">` : `<span class="inicial ${cls}">${esc((p?.nome || '?').trim()[0].toUpperCase())}</span>`;
  function nomePlano(p) {
    if (!Dados.nuvem) return 'Demonstração';
    const ate = p.acesso_ate;
    if (p.admin) return 'Administrador';
    if (!ate) return 'Plano vitalício';
    return `Plano ativo até ${UI.dataBR(ate)}`;
  }
  function menuPerfil() {
    const ant = $('.pop-perfil'); if (ant) { ant.remove(); return; }
    const p = db.perfil, b = $('#b-perfil'), r = b.getBoundingClientRect();
    const pop = document.createElement('div'); pop.className = 'pop-perfil'; pop.setAttribute('role', 'menu');
    pop.style.top = `${r.bottom + 8}px`; pop.style.right = `${Math.max(8, innerWidth - r.right)}px`;
    pop.innerHTML = `<div class="pp-cab"><button class="pp-foto" id="pp-foto" title="Alterar foto" aria-label="Alterar foto do perfil">${avatarHtml(p)}<span class="pp-cam">${ic('camera', 14)}</span></button>
        <div class="pp-id"><b>${esc(p.nome)}</b><small>${esc(p.email || '')}</small><span class="pp-plano ${p.admin ? 'adm' : ''}">${p.admin ? '🛡️' : '💎'} ${esc(nomePlano(p))}</span></div></div>
      <div class="pp-acoes"><button role="menuitem" id="pp-trocar">${ic('camera', 18)} ${p.prefs?.foto ? 'Trocar foto' : 'Colocar foto'}</button>
        ${p.prefs?.foto ? `<button role="menuitem" id="pp-tirar">${ic('lixo', 18)} Remover foto</button>` : ''}
        ${instalado() ? '' : `<button role="menuitem" id="pp-instalar">${ic('celular', 18)} Instalar no celular</button>`}
        <a role="menuitem" href="#/perfil" id="pp-perfil">${ic('perfil', 18)} Meus dados e segurança</a>
        <button role="menuitem" class="pp-sair" id="pp-sair">${ic('sair', 18)} Sair</button></div>
      <input type="file" accept="image/*" id="pp-arquivo" hidden>`;
    document.body.appendChild(pop);
    const fechar = () => { pop.remove(); removeEventListener('pointerdown', fora, true); };
    const fora = e => { if (!pop.contains(e.target) && !b.contains(e.target)) fechar(); };
    setTimeout(() => addEventListener('pointerdown', fora, true), 0);
    const arq = pop.querySelector('#pp-arquivo');
    pop.querySelector('#pp-foto').onclick = pop.querySelector('#pp-trocar').onclick = () => arq.click();
    arq.onchange = async () => { const f = arq.files[0]; if (!f) return;
      try { const foto = await reduzirFoto(f); await Dados.salvarPerfil({ prefs: { ...(db.perfil.prefs || {}), foto } }); atualizarAvatar(); aviso('Foto atualizada!', 'ok'); fechar(); }
      catch (e) { aviso(e.message || 'Não foi possível usar essa imagem.', 'erro'); } };
    const tirar = pop.querySelector('#pp-tirar');
    if (tirar) tirar.onclick = async () => { const { foto, ...resto } = db.perfil.prefs || {}; try { await Dados.salvarPerfil({ prefs: resto }); atualizarAvatar(); fechar(); } catch (e) { aviso(e.message, 'erro'); } };
    pop.querySelector('#pp-perfil').onclick = fechar;
    const inst = pop.querySelector('#pp-instalar'); if (inst) inst.onclick = () => { fechar(); instalarApp(); };
    pop.querySelector('#pp-sair').onclick = () => { fechar(); sair(); };
  }
  // Recorta a foto em quadrado e reduz para ficar leve (fica guardada no seu perfil, não vai para nenhum outro serviço)
  function reduzirFoto(arquivo) {
    return new Promise((ok, erro) => {
      if (!/^image\//.test(arquivo.type)) return erro(new Error('Escolha um arquivo de imagem.'));
      if (arquivo.size > 15e6) return erro(new Error('Imagem grande demais (máximo 15 MB).'));
      const img = new Image(), url = URL.createObjectURL(arquivo);
      img.onload = () => {
        const t = 112, c = document.createElement('canvas'); c.width = c.height = t;
        const lado = Math.min(img.width, img.height), g = c.getContext('2d');
        g.drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, t, t);
        URL.revokeObjectURL(url);
        let q = .8, d = c.toDataURL('image/jpeg', q);
        while (d.length > 6500 && q > .3) { q -= .1; d = c.toDataURL('image/jpeg', q); }
        d.length > 7000 ? erro(new Error('Não foi possível reduzir a imagem.')) : ok(d);
      };
      img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('Não foi possível abrir essa imagem.')); };
      img.src = url;
    });
  }
  function atualizarAvatar() { const b = $('#b-perfil'); if (b) b.innerHTML = avatarHtml(db.perfil); }

  // Rodapé do menu: proteção, conexão e alterações aguardando envio
  function rodape() {
    const s = Dados.estadoSync(), el = $('#rodape-status'); if (!el) return;
    let cor = 'ok', titulo = 'Protegido e sincronizado', det = s.ultimaSync ? 'Enviado às ' + s.ultimaSync.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : 'Dados criptografados na nuvem', icone = 'escudo';
    if (!Dados.nuvem) { cor = 'aviso'; titulo = 'Modo demonstração'; det = 'Dados só neste navegador'; icone = 'alerta'; }
    else if (!s.online) { cor = 'off'; titulo = 'Sem internet'; det = s.pendentes ? `${s.pendentes} alteração(ões) aguardando envio` : 'Usando a cópia deste aparelho'; icone = 'semrede'; }
    else if (s.sincronizando) { cor = 'sync'; titulo = 'Enviando alterações…'; det = `${s.pendentes} na fila`; icone = 'nuvem'; }
    else if (s.pendentes) { cor = 'sync'; titulo = 'Alterações na fila'; det = `${s.pendentes} aguardando envio`; icone = 'nuvem'; }
    el.className = 'rodape ' + cor;
    el.innerHTML = `<span class="rd-ic">${ic(icone, 16)}</span><span class="rd-txt"><b>${titulo}</b><small>${esc(det)}</small></span><span class="rd-ver">v${VERSAO}</span>`;
    const t = $('#topo-rede'); if (t) { t.hidden = s.online || !Dados.nuvem; t.title = det; }
  }
  addEventListener('prumo-estado', rodape);
  addEventListener('prumo-sincronizou', e => { rodape(); if (db.perfil) { redesenhar(); aviso(`Conexão de volta: ${e.detail.enviados} alteração(ões) enviada(s) ao banco.`, 'ok'); if (e.detail.erros) aviso(`${e.detail.erros} alteração(ões) feita(s) sem internet não puderam ser salvas.`, 'erro'); } });
  const VERSAO = '2.1.1';

  async function abrirApp() {
    raiz().innerHTML = `<div class="carregando"><img src="img/logo.svg" alt=""><span>Carregando suas finanças…</span></div>`;
    try { await Dados.carregar(); }
    catch (e) { if (!navigator.onLine) { telaLogin('Sem internet e sem cópia dos dados neste aparelho. Conecte-se e entre de novo.'); return; } await Dados.sair(); telaLogin(e.message); return; }
    const p = db.perfil.prefs || {};
    aplicarTema(p.tema);
    estado.privado = !!p.ocultar; document.body.classList.toggle('privado', estado.privado);
    raiz().innerHTML = `<div class="app">
      <nav class="menu" aria-label="Menu principal"><a class="marca" href="#/painel"><img src="img/logo.svg" alt=""><b>prumo<i>.</i></b></a>
        ${menuVisivel().map(m => m === '-' ? '<div class="sep"></div>' : `<a href="#/${m[0]}" data-tela="${m[0]}">${ic(m[2])}<span>${m[1]}</span></a>`).join('')}
        <div class="rodape" id="rodape-status"></div></nav>
      <div class="principal"><header class="topo"><a class="marca" href="#/painel"><img src="img/logo.svg" alt="Prumo"><b>prumo</b></a><h1 id="titulo"></h1>
        <span class="topo-rede" id="topo-rede" hidden>${ic('semrede', 16)} <span>Sem internet</span></span>
        <button class="bt bt-icone" id="b-olho" title="Esconder/mostrar valores" aria-label="Esconder ou mostrar valores">${ic(estado.privado ? 'olhoF' : 'olho')}</button>
        <button class="avatar" id="b-perfil" title="Minha conta" aria-label="Minha conta" aria-haspopup="menu">${avatarHtml(db.perfil)}</button></header>
        <main class="conteudo" id="conteudo" tabindex="-1"></main></div>
      <nav class="nav-baixo" aria-label="Menu">${NAV_BAIXO.map(m => `<a href="#/${m[0]}" data-tela="${m[0]}">${ic(m[2])}<span>${m[1]}</span></a>`).join('')}
        <button id="b-mais">${ic('cad')}<span>Mais</span></button></nav>
      <button class="fab" id="fab" hidden>${ic('mais')}</button></div>`;
    $('#b-perfil').onclick = menuPerfil;
    $('#b-olho').onclick = () => { estado.privado = !estado.privado; document.body.classList.toggle('privado', estado.privado); $('#b-olho').innerHTML = ic(estado.privado ? 'olhoF' : 'olho'); };
    $('#fab').onclick = () => FAB[estado.tela]?.[2]();
    $('#b-mais').onclick = () => janela({ titulo: 'Mais opções', corpo: `<div class="lista">${menuVisivel().filter(m => m !== '-' && !NAV_BAIXO.some(n => n[0] === m[0])).map(m => `<a class="item clicavel" href="#/${m[0]}" style="text-decoration:none;color:inherit"><span class="ic" style="background:var(--petroleo-cla);color:var(--petroleo)">${ic(m[2])}</span><span class="meio"><b>${m[1]}</b></span></a>`).join('')}</div>`,
      aoAbrir: (c, fechar) => c.querySelectorAll('a[href^="#/"]').forEach(a => a.addEventListener('click', fechar)) });
    rodape();
    iniciarInatividade();
    rota();
    const ate = db.perfil.acesso_ate;   // aviso de renovação perto do vencimento
    if (ate && UI.somaDias(UI.hoje(), 15) >= ate) setTimeout(() => aviso(`Seu acesso vence em ${UI.dataBR(ate)}. Renove em Perfil e segurança → Meu plano.`), 1500);
  }

  function aplicarTema(t) {
    const escuro = t === 'escuro' || (!t && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', escuro ? '#070F1E' : '#0B1B33');
  }

  function rota() {
    if (!db.perfil) return;
    let t = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'painel';
    if (ANTIGAS[t]) { location.replace('#/' + ANTIGAS[t]); return; }
    const fn = Telas[t] && MENU.some(m => m[0] === t) && (t !== 'admin' || db.perfil.admin) ? t : 'painel';
    estado.tela = fn;
    const fab = $('#fab'), cfg = FAB[fn];
    fab.hidden = !cfg; if (cfg) { fab.className = 'fab ' + cfg[1]; fab.title = cfg[0]; fab.setAttribute('aria-label', cfg[0]); }
    $('.pop-perfil')?.remove();
    document.querySelectorAll('[data-tela]').forEach(a => a.classList.toggle('ativo', a.dataset.tela === fn));
    const item = MENU.find(m => m[0] === fn);
    $('#titulo').textContent = fn === 'painel' ? `Olá, ${db.perfil.nome.split(' ')[0]}` : item[1];
    document.title = `${item[1]} · Prumo`;
    redesenhar();
    window.scrollTo(0, 0);
  }
  function redesenhar() {
    const c = $('#conteudo'); if (!c) return;
    try { Telas[estado.tela](c); } catch (e) { console.error(e); c.innerHTML = `<div class="vazio"><b>Algo deu errado nesta tela.</b>${esc(e.message)}</div>`; }
  }

  async function sair(motivo) {
    await Dados.sair(motivo);
    pararInatividade();
    location.hash = '';
    telaLogin(motivo === 'Saída por inatividade' ? 'Você saiu automaticamente por ficar sem usar o aplicativo. Entre de novo.' : '');
  }

  // Saída automática por inatividade
  let tInat = null, ultimo = Date.now();
  const marcar = () => (ultimo = Date.now());
  function iniciarInatividade() {
    pararInatividade();
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => addEventListener(e, marcar, { passive: true }));
    tInat = setInterval(() => {
      const min = Number(db.perfil?.prefs?.inatividade) || (window.PRUMO_CONFIG?.INATIVIDADE_MIN ?? 15);
      if (Date.now() - ultimo > min * 60e3 && navigator.onLine) sair('Saída por inatividade');
    }, 20e3);
  }
  function pararInatividade() { clearInterval(tInat); ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => removeEventListener(e, marcar)); }
  document.addEventListener('visibilitychange', () => {   // ao voltar para o app depois de muito tempo
    if (document.visibilityState === 'visible' && db.perfil) {
      const min = Number(db.perfil?.prefs?.inatividade) || 15;
      if (Date.now() - ultimo > min * 60e3 && navigator.onLine) sair('Saída por inatividade');
    }
  });

  async function iniciar() {
    addEventListener('hashchange', rota);
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
    aplicarTema(localStorage.getItem('prumo_tema'));
    try {
      const s = await Dados.sessaoAtual();
      if (s?.precisaMfa) return telaMfa();
      if (s) return continuar();
    } catch { }
    vitrine();
  }

  return { estado, db, r2, soma, porId, calcFatura, saldoConta, saldoTotal, contasAtivas, faturas, faturaAtual, limiteUsado, fechamentoDe, doMes, resumoMes, mesesAte,
    gastoCategoria, pendencias, continuar, natureza, nomeCat, corCat, iconeCat, origem, redesenhar, rota, sair, aplicarTema, mostrarCodigo, termos, iniciar, guardadoMetas, avatarHtml, atualizarAvatar, nomePlano };
})();
