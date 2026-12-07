/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — camada de dados: Supabase (nuvem) ou modo demonstração (neste aparelho) */
'use strict';
const TABELAS = ['contas', 'cartoes', 'categorias', 'favorecidos', 'lancamentos', 'orcamentos', 'metas', 'aportes', 'dividas', 'bens'];
const TABELAS_NOVAS = ['dividas', 'bens'];   // criadas na versão 2.2 (se o banco ainda não tiver, a tela fica vazia)

const Dados = (() => {
  const C = window.PRUMO_CONFIG || {};
  const nuvem = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase);
  const sb = nuvem ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'prumo-sessao' },
    db: { schema: 'prumo' },
  }) : null;

  const db = { perfil: null };
  TABELAS.forEach(t => (db[t] = []));

  const msgErro = e => {
    const m = String(e?.message || e || '');
    if (/fetch|network|Failed/i.test(m)) return 'Sem conexão com a internet. Tente de novo.';
    if (/duplicate key|already registered|already exists|unique/i.test(m)) return 'Já existe um cadastro com esses dados.';
    if (/Database error saving new user/i.test(m)) return 'Não foi possível criar a conta: CPF ou e-mail já cadastrado, ou dados inválidos.';
    if (/violates check constraint/i.test(m)) return 'Algum campo tem um valor que não é aceito. Confira os dados.';
    if (/Referência inválida/i.test(m)) return 'Conta, cartão ou categoria inválida.';
    if (/JWT|expired|not authorized|permission|row-level/i.test(m)) return 'Sua sessão expirou. Entre de novo.';
    if (/weak|password/i.test(m)) return 'A senha não atende às regras de segurança.';
    if (/rate limit|too many/i.test(m)) return 'Muitas tentativas. Aguarde alguns minutos.';
    return m || 'Algo deu errado. Tente de novo.';
  };

  // =================== MODO DEMONSTRAÇÃO ===================
  const DK = 'prumo_demo_v2';
  const novoDemo = () => ({ usuarios: [], dados: {}, sessao: null, pagamentos: [],
    venda: { preco: 29.9, meses: 12, chave_pix: 'prumo.demonstracao@exemplo.com.br', recebedor: 'PRUMO DEMONSTRACAO', cidade: 'SALVADOR', whatsapp: null, aberto: true },
    codigos: [{ codigo: 'DEMO-PRUM-2026', meses: 12, obs: 'Código de demonstração', criado_em: new Date().toISOString(), usado_por: null, usado_em: null, cancelado: false }] });
  const demo = {
    ler() { try { return JSON.parse(localStorage.getItem(DK)) || novoDemo(); } catch { return novoDemo(); } },
    gravar(s) { localStorage.setItem(DK, JSON.stringify(s)); },
    async hash(t) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('prumo:' + t));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    },
  };
  const uuid = () => crypto.randomUUID();
  const hoje = () => new Date().toISOString().slice(0, 10);

  function semente(uid) {
    const agora = new Date().toISOString();
    const FIXOS = ['Salário', 'Moradia', 'Saúde', 'Educação', 'Contas da casa', 'Assinaturas', 'Dívidas e juros'];
    const cat = (nome, tipo, grupo, cor, icone) => ({ id: uuid(), user_id: uid, nome, tipo, grupo, natureza: FIXOS.includes(nome) ? 'fixo' : 'variavel', cor, icone, ativa: true, criado_em: agora });
    const categorias = [
      cat('Salário', 'receita', null, '#1E9E6A', '💼'), cat('Renda extra', 'receita', null, '#2BB3A3', '✨'),
      cat('Rendimentos', 'receita', null, '#3A7BD5', '📈'), cat('Outras receitas', 'receita', null, '#7A8B94', '➕'),
      cat('Moradia', 'despesa', 'essencial', '#0E4A5A', '🏠'), cat('Mercado', 'despesa', 'essencial', '#E2574C', '🛒'),
      cat('Transporte', 'despesa', 'essencial', '#3A7BD5', '🚗'), cat('Saúde', 'despesa', 'essencial', '#1E9E6A', '🩺'),
      cat('Educação', 'despesa', 'essencial', '#6B5BD2', '📚'), cat('Contas da casa', 'despesa', 'essencial', '#2B8FB3', '💡'),
      cat('Restaurantes', 'despesa', 'estilo', '#E8833A', '🍽️'), cat('Lazer', 'despesa', 'estilo', '#D04E8A', '🎉'),
      cat('Compras', 'despesa', 'estilo', '#A2664A', '🛍️'), cat('Assinaturas', 'despesa', 'estilo', '#5E6B75', '📺'),
      cat('Cuidados pessoais', 'despesa', 'estilo', '#C9A227', '💇'),
      cat('Dívidas e juros', 'despesa', 'essencial', '#8C2F39', '⚠️'), cat('Outras despesas', 'despesa', 'estilo', '#7A8B94', '📦'),
    ];
    return { categorias, contas: [{ id: uuid(), user_id: uid, nome: 'Carteira', tipo: 'carteira', banco: null, saldo_inicial: 0, cor: '#E2A93B', ativa: true, criado_em: agora }],
      cartoes: [], favorecidos: [], lancamentos: [], orcamentos: [], metas: [], aportes: [], dividas: [], bens: [], auditoria: [] };
  }

  // Exemplo com movimentação de 6 meses, para a demonstração já mostrar gráficos
  function exemplo(uid, d) {
    const agora = new Date().toISOString();
    const C = n => d.categorias.find(c => c.nome === n).id;
    const banco = { id: uuid(), user_id: uid, nome: 'Conta corrente', tipo: 'corrente', banco: 'Banco do Brasil', saldo_inicial: 2350, cor: '#0E4A5A', ativa: true, criado_em: agora };
    const poup = { id: uuid(), user_id: uid, nome: 'Reserva de emergência', tipo: 'poupanca', banco: 'Caixa', saldo_inicial: 6800, cor: '#1E9E6A', ativa: true, criado_em: agora };
    d.contas.push(banco, poup);
    const cartao = { id: uuid(), user_id: uid, nome: 'Cartão Roxo', bandeira: 'mastercard', limite: 4500, dia_fechamento: 3, dia_vencimento: 10, conta_id: banco.id, cor: '#5B3C88', ativo: true, criado_em: agora };
    d.cartoes.push(cartao);
    const L = (tipo, descricao, valor, data, cat, extra = {}) => d.lancamentos.push({
      id: uuid(), user_id: uid, tipo, descricao, valor, data, pago: data <= hoje(), data_pagamento: data <= hoje() ? data : null,
      conta_id: banco.id, conta_destino_id: null, cartao_id: null, fatura: null, categoria_id: cat ? C(cat) : null, favorecido_id: null,
      grupo: null, parcela: null, parcelas: null, tags: [], obs: null, fitid: null, criado_em: agora, atualizado_em: agora, ...extra });
    const h = new Date();
    for (let k = -5; k <= 1; k++) {
      const base = new Date(h.getFullYear(), h.getMonth() + k, 1);
      const ym = base.toISOString().slice(0, 7);
      const dia = n => `${ym}-${String(n).padStart(2, '0')}`;
      const varia = (v, p = .15) => Math.round(v * (1 - p + Math.random() * p * 2) * 100) / 100;
      L('receita', 'Salário', 6200, dia(5), 'Salário');
      if (k % 2 === 0) L('receita', 'Projeto freelance', varia(900, .4), dia(18), 'Renda extra');
      L('despesa', 'Aluguel', 1800, dia(8), 'Moradia');
      L('despesa', 'Energia elétrica', varia(210), dia(12), 'Contas da casa');
      L('despesa', 'Internet', 119.9, dia(15), 'Contas da casa');
      L('despesa', 'Plano de saúde', 480, dia(10), 'Saúde');
      L('despesa', 'Faculdade', 690, dia(7), 'Educação');
      L('transferencia', 'Guardar para reserva', 500, dia(6), null, { conta_destino_id: poup.id });
      const fat = (data) => App.calcFatura(cartao, data);
      [['Supermercado', 'Mercado', 620, 4], ['Feira', 'Mercado', 140, 13], ['Combustível', 'Transporte', 260, 9], ['Restaurante', 'Restaurantes', 180, 16],
       ['Cinema', 'Lazer', 90, 21], ['Streaming', 'Assinaturas', 55.9, 2], ['Farmácia', 'Saúde', 85, 19], ['Aplicativo de transporte', 'Transporte', 75, 24]]
        .forEach(([desc, cat, v, dd]) => {
          const data = dia(dd);
          L('despesa', desc, varia(v), data, cat, { conta_id: null, cartao_id: cartao.id, fatura: fat(data), pago: false, data_pagamento: null });
        });
    }
    // faturas já vencidas ficam pagas
    const faturas = [...new Set(d.lancamentos.filter(l => l.cartao_id).map(l => l.fatura))].sort();
    faturas.filter(f => f < hoje()).forEach(f => {
      const itens = d.lancamentos.filter(l => l.cartao_id && l.fatura === f);
      itens.forEach(l => { l.pago = true; l.data_pagamento = f; });
      const total = Math.round(itens.reduce((s, l) => s + l.valor, 0) * 100) / 100;
      d.lancamentos.push({ id: uuid(), user_id: uid, tipo: 'fatura', descricao: 'Pagamento da fatura ' + cartao.nome, valor: total, data: f, pago: true, data_pagamento: f,
        conta_id: banco.id, conta_destino_id: null, cartao_id: cartao.id, fatura: f, categoria_id: null, favorecido_id: null, grupo: null, parcela: null, parcelas: null, tags: [], obs: null, fitid: null, criado_em: agora, atualizado_em: agora });
    });
    const meta = { id: uuid(), user_id: uid, nome: 'Viagem de férias', valor_alvo: 8000, prazo: new Date(h.getFullYear() + 1, 6, 1).toISOString().slice(0, 10), icone: '✈️', cor: '#3A7BD5', concluida: false, criado_em: agora };
    const meta2 = { id: uuid(), user_id: uid, nome: 'Trocar de carro', valor_alvo: 30000, prazo: new Date(h.getFullYear() + 2, 11, 1).toISOString().slice(0, 10), icone: '🚗', cor: '#E2A93B', concluida: false, criado_em: agora };
    d.metas.push(meta, meta2);
    d.aportes.push({ id: uuid(), user_id: uid, meta_id: meta.id, valor: 2400, data: hoje(), obs: null, criado_em: agora },
      { id: uuid(), user_id: uid, meta_id: meta2.id, valor: 5200, data: hoje(), obs: null, criado_em: agora });
    [['Mercado', 900], ['Restaurantes', 250], ['Lazer', 200], ['Transporte', 400]].forEach(([n, v]) =>
      d.orcamentos.push({ id: uuid(), user_id: uid, categoria_id: C(n), valor: v, criado_em: agora }));
    d.favorecidos.push({ id: uuid(), user_id: uid, nome: 'Imobiliária Exemplo Ltda', documento: '11222333000181', email: 'contato@exemplo.com.br', telefone: '7133334444', chave_pix: '11222333000181', obs: 'Aluguel', criado_em: agora });
  }

  function demoAudit(s, uid, acao, tabela = null, registro = null) {
    const d = s.dados[uid]; if (!d) return;
    d.auditoria.unshift({ id: Date.now() + Math.random(), user_id: uid, acao, tabela, registro, ip: 'este aparelho', momento: new Date().toISOString() });
    d.auditoria.length = Math.min(d.auditoria.length, 300);
  }

  // =================== SEM INTERNET ===================
  // Uma cópia dos dados fica neste aparelho. Sem internet, as alterações entram numa fila
  // e são enviadas ao banco sozinhas assim que a conexão volta.
  const ehRede = e => /fetch|network|Failed|Load failed|NetworkError|timeout|ERR_INTERNET|offline/i.test(String(e?.message || e || ''));
  const K = { ultimo: 'prumo_ultimo', cache: u => 'prumo_cache_' + u, fila: u => 'prumo_fila_' + u, sit: u => 'prumo_sit_' + u };
  const off = { uid: null, fila: [], semRede: false, sincronizando: false, ultimaSync: null, erros: 0 };
  const lerJSON = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const avisarEstado = () => dispatchEvent(new CustomEvent('prumo-estado', { detail: estadoSync() }));
  function estadoSync() { return { nuvem, online: navigator.onLine && !off.semRede, pendentes: off.fila.length, sincronizando: off.sincronizando, ultimaSync: off.ultimaSync }; }
  function usarUid(uid) { off.uid = uid; off.fila = (uid && lerJSON(K.fila(uid))) || []; }
  const gravarFila = () => { if (off.uid) localStorage.setItem(K.fila(off.uid), JSON.stringify(off.fila)); avisarEstado(); };
  let tCache = null;
  function guardarCache() {
    if (!nuvem || !off.uid || !db.perfil) return;
    clearTimeout(tCache);
    tCache = setTimeout(() => { try { localStorage.setItem(K.cache(off.uid), JSON.stringify({ em: Date.now(), perfil: db.perfil, familia: db.familia || null, ...Object.fromEntries(TABELAS.map(t => [t, db[t]])) })); localStorage.setItem(K.ultimo, off.uid); } catch { } }, 300);
  }
  function semConexao() { if (!off.semRede) { off.semRede = true; avisarEstado(); } }
  function comConexao() { if (off.semRede) { off.semRede = false; avisarEstado(); } }
  const pareceOffline = () => !navigator.onLine || off.semRede;

  // Repete no banco o que foi feito sem internet, na mesma ordem
  async function sincronizar(recarregar = true) {
    if (!nuvem || off.sincronizando || !off.fila.length || !navigator.onLine) return false;
    off.sincronizando = true; avisarEstado();
    let enviados = 0;
    try {
      while (off.fila.length) {
        const op = off.fila[0];
        try {
          let r;
          if (op.op === 'ins') r = await sb.from(op.t).insert(op.linhas);
          else if (op.op === 'upd') r = await sb.from(op.t).update(op.campos).in('id', op.ids);
          else r = await sb.from(op.t).delete().in('id', op.ids);
          if (r.error) { if (ehRede(r.error)) { semConexao(); break; } off.erros++; console.warn('Prumo: alteração recusada pelo banco', r.error.message); }
        } catch (e) { if (ehRede(e)) { semConexao(); break; } off.erros++; }
        off.fila.shift(); enviados++; gravarFila();
      }
    } finally { off.sincronizando = false; }
    if (!off.fila.length) { comConexao(); off.ultimaSync = new Date(); }
    avisarEstado();
    if (enviados && recarregar) { try { await carregar(); } catch { } dispatchEvent(new CustomEvent('prumo-sincronizou', { detail: { enviados, erros: off.erros } })); off.erros = 0; }
    return enviados > 0;
  }
  addEventListener('online', () => { off.semRede = false; avisarEstado(); sincronizar(true); });
  addEventListener('offline', () => avisarEstado());
  setInterval(() => { if (off.fila.length && navigator.onLine) sincronizar(true); }, 30e3);   // tenta de novo de tempos em tempos

  // =================== AUTENTICAÇÃO ===================
  async function sessaoAtual() {
    if (nuvem) {
      let data = null;
      try { ({ data } = await sb.auth.getSession()); } catch { }
      if (!data?.session) {
        const ult = localStorage.getItem(K.ultimo);   // sem internet: abre com a cópia guardada neste aparelho
        if (pareceOffline() && ult && lerJSON(K.cache(ult))) { usarUid(ult); off.semRede = true; return { uid: ult, offline: true }; }
        return null;
      }
      usarUid(data.session.user.id);
      if (pareceOffline()) return { uid: data.session.user.id, offline: true };
      const aal = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal.data && aal.data.nextLevel === 'aal2' && aal.data.currentLevel !== 'aal2') return { precisaMfa: true };
      return { uid: data.session.user.id };
    }
    const s = demo.ler();
    return s.sessao ? { uid: s.sessao } : null;
  }

  async function entrar(cpf, senha) {
    cpf = V.dig(cpf);
    if (nuvem) {
      const { data, error } = await sb.rpc('login_cpf', { p_cpf: cpf, p_senha: senha });
      if (error) return { ok: false, erro: msgErro(error) };
      if (!data.ok) return data;
      const r = await sb.auth.signInWithPassword({ email: data.email, password: senha });
      if (r.error) return { ok: false, erro: msgErro(r.error) };
      usarUid(r.data.user.id);
      const aal = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal.data && aal.data.nextLevel === 'aal2' && aal.data.currentLevel !== 'aal2') return { ok: true, mfa: true };
      sb.rpc('registrar_evento', { p_acao: 'Entrada no sistema' });
      return { ok: true };
    }
    const s = demo.ler();
    const u = s.usuarios.find(x => x.cpf === cpf);
    const h = await demo.hash(senha);
    if (u) u.tentativas = (u.tentativas || []).filter(t => Date.now() - t < 15 * 60e3);
    if (u && u.tentativas.length >= 5) return { ok: false, erro: 'Muitas tentativas. Aguarde 15 minutos e tente de novo.' };
    if (!u || u.senha !== h) { if (u) { u.tentativas.push(Date.now()); demo.gravar(s); } return { ok: false, erro: 'CPF ou senha incorretos.' }; }
    u.tentativas = []; s.sessao = u.id; demoAudit(s, u.id, 'Entrada no sistema'); demo.gravar(s);
    return { ok: true };
  }

  async function verificarMfa(codigo) {
    const f = await sb.auth.mfa.listFactors();
    const fator = f.data?.totp?.find(x => x.status === 'verified');
    if (!fator) return { ok: false, erro: 'Nenhum aplicativo autenticador cadastrado.' };
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fator.id, code: V.dig(codigo) });
    if (error) return { ok: false, erro: 'Código incorreto ou vencido.' };
    sb.rpc('registrar_evento', { p_acao: 'Entrada no sistema' });
    return { ok: true };
  }

  // Código de convite: confere antes de criar a conta (o banco confere de novo e usa uma única vez)
  async function verificarConvite(cod) {
    cod = String(cod || '').toUpperCase().trim();
    if (nuvem) { const { data, error } = await sb.rpc('verificar_codigo', { p_codigo: cod }); return error ? { ok: false, erro: msgErro(error) } : data; }
    const c = demo.ler().codigos.find(x => x.codigo === cod && !x.usado_por && !x.cancelado);
    return c ? { ok: true, meses: c.meses } : { ok: false, erro: 'Código inválido ou já utilizado.' };
  }

  async function configPublica() {
    if (nuvem) { const { data } = await sb.rpc('config_publica'); return data || { preco: 0, meses: 12, aberto: false }; }
    const v = demo.ler().venda; return { preco: v.preco, meses: v.meses, aberto: v.aberto && !!v.chave_pix, whatsapp: v.whatsapp };
  }

  const txidLocal = () => 'PRUMO' + gerarCodigoLocal().replace(/-/g, '').slice(0, 14);
  const somaMeses = (base, m) => { const d = new Date(Math.max(Date.now(), base ? new Date(base + 'T12:00').getTime() : 0)); d.setMonth(d.getMonth() + m); return d.toISOString().slice(0, 10); };

  async function cadastrar(p) {
    const cpf = V.dig(p.cpf), telefone = V.dig(p.telefone), email = p.email.trim().toLowerCase();
    const codigo = p.convite ? p.convite.toUpperCase().trim() : null;
    if (nuvem) {
      const { data, error } = await sb.auth.signUp({ email, password: p.senha, options: { data: { app: 'prumo', nome: p.nome.trim(), cpf, telefone, nascimento: p.nascimento, ...(codigo ? { codigo } : {}) } } });
      if (error) return { ok: false, erro: /Database error/i.test(error.message) ? (codigo ? 'Não foi possível criar a conta: o código já foi usado, ou CPF/e-mail já estão cadastrados.' : 'Não foi possível criar a conta: CPF ou e-mail já cadastrado.') : msgErro(error) };
      if (!data.session) return { ok: false, erro: 'Conta criada, mas o banco pede confirmação por e-mail. Avise o administrador.' };
      usarUid(data.session.user.id);
      const c = await sb.rpc('gerar_codigo_recuperacao');
      return { ok: true, codigo: c.data };
    }
    const s = demo.ler();
    if (s.usuarios.some(u => u.cpf === cpf || u.email === email)) return { ok: false, erro: 'Já existe um cadastro com esse CPF ou e-mail.' };
    let conv = null;
    if (codigo) { conv = s.codigos.find(x => x.codigo === codigo && !x.usado_por && !x.cancelado); if (!conv) return { ok: false, erro: 'Código inválido ou já utilizado.' }; }
    const id = uuid(), rec = gerarCodigoLocal(), agora = new Date().toISOString();
    s.usuarios.push({ id, cpf, email, senha: await demo.hash(p.senha), rec: await demo.hash(rec.replace(/-/g, '')), recEm: agora });
    s.dados[id] = semente(id);
    const primeiro = s.usuarios.length === 1;   // na demonstração, a 1ª conta vira administradora para testar o painel
    s.dados[id].perfil = { id, nome: p.nome.trim(), cpf, email, telefone, nascimento: p.nascimento || null, prefs: {}, criado_em: agora,
      status: conv ? 'ativo' : 'pendente', acesso_ate: conv ? (conv.meses ? somaMeses(null, conv.meses) : null) : null, admin: primeiro, origem: conv ? 'codigo' : 'pix' };
    if (conv) { conv.usado_por = id; conv.usado_em = agora; }
    else s.pagamentos.push({ id: uuid(), user_id: id, txid: txidLocal(), valor: s.venda.preco, meses: s.venda.meses, status: 'aguardando', criado_em: agora });
    if (p.exemplo) exemplo(id, s.dados[id]);
    s.sessao = id;
    demoAudit(s, id, conv ? 'Conta criada com código de acesso' : 'Conta criada (aguardando pagamento)');
    demo.gravar(s);
    return { ok: true, codigo: rec };
  }

  // ---------- Situação do acesso e pagamento ----------
  async function situacao() {
    if (nuvem) {
      const guardada = () => { const s = off.uid && lerJSON(K.sit(off.uid)); return s ? { ...s, offline: true } : null; };
      if (pareceOffline() && guardada()) return guardada();
      let r; try { r = await sb.rpc('minha_situacao'); } catch (e) { r = { error: e }; }
      if (r.error) { if (ehRede(r.error) && guardada()) { semConexao(); return guardada(); } throw new Error(msgErro(r.error)); }
      if (off.uid && r.data) localStorage.setItem(K.sit(off.uid), JSON.stringify(r.data));
      return r.data;
    }
    const s = demo.ler(), p = s.dados[s.sessao]?.perfil; if (!p) return null;
    const pg = [...s.pagamentos].reverse().find(x => x.user_id === p.id && ['aguardando', 'informado'].includes(x.status));
    return { status: p.status, acesso_ate: p.acesso_ate, admin: p.admin, liberado: p.status === 'ativo' && (!p.acesso_ate || p.acesso_ate >= hoje()),
      pagamento: pg || null, pix: { chave: s.venda.chave_pix, recebedor: s.venda.recebedor, cidade: s.venda.cidade, whatsapp: s.venda.whatsapp } };
  }
  async function informarPagamento(obs) {
    if (nuvem) { const { error } = await sb.rpc('informar_pagamento', { p_obs: obs || null }); if (error) throw new Error(msgErro(error)); return; }
    const s = demo.ler(); s.pagamentos.forEach(x => { if (x.user_id === s.sessao && x.status === 'aguardando') { x.status = 'informado'; x.informado_em = new Date().toISOString(); x.obs_cliente = obs || null; } }); demo.gravar(s);
  }
  async function renovar() {
    if (nuvem) { const { error } = await sb.rpc('renovar_acesso'); if (error) throw new Error(msgErro(error)); return; }
    const s = demo.ler();
    if (!s.pagamentos.some(x => x.user_id === s.sessao && ['aguardando', 'informado'].includes(x.status)))
      s.pagamentos.push({ id: uuid(), user_id: s.sessao, txid: txidLocal(), valor: s.venda.preco, meses: s.venda.meses, status: 'aguardando', criado_em: new Date().toISOString() });
    demo.gravar(s);
  }
  async function usarCodigo(cod) {
    cod = String(cod || '').toUpperCase().trim();
    if (nuvem) { const { data, error } = await sb.rpc('usar_codigo', { p_codigo: cod }); return error ? { ok: false, erro: msgErro(error) } : data; }
    const s = demo.ler(), c = s.codigos.find(x => x.codigo === cod && !x.usado_por && !x.cancelado);
    if (!c) return { ok: false, erro: 'Código inválido ou já utilizado.' };
    const p = s.dados[s.sessao].perfil;
    c.usado_por = p.id; c.usado_em = new Date().toISOString();
    p.status = 'ativo'; p.acesso_ate = c.meses ? somaMeses(p.acesso_ate, c.meses) : null;
    s.pagamentos.forEach(x => { if (x.user_id === p.id && ['aguardando', 'informado'].includes(x.status)) x.status = 'cancelado'; });
    demoAudit(s, p.id, 'Acesso liberado com código'); demo.gravar(s); return { ok: true };
  }

  // ---------- Administrador (não vê as finanças de ninguém) ----------
  const rpcAdm = async (nome, params) => { const { data, error } = await sb.rpc(nome, params); if (error) throw new Error(msgErro(error)); return data; };
  const adm = {
    async resumo() {
      if (nuvem) return rpcAdm('adm_resumo');
      const s = demo.ler(), ps = Object.values(s.dados).map(d => d.perfil), h = hoje(), em15 = new Date(Date.now() + 15 * 864e5).toISOString().slice(0, 10);
      const conf = s.pagamentos.filter(x => x.status === 'confirmado'), mes = h.slice(0, 7);
      return { ativos: ps.filter(p => p.status === 'ativo' && (!p.acesso_ate || p.acesso_ate >= h)).length, pendentes: ps.filter(p => p.status === 'pendente').length,
        vencendo: ps.filter(p => p.status === 'ativo' && p.acesso_ate && p.acesso_ate >= h && p.acesso_ate <= em15).length, vencidos: ps.filter(p => p.status === 'ativo' && p.acesso_ate && p.acesso_ate < h).length,
        a_confirmar: s.pagamentos.filter(x => ['aguardando', 'informado'].includes(x.status)).length, receita_total: conf.reduce((a, x) => a + x.valor, 0),
        receita_mes: conf.filter(x => (x.confirmado_em || '').startsWith(mes)).reduce((a, x) => a + x.valor, 0), codigos_livres: s.codigos.filter(c => !c.usado_por && !c.cancelado).length, config: s.venda };
    },
    async usuarios() {
      if (nuvem) return rpcAdm('adm_usuarios');
      const s = demo.ler(); return Object.values(s.dados).map(d => ({ ...d.perfil, ultimo_acesso: d.auditoria.find(a => a.acao === 'Entrada no sistema')?.momento || null })).reverse();
    },
    async pagamentos() {
      if (nuvem) return rpcAdm('adm_pagamentos');
      const s = demo.ler(); return [...s.pagamentos].reverse().map(g => { const p = s.dados[g.user_id]?.perfil || {}; return { ...g, nome: p.nome, cpf: p.cpf, telefone: p.telefone }; })
        .sort((a, b) => (['aguardando', 'informado'].includes(b.status) - ['aguardando', 'informado'].includes(a.status)));
    },
    async confirmar(id, aprovar) {
      if (nuvem) return rpcAdm('adm_confirmar_pagamento', { p_id: id, p_aprovar: aprovar });
      const s = demo.ler(), g = s.pagamentos.find(x => x.id === id && ['aguardando', 'informado'].includes(x.status)); if (!g) return { ok: false, erro: 'Já tratado.' };
      g.status = aprovar ? 'confirmado' : 'recusado'; g.confirmado_em = new Date().toISOString();
      if (aprovar) { const p = s.dados[g.user_id].perfil; if (p.status !== 'bloqueado') p.status = 'ativo'; p.acesso_ate = g.meses ? somaMeses(p.acesso_ate, g.meses) : null; demoAudit(s, p.id, 'Pagamento confirmado: acesso liberado'); }
      demo.gravar(s); return { ok: true };
    },
    async gerarCodigos(qtd, meses, obs) {
      if (nuvem) return rpcAdm('adm_gerar_codigos', { p_qtd: qtd, p_meses: meses, p_obs: obs || null });
      const s = demo.ler(), novos = Array.from({ length: qtd }, () => gerarCodigoLocal().slice(0, 14));
      novos.forEach(c => s.codigos.unshift({ codigo: c, meses, obs: obs || null, criado_em: new Date().toISOString(), usado_por: null, usado_em: null, cancelado: false }));
      demo.gravar(s); return novos;
    },
    async codigos() {
      if (nuvem) return rpcAdm('adm_codigos');
      const s = demo.ler(); return s.codigos.map(c => ({ ...c, usado_nome: c.usado_por ? s.dados[c.usado_por]?.perfil?.nome : null }));
    },
    async cancelarCodigo(cod) {
      if (nuvem) return rpcAdm('adm_cancelar_codigo', { p_codigo: cod });
      const s = demo.ler(), c = s.codigos.find(x => x.codigo === cod && !x.usado_por); if (c) c.cancelado = true; demo.gravar(s);
    },
    async acaoUsuario(id, acao, meses = 0) {
      if (nuvem) return rpcAdm('adm_usuario_acao', { p_id: id, p_acao: acao, p_meses: meses });
      const s = demo.ler(), p = s.dados[id]?.perfil; if (!p) return { ok: false, erro: 'Não encontrado.' };
      if (id === s.sessao && acao === 'bloquear') return { ok: false, erro: 'Você não pode bloquear a si mesmo.' };
      if (acao === 'bloquear') p.status = 'bloqueado'; else if (acao === 'desbloquear') p.status = 'ativo';
      else if (acao === 'estender') { p.status = 'ativo'; p.acesso_ate = meses ? somaMeses(p.acesso_ate, meses) : null; }
      demo.gravar(s); return { ok: true };
    },
    // Cobrança feita pelo administrador para um cliente (valor livre, com desconto se quiser)
    async cobrar(id, valor, meses, obs) {
      if (nuvem) return rpcAdm('adm_cobrar', { p_id: id, p_valor: valor, p_meses: meses, p_obs: obs || null });
      const s = demo.ler(); if (!s.dados[id]) return { ok: false, erro: 'Não encontrado.' };
      s.pagamentos.forEach(x => { if (x.user_id === id && ['aguardando', 'informado'].includes(x.status)) x.status = 'cancelado'; });
      s.pagamentos.push({ id: uuid(), user_id: id, txid: txidLocal(), valor: Number(valor), meses, status: 'aguardando', obs_admin: obs || null, criado_em: new Date().toISOString() });
      demo.gravar(s); return { ok: true };
    },
    async erros() {
      if (nuvem) return rpcAdm('adm_erros');
      return demo.ler().erros || [];
    },
    async limparErros() {
      if (nuvem) return rpcAdm('adm_limpar_erros');
      const s = demo.ler(); s.erros = []; demo.gravar(s);
    },
    async pixAuto(ligar) {
      if (nuvem) return rpcAdm('adm_pix_auto', { p_ligar: !!ligar });
      const s = demo.ler(); s.venda.pix_auto = !!ligar; demo.gravar(s); return { ok: true };
    },
    async salvarConfig(cfg) {
      if (nuvem) return rpcAdm('adm_salvar_config', { p: cfg });
      const s = demo.ler(); s.venda = { ...s.venda, ...cfg, preco: Number(cfg.preco), meses: Number(cfg.meses) }; demo.gravar(s); return { ok: true };
    },
  };

  function gerarCodigoLocal() {
    const alf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(16));
    return V.mascaras.codigo([...b].map(x => alf[x % 32]).join(''));
  }

  async function novoCodigo() {
    if (nuvem) { const { data, error } = await sb.rpc('gerar_codigo_recuperacao'); if (error) throw new Error(msgErro(error)); return data; }
    const s = demo.ler(), u = s.usuarios.find(x => x.id === s.sessao), c = gerarCodigoLocal();
    u.rec = await demo.hash(c.replace(/-/g, '')); u.recEm = new Date().toISOString();
    demoAudit(s, u.id, 'Novo código de recuperação'); demo.gravar(s); return c;
  }

  async function temCodigo() {
    if (nuvem) { const { data } = await sb.rpc('tem_codigo_recuperacao'); return data || { tem: false }; }
    const s = demo.ler(), u = s.usuarios.find(x => x.id === s.sessao);
    return { tem: !!u?.rec, criado_em: u?.recEm || null };
  }

  async function redefinir(cpf, codigo, nova) {
    if (nuvem) {
      const { data, error } = await sb.rpc('redefinir_senha', { p_cpf: V.dig(cpf), p_codigo: codigo, p_nova: nova });
      return error ? { ok: false, erro: msgErro(error) } : data;
    }
    const s = demo.ler(), u = s.usuarios.find(x => x.cpf === V.dig(cpf));
    const limpo = codigo.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!u || !u.rec || u.rec !== await demo.hash(limpo)) return { ok: false, erro: 'CPF ou código de recuperação incorretos.' };
    u.senha = await demo.hash(nova); delete u.rec;
    demoAudit(s, u.id, 'Senha redefinida com código de recuperação'); demo.gravar(s);
    return { ok: true };
  }

  async function trocarSenha(atual, nova) {
    if (nuvem) {
      const { data: perfilOk } = await sb.rpc('login_cpf', { p_cpf: db.perfil.cpf, p_senha: atual });
      if (!perfilOk?.ok) return { ok: false, erro: 'Senha atual incorreta.' };
      const { error } = await sb.auth.updateUser({ password: nova });
      if (error) return { ok: false, erro: msgErro(error) };
      sb.rpc('registrar_evento', { p_acao: 'Senha alterada' });
      return { ok: true };
    }
    const s = demo.ler(), u = s.usuarios.find(x => x.id === s.sessao);
    if (u.senha !== await demo.hash(atual)) return { ok: false, erro: 'Senha atual incorreta.' };
    u.senha = await demo.hash(nova); demoAudit(s, u.id, 'Senha alterada'); demo.gravar(s);
    return { ok: true };
  }

  async function sair(motivo = 'Saída do sistema') {
    if (nuvem) {
      if (!pareceOffline()) { try { await sb.rpc('registrar_evento', { p_acao: motivo }); } catch { } }
      try { await sb.auth.signOut({ scope: pareceOffline() ? 'local' : 'global' }); } catch { try { await sb.auth.signOut({ scope: 'local' }); } catch { } }
      // a cópia dos dados sai do aparelho; a fila de alterações não enviadas fica guardada até a próxima entrada
      clearTimeout(tCache);
      if (off.uid) { localStorage.removeItem(K.cache(off.uid)); localStorage.removeItem(K.sit(off.uid)); }
      localStorage.removeItem(K.ultimo); off.uid = null; off.fila = [];
    }
    else { const s = demo.ler(); if (s.sessao) demoAudit(s, s.sessao, motivo); s.sessao = null; demo.gravar(s); }
    db.perfil = null; db.familia = null; TABELAS.forEach(t => (db[t] = []));
  }

  // Duas etapas (aplicativo autenticador: Google Authenticator, Microsoft Authenticator, Authy…)
  const mfa = {
    disponivel: nuvem,
    async listar() { const { data } = await sb.auth.mfa.listFactors(); return (data?.totp || []).filter(f => f.status === 'verified'); },
    async iniciar() {
      const antigos = (await sb.auth.mfa.listFactors()).data?.all?.filter(f => f.status !== 'verified') || [];
      for (const f of antigos) await sb.auth.mfa.unenroll({ factorId: f.id });
      const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Prumo ' + new Date().toLocaleDateString('pt-BR') });
      if (error) throw new Error(msgErro(error));
      return { id: data.id, qr: data.totp.qr_code, segredo: data.totp.secret };
    },
    async confirmar(id, codigo) {
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: id, code: V.dig(codigo) });
      if (error) return { ok: false, erro: 'Código incorreto. Confira o horário do celular e tente de novo.' };
      sb.rpc('registrar_evento', { p_acao: 'Duas etapas ligada' }); return { ok: true };
    },
    async remover(id) {
      const { error } = await sb.auth.mfa.unenroll({ factorId: id });
      if (error) return { ok: false, erro: msgErro(error) };
      await sb.auth.refreshSession();
      sb.rpc('registrar_evento', { p_acao: 'Duas etapas desligada' }); return { ok: true };
    },
  };

  // =================== DADOS ===================
  async function tudo(tabela) {
    const linhas = [];
    for (let de = 0; ; de += 1000) {
      const { data, error } = await sb.from(tabela).select('*').order('criado_em').range(de, de + 999);
      if (error) { if (TABELAS_NOVAS.includes(tabela) && /does not exist|schema cache|not find/i.test(error.message || '')) return []; throw new Error(msgErro(error)); }
      linhas.push(...data);
      if (data.length < 1000) break;
    }
    return linhas;
  }

  function aplicarCache() {
    const c = off.uid && lerJSON(K.cache(off.uid));
    if (!c) return false;
    db.perfil = c.perfil; db.familia = c.familia || null; TABELAS.forEach(t => (db[t] = c[t] || []));
    return true;
  }
  async function carregar() {
    if (nuvem) {
      if (off.fila.length && navigator.onLine) await sincronizar(false);   // envia primeiro o que ficou pendente
      if (pareceOffline() && aplicarCache()) { semConexao(); return db; }
      try {
        const [perfil, ...resto] = await Promise.all([
          sb.from('perfis').select('*').single().then(r => { if (r.error) throw new Error(r.error.message); return r.data; }),
          sb.rpc('familia_info').then(r => r.error ? null : r.data, () => null),   // conta da família (se a migração 2.3 ainda não rodou, fica sem)
          ...TABELAS.map(tudo),
        ]);
        db.familia = resto.shift();
        db.perfil = perfil; TABELAS.forEach((t, i) => (db[t] = resto[i]));
        // o que ainda está na fila (não chegou ao banco) continua valendo na tela
        off.fila.forEach(aplicarLocal);
        comConexao(); guardarCache();
      } catch (e) {
        if (ehRede(e) && aplicarCache()) { semConexao(); return db; }
        throw new Error(msgErro(e));
      }
    } else {
      const s = demo.ler(), d = s.dados[s.sessao];
      if (!d) throw new Error('Sessão inválida');
      db.perfil = d.perfil; TABELAS.forEach(t => (db[t] = d[t] || []));
    }
    return db;
  }

  const numerico = ['valor', 'saldo_inicial', 'limite', 'valor_alvo', 'saldo', 'taxa', 'parcela'];
  const normaliza = r => { numerico.forEach(k => { if (r[k] != null) r[k] = Number(r[k]); }); return r; };

  function demoMexer(fn) {
    const s = demo.ler(), d = s.dados[s.sessao];
    if (!d) throw new Error('Sessão expirada. Entre de novo.');
    TABELAS.forEach(t => (d[t] ||= []));
    const r = fn(d, s); demo.gravar(s); return r;
  }

  // Aplica uma alteração só neste aparelho (usado sem internet e para a fila)
  function aplicarLocal(op) {
    if (op.op === 'ins') { op.linhas.forEach(n => { if (!db[op.t].some(x => x.id === n.id)) db[op.t].push(normaliza({ ...n })); }); }
    else if (op.op === 'upd') db[op.t] = db[op.t].map(x => op.ids.includes(x.id) ? normaliza({ ...x, ...op.campos, ...(op.t === 'lancamentos' ? { atualizado_em: new Date().toISOString() } : {}) }) : x);
    else {
      const ids = op.ids;
      db[op.t] = db[op.t].filter(x => !ids.includes(x.id));
      if (op.t === 'contas') { db.lancamentos = db.lancamentos.filter(l => !ids.includes(l.conta_id) && !ids.includes(l.conta_destino_id)); db.cartoes.forEach(c => { if (ids.includes(c.conta_id)) c.conta_id = null; }); db.aportes.forEach(a => { if (ids.includes(a.conta_id)) a.conta_id = null; }); }
      if (op.t === 'cartoes') db.lancamentos = db.lancamentos.filter(l => !ids.includes(l.cartao_id));
      if (op.t === 'categorias') { db.lancamentos.forEach(l => { if (ids.includes(l.categoria_id)) l.categoria_id = null; }); db.orcamentos = db.orcamentos.filter(o => !ids.includes(o.categoria_id)); }
      if (op.t === 'favorecidos') db.lancamentos.forEach(l => { if (ids.includes(l.favorecido_id)) l.favorecido_id = null; });
      if (op.t === 'metas') db.aportes = db.aportes.filter(a => !ids.includes(a.meta_id));
    }
  }
  function naFila(op) {
    aplicarLocal(op); off.fila.push(op); gravarFila(); guardarCache(); semConexao();
  }

  async function inserir(tabela, objs) {
    const lista = (Array.isArray(objs) ? objs : [objs]).map(o => ({ ...o }));
    if (nuvem) {
      if (off.fila.length && navigator.onLine) await sincronizar(false);
      // o id é criado aqui mesmo, para funcionar igual com ou sem internet
      const agora = new Date().toISOString();
      lista.forEach(o => { o.id ||= uuid(); });
      const offline = () => { const linhas = lista.map(o => ({ user_id: db.familia?.espaco || db.perfil.id, criado_em: agora, ...(tabela === 'lancamentos' ? { atualizado_em: agora, tags: [], pago: false } : {}), ...o }));
        naFila({ op: 'ins', t: tabela, linhas }); return linhas.map(l => db[tabela].find(x => x.id === l.id)); };
      if (pareceOffline() && off.fila.length) return offline();
      const saida = [];
      try {
        for (let i = 0; i < lista.length; i += 500) {
          const { data, error } = await sb.from(tabela).insert(lista.slice(i, i + 500)).select();
          if (error) throw error;
          saida.push(...data.map(normaliza));
        }
      } catch (e) {
        if (ehRede(e) && !saida.length) return offline();
        throw new Error(msgErro(e));
      }
      comConexao(); db[tabela].push(...saida); guardarCache(); return saida;
    }
    return demoMexer((d, s) => {
      const agora = new Date().toISOString();
      const novos = lista.map(o => normaliza({ id: uuid(), user_id: s.sessao, criado_em: agora, ...(tabela === 'lancamentos' ? { atualizado_em: agora, tags: [], pago: false } : {}), ...o }));
      d[tabela].push(...novos); db[tabela] = d[tabela];
      novos.forEach(n => demoAudit(s, s.sessao, 'Inclusão', tabela, n.id));
      return novos;
    });
  }

  async function atualizar(tabela, ids, campos) {
    ids = Array.isArray(ids) ? ids : [ids];
    if (!ids.length) return;
    if (nuvem) {
      if (off.fila.length && navigator.onLine) await sincronizar(false);
      if (pareceOffline() && off.fila.length) return naFila({ op: 'upd', t: tabela, ids, campos });
      let feitos = 0;
      try {
        for (let i = 0; i < ids.length; i += 200) {
          const { data, error } = await sb.from(tabela).update(campos).in('id', ids.slice(i, i + 200)).select();
          if (error) throw error;
          data.forEach(n => { const k = db[tabela].findIndex(x => x.id === n.id); if (k >= 0) db[tabela][k] = normaliza(n); });
          feitos += 200;
        }
      } catch (e) {
        if (ehRede(e)) return naFila({ op: 'upd', t: tabela, ids: ids.slice(feitos), campos });
        throw new Error(msgErro(e));
      }
      comConexao(); guardarCache(); return;
    }
    demoMexer((d, s) => {
      d[tabela].forEach((x, k) => { if (ids.includes(x.id)) { d[tabela][k] = normaliza({ ...x, ...campos, ...(tabela === 'lancamentos' ? { atualizado_em: new Date().toISOString() } : {}) }); demoAudit(s, s.sessao, 'Alteração', tabela, x.id); } });
      db[tabela] = d[tabela];
    });
  }

  async function excluir(tabela, ids) {
    ids = Array.isArray(ids) ? ids : [ids];
    if (!ids.length) return;
    if (nuvem) {
      if (off.fila.length && navigator.onLine) await sincronizar(false);
      if (pareceOffline() && off.fila.length) return naFila({ op: 'del', t: tabela, ids });
      let feitos = 0;
      try {
        for (let i = 0; i < ids.length; i += 200) {
          const { error } = await sb.from(tabela).delete().in('id', ids.slice(i, i + 200));
          if (error) throw error;
          feitos += 200;
        }
      } catch (e) {
        if (ehRede(e)) return naFila({ op: 'del', t: tabela, ids: ids.slice(feitos) });
        throw new Error(msgErro(e));
      }
      comConexao();
      aplicarLocal({ op: 'del', t: tabela, ids });
      if (['contas', 'cartoes', 'categorias', 'metas', 'favorecidos'].includes(tabela)) { try { await carregar(); } catch { } } // efeitos em cascata
      guardarCache(); return;
    }
    demoMexer((d, s) => {
      d[tabela] = d[tabela].filter(x => !ids.includes(x.id));
      ids.forEach(id => demoAudit(s, s.sessao, 'Exclusão', tabela, id));
      // imita as regras do banco
      if (tabela === 'contas') d.lancamentos = d.lancamentos.filter(l => !ids.includes(l.conta_id) && !ids.includes(l.conta_destino_id));
      if (tabela === 'contas') { d.cartoes.forEach(c => { if (ids.includes(c.conta_id)) c.conta_id = null; }); d.aportes.forEach(a => { if (ids.includes(a.conta_id)) a.conta_id = null; }); }
      if (tabela === 'cartoes') d.lancamentos = d.lancamentos.filter(l => !ids.includes(l.cartao_id));
      if (tabela === 'categorias') { d.lancamentos.forEach(l => { if (ids.includes(l.categoria_id)) l.categoria_id = null; }); d.orcamentos = d.orcamentos.filter(o => !ids.includes(o.categoria_id)); }
      if (tabela === 'favorecidos') d.lancamentos.forEach(l => { if (ids.includes(l.favorecido_id)) l.favorecido_id = null; });
      if (tabela === 'metas') d.aportes = d.aportes.filter(a => !ids.includes(a.meta_id));
      TABELAS.forEach(t => (db[t] = d[t]));
    });
  }

  async function salvarPerfil(campos) {
    if (nuvem) {
      if (campos.email && campos.email !== db.perfil.email) {
        const { error } = await sb.auth.updateUser({ email: campos.email });
        if (error) throw new Error(msgErro(error));
      }
      const { email, ...resto } = campos;
      const { data, error } = await sb.from('perfis').update(resto).eq('id', db.perfil.id).select().single();
      if (error) throw new Error(msgErro(error));
      db.perfil = { ...data, email: email || data.email }; guardarCache(); return;
    }
    demoMexer((d, s) => {
      if (campos.email && s.usuarios.some(u => u.email === campos.email && u.id !== s.sessao)) throw new Error('Esse e-mail já está em uso.');
      d.perfil = { ...d.perfil, ...campos }; db.perfil = d.perfil;
      const u = s.usuarios.find(x => x.id === s.sessao); if (campos.email) u.email = campos.email;
      demoAudit(s, s.sessao, 'Alteração', 'perfis', s.sessao);
    });
  }

  async function auditoria() {
    if (nuvem) {
      const { data, error } = await sb.from('auditoria').select('*').order('momento', { ascending: false }).limit(200);
      if (error) throw new Error(msgErro(error)); return data;
    }
    const s = demo.ler(); return s.dados[s.sessao]?.auditoria || [];
  }

  async function evento(acao) {
    if (nuvem) { try { await sb.rpc('registrar_evento', { p_acao: acao }); } catch { } return; }
    const s = demo.ler(); demoAudit(s, s.sessao, acao); demo.gravar(s);
  }

  async function excluirConta(senha) {
    if (nuvem) {
      const { data, error } = await sb.rpc('excluir_minha_conta', { p_senha: senha });
      if (error) return { ok: false, erro: msgErro(error) };
      if (data.ok) await sb.auth.signOut();
      return data;
    }
    const s = demo.ler(), u = s.usuarios.find(x => x.id === s.sessao);
    if (u.senha !== await demo.hash(senha)) return { ok: false, erro: 'Senha incorreta.' };
    s.usuarios = s.usuarios.filter(x => x.id !== u.id); delete s.dados[u.id]; s.sessao = null; demo.gravar(s);
    return { ok: true };
  }


  // ---------- Registro de erros do aplicativo (sem dados financeiros) ----------
  async function registrarErro(e) {
    const linha = { p_versao: e.versao || '', p_tela: e.tela || '', p_msg: String(e.mensagem || '').slice(0, 500), p_pilha: String(e.pilha || '').slice(0, 2000), p_nav: navigator.userAgent.slice(0, 300) };
    if (nuvem) { try { await sb.rpc('registrar_erro', linha); } catch { } return; }
    try { const s = demo.ler(); s.erros = [{ id: Date.now(), momento: new Date().toISOString(), versao: linha.p_versao, tela: linha.p_tela, mensagem: linha.p_msg, pilha: linha.p_pilha, navegador: linha.p_nav, nome: s.dados[s.sessao]?.perfil?.nome || null }, ...(s.erros || [])].slice(0, 300); demo.gravar(s); } catch { }
  }

  // ---------- Conta da família ----------
  const familia = {
    disponivel: nuvem,
    async info() { if (!nuvem) return null; const { data, error } = await sb.rpc('familia_info'); if (error) throw new Error(msgErro(error)); return data; },
    async convidar() { const { data, error } = await sb.rpc('familia_convidar'); if (error) throw new Error(msgErro(error)); return data; },
    async entrar(cod) { const { data, error } = await sb.rpc('familia_entrar', { p_codigo: String(cod || '').toUpperCase().trim() }); if (error) throw new Error(msgErro(error)); return data; },
    async sair(membro = null) { const { data, error } = await sb.rpc('familia_sair', membro ? { p_membro: membro } : {}); if (error) throw new Error(msgErro(error)); return data; },
  };

  // ---------- PIX automático (Mercado Pago, pela função do servidor) ----------
  async function pixAuto(acao = 'criar') {
    if (!nuvem) return { ok: false, erro: 'Disponível só com o aplicativo ligado ao banco.' };
    const { data, error } = await sb.functions.invoke('prumo-pix', { body: { acao } });
    if (error) { let m = null; try { m = (await error.context?.json())?.erro; } catch { } return { ok: false, erro: m || 'Não foi possível falar com o servidor do PIX.' }; }
    return data;
  }

  return { nuvem, db, sessaoAtual, entrar, verificarMfa, cadastrar, verificarConvite, configPublica, situacao, informarPagamento, renovar, usarCodigo, adm, sair, redefinir, trocarSenha, novoCodigo, temCodigo, mfa,
    carregar, inserir, atualizar, excluir, salvarPerfil, auditoria, evento, excluirConta, msgErro, uuid, hoje, estadoSync, sincronizar, registrarErro, familia, pixAuto };
})();
