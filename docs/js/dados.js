/* Prumo — camada de dados: Supabase (nuvem) ou modo demonstração (neste aparelho) */
'use strict';
const TABELAS = ['contas', 'cartoes', 'categorias', 'favorecidos', 'lancamentos', 'orcamentos', 'metas', 'aportes'];

const Dados = (() => {
  const C = window.PRUMO_CONFIG || {};
  const nuvem = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase);
  const sb = nuvem ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'prumo-sessao' },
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
  const DK = 'prumo_demo_v1';
  const demo = {
    ler() { try { return JSON.parse(localStorage.getItem(DK)) || { usuarios: [], dados: {}, sessao: null }; } catch { return { usuarios: [], dados: {}, sessao: null }; } },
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
    const cat = (nome, tipo, grupo, cor, icone) => ({ id: uuid(), user_id: uid, nome, tipo, grupo, cor, icone, ativa: true, criado_em: agora });
    const categorias = [
      cat('Salário', 'receita', null, '#1E9E6A', '💼'), cat('Renda extra', 'receita', null, '#2BB3A3', '✨'),
      cat('Rendimentos', 'receita', null, '#3A7BD5', '📈'), cat('Outras receitas', 'receita', null, '#7A8B94', '➕'),
      cat('Moradia', 'despesa', 'essencial', '#0E4A5A', '🏠'), cat('Mercado', 'despesa', 'essencial', '#E2574C', '🛒'),
      cat('Transporte', 'despesa', 'essencial', '#3A7BD5', '🚗'), cat('Saúde', 'despesa', 'essencial', '#1E9E6A', '🩺'),
      cat('Educação', 'despesa', 'essencial', '#6B5BD2', '📚'), cat('Contas da casa', 'despesa', 'essencial', '#2B8FB3', '💡'),
      cat('Restaurantes', 'despesa', 'estilo', '#E8833A', '🍽️'), cat('Lazer', 'despesa', 'estilo', '#D04E8A', '🎉'),
      cat('Compras', 'despesa', 'estilo', '#A2664A', '🛍️'), cat('Assinaturas', 'despesa', 'estilo', '#5E6B75', '📺'),
      cat('Cuidados pessoais', 'despesa', 'estilo', '#C9A227', '💇'), cat('Investimentos', 'despesa', 'futuro', '#E2A93B', '🏦'),
      cat('Dívidas e juros', 'despesa', 'essencial', '#8C2F39', '⚠️'), cat('Outras despesas', 'despesa', 'estilo', '#7A8B94', '📦'),
    ];
    return { categorias, contas: [{ id: uuid(), user_id: uid, nome: 'Carteira', tipo: 'carteira', banco: null, saldo_inicial: 0, cor: '#E2A93B', ativa: true, criado_em: agora }],
      cartoes: [], favorecidos: [], lancamentos: [], orcamentos: [], metas: [], aportes: [], auditoria: [] };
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

  // =================== AUTENTICAÇÃO ===================
  async function sessaoAtual() {
    if (nuvem) {
      const { data } = await sb.auth.getSession();
      if (!data.session) return null;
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

  async function cadastrar(p) {
    const cpf = V.dig(p.cpf), telefone = V.dig(p.telefone), email = p.email.trim().toLowerCase();
    if (nuvem) {
      const { data, error } = await sb.auth.signUp({ email, password: p.senha, options: { data: { nome: p.nome.trim(), cpf, telefone, nascimento: p.nascimento } } });
      if (error) return { ok: false, erro: msgErro(error) };
      if (!data.session) return { ok: false, erro: 'Conta criada, mas o banco pede confirmação por e-mail. Avise o administrador para desligar "Confirm email".' };
      const c = await sb.rpc('gerar_codigo_recuperacao');
      return { ok: true, codigo: c.data };
    }
    const s = demo.ler();
    if (s.usuarios.some(u => u.cpf === cpf || u.email === email)) return { ok: false, erro: 'Já existe um cadastro com esse CPF ou e-mail.' };
    const id = uuid();
    const codigo = gerarCodigoLocal();
    s.usuarios.push({ id, cpf, email, senha: await demo.hash(p.senha), rec: await demo.hash(codigo.replace(/-/g, '')), recEm: new Date().toISOString() });
    s.dados[id] = semente(id);
    s.dados[id].perfil = { id, nome: p.nome.trim(), cpf, email, telefone, nascimento: p.nascimento || null, prefs: {}, criado_em: new Date().toISOString() };
    if (p.exemplo) exemplo(id, s.dados[id]);
    s.sessao = id;
    demoAudit(s, id, 'Conta criada');
    demo.gravar(s);
    return { ok: true, codigo };
  }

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
    if (nuvem) { try { await sb.rpc('registrar_evento', { p_acao: motivo }); } catch { } await sb.auth.signOut(); }
    else { const s = demo.ler(); if (s.sessao) demoAudit(s, s.sessao, motivo); s.sessao = null; demo.gravar(s); }
    db.perfil = null; TABELAS.forEach(t => (db[t] = []));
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
      if (error) throw new Error(msgErro(error));
      linhas.push(...data);
      if (data.length < 1000) break;
    }
    return linhas;
  }

  async function carregar() {
    if (nuvem) {
      const [perfil, ...resto] = await Promise.all([
        sb.from('perfis').select('*').single().then(r => { if (r.error) throw new Error(msgErro(r.error)); return r.data; }),
        ...TABELAS.map(tudo),
      ]);
      db.perfil = perfil; TABELAS.forEach((t, i) => (db[t] = resto[i]));
    } else {
      const s = demo.ler(), d = s.dados[s.sessao];
      if (!d) throw new Error('Sessão inválida');
      db.perfil = d.perfil; TABELAS.forEach(t => (db[t] = d[t]));
    }
    return db;
  }

  const numerico = ['valor', 'saldo_inicial', 'limite', 'valor_alvo'];
  const normaliza = r => { numerico.forEach(k => { if (r[k] != null) r[k] = Number(r[k]); }); return r; };

  function demoMexer(fn) {
    const s = demo.ler(), d = s.dados[s.sessao];
    if (!d) throw new Error('Sessão expirada. Entre de novo.');
    const r = fn(d, s); demo.gravar(s); return r;
  }

  async function inserir(tabela, objs) {
    const lista = (Array.isArray(objs) ? objs : [objs]).map(o => ({ ...o }));
    if (nuvem) {
      const saida = [];
      for (let i = 0; i < lista.length; i += 500) {
        const { data, error } = await sb.from(tabela).insert(lista.slice(i, i + 500)).select();
        if (error) throw new Error(msgErro(error));
        saida.push(...data.map(normaliza));
      }
      db[tabela].push(...saida); return saida;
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
      for (let i = 0; i < ids.length; i += 200) {
        const { data, error } = await sb.from(tabela).update(campos).in('id', ids.slice(i, i + 200)).select();
        if (error) throw new Error(msgErro(error));
        data.forEach(n => { const k = db[tabela].findIndex(x => x.id === n.id); if (k >= 0) db[tabela][k] = normaliza(n); });
      }
      return;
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
      for (let i = 0; i < ids.length; i += 200) {
        const { error } = await sb.from(tabela).delete().in('id', ids.slice(i, i + 200));
        if (error) throw new Error(msgErro(error));
      }
      db[tabela] = db[tabela].filter(x => !ids.includes(x.id));
      if (['contas', 'cartoes', 'categorias', 'metas', 'favorecidos'].includes(tabela)) await carregar(); // efeitos em cascata
      return;
    }
    demoMexer((d, s) => {
      d[tabela] = d[tabela].filter(x => !ids.includes(x.id));
      ids.forEach(id => demoAudit(s, s.sessao, 'Exclusão', tabela, id));
      // imita as regras do banco
      if (tabela === 'contas') d.lancamentos = d.lancamentos.filter(l => !ids.includes(l.conta_id) && !ids.includes(l.conta_destino_id));
      if (tabela === 'contas') d.cartoes.forEach(c => { if (ids.includes(c.conta_id)) c.conta_id = null; });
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
      db.perfil = { ...data, email: email || data.email }; return;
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

  return { nuvem, db, sessaoAtual, entrar, verificarMfa, cadastrar, sair, redefinir, trocarSenha, novoCodigo, temCodigo, mfa,
    carregar, inserir, atualizar, excluir, salvarPerfil, auditoria, evento, excluirConta, msgErro, uuid, hoje };
})();
