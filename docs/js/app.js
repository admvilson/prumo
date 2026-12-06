/* Prumo — núcleo: acesso (login, cadastro, recuperação, duas etapas), rotas, cálculos financeiros */
'use strict';
const App = (() => {
  const { $, esc, ic, aviso, janela, campo, ligarForm, ocupado } = UI;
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
    return r2(s);
  }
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

  const nomeCat = id => porId('categorias', id)?.nome || 'Sem categoria';
  const corCat = id => porId('categorias', id)?.cor || '#8D98A0';
  const iconeCat = id => porId('categorias', id)?.icone || '•';
  function origem(l) {
    if (l.tipo === 'transferencia') return `${porId('contas', l.conta_id)?.nome || '?'} → ${porId('contas', l.conta_destino_id)?.nome || '?'}`;
    if (l.cartao_id) return '💳 ' + (porId('cartoes', l.cartao_id)?.nome || 'Cartão');
    return porId('contas', l.conta_id)?.nome || '';
  }

  // =================== ACESSO ===================
  const ARTE = `<div class="acesso-arte"><a class="marca" href="#"><img src="img/logo.svg" alt=""><b>prumo<i>.</i></b></a>
    <div><h1>Suas finanças <em>no prumo</em>, de qualquer lugar.</h1>
    <p>Controle de contas, cartões, orçamentos e metas, com a segurança de um banco e sem custo.</p>
    <ul><li>Saldo real e previsto, mês a mês</li><li>Faturas de cartão calculadas sozinhas</li><li>Orçamento por categoria e alertas</li><li>Metas, relatórios e simuladores</li></ul></div>
    <small style="color:#7FA5AE">Seus dados são criptografados e só você tem acesso.</small><div class="linha-prumo"></div><div class="peso"></div></div>`;
  const AVISO_DEMO = Dados.nuvem ? '' : `<div class="aviso-demo"><b>Modo demonstração.</b> Os dados ficam guardados só neste navegador. Crie uma conta de teste para conhecer o Prumo.</div>`;
  const SELO = `<div class="selo-seg">${ic('cadeado', 15)} Conexão protegida · senha criptografada · LGPD</div>`;

  function telaAcesso(conteudo) {
    document.body.classList.remove('privado');
    raiz().innerHTML = `<div class="acesso">${ARTE}<div class="acesso-form"><div class="cartao-acesso">${conteudo}</div></div></div>`;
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
        <button class="bt bt-link" id="ir-rec">Esqueci minha senha</button><button class="bt bt-link" id="ir-cad">Criar conta grátis</button></div>${SELO}`);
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
        r.mfa ? telaMfa() : abrirApp();
      });
    });
    $('#ir-cad').onclick = telaCadastro; $('#ir-rec').onclick = telaRecuperar;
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
        r.ok ? abrirApp() : (v.erro('codigo', r.erro), f.codigo.select());
      });
    });
    $('#mfa-volta').onclick = async () => { await Dados.sair(); telaLogin(); };
  }

  function telaCadastro() {
    telaAcesso(`<h2>Criar conta</h2><p class="sub">Leva 1 minuto. Todos os dados são conferidos.</p>${AVISO_DEMO}
      <form id="f-cad" novalidate>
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
        <button class="bt bt-pri bt-bloco" type="submit">Criar minha conta</button>
      </form><button class="bt bt-link" id="ir-login" style="margin-top:10px">Já tenho conta — entrar</button>${SELO}`);
    const f = $('#f-cad');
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
        const r = await Dados.cadastrar({ ...d, exemplo: !!d.exemplo });
        if (!r.ok) { aviso(r.erro, 'erro'); return; }
        localStorage.setItem('prumo_ultimo_cpf', V.dig(d.cpf));
        mostrarCodigo(r.codigo, true, () => abrirApp());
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
    ['painel', 'Painel', 'painel'], ['lancamentos', 'Lançamentos', 'lanc'], ['contas', 'Contas e cartões', 'contas'], ['agenda', 'Contas a pagar', 'agenda'],
    ['orcamentos', 'Orçamentos', 'orc'], ['metas', 'Metas', 'metas'], ['relatorios', 'Relatórios', 'relat'],
    '-', ['cadastros', 'Categorias e favorecidos', 'cad'], ['importar', 'Importar extrato', 'importar'], ['simuladores', 'Simuladores', 'simul'], ['perfil', 'Perfil e segurança', 'perfil'],
  ];
  const NAV_BAIXO = [['painel', 'Painel', 'painel'], ['lancamentos', 'Lançamentos', 'lanc'], ['agenda', 'A pagar', 'agenda'], ['contas', 'Contas', 'contas']];

  async function abrirApp() {
    raiz().innerHTML = `<div class="carregando"><img src="img/logo.svg" alt=""><span>Carregando suas finanças…</span></div>`;
    try { await Dados.carregar(); }
    catch (e) { await Dados.sair(); telaLogin(e.message); return; }
    const p = db.perfil.prefs || {};
    aplicarTema(p.tema);
    estado.privado = !!p.ocultar; document.body.classList.toggle('privado', estado.privado);
    raiz().innerHTML = `<div class="app">
      <nav class="menu" aria-label="Menu principal"><a class="marca" href="#/painel"><img src="img/logo.svg" alt=""><b>prumo<i>.</i></b></a>
        ${MENU.map(m => m === '-' ? '<div class="sep"></div>' : `<a href="#/${m[0]}" data-tela="${m[0]}">${ic(m[2])}<span>${m[1]}</span></a>`).join('')}
        <a href="#" id="m-sair">${ic('sair')}<span>Sair</span></a>
        <div class="rodape">${Dados.nuvem ? '🔒 Dados na nuvem, protegidos' : '⚠️ Modo demonstração'}<br>Prumo · versão 1.0</div></nav>
      <div class="principal"><header class="topo"><a class="marca" href="#/painel"><img src="img/logo.svg" alt="Prumo"><b>prumo</b></a><h1 id="titulo"></h1>
        <button class="bt bt-icone" id="b-olho" title="Esconder/mostrar valores" aria-label="Esconder ou mostrar valores">${ic(estado.privado ? 'olhoF' : 'olho')}</button>
        <button class="avatar" id="b-perfil" title="Perfil" aria-label="Perfil">${esc((db.perfil.nome || '?').trim()[0].toUpperCase())}</button></header>
        <main class="conteudo" id="conteudo" tabindex="-1"></main></div>
      <nav class="nav-baixo" aria-label="Menu">${NAV_BAIXO.map(m => `<a href="#/${m[0]}" data-tela="${m[0]}">${ic(m[2])}<span>${m[1]}</span></a>`).join('')}
        <button id="b-mais">${ic('cad')}<span>Mais</span></button></nav>
      <button class="fab" id="fab" title="Novo lançamento" aria-label="Novo lançamento">${ic('mais')}</button></div>`;
    $('#m-sair').onclick = e => { e.preventDefault(); sair(); };
    $('#b-perfil').onclick = () => (location.hash = '#/perfil');
    $('#b-olho').onclick = () => { estado.privado = !estado.privado; document.body.classList.toggle('privado', estado.privado); $('#b-olho').innerHTML = ic(estado.privado ? 'olhoF' : 'olho'); };
    $('#fab').onclick = () => Telas.formLancamento();
    $('#b-mais').onclick = () => janela({ titulo: 'Mais opções', corpo: `<div class="lista">${MENU.filter(m => m !== '-' && !NAV_BAIXO.some(n => n[0] === m[0])).map(m => `<a class="item clicavel" href="#/${m[0]}" style="text-decoration:none;color:inherit"><span class="ic" style="background:var(--petroleo-cla);color:var(--petroleo)">${ic(m[2])}</span><span class="meio"><b>${m[1]}</b></span></a>`).join('')}
      <a class="item clicavel" href="#" id="mm-sair" style="text-decoration:none;color:inherit"><span class="ic" style="background:var(--coral-cla);color:var(--coral)">${ic('sair')}</span><span class="meio"><b>Sair</b></span></a></div>`,
      aoAbrir: (c, fechar) => { c.querySelectorAll('a[href^="#/"]').forEach(a => a.addEventListener('click', fechar)); c.querySelector('#mm-sair').onclick = e => { e.preventDefault(); fechar(); sair(); }; } });
    iniciarInatividade();
    rota();
  }

  function aplicarTema(t) {
    const escuro = t === 'escuro' || (!t && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', escuro ? '#0C1418' : '#0E4A5A');
  }

  function rota() {
    if (!db.perfil) return;
    const t = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'painel';
    const fn = Telas[t] ? t : 'painel';
    estado.tela = fn;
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
      if (Date.now() - ultimo > min * 60e3) sair('Saída por inatividade');
    }, 20e3);
  }
  function pararInatividade() { clearInterval(tInat); ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => removeEventListener(e, marcar)); }
  document.addEventListener('visibilitychange', () => {   // ao voltar para o app depois de muito tempo
    if (document.visibilityState === 'visible' && db.perfil) {
      const min = Number(db.perfil?.prefs?.inatividade) || 15;
      if (Date.now() - ultimo > min * 60e3) sair('Saída por inatividade');
    }
  });

  async function iniciar() {
    addEventListener('hashchange', rota);
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
    aplicarTema(localStorage.getItem('prumo_tema'));
    try {
      const s = await Dados.sessaoAtual();
      if (s?.precisaMfa) return telaMfa();
      if (s) return abrirApp();
    } catch { }
    telaLogin();
  }

  return { estado, db, r2, soma, porId, calcFatura, saldoConta, saldoTotal, contasAtivas, faturas, faturaAtual, limiteUsado, fechamentoDe, doMes, resumoMes, mesesAte,
    gastoCategoria, pendencias, nomeCat, corCat, iconeCat, origem, redesenhar, rota, sair, aplicarTema, mostrarCodigo, termos, iniciar };
})();
