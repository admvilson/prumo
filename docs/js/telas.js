/* Prumo — telas do aplicativo */
'use strict';
const Telas = (() => {
  const { $, $$, esc, moeda, moedaTxt, ic, aviso, janela, confirmar, escolher, campo, ligarForm, ocupado } = UI;
  const A = App, db = Dados.db, E = App.estado;
  const r2 = A.r2;
  const valorRegra = (min = 0.01) => ({ mascara: V.mascaras.dinheiro, valida: x => { const n = V.valor(x); return isNaN(n) ? 'Valor inválido.' : n < min ? `O valor precisa ser maior que ${moedaTxt(min - 0.01)}.` : n >= 1e9 ? 'Valor alto demais.' : ''; } });
  const dataRegra = { valida: x => V.data(x, { min: '1990-01-01', max: '2100-12-31' }) ? '' : 'Data inválida.' };
  const PALETA = ['#0E4A5A', '#1E9E6A', '#2BB3A3', '#3A7BD5', '#6B5BD2', '#5B3C88', '#D04E8A', '#E2574C', '#E8833A', '#E2A93B', '#C9A227', '#A2664A', '#8C2F39', '#5E6B75', '#1C2630'];
  const seletorCor = (atual) => `<div class="campo"><span>Cor</span><div class="cores">${PALETA.map(c => `<button type="button" data-cor="${c}" class="${c === atual ? 'ativo' : ''}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}</div><input type="hidden" name="cor" value="${esc(atual || PALETA[0])}"></div>`;
  const ligarCores = f => f.querySelectorAll('[data-cor]').forEach(b => b.addEventListener('click', () => { f.querySelectorAll('[data-cor]').forEach(x => x.classList.remove('ativo')); b.classList.add('ativo'); f.cor.value = b.dataset.cor; }));
  const fimMes = ym => UI.iso(new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0));
  const navMes = () => `<div class="mes-nav"><button class="bt bt-icone" data-mes="-1" aria-label="Mês anterior">${ic('esq')}</button><span>${UI.nomeMes(E.mes)}</span><button class="bt bt-icone" data-mes="1" aria-label="Próximo mês">${ic('dir')}</button></div>`;
  const ligarMes = c => $$('[data-mes]', c).forEach(b => b.addEventListener('click', () => { E.mes = UI.somaMes(E.mes + '-01', +b.dataset.mes).slice(0, 7); A.redesenhar(); }));
  const vazio = (t, s = '') => `<div class="vazio"><b>${t}</b>${s}</div>`;
  const tratar = async (fn, ok) => { try { await fn(); ok && aviso(ok, 'ok'); A.redesenhar(); return true; } catch (e) { aviso(e.message || String(e), 'erro'); return false; } };
  const opcoesCategorias = (tipo, atual) => [['', 'Sem categoria'], ...db.categorias.filter(c => c.tipo === tipo && (c.ativa || c.id === atual)).sort((a, b) => a.nome.localeCompare(b.nome)).map(c => [c.id, `${c.icone || ''} ${c.nome}`])];

  // ====================================================== PAINEL
  function painel(c) {
    const ym = E.mes, h = UI.hoje(), r = A.resumoMes(ym), fim = fimMes(ym);
    const saldoHoje = A.saldoTotal(h);
    const faturasAbertas = db.cartoes.filter(k => k.ativo).flatMap(k => A.faturas(k).filter(f => !f.paga && f.vencimento <= fim).map(f => A.soma(f.itens.filter(i => !i.pago))));
    const previsto = r2(A.saldoTotal(fim, true) - faturasAbertas.reduce((s, v) => s + v, 0));
    const resultado = r2(r.receitas - r.despesas);

    // despesas por categoria
    const porCat = {};
    r.desp.forEach(l => (porCat[l.categoria_id || ''] = (porCat[l.categoria_id || ''] || 0) + l.valor));
    const cats = Object.entries(porCat).map(([id, v]) => ({ id, nome: A.nomeCat(id), cor: A.corCat(id), valor: r2(v) })).sort((a, b) => b.valor - a.valor);
    const top = cats.slice(0, 6); if (cats.length > 6) top.push({ nome: 'Outras', cor: '#B8C1C7', valor: r2(cats.slice(6).reduce((s, x) => s + x.valor, 0)) });

    const meses = A.mesesAte(ym, 6), res = meses.map(A.resumoMes);
    const pend = A.pendencias().filter(p => p.data <= UI.somaDias(h, 15));
    const orc = db.orcamentos.map(o => ({ o, cat: A.porId('categorias', o.categoria_id), gasto: A.gastoCategoria(ym, o.categoria_id) })).filter(x => x.cat).sort((a, b) => b.gasto / b.o.valor - a.gasto / a.o.valor);

    const fx = fixVar(ym), nota = saude(ym, r, saldoHoje), seq = sequencia();
    c.innerHTML = `<div class="barra-ferr">${navMes()}<span class="sub peq">${ym === h.slice(0, 7) ? 'Mês atual' : ''}</span>${seq >= 2 ? `<span class="sequencia" title="Dias seguidos registrando">🔥 ${seq} dias seguidos</span>` : ''}</div>
      <div class="grade g-4">
        <div class="painel indicador destaque entra"><div class="rot">${ic('contas', 16)} Saldo em contas hoje</div><div class="val num">${moedaAnim(saldoHoje)}</div><div class="det">${A.contasAtivas().length} conta(s)</div></div>
        <div class="painel indicador vivo entra" style="--i:1"><div class="rot"><i class="ponto" style="background:var(--verde-graf)"></i> Receitas do mês</div><div class="val num pos">${moedaAnim(r.receitas)}</div><div class="det">${moeda(r.recPagas)} recebido</div></div>
        <div class="painel indicador vivo entra" style="--i:2"><div class="rot"><i class="ponto" style="background:var(--coral-graf)"></i> Despesas do mês</div><div class="val num neg">${moedaAnim(r.despesas)}</div><div class="det">${moeda(r.despPagas)} pago ou no cartão</div></div>
        <div class="painel indicador vivo entra" style="--i:3"><div class="rot">${ic('seta', 16)} Saldo previsto em ${UI.dataBR(fim).slice(0, 5)}</div><div class="val num ${previsto < 0 ? 'neg' : ''}">${moedaAnim(previsto)}</div><div class="det">Resultado do mês: <b class="${resultado < 0 ? 'neg' : 'pos'}">${moeda(resultado)}</b></div></div>
      </div>
      <div class="grade g-3" style="margin-top:16px">
        <div class="painel vivo entra" style="--i:4"><h3>🏅 Saúde financeira <small>nota de 0 a 100</small></h3>${medidor(nota)}
          <div class="criterios">${nota.itens.map(([t, p, m]) => `<div><span class="sub">${t}</span><span class="${p >= m * .7 ? 'pos' : p >= m * .4 ? '' : 'neg'}">${Math.round(p)}/${m}</span></div>`).join('')}</div></div>
        <div class="painel vivo entra" style="--i:5"><h3>🧱 Custos fixos × variáveis <a class="bt bt-link peq" href="#/relatorios?fixvar" data-aba-rel="fixvar">detalhar</a></h3>
          ${fx.total ? `<div class="fixvar" role="img" aria-label="Fixos ${UI.pct(fx.fixo / fx.total)}, variáveis ${UI.pct(fx.variavel / fx.total)}"><i style="width:${fx.fixo / fx.total * 100}%;background:var(--petroleo)"></i><i style="width:${fx.variavel / fx.total * 100}%;background:var(--ouro)"></i></div>
          <div class="grade g-2" style="margin:14px 0 8px;gap:10px"><div><div class="peq sub"><i class="ponto" style="background:var(--petroleo)"></i> Fixos</div><b class="num" style="font-size:19px">${moeda(fx.fixo)}</b><div class="peq sub">${UI.pct(fx.fixo / fx.total)} das despesas${r.receitas ? ` · ${UI.pct(fx.fixo / r.receitas)} da renda` : ''}</div></div>
            <div><div class="peq sub"><i class="ponto" style="background:var(--ouro)"></i> Variáveis</div><b class="num" style="font-size:19px">${moeda(fx.variavel)}</b><div class="peq sub">${UI.pct(fx.variavel / fx.total)} das despesas</div></div></div>
          <p class="peq" style="margin:0">${r.receitas && fx.fixo / r.receitas > .6 ? '⚠️ Os custos fixos passam de 60% da renda: sobra pouca margem para imprevistos.' : '💡 Os variáveis são onde dá para economizar mais rápido. Os maiores: ' + fx.topVar.slice(0, 3).map(x => esc(x.nome)).join(', ') + '.'}</p>` : vazio('Sem despesas neste mês.')}</div>
        <div class="painel vivo entra" style="--i:6"><h3>🏆 Conquistas <small>${conquistas().filter(x => x.ok).length} de ${conquistas().length}</small></h3>
          <div class="conquistas">${conquistas().map(x => `<div class="selo ${x.ok ? 'ganho' : ''}" title="${esc(x.dica)}"><span class="em">${x.e}</span>${esc(x.t)}</div>`).join('')}</div></div>
      </div>
      <div class="grade g-21" style="margin-top:16px">
        <div class="painel"><h3>Receitas × despesas <small>últimos 6 meses</small></h3>${UI.barras([{ nome: 'Receitas', cor: 'var(--verde-graf)', valores: res.map(x => x.receitas) }, { nome: 'Despesas', cor: 'var(--coral-graf)', valores: res.map(x => x.despesas) }], meses.map(m => UI.MES_CURTO[+m.slice(5) - 1]))}</div>
        <div class="painel"><h3>Para onde foi o dinheiro <small>${UI.MES_CURTO[+ym.slice(5) - 1]}</small></h3>${UI.rosca(top, { rotulo: 'Despesas' })}
          <div class="legenda" style="margin-top:12px">${top.map(x => `<div><i class="ponto" style="background:${esc(x.cor)}"></i><span>${esc(x.nome)}</span><b class="num">${moeda(x.valor)}</b><small class="sub" style="width:38px;text-align:right">${UI.pct(x.valor / (r.despesas || 1))}</small></div>`).join('')}</div></div>
      </div>
      <div class="grade g-3" style="margin-top:16px">
        <div class="painel"><h3>Próximos vencimentos <a class="bt bt-link peq" href="#/pagar">ver tudo</a></h3>
          ${pend.length ? `<div class="lista">${pend.slice(0, 7).map(itemPendencia).join('')}</div>` : vazio('Nada para pagar nos próximos 15 dias.', ' 🎉')}</div>
        <div class="painel"><h3>Orçamentos do mês <a class="bt bt-link peq" href="#/orcamentos">ajustar</a></h3>
          ${orc.length ? orc.slice(0, 6).map(barraOrc).join('') : vazio('Nenhum orçamento definido.', '<br><a href="#/orcamentos">Defina limites por categoria</a>')}</div>
        <div class="painel"><h3>${ic('ideia', 18)} Dicas para você</h3>${dicas(ym, r, saldoHoje, previsto)}</div>
      </div>
      <div class="grade g-2" style="margin-top:16px">
        <div class="painel"><h3>Cartões de crédito <a class="bt bt-link peq" href="#/contas">detalhes</a></h3>${db.cartoes.filter(k => k.ativo).map(k => {
          const f = A.faturaAtual(k), usado = A.limiteUsado(k);
          return `<div class="item"><span class="ic" style="background:${esc(k.cor)};color:#fff">${ic('cartao', 18)}</span><span class="meio"><b>${esc(k.nome)}</b><small>Fatura vence ${UI.dataBR(f.vencimento)} · fecha ${UI.dataBR(f.fechamento)}</small>
            <div class="barra" style="margin-top:6px"><i style="width:${Math.min(100, usado / (k.limite || 1) * 100)}%"></i></div></span><span class="dir"><b class="num">${moeda(f.total)}</b><small class="sub">livre ${moeda(k.limite - usado)}</small></span></div>`; }).join('') || vazio('Nenhum cartão cadastrado.')}</div>
        <div class="painel"><h3>Metas <a class="bt bt-link peq" href="#/metas">ver metas</a></h3>${db.metas.filter(m => !m.concluida).slice(0, 4).map(m => {
          const acc = acumuladoMeta(m); return `<div class="item"><span class="ic" style="background:var(--ouro-cla)">${esc(m.icone || '🎯')}</span><span class="meio"><b>${esc(m.nome)}</b><div class="barra" style="margin-top:6px"><i style="width:${Math.min(100, acc / m.valor_alvo * 100)}%;background:${esc(m.cor)}"></i></div></span><span class="dir"><b class="num">${UI.pct(acc / m.valor_alvo)}</b><small class="sub">${moeda(acc)}</small></span></div>`; }).join('') || vazio('Nenhuma meta criada.', '<br><a href="#/metas">Crie sua primeira meta</a>')}</div>
      </div>`;
    ligarMes(c); ligarPendencias(c);
    UI.animarNumeros(c);
    requestAnimationFrame(() => { const arco = c.querySelector('.medidor .arco'); if (arco) arco.style.strokeDashoffset = arco.dataset.fim; });
    $$('[data-aba-rel]', c).forEach(a => a.addEventListener('click', () => { abaRel = a.dataset.abaRel; }));
    novasConquistas();
  }

  const moedaAnim = v => `<span class="valor-sens" data-contar="${Number(v) || 0}">${esc(moedaTxt(0))}</span>`;

  // ---------- Custos fixos × variáveis ----------
  function fixVar(ym) {
    const desp = A.doMes(ym, l => l.tipo === 'despesa');
    const fixo = A.soma(desp.filter(l => A.natureza(l) === 'fixo')), variavel = A.soma(desp.filter(l => A.natureza(l) !== 'fixo'));
    const porCat = nat => { const g = {}; desp.filter(l => (A.natureza(l) === 'fixo') === (nat === 'fixo')).forEach(l => (g[l.categoria_id || ''] = (g[l.categoria_id || ''] || 0) + l.valor));
      return Object.entries(g).map(([id, v]) => ({ id, nome: A.nomeCat(id), cor: A.corCat(id), valor: r2(v) })).sort((a, b) => b.valor - a.valor); };
    return { fixo, variavel, total: r2(fixo + variavel), topFix: porCat('fixo'), topVar: porCat('variavel'), itens: desp };
  }

  // ---------- Saúde financeira (0 a 100) ----------
  function saude(ym, r, saldoHoje) {
    const h = UI.hoje(), ant = A.mesesAte(ym, 4).slice(0, 3).map(A.resumoMes);
    const rendaMed = (ant.reduce((s, x) => s + x.receitas, 0) + r.receitas) / 4, despMed = (ant.reduce((s, x) => s + x.despesas, 0) + r.despesas) / 4;
    const taxa = rendaMed ? (rendaMed - despMed) / rendaMed : 0;
    const reserva = A.contasAtivas().filter(k => ['poupanca', 'investimento'].includes(k.tipo)).reduce((s, k) => s + A.saldoConta(k, h), 0) + A.soma(db.aportes);
    const mesesRes = despMed ? reserva / despMed : 0;
    const atras = A.pendencias().filter(p => p.data < h && p.tipo === 'despesa').length;
    const orc = db.orcamentos.map(o => A.gastoCategoria(ym, o.categoria_id) <= o.valor);
    const fx = fixVar(ym), pesoFixo = r.receitas ? fx.fixo / r.receitas : 1;
    const lim = A.soma(db.cartoes.filter(k => k.ativo), k => k.limite), usoCartao = lim ? A.soma(db.cartoes, k => A.limiteUsado(k)) / lim : 0;
    const cl = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
    const itens = [
      ['Quanto sobra da renda', 25 * cl(taxa, 0, .2), 25],
      ['Reserva de emergência', 25 * cl(mesesRes, 0, 6), 25],
      ['Contas em dia', Math.max(0, 15 - atras * 5), 15],
      ['Orçamentos respeitados', orc.length ? 15 * orc.filter(Boolean).length / orc.length : 7, 15],
      ['Peso dos custos fixos', 10 * (1 - cl(pesoFixo, .5, .8)), 10],
      ['Uso do limite do cartão', 10 * (1 - cl(usoCartao, .3, .9)), 10],
    ];
    const n = Math.round(itens.reduce((s, x) => s + x[1], 0));
    const [rot, cor] = n >= 80 ? ['Excelente', 'var(--verde-graf)'] : n >= 60 ? ['Muito boa', '#5BB85B'] : n >= 40 ? ['Regular', 'var(--ouro)'] : ['Atenção', 'var(--coral-graf)'];
    return { n, rot, cor, itens };
  }
  function medidor({ n, rot, cor }) {
    const C = Math.PI * 80; // meia-volta, raio 80
    return `<div class="medidor"><svg viewBox="0 0 200 120" aria-hidden="true"><path d="M20 105 A80 80 0 0 1 180 105" fill="none" stroke="var(--borda)" stroke-width="14" stroke-linecap="round"/>
      <path class="arco" d="M20 105 A80 80 0 0 1 180 105" fill="none" stroke="${cor}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C}" style="stroke-dashoffset:${C}" data-fim="${C * (1 - n / 100)}"/></svg>
      <div class="nota"><b>${n}</b><small>${rot}</small></div></div>`;
  }

  // ---------- Conquistas e sequência ----------
  function sequencia() {
    const dias = new Set(db.lancamentos.map(l => (l.criado_em || '').slice(0, 10)));
    let d = UI.hoje(), n = 0;
    if (!dias.has(d)) d = UI.somaDias(d, -1);
    while (dias.has(d)) { n++; d = UI.somaDias(d, -1); }
    return n;
  }
  function conquistas() {
    const h = UI.hoje(), meses = A.mesesAte(h.slice(0, 7), 12).map(A.resumoMes);
    const desp3 = meses.slice(-4, -1).reduce((s, x) => s + x.despesas, 0) / 3;
    const reserva = A.contasAtivas().filter(k => ['poupanca', 'investimento'].includes(k.tipo)).reduce((s, k) => s + A.saldoConta(k, h), 0);
    return [
      { e: '🚀', t: 'Primeiro passo', dica: 'Faça o primeiro lançamento.', ok: db.lancamentos.length > 0 },
      { e: '📒', t: 'Organizado', dica: 'Chegue a 50 lançamentos.', ok: db.lancamentos.length >= 50 },
      { e: '🔥', t: '7 dias seguidos', dica: 'Registre algo 7 dias seguidos.', ok: sequencia() >= 7 },
      { e: '🎯', t: 'Sonhador', dica: 'Crie uma meta.', ok: db.metas.length > 0 },
      { e: '🏆', t: 'Meta batida', dica: 'Complete uma meta.', ok: db.metas.some(m => acumuladoMeta(m) >= m.valor_alvo) },
      { e: '💰', t: 'Poupador', dica: 'Guarde 20% da renda num mês.', ok: meses.some(x => x.receitas > 0 && (x.receitas - x.despesas) / x.receitas >= .2) },
      { e: '🛟', t: 'Reserva segura', dica: 'Tenha 6 meses de despesas guardados.', ok: desp3 > 0 && reserva >= desp3 * 6 },
      { e: '📊', t: 'No controle', dica: 'Defina um orçamento.', ok: db.orcamentos.length > 0 },
      { e: '💳', t: 'Fatura em dia', dica: 'Pague uma fatura pelo Prumo.', ok: db.lancamentos.some(l => l.tipo === 'fatura') },
      { e: '🧾', t: 'Nada atrasado', dica: 'Fique sem contas atrasadas, com 5 pagas.', ok: !A.pendencias().some(p => p.data < h) && db.lancamentos.filter(l => l.pago && !l.cartao_id).length >= 5 },
      { e: '📥', t: 'Importador', dica: 'Importe um extrato do banco.', ok: db.lancamentos.some(l => l.fitid) },
      { e: '🧱', t: 'Fixos sob controle', dica: 'Mantenha os fixos abaixo de 50% da renda no mês.', ok: (() => { const r = A.resumoMes(h.slice(0, 7)); return r.receitas > 0 && fixVar(h.slice(0, 7)).fixo / r.receitas < .5; })() },
    ];
  }
  function novasConquistas() {
    const chave = 'prumo_conq_' + db.perfil.id, antes = JSON.parse(localStorage.getItem(chave) || 'null');
    const agora = conquistas().filter(x => x.ok).map(x => x.t);
    localStorage.setItem(chave, JSON.stringify(agora));
    if (!antes) return;   // primeira vez: só guarda
    const novas = agora.filter(t => !antes.includes(t));
    if (novas.length) { UI.confete(); aviso(`🏆 Nova conquista: ${novas.join(', ')}!`, 'ok'); }
  }

  function dicas(ym, r, saldoHoje, previsto) {
    const d = [], h = UI.hoje();
    const atrasadas = A.pendencias().filter(p => p.data < h && p.tipo === 'despesa');
    if (atrasadas.length) d.push(['perigo', `Você tem <b>${atrasadas.length}</b> conta(s) atrasada(s), somando ${moeda(A.soma(atrasadas))}. Atraso gera multa e juros.`]);
    if (previsto < 0) d.push(['perigo', `Pelo previsto, o saldo fecha o mês <b>negativo</b>. Reveja gastos ou antecipe receitas.`]);
    if (r.receitas > 0) {
      const taxa = (r.receitas - r.despesas) / r.receitas;
      d.push([taxa >= .2 ? '' : 'alerta', taxa >= .2 ? `Ótimo! Você está guardando <b>${UI.pct(taxa)}</b> do que ganha neste mês.` : `Neste mês sobra <b>${UI.pct(Math.max(0, taxa))}</b> da renda. O ideal é guardar pelo menos 20%.`]);
    }
    db.orcamentos.forEach(o => { const g = A.gastoCategoria(ym, o.categoria_id); if (g > o.valor) d.push(['alerta', `Orçamento de <b>${esc(A.nomeCat(o.categoria_id))}</b> estourado em ${moeda(g - o.valor)}.`]); });
    const ant = A.mesesAte(ym, 4).slice(0, 3);
    db.categorias.filter(k => k.tipo === 'despesa').forEach(k => {
      const media = ant.reduce((s, m) => s + A.gastoCategoria(m, k.id), 0) / 3, atual = A.gastoCategoria(ym, k.id);
      if (media > 50 && atual > media * 1.3) d.push(['alerta', `Gastos com <b>${esc(k.nome)}</b> estão ${UI.pct(atual / media - 1)} acima da sua média dos últimos 3 meses.`]);
    });
    const mediaDesp = ant.map(A.resumoMes).reduce((s, x) => s + x.despesas, 0) / 3;
    const reserva = A.contasAtivas().filter(k => ['poupanca', 'investimento'].includes(k.tipo)).reduce((s, k) => s + A.saldoConta(k, h), 0);
    if (mediaDesp > 0) {
      const mesesRes = reserva / mediaDesp;
      d.push([mesesRes >= 6 ? '' : 'alerta', mesesRes >= 6 ? `Sua reserva cobre <b>${mesesRes.toFixed(1).replace('.', ',')} meses</b> de despesas. Excelente!` : `Sua reserva de emergência cobre <b>${mesesRes.toFixed(1).replace('.', ',')} meses</b> de despesas. O recomendado são 6 meses (${moeda(mediaDesp * 6)}).`]);
    }
    if (!d.length) d.push(['', 'Cadastre suas contas e lançamentos para receber dicas personalizadas.']);
    return d.slice(0, 5).map(([t, x]) => `<div class="dica ${t}"><span>${t === 'perigo' ? '⛔' : t === 'alerta' ? '⚠️' : '✅'}</span><span>${x}</span></div>`).join('');
  }

  function barraOrc({ o, cat, gasto }) {
    const p = gasto / o.valor;
    return `<div style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;font-size:13.5px;gap:8px"><span>${esc(cat.icone || '')} ${esc(cat.nome)}</span><span class="num"><b>${moeda(gasto)}</b> <span class="sub">de ${moeda(o.valor)}</span></span></div>
      <div class="barra ${p > 1 ? 'estouro' : p > .8 ? 'alerta' : ''}" style="margin-top:5px"><i style="width:${Math.min(100, p * 100)}%"></i></div></div>`;
  }

  // ====================================================== PENDÊNCIAS (itens comuns)
  function itemPendencia(p, i) {
    const h = UI.hoje(), atras = p.data < h, rec = p.tipo === 'receita';
    const chave = p.lanc ? `l:${p.lanc.id}` : `f:${p.cartao.id}:${p.fatura.vencimento}`;
    return `<div class="item"><button class="marcar" data-pagar="${esc(chave)}" title="${rec ? 'Marcar como recebido' : 'Marcar como pago'}" aria-label="${rec ? 'Marcar como recebido' : 'Marcar como pago'}">${ic('check', 14)}</button>
      <span class="meio"><b>${esc(p.descricao)}</b><small class="${atras ? 'neg' : ''}">${atras ? 'Venceu ' : 'Vence '}${UI.diaExtenso(p.data).toLowerCase()}${p.lanc ? ' · ' + esc(A.origem(p.lanc)) : ''}</small></span>
      <span class="dir"><b class="num ${rec ? 'pos' : p.tipo === 'despesa' ? 'neg' : ''}">${moeda(p.valor)}</b>${atras ? '<span class="etiqueta coral">atrasada</span>' : p.data === h ? '<span class="etiqueta ouro">hoje</span>' : ''}</span></div>`;
  }
  function ligarPendencias(c) {
    $$('[data-pagar]', c).forEach(b => b.addEventListener('click', async () => {
      const [t, a, v] = b.dataset.pagar.split(':');
      if (t === 'l') { const l = A.porId('lancamentos', a); await tratar(() => Dados.atualizar('lancamentos', l.id, { pago: true, data_pagamento: UI.hoje() }), l.tipo === 'receita' ? 'Recebimento registrado.' : 'Pagamento registrado.'); }
      else pagarFatura(A.porId('cartoes', a), v);
    }));
  }

  // ====================================================== CONTAS A PAGAR / CONTAS A RECEBER
  // Cada uma com sua tela e seu formulário. Tudo o que sai de dinheiro é "a pagar"; tudo o que entra, "a receber".
  const filtro = { pagar: { busca: '', origem: '', categoria: '', status: '', natureza: '' }, receber: { busca: '', origem: '', categoria: '', status: '' } };
  const modoFluxo = { pagar: 'lista', receber: 'lista' };
  const pagar = c => fluxo(c, 'despesa');
  const receber = c => fluxo(c, 'receita');
  function fluxo(c, tipo) {
    const desp = tipo === 'despesa', chave = desp ? 'pagar' : 'receber', F = filtro[chave];
    const ym = E.mes, h = UI.hoje(), mesAtual = ym === h.slice(0, 7);
    const T = desp ? { pago: 'Pago', pagos: 'Pagas', falta: 'Falta pagar', novo: 'Nova despesa', vazio: 'Nenhuma despesa neste mês.', cls: 'despesa', ico: 'pagar' }
      : { pago: 'Recebido', pagos: 'Recebidas', falta: 'Falta receber', novo: 'Nova receita', vazio: 'Nenhuma receita neste mês.', cls: 'receita', ico: 'receber' };
    const passa = l => {
      const b = F.busca.toLowerCase();
      if (b && !((l.descricao + ' ' + A.nomeCat(l.categoria_id) + ' ' + (l.tags || []).join(' ') + ' ' + (l.obs || '') + ' ' + (A.porId('favorecidos', l.favorecido_id)?.nome || '')).toLowerCase().includes(b) || String(l.valor).includes(b.replace(',', '.')))) return false;
      if (F.origem && l.conta_id !== F.origem && l.cartao_id !== F.origem) return false;
      if (F.categoria && (l.categoria_id || '-') !== F.categoria) return false;
      if (F.natureza && A.natureza(l) !== F.natureza) return false;
      if (F.status === 'pago' && !l.pago) return false;
      if (F.status === 'pendente' && (l.pago || l.cartao_id)) return false;
      if (F.status === 'atrasado' && (l.pago || l.cartao_id || l.data >= h)) return false;
      return true;
    };
    const doMes = A.doMes(ym, l => l.tipo === tipo);
    const lista = doMes.filter(passa).sort((a, b) => a.data.localeCompare(b.data) || a.criado_em.localeCompare(b.criado_em));
    const atrasadasAnt = mesAtual ? db.lancamentos.filter(l => l.tipo === tipo && !l.pago && !l.cartao_id && l.data < ym + '-01' && passa(l)) : [];
    const atrasadas = [...atrasadasAnt, ...lista.filter(l => !l.pago && !l.cartao_id && l.data < h)];
    const aVencer = lista.filter(l => !l.pago && !l.cartao_id && l.data >= h);
    const feitas = lista.filter(l => l.pago && !l.cartao_id).sort((a, b) => b.data.localeCompare(a.data));
    const cartao = desp ? lista.filter(l => l.cartao_id) : [];
    const faturas = desp && !F.categoria && !F.natureza && !F.busca && F.status !== 'pago' ? A.pendencias().filter(p => p.fatura && p.data.slice(0, 7) === ym && (!F.origem || p.cartao.id === F.origem)) : [];
    const total = A.soma(doMes), pagoV = A.soma(doMes.filter(l => l.pago && !l.cartao_id)), noCartao = A.soma(doMes.filter(l => l.cartao_id));
    const faltaV = A.soma(doMes.filter(l => !l.pago && !l.cartao_id)), atrasV = A.soma(atrasadas);
    const secao = (titulo, itens, extra = '', cls = '') => itens.length ? `<div class="painel secao-fluxo ${cls}" style="margin-bottom:14px"><h3>${titulo} <small>${itens.length} · ${moeda(A.soma(itens))}</small></h3><div class="lista">${extra}${itens.map(itemLanc).join('')}</div></div>` : '';

    c.innerHTML = `<div class="barra-ferr">${navMes()}
        <button class="bt bt-${T.cls} bt-grande-acao" id="novo-fluxo">${ic(T.ico, 20)} ${T.novo}</button>
        <div class="alternar"><button data-m="lista" class="${modoFluxo[chave] === 'lista' ? 'ativo' : ''}">Lista</button><button data-m="cal" class="${modoFluxo[chave] === 'cal' ? 'ativo' : ''}">Calendário</button></div></div>
      <div class="grade g-4" style="margin-bottom:14px">
        <div class="painel indicador topo-${T.cls}"><div class="rot">${desp ? 'Despesas' : 'Receitas'} do mês</div><div class="val num ${desp ? 'neg' : 'pos'}">${moeda(total)}</div><div class="det">${doMes.length} lançamento(s)</div></div>
        <div class="painel indicador"><div class="rot">✅ ${T.pago}</div><div class="val num">${moeda(pagoV)}</div>${desp && noCartao ? `<div class="det">+ ${moeda(noCartao)} no cartão</div>` : ''}</div>
        <div class="painel indicador"><div class="rot">⏳ ${T.falta}</div><div class="val num">${moeda(faltaV)}</div></div>
        <div class="painel indicador"><div class="rot">⚠️ Atrasadas</div><div class="val num ${atrasadas.length ? 'neg' : ''}">${atrasadas.length}</div><div class="det">${moeda(atrasV)}</div></div></div>
      <div class="barra-ferr filtros">
        <input class="entrada" type="search" id="f-busca" placeholder="Buscar descrição, categoria, valor…" value="${esc(F.busca)}" maxlength="60" aria-label="Buscar">
        <select class="entrada" id="f-status" aria-label="Situação">${[['', 'Todas'], ['pendente', 'Pendentes'], ['pago', T.pagos], ['atrasado', 'Atrasadas']].map(([v, t]) => `<option value="${v}" ${F.status === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select class="entrada" id="f-cat" aria-label="Categoria"><option value="">Todas as categorias</option><option value="-" ${F.categoria === '-' ? 'selected' : ''}>Sem categoria</option>${db.categorias.filter(k => k.tipo === tipo).sort((a, b) => a.nome.localeCompare(b.nome)).map(k => `<option value="${k.id}" ${F.categoria === k.id ? 'selected' : ''}>${esc(k.icone || '')} ${esc(k.nome)}</option>`).join('')}</select>
        <select class="entrada" id="f-origem" aria-label="Conta ou cartão"><option value="">${desp ? 'Todas as contas e cartões' : 'Todas as contas'}</option>${db.contas.map(k => `<option value="${k.id}" ${F.origem === k.id ? 'selected' : ''}>${esc(k.nome)}</option>`).join('')}${desp ? db.cartoes.map(k => `<option value="${k.id}" ${F.origem === k.id ? 'selected' : ''}>💳 ${esc(k.nome)}</option>`).join('') : ''}</select>
        ${desp ? `<select class="entrada" id="f-nat" aria-label="Custo fixo ou variável">${[['', 'Fixos e variáveis'], ['fixo', 'Só custos fixos'], ['variavel', 'Só custos variáveis']].map(([v, t]) => `<option value="${v}" ${F.natureza === v ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}
      </div>
      <div id="fl"></div>`;
    const fl = $('#fl', c);
    if (modoFluxo[chave] === 'lista') {
      const fat = faturas.length ? faturas.map((p, i) => itemPendencia(p, i)).join('') : '';
      fl.innerHTML = (secao('⚠️ Atrasadas', atrasadas, '', 'alerta')
        + (aVencer.length || fat ? `<div class="painel secao-fluxo" style="margin-bottom:14px"><h3>📅 A vencer <small>${aVencer.length + faturas.length} · ${moeda(A.soma(aVencer) + A.soma(faturas))}</small></h3><div class="lista">${fat}${aVencer.map(itemLanc).join('')}</div></div>` : '')
        + secao(desp ? '💳 Compras no cartão (entram na fatura)' : '', cartao)
        + secao(`✅ ${T.pagos}`, feitas))
        || `<div class="painel">${vazio(T.vazio, `<br>Toque em “${T.novo}” para começar.`)}</div>`;
      ligarPendencias(fl);
    } else {
      const [a, m] = ym.split('-').map(Number), off = new Date(a, m - 1, 1).getDay();
      const dias = Array.from({ length: 42 }, (_, i) => UI.iso(new Date(a, m - 1, 1 - off + i)));
      const doDia = d => db.lancamentos.filter(l => l.tipo === tipo && !l.cartao_id && (l.pago ? (l.data_pagamento || l.data) : l.data) === d && passa(l));
      fl.innerHTML = `<div class="painel"><div class="calendario">${['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map(d => `<div class="cab">${d}</div>`).join('')}
        ${dias.map(d => { const x = doDia(d), pend = A.soma(x.filter(l => !l.pago)), ok = x.filter(l => l.pago).length;
          return `<div class="dia ${d.slice(0, 7) !== ym ? 'fora' : ''} ${d === h ? 'hoje' : ''}" data-dia="${d}" role="button" tabindex="0"><span class="n">${+d.slice(8)}</span>${pend ? `<span class="v ${desp ? 'neg' : 'pos'} num">${desp ? '−' : '+'}${esc(UI.abrev(pend))}</span>` : ''}${ok ? `<span class="v sub">✓ ${ok}</span>` : ''}</div>`; }).join('')}</div>
        <p class="peq sub" style="margin-top:10px">Valor = ${desp ? 'a pagar' : 'a receber'} no dia · ✓ = já ${desp ? 'pagas' : 'recebidas'}.</p></div>`;
      $$('[data-dia]', fl).forEach(el => el.addEventListener('click', () => {
        const d = el.dataset.dia, x = doDia(d);
        janela({ titulo: UI.diaExtenso(d) + ' · ' + UI.dataBR(d), corpo: `${x.length ? `<div class="lista">${x.map(itemLanc).join('')}</div>` : vazio('Nada neste dia.')}
          <div class="acoes"><button class="bt bt-${T.cls}" id="nd">${ic(T.ico, 18)} ${T.novo} neste dia</button></div>`,
          aoAbrir: (cx, fechar) => { ligarItensLanc(cx); cx.querySelector('#nd').onclick = () => { fechar(); formLancamento(null, { tipo, data: d, pago: d <= h }); }; $$('[data-lanc],[data-alterna]', cx).forEach(b => b.addEventListener('click', () => setTimeout(fechar, 50))); } });
      }));
    }
    ligarMes(c); ligarItensLanc(fl);
    $('#novo-fluxo', c).onclick = () => formLancamento(null, { tipo });
    $$('[data-m]', c).forEach(b => b.addEventListener('click', () => { modoFluxo[chave] = b.dataset.m; A.redesenhar(); }));
    let t; $('#f-busca', c).addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { F.busca = e.target.value; A.redesenhar(); const i = $('#f-busca'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); });
    [['#f-origem', 'origem'], ['#f-cat', 'categoria'], ['#f-nat', 'natureza'], ['#f-status', 'status']].forEach(([s, k]) => { const el = $(s, c); if (el) el.addEventListener('change', e => { F[k] = e.target.value; A.redesenhar(); }); });
  }
  const novaDespesa = (padrao = {}) => formLancamento(null, { tipo: 'despesa', ...padrao });
  const novaReceita = (padrao = {}) => formLancamento(null, { tipo: 'receita', ...padrao });

  function itemLanc(l) {
    const cor = l.tipo === 'receita' ? 'pos' : l.tipo === 'despesa' ? 'neg' : '';
    const sinal = l.tipo === 'receita' ? '+' : l.tipo === 'despesa' ? '−' : '';
    const ico = l.tipo === 'transferencia' ? '⇄' : l.tipo === 'fatura' ? '💳' : A.iconeCat(l.categoria_id);
    const fundo = l.tipo === 'transferencia' ? 'var(--azul-cla)' : l.tipo === 'fatura' ? 'var(--petroleo-cla)' : A.corCat(l.categoria_id) + '22';
    const atras = !l.pago && !l.cartao_id && l.data < UI.hoje();
    const podeMarcar = !l.cartao_id && l.tipo !== 'fatura';
    return `<div class="item clicavel" data-lanc="${l.id}">
      ${podeMarcar ? `<button class="marcar ${l.pago ? 'feito' : ''}" data-alterna="${l.id}" title="${l.pago ? 'Marcar como pendente' : 'Marcar como pago'}" aria-label="${l.pago ? 'Pago. Marcar como pendente' : 'Pendente. Marcar como pago'}">${ic('check', 14)}</button>` : '<span style="width:26px"></span>'}
      <span class="ic" style="background:${esc(fundo)}">${esc(ico)}</span>
      <span class="meio"><b>${esc(l.descricao)}</b><small>${l.tipo === 'transferencia' ? 'Transferência' : l.tipo === 'fatura' ? 'Pagamento de fatura' : esc(A.nomeCat(l.categoria_id))} · ${esc(A.origem(l))}${l.cartao_id && l.tipo === 'despesa' ? ' · fatura ' + UI.dataBR(l.fatura).slice(3) : ''}${(l.tags || []).length ? ' · #' + l.tags.map(esc).join(' #') : ''}</small></span>
      <span class="dir"><b class="num ${cor}">${sinal} ${moeda(l.valor)}</b>${atras ? '<span class="etiqueta coral">atrasado</span>' : !l.pago && !l.cartao_id ? '<span class="etiqueta">pendente</span>' : ''}</span></div>`;
  }
  function ligarItensLanc(c) {
    $$('[data-alterna]', c).forEach(b => b.addEventListener('click', async e => {
      e.stopPropagation(); const l = A.porId('lancamentos', b.dataset.alterna);
      await tratar(() => Dados.atualizar('lancamentos', l.id, l.pago ? { pago: false, data_pagamento: null } : { pago: true, data_pagamento: UI.hoje() }));
    }));
    $$('[data-lanc]', c).forEach(el => el.addEventListener('click', () => {
      const l = A.porId('lancamentos', el.dataset.lanc);
      if (l.tipo === 'fatura') return pagamentoFatura(l);
      formLancamento(l);
    }));
  }

  async function pagamentoFatura(l) {
    if (await confirmar('Pagamento de fatura', `${esc(l.descricao)} de ${moeda(l.valor)} em ${UI.dataBR(l.data)}. Deseja desfazer esse pagamento? As compras dessa fatura voltam a ficar em aberto.`, { ok: 'Desfazer pagamento', perigo: true })) {
      const itens = db.lancamentos.filter(x => x.cartao_id === l.cartao_id && x.tipo === 'despesa' && x.fatura === l.fatura).map(x => x.id);
      await tratar(async () => { await Dados.excluir('lancamentos', l.id); await Dados.atualizar('lancamentos', itens, { pago: false, data_pagamento: null }); }, 'Pagamento desfeito.');
    }
  }

  // ---------- Formulários de despesa e de receita (cada um com o seu) ----------
  function formLancamento(l = null, padrao = {}) {
    if ((l || padrao).tipo === 'transferencia') return formTransferencia(l, padrao);
    const novo = !l; l = l || { tipo: 'despesa', data: E.mes === UI.hoje().slice(0, 7) ? UI.hoje() : E.mes + '-01', pago: true, ...padrao };
    if (novo && l.pago === undefined) l.pago = true;
    const tipo = l.tipo, desp = tipo === 'despesa';
    const formaAtual = l.cartao_id ? 'k:' + l.cartao_id : l.conta_id ? 'c:' + l.conta_id : (A.contasAtivas()[0] ? 'c:' + A.contasAtivas()[0].id : '');
    const descricoes = [...new Set(db.lancamentos.filter(x => x.tipo === tipo).map(x => x.descricao.replace(/ \(\d+\/\d+\)$/, '')))].slice(-300);
    const SUG = desp ? ['Aluguel', 'Condomínio', 'Energia elétrica', 'Água', 'Internet', 'Celular', 'Supermercado', 'Feira', 'Farmácia', 'Combustível', 'Plano de saúde', 'Escola', 'Faculdade', 'Restaurante', 'Streaming', 'IPTU', 'IPVA', 'Seguro do carro', 'Academia', 'Cartão de crédito', 'Empréstimo', 'Financiamento']
      : ['Salário', '13º salário', 'Férias', 'Adiantamento', 'Comissão', 'Freelance', 'Venda', 'Aluguel recebido', 'Rendimentos', 'Reembolso', 'Pensão', 'Restituição do IR', 'PIX recebido', 'Bônus', 'Pró-labore'];
    const contasOp = db.contas.filter(k => k.ativa || k.id === l.conta_id);
    const opF = [...contasOp.map(k => ['c:' + k.id, k.nome]), ...(desp ? db.cartoes.filter(k => k.ativo || k.id === l.cartao_id).map(k => ['k:' + k.id, '💳 ' + k.nome]) : [])];
    const tagsUsadas = [...new Set(db.lancamentos.flatMap(x => x.tags || []))];
    const corpo = `<form id="f-lanc" novalidate>
      <div class="lanc-cab ${desp ? 'despesa' : 'receita'}"><span class="ico">${ic(desp ? 'pagar' : 'receber', 22)}</span><div><b>${desp ? 'Saída de dinheiro' : 'Entrada de dinheiro'}</b><small>${desp ? 'Conta, compra, boleto ou pagamento' : 'Salário, venda, PIX recebido ou rendimento'}</small></div></div>
      <div class="grade-2">${campo({ nome: 'valor', rotulo: 'Valor (R$)', obrig: true, valor: UI.valorEdit(l.valor), attrs: 'inputmode="numeric" placeholder="0,00" autocomplete="off"' })}
      ${campo({ nome: 'data', rotulo: desp ? 'Data / vencimento' : 'Data / previsão', tipo: 'date', obrig: true, valor: l.data })}</div>
      ${campo({ nome: 'descricao', rotulo: 'Descrição', obrig: true, max: 120, valor: novo ? (l.descricao || '') : l.descricao, attrs: `list="l-desc" autocomplete="off" placeholder="${desp ? 'Ex.: Supermercado' : 'Ex.: Salário'}"` })}${UI.sugestoes('l-desc', [...descricoes.reverse(), ...SUG])}
      <div class="grade-2">${campo({ nome: 'forma', rotulo: desp ? 'Pago com' : 'Entra na conta', tipo: 'select', obrig: true, valor: opF.some(o => o[0] === formaAtual) ? formaAtual : opF[0]?.[0], opcoes: opF.length ? opF : [['', 'Cadastre uma conta primeiro']] })}
        <div>${campo({ nome: 'categoria_id', rotulo: 'Categoria', tipo: 'select', valor: l.categoria_id ?? '', opcoes: opcoesCategorias(tipo, l.categoria_id) })}<div class="nat-info" id="nat-info"></div></div></div>
      <label class="check" id="cx-pago"><input type="checkbox" name="pago" ${l.pago ? 'checked' : ''}> <span>${desp ? 'Já paguei' : 'Já recebi'}</span></label>
      ${novo ? `<div class="grade-2">${campo({ nome: 'repetir', rotulo: 'Repetir', tipo: 'select', obrig: true, valor: 'nao', opcoes: [['nao', 'Não repetir'], ['parcelado', 'Parcelado (divide o valor)'], ['mensal', 'Todo mês (valor fixo)']] })}
        ${campo({ nome: 'vezes', rotulo: 'Quantas vezes', tipo: 'number', obrig: true, valor: 2, attrs: 'min="2" max="420" inputmode="numeric" disabled' })}</div>` : (l.parcelas ? `<p class="peq sub">Parcela ${l.parcela} de ${l.parcelas}.</p>` : '')}
      <details ${l.favorecido_id || (l.tags || []).length || l.obs ? 'open' : ''}><summary class="peq" style="cursor:pointer;margin-bottom:10px;color:var(--petroleo);font-weight:600">Mais detalhes (${desp ? 'favorecido' : 'pagador'}, etiquetas, observação)</summary>
        ${campo({ nome: 'favorecido_id', rotulo: desp ? 'Para quem pagou' : 'Quem pagou', tipo: 'select', valor: l.favorecido_id || '', opcoes: [['', '—'], ...db.favorecidos.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map(f => [f.id, f.nome])] })}
        ${campo({ nome: 'tags', rotulo: 'Etiquetas', valor: (l.tags || []).join(', '), max: 200, ajuda: tagsUsadas.length ? 'Já usadas: ' + tagsUsadas.slice(0, 8).map(esc).join(', ') : 'Separe por vírgula. Ex.: viagem, trabalho' })}
        ${campo({ nome: 'obs', rotulo: 'Observação', tipo: 'textarea', valor: l.obs || '', max: 1000 })}</details>
      <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="b-exc" style="margin-right:auto;color:var(--coral)">${ic('lixo', 18)} Excluir</button><button type="button" class="bt bt-sec" id="b-dup">${ic('duplicar', 18)} Duplicar</button>`}
        <button class="bt bt-${desp ? 'despesa' : 'receita'}" type="submit">${ic('check', 18)} Salvar ${desp ? 'despesa' : 'receita'}</button></div></form>`;

    janela({ titulo: novo ? (desp ? 'Nova despesa' : 'Nova receita') : (desp ? 'Editar despesa' : 'Editar receita'), corpo, aoAbrir: (cx, fechar) => {
      const f = $('#f-lanc', cx);
      // o tipo de custo (fixo ou variável) vem do cadastro da categoria
      const natInfo = () => {
        const k = A.porId('categorias', f.categoria_id.value), el = $('#nat-info', f);
        if (!desp) { el.innerHTML = ''; return; }
        el.innerHTML = k ? (k.natureza === 'fixo' ? '🧱 Custo <b>fixo</b> (definido na categoria)' : '〰️ Custo <b>variável</b> (definido na categoria)') : '<span class="sub">Sem categoria: conta como variável</span>';
      };
      const atualizaPago = () => {
        const cartao = f.forma?.value.startsWith('k:');
        $('#cx-pago', f).classList.toggle('oculto', !!cartao);
        if (f.repetir) { const o = f.repetir.querySelector('[value=parcelado]'); o.textContent = cartao ? 'Parcelado no cartão' : 'Parcelado (divide o valor)'; }
      };
      f.forma.addEventListener('change', atualizaPago); f.categoria_id.addEventListener('change', natInfo);
      atualizaPago(); natInfo();
      if (f.repetir) f.repetir.addEventListener('change', () => { f.vezes.disabled = f.repetir.value === 'nao'; if (f.repetir.value === 'mensal' && +f.vezes.value < 3) f.vezes.value = 12; });
      // sugere a categoria pela descrição já usada antes
      f.descricao.addEventListener('change', () => {
        const ant = [...db.lancamentos].reverse().find(x => x.descricao.replace(/ \(\d+\/\d+\)$/, '').toLowerCase() === f.descricao.value.trim().toLowerCase() && x.tipo === tipo);
        if (ant && !f.categoria_id.value) { f.categoria_id.value = ant.categoria_id || ''; natInfo(); }
      });
      const v = ligarForm(f, {
        valor: valorRegra(), data: dataRegra,
        descricao: { valida: x => x.trim().length ? '' : 'Informe a descrição.' },
        vezes: { valida: x => (f.repetir?.value === 'nao' || (+x >= 2 && +x <= 420 && Number.isInteger(+x))) ? '' : 'Entre 2 e 420.' },
        tags: { valida: x => x.split(',').filter(t => t.trim()).length > 10 ? 'No máximo 10 etiquetas.' : x.split(',').some(t => t.trim().length > 30) ? 'Cada etiqueta com até 30 letras.' : '' },
      });
      f.addEventListener('submit', async e => {
        e.preventDefault();
        if (!f.forma.value) { aviso('Cadastre uma conta primeiro em "Contas e cartões".', 'erro'); return; }
        if (!v.validar()) return;
        const d = v.valores();
        const [ft, fid] = d.forma.split(':');
        const cartao = ft === 'k' ? A.porId('cartoes', fid) : null;
        const base = {
          tipo, descricao: d.descricao, valor: V.valor(d.valor), data: d.data,
          conta_id: ft === 'c' ? fid : null, cartao_id: cartao ? cartao.id : null, conta_destino_id: null,
          categoria_id: d.categoria_id || null, favorecido_id: d.favorecido_id || null, natureza: null,
          tags: d.tags.split(',').map(t => t.trim()).filter(Boolean), obs: d.obs || null,
        };
        if (cartao) { base.fatura = A.calcFatura(cartao, d.data); base.pago = novo ? false : (l.cartao_id === cartao.id && l.fatura === base.fatura ? l.pago : false); base.data_pagamento = base.pago ? l.data_pagamento : null; }
        else { base.fatura = null; base.pago = !!d.pago; base.data_pagamento = d.pago ? (l.pago && l.data_pagamento ? l.data_pagamento : (d.data <= UI.hoje() ? d.data : UI.hoje())) : null; }
        const b = f.querySelector('[type=submit]');
        await ocupado(b, async () => {
          if (novo) {
            const n = d.repetir === 'nao' ? 1 : +d.vezes, grupo = n > 1 ? Dados.uuid() : null;
            const itens = [];
            const parcelaV = d.repetir === 'parcelado' ? Math.floor(base.valor / n * 100) / 100 : base.valor;
            for (let k = 0; k < n; k++) {
              const data = UI.somaMes(d.data, k, +d.data.slice(8));
              const it = { ...base, data, grupo };
              if (d.repetir === 'parcelado') { it.valor = k === n - 1 ? r2(base.valor - parcelaV * (n - 1)) : parcelaV; it.parcela = k + 1; it.parcelas = n; it.descricao = `${base.descricao} (${k + 1}/${n})`; }
              if (cartao) it.fatura = A.calcFatura(cartao, data);
              if (k > 0 && !cartao) { it.pago = data <= UI.hoje() ? base.pago : false; it.data_pagamento = it.pago ? data : null; }
              itens.push(it);
            }
            if (itens.some(i => i.valor <= 0)) { aviso('Valor pequeno demais para tantas parcelas.', 'erro'); return; }
            if (await tratar(() => Dados.inserir('lancamentos', itens), n > 1 ? `${n} ${desp ? 'despesas' : 'receitas'} criadas.` : (desp ? 'Despesa salva.' : 'Receita salva.'))) fechar();
          } else {
            const ids = [l.id];
            if (l.grupo) {
              const prox = db.lancamentos.filter(x => x.grupo === l.grupo && x.data > l.data);
              if (prox.length) {
                const r = await escolher('Alterar repetições', `Este lançamento faz parte de uma série. Aplicar a alteração em quais?`, [{ rotulo: 'Só neste', valor: 'um' }, { rotulo: `Neste e nos próximos (${prox.length + 1})`, valor: 'prox' }]);
                if (!r) return;
                if (r === 'prox') {
                  const { data, descricao, pago, data_pagamento, fatura, ...comum } = base;
                  if (l.parcelas) delete comum.valor;
                  if (!await tratar(async () => { await Dados.atualizar('lancamentos', l.id, base); await Dados.atualizar('lancamentos', prox.map(x => x.id), comum); }, 'Atualizado.')) return;
                  if (cartao) for (const x of prox) await Dados.atualizar('lancamentos', x.id, { fatura: A.calcFatura(cartao, x.data) });
                  fechar(); return;
                }
              }
            }
            if (await tratar(() => Dados.atualizar('lancamentos', ids, base), 'Atualizado.')) fechar();
          }
        });
      });
      if (!novo) {
        $('#b-dup', f).onclick = () => { fechar(); const { id, grupo, parcela, parcelas, criado_em, fitid, ...resto } = l; formLancamento(null, { ...resto, descricao: l.descricao.replace(/ \(\d+\/\d+\)$/, ''), data: UI.hoje() }); };
        $('#b-exc', f).onclick = async () => {
          let ids = [l.id];
          if (l.grupo) {
            const prox = db.lancamentos.filter(x => x.grupo === l.grupo && x.data > l.data), todos = db.lancamentos.filter(x => x.grupo === l.grupo);
            const r = await escolher('Excluir', 'Este lançamento faz parte de uma série. O que deseja excluir?', [{ rotulo: 'Só este', valor: 'um' }, ...(prox.length ? [{ rotulo: `Este e os próximos (${prox.length + 1})`, valor: 'prox' }] : []), { rotulo: `Toda a série (${todos.length})`, valor: 'todos' }]);
            if (!r) return;
            if (r === 'prox') ids.push(...prox.map(x => x.id)); if (r === 'todos') ids = todos.map(x => x.id);
          } else if (!await confirmar('Excluir', `Excluir "${esc(l.descricao)}" de ${moeda(l.valor)}? Isso não pode ser desfeito.`, { ok: 'Excluir', perigo: true })) return;
          if (await tratar(() => Dados.excluir('lancamentos', ids), 'Excluído.')) fechar();
        };
      }
    } });
  }

  // ---------- Transferência entre contas (não é despesa nem receita) ----------
  function formTransferencia(l = null, padrao = {}) {
    const novo = !l; l = l || { data: UI.hoje(), pago: true, descricao: 'Transferência entre contas', ...padrao };
    const contas = db.contas.filter(k => k.ativa || k.id === l.conta_id || k.id === l.conta_destino_id);
    janela({ titulo: novo ? 'Transferir entre contas' : 'Editar transferência', corpo: `<form novalidate>
      <div class="lanc-cab transf"><span class="ico">${ic('transf', 22)}</span><div><b>Mover dinheiro entre suas contas</b><small>Não conta como despesa nem como receita</small></div></div>
      <div class="grade-2">${campo({ nome: 'valor', rotulo: 'Valor (R$)', obrig: true, valor: UI.valorEdit(l.valor), attrs: 'inputmode="numeric" placeholder="0,00"' })}${campo({ nome: 'data', rotulo: 'Data', tipo: 'date', obrig: true, valor: l.data })}</div>
      <div class="grade-2">${campo({ nome: 'de', rotulo: 'Sai da conta', tipo: 'select', obrig: true, valor: l.conta_id || '', opcoes: [['', 'Escolha…'], ...contas.map(k => [k.id, k.nome])] })}${campo({ nome: 'para', rotulo: 'Vai para a conta', tipo: 'select', obrig: true, valor: l.conta_destino_id || '', opcoes: [['', 'Escolha…'], ...contas.map(k => [k.id, k.nome])] })}</div>
      ${campo({ nome: 'descricao', rotulo: 'Descrição', obrig: true, max: 120, valor: l.descricao })}
      <label class="check"><input type="checkbox" name="pago" ${l.pago ? 'checked' : ''}> <span>Já foi feita</span></label>
      <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="ex" style="margin-right:auto;color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">${ic('check', 18)} Salvar</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'), v = ligarForm(f, { valor: valorRegra(), data: dataRegra, para: { valida: x => x === f.de.value ? 'Escolha uma conta diferente da de origem.' : '' } });
        f.addEventListener('submit', async e => { e.preventDefault(); if (!v.validar()) return; const d = v.valores();
          const dados = { tipo: 'transferencia', valor: V.valor(d.valor), data: d.data, conta_id: d.de, conta_destino_id: d.para, descricao: d.descricao, pago: d.pago, data_pagamento: d.pago ? d.data : null, cartao_id: null, categoria_id: null, fatura: null };
          if (await tratar(() => novo ? Dados.inserir('lancamentos', dados) : Dados.atualizar('lancamentos', l.id, dados), 'Transferência salva.')) fechar(); });
        if (!novo) cx.querySelector('#ex').onclick = async () => { if (await confirmar('Excluir transferência', 'Excluir esta transferência?', { ok: 'Excluir', perigo: true })) if (await tratar(() => Dados.excluir('lancamentos', l.id), 'Excluída.')) fechar(); };
      } });
  }

  // ====================================================== CONTAS E CARTÕES
  const TIPOS_CONTA = { corrente: 'Conta corrente', poupanca: 'Poupança', carteira: 'Dinheiro / carteira', investimento: 'Investimento', outro: 'Outra' };
  function contas(c) {
    const h = UI.hoje(), fim = fimMes(h.slice(0, 7));
    const ativas = db.contas.filter(k => k.ativa), arquivadas = db.contas.filter(k => !k.ativa);
    c.innerHTML = `<div class="barra-ferr"><button class="bt bt-pri" id="n-conta">${ic('mais', 18)} Nova conta</button><button class="bt bt-sec" id="n-cartao">${ic('cartao', 18)} Novo cartão</button><button class="bt bt-sec" id="n-transf">⇄ Transferir</button></div>
      <div class="grade g-21"><div class="painel"><h3>Contas <small>Total hoje: <b class="num">${moeda(A.saldoTotal(h))}</b></small></h3>
        ${ativas.map(k => `<div class="item clicavel" data-conta="${k.id}"><span class="ic" style="background:${esc(k.cor)};color:#fff">${ic('contas', 18)}</span><span class="meio"><b>${esc(k.nome)}</b><small>${TIPOS_CONTA[k.tipo]}${k.banco ? ' · ' + esc(k.banco) : ''}</small></span>
          <span class="dir"><b class="num ${A.saldoConta(k, h) < 0 ? 'neg' : ''}">${moeda(A.saldoConta(k, h))}</b><small class="sub">previsto fim do mês ${moeda(A.saldoConta(k, fim, true))}</small></span></div>`).join('') || vazio('Nenhuma conta ativa.')}
        ${arquivadas.length ? `<details style="margin-top:10px"><summary class="peq sub" style="cursor:pointer">Contas arquivadas (${arquivadas.length})</summary>${arquivadas.map(k => `<div class="item clicavel" data-conta="${k.id}"><span class="ic" style="background:var(--borda)">${ic('contas', 18)}</span><span class="meio"><b>${esc(k.nome)}</b></span><span class="dir num">${moeda(A.saldoConta(k, h))}</span></div>`).join('')}</details>` : ''}</div>
      <div class="painel"><h3>Patrimônio por tipo</h3>${(() => { const t = {}; ativas.forEach(k => (t[k.tipo] = (t[k.tipo] || 0) + A.saldoConta(k, h))); const it = Object.entries(t).filter(([, v]) => v > 0).map(([k, v], i) => ({ nome: TIPOS_CONTA[k], valor: r2(v), cor: ['#0E4A5A', '#1E9E6A', '#E2A93B', '#3A7BD5', '#8D98A0'][i % 5] })); const gm = A.guardadoMetas(); if (gm > 0) it.push({ nome: 'Metas e investimentos', valor: r2(gm), cor: '#C2569B' });
        return UI.rosca(it, { rotulo: 'Total' }) + `<div class="legenda" style="margin-top:12px">${it.map(x => `<div><i class="ponto" style="background:${x.cor}"></i><span>${esc(x.nome)}</span><b class="num">${moeda(x.valor)}</b></div>`).join('')}</div>`; })()}</div></div>
      <h3 style="margin:22px 0 12px">Cartões de crédito</h3>
      <div class="grade g-3">${db.cartoes.map(k => { const f = A.faturaAtual(k), usado = A.limiteUsado(k);
        return `<div class="cartao-cc" data-cartao="${k.id}" style="background:linear-gradient(135deg, ${esc(k.cor)}, #111a20);${k.ativo ? '' : 'opacity:.5'}" tabindex="0" role="button" aria-label="Ver faturas do ${esc(k.nome)}">
          <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">${esc(k.nome)}</b><span class="peq" style="opacity:.8;text-transform:uppercase">${esc(k.bandeira || '')}</span></div>
          <div><div class="peq" style="opacity:.8">Fatura atual · vence ${UI.dataBR(f.vencimento)}</div><div class="num" style="font-size:24px;font-weight:800">${moeda(f.total)}</div></div>
          <div><div class="barra"><i style="width:${Math.min(100, usado / (k.limite || 1) * 100)}%"></i></div><div class="peq" style="display:flex;justify-content:space-between;margin-top:5px;opacity:.85"><span>Disponível ${moeda(k.limite - usado)}</span><span>Fecha dia ${k.dia_fechamento}</span></div></div></div>`; }).join('') || `<div class="painel">${vazio('Nenhum cartão cadastrado.', '<br>Cadastre para acompanhar faturas e limite.')}</div>`}</div>`;
    $('#n-conta', c).onclick = () => formConta();
    $('#n-cartao', c).onclick = () => formCartao();
    $('#n-transf', c).onclick = () => formTransferencia();
    $$('[data-conta]', c).forEach(e => e.addEventListener('click', () => formConta(A.porId('contas', e.dataset.conta))));
    $$('[data-cartao]', c).forEach(e => { const abrir = () => verFaturas(A.porId('cartoes', e.dataset.cartao)); e.addEventListener('click', abrir); e.addEventListener('keydown', ev => ev.key === 'Enter' && abrir()); });
  }

  function formConta(k = null) {
    const novo = !k; k = k || { tipo: 'corrente', saldo_inicial: 0, cor: '#0E4A5A', ativa: true };
    janela({ titulo: novo ? 'Nova conta' : 'Editar conta', corpo: `<form novalidate>
      ${campo({ nome: 'nome', rotulo: 'Nome da conta', obrig: true, max: 60, valor: k.nome, attrs: 'list="lista-nomes-conta" autocomplete="off" placeholder="Ex.: Nubank, Itaú, Carteira"' })}${UI.sugestoes('lista-nomes-conta', ['Carteira', 'Conta corrente', 'Poupança', 'Conta salário', ...Listas.bancos().slice(0, 40)])}
      <div class="grade-2">${campo({ nome: 'tipo', rotulo: 'Tipo', tipo: 'select', obrig: true, valor: k.tipo, opcoes: Object.entries(TIPOS_CONTA) })}
      ${campo({ nome: 'banco', rotulo: 'Banco / instituição', max: 60, valor: k.banco, attrs: 'list="lista-bancos" autocomplete="off" placeholder="Comece a digitar o nome do banco"' })}</div>${UI.sugestoes('lista-bancos', Listas.bancos())}
      ${campo({ nome: 'saldo_inicial', rotulo: 'Saldo inicial (R$)', valor: UI.valorEdit(k.saldo_inicial), attrs: 'inputmode="decimal" placeholder="0,00"', ajuda: 'Quanto havia na conta antes do primeiro lançamento. Use “-” para saldo negativo.' })}
      ${seletorCor(k.cor)}
      ${novo ? '' : `<label class="check"><input type="checkbox" name="ativa" ${k.ativa ? 'checked' : ''}> <span>Conta ativa (desmarque para arquivar sem perder o histórico)</span></label>`}
      <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="aj" style="margin-right:auto">Ajustar saldo</button><button type="button" class="bt bt-sec" id="ex" style="color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">Salvar</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'); ligarCores(f);
        const v = ligarForm(f, { saldo_inicial: { valida: x => isNaN(V.valor(x)) ? 'Valor inválido. Ex.: 1.250,00' : Math.abs(V.valor(x)) >= 1e12 ? 'Valor alto demais.' : '' } });
        f.addEventListener('submit', async e => {
          e.preventDefault(); if (!v.validar()) return; const d = v.valores();
          const dados = { nome: d.nome, tipo: d.tipo, banco: d.banco || null, saldo_inicial: d.saldo_inicial ? V.valor(d.saldo_inicial) : 0, cor: d.cor, ...(novo ? {} : { ativa: d.ativa }) };
          if (await tratar(() => novo ? Dados.inserir('contas', dados) : Dados.atualizar('contas', k.id, dados), 'Conta salva.')) fechar();
        });
        if (!novo) {
          cx.querySelector('#ex').onclick = async () => {
            const n = db.lancamentos.filter(l => l.conta_id === k.id || l.conta_destino_id === k.id).length;
            if (await confirmar('Excluir conta', `Excluir a conta "${esc(k.nome)}"${n ? ` e os <b>${n} lançamentos</b> ligados a ela` : ''}? Isso não pode ser desfeito. Se quiser guardar o histórico, prefira arquivar.`, { ok: 'Excluir', perigo: true }))
              if (await tratar(() => Dados.excluir('contas', k.id), 'Conta excluída.')) fechar();
          };
          cx.querySelector('#aj').onclick = () => { fechar(); ajustarSaldo(k); };
        }
      } });
  }

  function ajustarSaldo(k) {
    const atual = A.saldoConta(k, UI.hoje());
    janela({ titulo: 'Ajustar saldo — ' + k.nome, corpo: `<form novalidate><p class="sub">Saldo no Prumo hoje: <b class="num">${moeda(atual)}</b>. Informe o saldo real que aparece no banco; a diferença vira um lançamento de ajuste.</p>
      ${campo({ nome: 'real', rotulo: 'Saldo real hoje (R$)', obrig: true, attrs: 'inputmode="decimal" placeholder="0,00"' })}<div class="acoes"><button class="bt bt-pri">Ajustar</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'); const v = ligarForm(f, { real: { valida: x => isNaN(V.valor(x)) ? 'Valor inválido.' : '' } });
        f.addEventListener('submit', async e => {
          e.preventDefault(); if (!v.validar()) return;
          const dif = r2(V.valor(f.real.value) - atual); if (!dif) { aviso('O saldo já está certo.'); fechar(); return; }
          if (await tratar(() => Dados.inserir('lancamentos', { tipo: dif > 0 ? 'receita' : 'despesa', descricao: 'Ajuste de saldo', valor: Math.abs(dif), data: UI.hoje(), conta_id: k.id, pago: true, data_pagamento: UI.hoje() }), 'Saldo ajustado.')) fechar();
        });
      } });
  }

  function formCartao(k = null) {
    const novo = !k; k = k || { dia_fechamento: 1, dia_vencimento: 10, limite: 0, cor: '#5B3C88', ativo: true, bandeira: 'mastercard' };
    janela({ titulo: novo ? 'Novo cartão de crédito' : 'Editar cartão', corpo: `<form novalidate>
      ${campo({ nome: 'nome', rotulo: 'Nome do cartão', obrig: true, max: 60, valor: k.nome, attrs: 'list="lista-cartoes" autocomplete="off" placeholder="Ex.: Nubank, Inter Gold"' })}${UI.sugestoes('lista-cartoes', Listas.nomesCartao())}
      <div class="grade-2">${campo({ nome: 'bandeira', rotulo: 'Bandeira', tipo: 'select', valor: k.bandeira, opcoes: [['visa', 'Visa'], ['mastercard', 'Mastercard'], ['elo', 'Elo'], ['amex', 'American Express'], ['hipercard', 'Hipercard'], ['outra', 'Outra']] })}
      ${campo({ nome: 'limite', rotulo: 'Limite (R$)', obrig: true, valor: UI.valorEdit(k.limite), attrs: 'inputmode="numeric" placeholder="0,00"' })}</div>
      <div class="grade-2">${campo({ nome: 'dia_fechamento', rotulo: 'Dia do fechamento', tipo: 'number', obrig: true, valor: k.dia_fechamento, attrs: 'min="1" max="31" inputmode="numeric"' })}
      ${campo({ nome: 'dia_vencimento', rotulo: 'Dia do vencimento', tipo: 'number', obrig: true, valor: k.dia_vencimento, attrs: 'min="1" max="31" inputmode="numeric"' })}</div>
      ${campo({ nome: 'conta_id', rotulo: 'Conta que paga a fatura', tipo: 'select', valor: k.conta_id || '', opcoes: [['', '—'], ...db.contas.filter(x => x.ativa).map(x => [x.id, x.nome])] })}
      ${seletorCor(k.cor)}
      ${novo ? '' : `<label class="check"><input type="checkbox" name="ativo" ${k.ativo ? 'checked' : ''}> <span>Cartão ativo</span></label>`}
      <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="ex" style="margin-right:auto;color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">Salvar</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'); ligarCores(f);
        const dia = { valida: x => Number.isInteger(+x) && +x >= 1 && +x <= 31 ? '' : 'Dia entre 1 e 31.' };
        const v = ligarForm(f, { limite: valorRegra(0), dia_fechamento: dia, dia_vencimento: dia });
        f.addEventListener('submit', async e => {
          e.preventDefault(); if (!v.validar()) return; const d = v.valores();
          const dados = { nome: d.nome, bandeira: d.bandeira, limite: V.valor(d.limite) || 0, dia_fechamento: +d.dia_fechamento, dia_vencimento: +d.dia_vencimento, conta_id: d.conta_id || null, cor: d.cor, ...(novo ? {} : { ativo: d.ativo }) };
          const ok = await tratar(async () => {
            if (novo) return Dados.inserir('cartoes', dados);
            await Dados.atualizar('cartoes', k.id, dados);
            if (dados.dia_fechamento !== k.dia_fechamento || dados.dia_vencimento !== k.dia_vencimento) {   // recalcula faturas em aberto
              const nk = A.porId('cartoes', k.id);
              for (const l of db.lancamentos.filter(l => l.cartao_id === k.id && l.tipo === 'despesa' && !l.pago)) { const fat = A.calcFatura(nk, l.data); if (fat !== l.fatura) await Dados.atualizar('lancamentos', l.id, { fatura: fat }); }
            }
          }, 'Cartão salvo.');
          if (ok) fechar();
        });
        if (!novo) cx.querySelector('#ex').onclick = async () => {
          const n = db.lancamentos.filter(l => l.cartao_id === k.id).length;
          if (await confirmar('Excluir cartão', `Excluir "${esc(k.nome)}"${n ? ` e as <b>${n} compras/pagamentos</b> dele` : ''}? Isso não pode ser desfeito.`, { ok: 'Excluir', perigo: true }))
            if (await tratar(() => Dados.excluir('cartoes', k.id), 'Cartão excluído.')) fechar();
        };
      } });
  }

  function verFaturas(k) {
    const lista = A.faturas(k), atual = A.faturaAtual(k).vencimento;
    let idx = lista.findIndex(f => f.vencimento === atual); if (idx < 0) idx = lista.length - 1;
    janela({ titulo: 'Faturas — ' + k.nome, largo: true, corpo: '<div id="fat"></div>', aoAbrir: (cx, fechar) => {
      const desenhar = () => {
        const f = lista[idx];
        if (!f) { cx.querySelector('#fat').innerHTML = vazio('Nenhuma compra neste cartão ainda.') + `<div class="acoes"><button class="bt bt-sec" id="ed">${ic('editar', 18)} Editar cartão</button><button class="bt bt-pri" id="nc">${ic('mais', 18)} Nova compra</button></div>`; ligarBt(); return; }
        const aberto = A.soma(f.itens.filter(i => !i.pago));
        cx.querySelector('#fat').innerHTML = `<div style="display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap">
            <div class="mes-nav"><button class="bt bt-icone" id="fa" ${idx <= 0 ? 'disabled' : ''} aria-label="Fatura anterior">${ic('esq')}</button><span>Vence ${UI.dataBR(f.vencimento)}</span><button class="bt bt-icone" id="fp" ${idx >= lista.length - 1 ? 'disabled' : ''} aria-label="Próxima fatura">${ic('dir')}</button></div>
            <span class="etiqueta ${f.paga ? 'verde' : f.vencimento < UI.hoje() ? 'coral' : f.fechamento <= UI.hoje() ? 'ouro' : 'azul'}">${f.paga ? 'Paga' : f.vencimento < UI.hoje() ? 'Vencida' : f.fechamento <= UI.hoje() ? 'Fechada' : 'Aberta'}</span></div>
          <div class="grade g-3" style="margin:14px 0"><div class="painel indicador"><div class="rot">Total da fatura</div><div class="val num">${moeda(f.total)}</div><div class="det">fecha em ${UI.dataBR(f.fechamento)}</div></div>
            <div class="painel indicador"><div class="rot">Em aberto</div><div class="val num ${aberto ? 'neg' : ''}">${moeda(aberto)}</div></div>
            <div class="painel indicador"><div class="rot">Limite disponível</div><div class="val num">${moeda(k.limite - A.limiteUsado(k))}</div><div class="det">de ${moeda(k.limite)}</div></div></div>
          <div class="lista">${f.itens.map(itemLanc).join('')}</div>
          <div class="acoes"><button class="bt bt-sec" id="ed">${ic('editar', 18)} Editar cartão</button><button class="bt bt-sec" id="nc">${ic('mais', 18)} Nova compra</button>${aberto ? `<button class="bt bt-pri" id="pg">Pagar fatura</button>` : ''}</div>`;
        cx.querySelector('#fa').onclick = () => { idx--; desenhar(); }; cx.querySelector('#fp').onclick = () => { idx++; desenhar(); };
        if (cx.querySelector('#pg')) cx.querySelector('#pg').onclick = () => { fechar(); pagarFatura(k, f.vencimento); };
        $$('[data-lanc]', cx).forEach(el => el.addEventListener('click', () => { fechar(); formLancamento(A.porId('lancamentos', el.dataset.lanc)); }));
        ligarBt();
      };
      const ligarBt = () => { cx.querySelector('#ed').onclick = () => { fechar(); formCartao(k); }; cx.querySelector('#nc').onclick = () => { fechar(); formLancamento(null, { tipo: 'despesa', cartao_id: k.id }); }; };
      desenhar();
    } });
  }

  function pagarFatura(k, venc) {
    const f = A.faturas(k).find(x => x.vencimento === venc); if (!f) return;
    const aberto = f.itens.filter(i => !i.pago), total = A.soma(aberto);
    janela({ titulo: `Pagar fatura ${k.nome}`, corpo: `<form novalidate><p>Fatura com vencimento em <b>${UI.dataBR(venc)}</b>: <b class="num">${moeda(total)}</b> em aberto (${aberto.length} compra(s)).</p>
      ${campo({ nome: 'conta', rotulo: 'Pagar com a conta', tipo: 'select', obrig: true, valor: k.conta_id || '', opcoes: [['', 'Escolha…'], ...db.contas.filter(x => x.ativa).map(x => [x.id, `${x.nome} (saldo ${moedaTxt(A.saldoConta(x, UI.hoje()))})`])] })}
      ${campo({ nome: 'data', rotulo: 'Data do pagamento', tipo: 'date', obrig: true, valor: UI.hoje() })}
      <p class="peq sub">O pagamento sai da conta escolhida e as compras ficam marcadas como pagas. Para pagamento parcial, use “Nova compra” com o saldo restante na próxima fatura.</p>
      <div class="acoes"><button class="bt bt-pri">Confirmar pagamento de ${esc(moedaTxt(total))}</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const fm = cx.querySelector('form'); const v = ligarForm(fm, { data: dataRegra });
        fm.addEventListener('submit', async e => {
          e.preventDefault(); if (!v.validar()) return;
          const ok = await tratar(async () => {
            await Dados.inserir('lancamentos', { tipo: 'fatura', descricao: 'Pagamento da fatura ' + k.nome, valor: total, data: fm.data.value, pago: true, data_pagamento: fm.data.value, conta_id: fm.conta.value, cartao_id: k.id, fatura: venc });
            await Dados.atualizar('lancamentos', aberto.map(i => i.id), { pago: true, data_pagamento: fm.data.value });
          }, 'Fatura paga!');
          if (ok) { fechar(); UI.confete(60); }
        });
      } });
  }


  // ====================================================== ORÇAMENTOS
  function orcamentos(c) {
    const ym = E.mes, ant = A.mesesAte(ym, 4).slice(0, 3);
    const cats = db.categorias.filter(k => k.tipo === 'despesa' && k.ativa).sort((a, b) => a.nome.localeCompare(b.nome));
    const com = cats.map(k => ({ k, o: db.orcamentos.find(o => o.categoria_id === k.id), gasto: A.gastoCategoria(ym, k.id), media: r2(ant.reduce((s, m) => s + A.gastoCategoria(m, k.id), 0) / 3) }));
    const tOrc = A.soma(com.filter(x => x.o), x => x.o.valor), tGasto = A.soma(com.filter(x => x.o), x => x.gasto);
    const renda = A.resumoMes(ym).receitas;
    c.innerHTML = `<div class="barra-ferr">${navMes()}</div>
      <div class="grade g-3" style="margin-bottom:16px"><div class="painel indicador"><div class="rot">Total orçado</div><div class="val num">${moeda(tOrc)}</div><div class="det">${renda ? UI.pct(tOrc / renda) + ' da renda do mês' : ''}</div></div>
        <div class="painel indicador"><div class="rot">Gasto nas categorias orçadas</div><div class="val num ${tGasto > tOrc ? 'neg' : ''}">${moeda(tGasto)}</div><div class="barra ${tGasto > tOrc ? 'estouro' : tGasto > tOrc * .8 ? 'alerta' : ''}" style="margin-top:8px"><i style="width:${Math.min(100, tGasto / (tOrc || 1) * 100)}%"></i></div></div>
        <div class="painel indicador"><div class="rot">Ainda pode gastar</div><div class="val num ${tOrc - tGasto < 0 ? 'neg' : 'pos'}">${moeda(tOrc - tGasto)}</div></div></div>
      <div class="painel"><h3>Limite mensal por categoria <small>vale para todos os meses</small></h3>
        <div class="rolagem"><table class="tabela"><thead><tr><th>Categoria</th><th class="r">Média 3 meses</th><th class="r">Gasto no mês</th><th class="r">Limite</th><th style="min-width:140px">Uso</th><th></th></tr></thead><tbody>
        ${com.map(({ k, o, gasto, media }) => { const p = o ? gasto / o.valor : 0;
          return `<tr><td>${esc(k.icone || '')} ${esc(k.nome)}</td><td class="r num sub">${moeda(media)}</td><td class="r num">${moeda(gasto)}</td><td class="r num">${o ? moeda(o.valor) : '<span class="sub">—</span>'}</td>
            <td>${o ? `<div class="barra ${p > 1 ? 'estouro' : p > .8 ? 'alerta' : ''}"><i style="width:${Math.min(100, p * 100)}%"></i></div><small class="sub">${UI.pct(p)}</small>` : ''}</td>
            <td class="r"><button class="bt bt-link" data-orc="${k.id}">${o ? 'Alterar' : 'Definir'}</button></td></tr>`; }).join('')}</tbody></table></div></div>`;
    ligarMes(c);
    $$('[data-orc]', c).forEach(b => b.addEventListener('click', () => {
      const x = com.find(i => i.k.id === b.dataset.orc);
      janela({ titulo: 'Limite — ' + x.k.nome, corpo: `<form novalidate><p class="sub">Média dos últimos 3 meses: <b>${moeda(x.media)}</b>.</p>${campo({ nome: 'valor', rotulo: 'Limite mensal (R$)', obrig: true, valor: UI.valorEdit(x.o?.valor ?? (x.media ? Math.ceil(x.media / 10) * 10 : '')), attrs: 'inputmode="numeric"' })}
        <div class="acoes">${x.o ? `<button type="button" class="bt bt-sec" id="rm" style="margin-right:auto;color:var(--coral)">Remover limite</button>` : ''}<button class="bt bt-pri">Salvar</button></div></form>`,
        aoAbrir: (cx, fechar) => {
          const f = cx.querySelector('form'), v = ligarForm(f, { valor: valorRegra() });
          f.addEventListener('submit', async e => { e.preventDefault(); if (!v.validar()) return; const val = V.valor(f.valor.value);
            if (await tratar(() => x.o ? Dados.atualizar('orcamentos', x.o.id, { valor: val }) : Dados.inserir('orcamentos', { categoria_id: x.k.id, valor: val }), 'Limite salvo.')) fechar(); });
          if (x.o) cx.querySelector('#rm').onclick = async () => { if (await tratar(() => Dados.excluir('orcamentos', x.o.id), 'Limite removido.')) fechar(); };
        } });
    }));
  }

  // ====================================================== METAS
  const acumuladoMeta = m => A.soma(db.aportes.filter(a => a.meta_id === m.id));
  function mesesAte(prazo) { if (!prazo) return null; const h = new Date(), p = UI.paraData(prazo); return Math.max(1, (p.getFullYear() - h.getFullYear()) * 12 + p.getMonth() - h.getMonth()); }
  function metas(c) {
    const ativas = db.metas.filter(m => !m.concluida), feitas = db.metas.filter(m => m.concluida);
    const card = m => { const acc = acumuladoMeta(m), falta = Math.max(0, m.valor_alvo - acc), n = mesesAte(m.prazo), p = acc / m.valor_alvo;
      return `<div class="painel"><div style="display:flex;gap:12px;align-items:center"><span class="ic" style="width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:24px;background:${esc(m.cor)}22">${esc(m.icone || '🎯')}</span>
        <div style="flex:1;min-width:0"><b style="font-size:16px">${esc(m.nome)}</b><div class="peq sub">${m.prazo ? 'até ' + UI.dataBR(m.prazo) : 'sem prazo'}</div></div><button class="bt bt-icone" data-ed-meta="${m.id}" aria-label="Editar meta">${ic('editar', 18)}</button></div>
        <div style="display:flex;justify-content:space-between;margin:14px 0 6px"><b class="num">${moeda(acc)}</b><span class="sub num">de ${moeda(m.valor_alvo)}</span></div>
        <div class="barra" style="height:12px"><i style="width:${Math.min(100, p * 100)}%;background:${esc(m.cor)}"></i></div>
        <p class="peq" style="margin:10px 0">${p >= 1 ? '🎉 Meta atingida!' : n ? `Guarde <b>${moeda(falta / n)}</b> por mês durante ${n} ${n === 1 ? 'mês' : 'meses'} para chegar lá.` : `Faltam <b>${moeda(falta)}</b>.`}</p>
        <div class="acoes" style="justify-content:flex-start"><button class="bt bt-ouro" data-aporte="${m.id}">${ic('mais', 18)} Guardar</button><button class="bt bt-sec" data-retira="${m.id}">Retirar</button><button class="bt bt-link" data-hist="${m.id}">Histórico</button></div></div>`; };
    const guardado = A.guardadoMetas(), emContas = A.soma(db.contas.filter(k => k.ativa).map(k => ({ valor: A.saldoConta(k) })));
    c.innerHTML = `<div class="barra-ferr"><button class="bt bt-pri" id="n-meta">${ic('mais', 18)} Nova meta ou investimento</button></div>
      <div class="grade g-3" style="margin-bottom:14px">
        <div class="painel indicador topo-receita"><div class="rot">${ic('cofre', 16)} Guardado em metas e investimentos</div><div class="val num">${moeda(guardado)}</div><div class="det">É seu: é um bem (ativo), só está separado</div></div>
        <div class="painel indicador"><div class="rot">Disponível nas contas</div><div class="val num">${moeda(emContas)}</div><div class="det">Saldo para o dia a dia</div></div>
        <div class="painel indicador"><div class="rot">Patrimônio (contas + guardado)</div><div class="val num">${moeda(emContas + guardado)}</div><div class="det">Guardar não diminui o patrimônio</div></div></div>
      <p class="peq sub" style="margin:0 0 14px">Ao <b>guardar</b>, o dinheiro sai do saldo da conta e vai para a reserva da meta — não é despesa. Ao <b>retirar</b>, ele volta para a conta. Rendimentos entram sem sair de nenhuma conta.</p>
      <div class="grade g-3">${ativas.map(card).join('') || `<div class="painel">${vazio('Nenhuma meta ainda.', '<br>Reserva de emergência, viagem, carro, aposentadoria…')}</div>`}</div>
      ${feitas.length ? `<h3 style="margin:22px 0 12px">Concluídas</h3><div class="grade g-3">${feitas.map(card).join('')}</div>` : ''}`;
    $('#n-meta', c).onclick = () => formMeta();
    $$('[data-ed-meta]', c).forEach(b => b.onclick = () => formMeta(A.porId('metas', b.dataset.edMeta)));
    $$('[data-aporte]', c).forEach(b => b.onclick = () => formAporte(A.porId('metas', b.dataset.aporte), 1));
    $$('[data-retira]', c).forEach(b => b.onclick = () => formAporte(A.porId('metas', b.dataset.retira), -1));
    $$('[data-hist]', c).forEach(b => b.onclick = () => { const m = A.porId('metas', b.dataset.hist), ls = db.aportes.filter(a => a.meta_id === m.id).sort((a, b) => b.data.localeCompare(a.data));
      janela({ titulo: 'Histórico — ' + m.nome, corpo: ls.length ? `<div class="lista">${ls.map(a => `<div class="item"><span class="meio"><b>${a.valor > 0 ? 'Guardado' : 'Retirado'}</b><small>${UI.dataBR(a.data)} · ${a.conta_id ? (a.valor > 0 ? 'saiu de ' : 'voltou para ') + esc(A.porId('contas', a.conta_id)?.nome || 'conta') : 'sem conta'}${a.obs ? ' · ' + esc(a.obs) : ''}</small></span><span class="dir"><b class="num ${a.valor > 0 ? 'pos' : 'neg'}">${moeda(a.valor)}</b></span><button class="bt bt-icone" data-rm-ap="${a.id}" aria-label="Excluir">${ic('lixo', 16)}</button></div>`).join('')}</div>` : vazio('Nenhuma movimentação.'),
        aoAbrir: (cx, fechar) => $$('[data-rm-ap]', cx).forEach(x => x.onclick = async () => { if (await confirmar('Excluir', 'Excluir esta movimentação da meta?', { ok: 'Excluir', perigo: true })) { await tratar(() => Dados.excluir('aportes', x.dataset.rmAp), 'Excluído.'); fechar(); } }) }); });
  }

  function formMeta(m = null) {
    const novo = !m; m = m || { cor: '#E2A93B', icone: '🎯' };
    janela({ titulo: novo ? 'Nova meta' : 'Editar meta', corpo: `<form novalidate>
      ${campo({ nome: 'nome', rotulo: 'Nome da meta', obrig: true, max: 60, valor: m.nome, attrs: 'placeholder="Ex.: Reserva de emergência"' })}
      <div class="grade-2">${campo({ nome: 'valor_alvo', rotulo: 'Quanto quer juntar (R$)', obrig: true, valor: UI.valorEdit(m.valor_alvo), attrs: 'inputmode="numeric"' })}
      ${campo({ nome: 'prazo', rotulo: 'Até quando', tipo: 'date', valor: m.prazo, attrs: `min="${UI.hoje()}"` })}</div>
      ${UI.seletorIcone(m.icone)}
      ${seletorCor(m.cor)}
      ${novo ? campo({ nome: 'inicial', rotulo: 'Já tenho guardado (R$)', valor: '', attrs: 'inputmode="numeric" placeholder="0,00"' }) : `<label class="check"><input type="checkbox" name="concluida" ${m.concluida ? 'checked' : ''}> <span>Meta concluída</span></label>`}
      <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="ex" style="margin-right:auto;color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">Salvar</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'); ligarCores(f);
        UI.ligarIcones(f);
        const v = ligarForm(f, { valor_alvo: valorRegra(1), prazo: { valida: x => !V.data(x) ? 'Data inválida.' : novo && x < UI.hoje() ? 'O prazo precisa ser no futuro.' : '' }, inicial: { valida: x => isNaN(V.valor(x)) ? 'Valor inválido.' : '' } });
        f.addEventListener('submit', async e => {
          e.preventDefault(); if (!v.validar()) return; const d = v.valores();
          const dados = { nome: d.nome, valor_alvo: V.valor(d.valor_alvo), prazo: d.prazo || null, icone: d.icone, cor: d.cor, ...(novo ? {} : { concluida: d.concluida }) };
          const ok = await tratar(async () => {
            if (!novo) return Dados.atualizar('metas', m.id, dados);
            const [nm] = await Dados.inserir('metas', dados);
            if (d.inicial && V.valor(d.inicial) > 0) await Dados.inserir('aportes', { meta_id: nm.id, valor: V.valor(d.inicial), data: UI.hoje(), obs: 'Valor inicial' });
          }, 'Meta salva.');
          if (ok) fechar();
        });
        if (!novo) cx.querySelector('#ex').onclick = async () => { if (await confirmar('Excluir meta', `Excluir a meta "${esc(m.nome)}" e todo o histórico dela?`, { ok: 'Excluir', perigo: true })) if (await tratar(() => Dados.excluir('metas', m.id), 'Meta excluída.')) fechar(); };
      } });
  }

  function formAporte(m, sinal) {
    janela({ titulo: (sinal > 0 ? 'Guardar em: ' : 'Retirar de: ') + m.nome, corpo: `<form novalidate>
      <div class="grade-2">${campo({ nome: 'valor', rotulo: 'Valor (R$)', obrig: true, attrs: 'inputmode="numeric" placeholder="0,00"' })}${campo({ nome: 'data', rotulo: 'Data', tipo: 'date', obrig: true, valor: UI.hoje() })}</div>
      ${campo({ nome: 'conta', rotulo: sinal > 0 ? 'De onde sai o dinheiro' : 'Para onde volta o dinheiro', tipo: 'select', valor: db.contas.find(x => x.ativa)?.id || '', opcoes: [...db.contas.filter(x => x.ativa).map(x => [x.id, (sinal > 0 ? 'Sai da conta ' : 'Volta para a conta ') + x.nome]), ['', sinal > 0 ? 'Rendimento ou dinheiro de fora (não sai de nenhuma conta)' : 'Não volta para nenhuma conta (gastei direto)']] })}
      <p class="peq sub nat-info">${ic('cofre', 16)} ${sinal > 0 ? 'Isso <b>não é uma despesa</b>: o dinheiro continua sendo seu. Ele só sai do saldo da conta e passa a ficar guardado na meta (seu patrimônio não muda).' : 'O valor sai da meta e volta para o saldo da conta escolhida. Não conta como receita.'}</p>
      ${campo({ nome: 'obs', rotulo: 'Observação', max: 200 })}
      <div class="acoes"><button class="bt ${sinal > 0 ? 'bt-ouro' : 'bt-pri'}">${sinal > 0 ? 'Guardar' : 'Retirar'}</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'), v = ligarForm(f, { valor: valorRegra(), data: dataRegra });
        f.addEventListener('submit', async e => {
          e.preventDefault(); if (!v.validar()) return; const d = v.valores(), val = V.valor(d.valor);
          if (sinal < 0 && val > acumuladoMeta(m)) { v.erro('valor', 'Valor maior que o guardado na meta.'); return; }
          const ok = await tratar(() => Dados.inserir('aportes', { meta_id: m.id, valor: sinal * val, data: d.data, obs: d.obs || null, conta_id: d.conta || null }),
            sinal > 0 ? 'Valor guardado! 💪' : 'Retirada registrada.');
          if (ok) { fechar(); if (sinal > 0 && acumuladoMeta(m) >= m.valor_alvo) { UI.confete(140); aviso(`🎉 Parabéns! Você atingiu a meta “${m.nome}”!`, 'ok'); } }
        });
      } });
  }

  // ====================================================== RELATÓRIOS
  let abaRel = 'categorias', periodoRel = '1';
  function relatorios(c) {
    const ym = E.mes;
    const meses = periodoRel === 'ano' ? Array.from({ length: 12 }, (_, i) => `${ym.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`) : A.mesesAte(ym, +periodoRel);
    const rotPer = periodoRel === '1' ? UI.nomeMes(ym) : periodoRel === 'ano' ? 'Ano de ' + ym.slice(0, 4) : `${UI.nomeMes(meses[0])} a ${UI.nomeMes(meses[meses.length - 1])}`;
    const lanc = db.lancamentos.filter(l => meses.includes(l.data.slice(0, 7)));
    c.innerHTML = `<div class="abas">${[['categorias', 'Por categoria'], ['fixvar', 'Fixos × variáveis'], ['fluxo', 'Fluxo de caixa'], ['patrimonio', 'Patrimônio'], ['regra', 'Regra 50-30-20'], ['favorecidos', 'Por favorecido']].map(([k, t]) => `<button data-aba="${k}" class="${abaRel === k ? 'ativo' : ''}">${t}</button>`).join('')}</div>
      <div class="barra-ferr">${navMes()}<select class="entrada" id="per" aria-label="Período">${[['1', 'Só o mês'], ['3', 'Últimos 3 meses'], ['6', 'Últimos 6 meses'], ['12', 'Últimos 12 meses'], ['ano', 'Ano inteiro']].map(([v, t]) => `<option value="${v}" ${periodoRel === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <button class="bt bt-sec" id="csv">${ic('baixar', 18)} Planilha (CSV)</button><button class="bt bt-sec" id="imp">${ic('imprimir', 18)} Imprimir / PDF</button></div>
      <p class="sub peq" style="margin:-6px 0 12px">Período: <b style="text-transform:capitalize">${rotPer}</b></p><div id="rel"></div>`;
    const rel = $('#rel', c);
    if (abaRel === 'categorias') {
      const bloco = tipo => {
        const ls = lanc.filter(l => l.tipo === tipo), total = A.soma(ls), g = {};
        ls.forEach(l => (g[l.categoria_id || ''] = (g[l.categoria_id || ''] || 0) + l.valor));
        const it = Object.entries(g).map(([id, v]) => ({ nome: A.nomeCat(id), cor: A.corCat(id), icone: A.iconeCat(id), valor: r2(v) })).sort((a, b) => b.valor - a.valor);
        return `<div class="painel"><h3>${tipo === 'despesa' ? 'Despesas' : 'Receitas'} <small class="num">${moeda(total)}</small></h3>${UI.rosca(it, { rotulo: tipo === 'despesa' ? 'Despesas' : 'Receitas' })}
          <div class="rolagem" style="margin-top:12px"><table class="tabela"><thead><tr><th>Categoria</th><th class="r">Total</th><th class="r">%</th><th class="r">Média/mês</th></tr></thead><tbody>${it.map(x => `<tr><td><i class="ponto" style="background:${esc(x.cor)}"></i> ${esc(x.icone)} ${esc(x.nome)}</td><td class="r num">${moeda(x.valor)}</td><td class="r">${UI.pct(x.valor / (total || 1))}</td><td class="r num sub">${moeda(x.valor / meses.length)}</td></tr>`).join('')}</tbody></table></div></div>`;
      };
      rel.innerHTML = `<div class="grade g-2">${bloco('despesa')}${bloco('receita')}</div>`;
    } else if (abaRel === 'fixvar') {
      const ms = periodoRel === '1' ? A.mesesAte(ym, 6) : meses, dados = ms.map(m => ({ m, ...fixVar(m), renda: A.resumoMes(m).receitas }));
      const per = meses.map(fixVar), tf = A.soma(per, x => x.fixo), tv = A.soma(per, x => x.variavel);
      const juntar = k => { const g = {}; per.forEach(x => x[k].forEach(c => { (g[c.id] ||= { ...c, valor: 0 }); g[c.id].valor += c.valor; })); return Object.values(g).sort((a, b) => b.valor - a.valor); };
      const lista = (t, it, tot) => `<div class="painel"><h3>${t} <small class="num">${moeda(tot)}</small></h3>${it.length ? `<div class="rolagem"><table class="tabela"><tbody>${it.map(x => `<tr><td><i class="ponto" style="background:${esc(x.cor)}"></i> ${esc(x.nome)}</td><td class="r num">${moeda(x.valor)}</td><td class="r sub">${UI.pct(x.valor / (tot || 1))}</td><td class="r num sub">${moeda(x.valor / meses.length)}/mês</td></tr>`).join('')}</tbody></table></div>` : vazio('Nada no período.')}</div>`;
      rel.innerHTML = `<div class="grade g-3" style="margin-bottom:16px"><div class="painel indicador"><div class="rot"><i class="ponto" style="background:var(--petroleo)"></i> Custos fixos</div><div class="val num">${moeda(tf)}</div><div class="det">${UI.pct(tf / ((tf + tv) || 1))} das despesas · média ${moeda(tf / meses.length)}/mês</div></div>
          <div class="painel indicador"><div class="rot"><i class="ponto" style="background:var(--ouro)"></i> Custos variáveis</div><div class="val num">${moeda(tv)}</div><div class="det">${UI.pct(tv / ((tf + tv) || 1))} das despesas · média ${moeda(tv / meses.length)}/mês</div></div>
          <div class="painel indicador"><div class="rot">Ponto de equilíbrio</div><div class="val num">${moeda(tf / meses.length)}</div><div class="det">renda mínima mensal só para cobrir os fixos</div></div></div>
        <div class="painel" style="margin-bottom:16px"><h3>Evolução mês a mês</h3>${UI.barras([{ nome: 'Fixos', cor: 'var(--petroleo)', valores: dados.map(x => x.fixo) }, { nome: 'Variáveis', cor: 'var(--ouro)', valores: dados.map(x => x.variavel) }], dados.map(x => UI.MES_CURTO[+x.m.slice(5) - 1]))}
          <div class="rolagem" style="margin-top:10px"><table class="tabela"><thead><tr><th>Mês</th><th class="r">Fixos</th><th class="r">Variáveis</th><th class="r">Fixos / renda</th></tr></thead><tbody>${dados.map(x => `<tr><td style="text-transform:capitalize">${UI.nomeMes(x.m)}</td><td class="r num">${moeda(x.fixo)}</td><td class="r num">${moeda(x.variavel)}</td><td class="r ${x.renda && x.fixo / x.renda > .6 ? 'neg' : ''}">${x.renda ? UI.pct(x.fixo / x.renda) : '—'}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="grade g-2">${lista('Fixos por categoria', juntar('topFix'), tf)}${lista('Variáveis por categoria', juntar('topVar'), tv)}</div>
        <p class="peq sub">Fixo ou variável vem do lançamento; se não estiver marcado, vem da categoria (ajuste em “Categorias e favorecidos”).</p>`;
    } else if (abaRel === 'fluxo') {
      const ms = periodoRel === '1' ? A.mesesAte(ym, 12) : meses, rs = ms.map(A.resumoMes);
      let acum = 0; const acumulado = rs.map(x => (acum = r2(acum + x.receitas - x.despesas)));
      rel.innerHTML = `<div class="painel"><h3>Receitas e despesas por mês</h3>${UI.barras([{ nome: 'Receitas', cor: 'var(--verde-graf)', valores: rs.map(x => x.receitas) }, { nome: 'Despesas', cor: 'var(--coral-graf)', valores: rs.map(x => x.despesas) }], ms.map(m => UI.MES_CURTO[+m.slice(5) - 1]), { altura: 230 })}</div>
        <div class="painel" style="margin-top:16px"><h3>Sobra acumulada no período</h3>${UI.linha(acumulado, ms.map(m => UI.MES_CURTO[+m.slice(5) - 1] + '/' + m.slice(2, 4)))}</div>
        <div class="painel" style="margin-top:16px"><div class="rolagem"><table class="tabela"><thead><tr><th>Mês</th><th class="r">Receitas</th><th class="r">Despesas</th><th class="r">Resultado</th><th class="r">% guardado</th></tr></thead><tbody>
        ${rs.map((x, i) => `<tr><td style="text-transform:capitalize">${UI.nomeMes(ms[i])}</td><td class="r num pos">${moeda(x.receitas)}</td><td class="r num neg">${moeda(x.despesas)}</td><td class="r num"><b>${moeda(x.receitas - x.despesas)}</b></td><td class="r">${x.receitas ? UI.pct((x.receitas - x.despesas) / x.receitas) : '—'}</td></tr>`).join('')}
        <tr><td><b>Total</b></td><td class="r num pos"><b>${moeda(A.soma(rs, x => x.receitas))}</b></td><td class="r num neg"><b>${moeda(A.soma(rs, x => x.despesas))}</b></td><td class="r num"><b>${moeda(A.soma(rs, x => x.receitas - x.despesas))}</b></td><td></td></tr></tbody></table></div></div>`;
    } else if (abaRel === 'patrimonio') {
      const ms = periodoRel === '1' ? A.mesesAte(ym, 12) : meses, vals = ms.map(m => A.saldoTotal(fimMes(m)));
      const ativas = A.contasAtivas();
      rel.innerHTML = `<div class="painel"><h3>Saldo total em contas no fim de cada mês</h3>${UI.linha(vals, ms.map(m => UI.MES_CURTO[+m.slice(5) - 1] + '/' + m.slice(2, 4)), { cor: 'var(--ouro)' })}</div>
        <div class="painel" style="margin-top:16px"><div class="rolagem"><table class="tabela"><thead><tr><th>Conta</th>${ms.slice(-6).map(m => `<th class="r">${UI.MES_CURTO[+m.slice(5) - 1]}/${m.slice(2, 4)}</th>`).join('')}</tr></thead><tbody>
        ${ativas.map(k => `<tr><td>${esc(k.nome)}</td>${ms.slice(-6).map(m => `<td class="r num">${moeda(A.saldoConta(k, fimMes(m)))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="peq sub">Metas guardadas: <b>${moeda(A.soma(db.aportes))}</b> · Dívida em cartões (compras não pagas): <b class="neg">${moeda(A.soma(db.cartoes, k => A.limiteUsado(k)))}</b></p></div>`;
    } else if (abaRel === 'regra') {
      const renda = A.soma(lanc.filter(l => l.tipo === 'receita')), g = { essencial: 0, estilo: 0, futuro: 0, sem: 0 };
      lanc.filter(l => l.tipo === 'despesa').forEach(l => { const k = A.porId('categorias', l.categoria_id); g[k?.grupo || 'sem'] += l.valor; });
      const guardado = Math.max(0, renda - g.essencial - g.estilo - g.futuro - g.sem) + g.futuro;
      const linhaR = (t, desc, v, ideal, cor) => { const p = renda ? v / renda : 0; return `<div style="margin-bottom:18px"><div style="display:flex;justify-content:space-between;gap:10px"><span><b>${t}</b> <small class="sub">${desc}</small></span><span class="num"><b>${UI.pct(p)}</b> <small class="sub">ideal ${ideal}%</small></span></div>
        <div class="barra" style="height:12px;margin-top:6px;position:relative"><i style="width:${Math.min(100, p * 100)}%;background:${cor}"></i></div><small class="sub num">${moeda(v)}</small></div>`; };
      rel.innerHTML = `<div class="grade g-12"><div class="painel"><h3>Como funciona</h3><p class="peq">A regra 50-30-20 sugere dividir a renda em: <b>50%</b> para o essencial (moradia, mercado, saúde, transporte), <b>30%</b> para estilo de vida (lazer, restaurantes, compras) e <b>20%</b> para o futuro (investir, reserva, quitar dívidas).</p><p class="peq sub">Cada categoria pertence a um grupo. Ajuste em “Categorias e favorecidos”.</p></div>
        <div class="painel"><h3>Sua divisão <small>renda: ${moeda(renda)}</small></h3>${renda ? linhaR('Essencial', 'necessidades', g.essencial, 50, 'var(--petroleo)') + linhaR('Estilo de vida', 'desejos', g.estilo, 30, 'var(--coral-graf)') + linhaR('Futuro', 'investido + o que sobrou', guardado, 20, 'var(--ouro)') + (g.sem ? `<p class="peq sub">Despesas sem grupo/categoria: ${moeda(g.sem)}</p>` : '') : vazio('Sem receitas no período.')}</div></div>`;
    } else {
      const g = {}; lanc.filter(l => l.favorecido_id && ['receita', 'despesa'].includes(l.tipo)).forEach(l => { (g[l.favorecido_id] ||= { r: 0, d: 0, n: 0 }); g[l.favorecido_id][l.tipo === 'receita' ? 'r' : 'd'] += l.valor; g[l.favorecido_id].n++; });
      const it = Object.entries(g).sort((a, b) => (b[1].d + b[1].r) - (a[1].d + a[1].r));
      rel.innerHTML = `<div class="painel">${it.length ? `<div class="rolagem"><table class="tabela"><thead><tr><th>Favorecido / pagador</th><th>CPF/CNPJ</th><th class="r">Lançamentos</th><th class="r">Recebido</th><th class="r">Pago</th></tr></thead><tbody>${it.map(([id, x]) => { const f = A.porId('favorecidos', id); return `<tr><td>${esc(f?.nome)}</td><td class="sub">${esc(V.fmt.doc(f?.documento))}</td><td class="r">${x.n}</td><td class="r num pos">${moeda(x.r)}</td><td class="r num neg">${moeda(x.d)}</td></tr>`; }).join('')}</tbody></table></div>` : vazio('Nenhum lançamento com favorecido no período.', '<br>Escolha o favorecido em “Mais detalhes” ao lançar.')}</div>`;
    }
    ligarMes(c);
    $$('[data-aba]', c).forEach(b => b.onclick = () => { abaRel = b.dataset.aba; A.redesenhar(); });
    $('#per', c).onchange = e => { periodoRel = e.target.value; A.redesenhar(); };
    $('#imp', c).onclick = () => print();
    $('#csv', c).onclick = () => exportarCSV(lanc.sort((a, b) => a.data.localeCompare(b.data)), `prumo-lancamentos-${meses[0]}-a-${meses[meses.length - 1]}.csv`);
  }

  function exportarCSV(lista, nome) {
    const cel = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }; // evita fórmulas maliciosas no Excel
    const T = { receita: 'Receita', despesa: 'Despesa', transferencia: 'Transferência', fatura: 'Pagamento de fatura' };
    const linhas = [['Data', 'Tipo', 'Descrição', 'Categoria', 'Conta/Cartão', 'Favorecido', 'Valor', 'Situação', 'Pago em', 'Fatura', 'Etiquetas', 'Observação'],
      ...lista.map(l => [UI.dataBR(l.data), T[l.tipo], l.descricao, l.tipo === 'transferencia' || l.tipo === 'fatura' ? '' : A.nomeCat(l.categoria_id), A.origem(l).replace('💳 ', 'Cartão '), A.porId('favorecidos', l.favorecido_id)?.nome || '',
        (l.tipo === 'despesa' || l.tipo === 'fatura' ? -l.valor : l.valor).toFixed(2).replace('.', ','), l.pago ? 'Pago' : 'Pendente', UI.dataBR(l.data_pagamento), UI.dataBR(l.fatura), (l.tags || []).join(', '), l.obs || ''])];
    UI.baixar(nome, '﻿' + linhas.map(r => r.map(cel).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  }

  // ====================================================== CADASTROS
  let abaCad = 'categorias';
  function cadastros(c) {
    c.innerHTML = `<div class="abas"><button data-aba="categorias" class="${abaCad === 'categorias' ? 'ativo' : ''}">Categorias</button><button data-aba="favorecidos" class="${abaCad === 'favorecidos' ? 'ativo' : ''}">Favorecidos e pagadores</button></div><div id="cad"></div>`;
    $$('[data-aba]', c).forEach(b => b.onclick = () => { abaCad = b.dataset.aba; A.redesenhar(); });
    const box = $('#cad', c);
    const GRUPOS = { essencial: 'Essencial (50%)', estilo: 'Estilo de vida (30%)', futuro: 'Futuro (20%)' };
    if (abaCad === 'categorias') {
      const lst = tipo => db.categorias.filter(k => k.tipo === tipo).sort((a, b) => (b.ativa - a.ativa) || a.nome.localeCompare(b.nome)).map(k => `<div class="item clicavel" data-cat="${k.id}" style="${k.ativa ? '' : 'opacity:.5'}"><span class="ic" style="background:${esc(k.cor)}22">${esc(k.icone || '•')}</span><span class="meio"><b>${esc(k.nome)}</b><small>${k.natureza === 'fixo' ? '🧱 Fixo · ' : '〰️ Variável · '}${k.grupo ? GRUPOS[k.grupo] : tipo === 'receita' ? 'Receita' : 'Sem grupo'}${k.ativa ? '' : ' · desativada'}</small></span><span class="dir sub peq">${db.lancamentos.filter(l => l.categoria_id === k.id).length} lanç.</span></div>`).join('');
      box.innerHTML = `<div class="barra-ferr"><button class="bt bt-pri" id="n-cat">${ic('mais', 18)} Nova categoria</button></div><div class="grade g-2"><div class="painel"><h3>Despesas</h3>${lst('despesa')}</div><div class="painel"><h3>Receitas</h3>${lst('receita')}</div></div>`;
      const form = (k = null) => {
        const novo = !k; k = k || { tipo: 'despesa', cor: '#5E6B75', icone: '📦', grupo: 'estilo', ativa: true };
        janela({ titulo: novo ? 'Nova categoria' : 'Editar categoria', corpo: `<form novalidate>
          ${campo({ nome: 'nome', rotulo: 'Nome', obrig: true, max: 40, valor: k.nome })}
          ${UI.seletorIcone(k.icone)}
          <div class="grade-2">${campo({ nome: 'tipo', rotulo: 'Tipo', tipo: 'select', valor: k.tipo, opcoes: [['despesa', 'Despesa'], ['receita', 'Receita']], attrs: novo ? '' : 'disabled' })}
          ${campo({ nome: 'grupo', rotulo: 'Grupo (regra 50-30-20)', tipo: 'select', valor: k.grupo || '', opcoes: [['', '—'], ...Object.entries(GRUPOS)] })}</div>
          ${campo({ nome: 'natureza', rotulo: 'Tipo de custo', tipo: 'select', obrig: true, ajuda: 'Vale para todos os lançamentos desta categoria.', valor: k.natureza || 'variavel', opcoes: [['fixo', 'Fixo — se repete todo mês (aluguel, escola, plano)'], ['variavel', 'Variável — muda conforme o uso (mercado, lazer)']] })}
          ${seletorCor(k.cor)}${novo ? '' : `<label class="check"><input type="checkbox" name="ativa" ${k.ativa ? 'checked' : ''}> <span>Categoria ativa</span></label>`}
          <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="ex" style="margin-right:auto;color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">Salvar</button></div></form>`,
          aoAbrir: (cx, fechar) => {
            const f = cx.querySelector('form'); ligarCores(f); UI.ligarIcones(f);
            const natVis = () => f.querySelector('[data-campo="natureza"]').classList.toggle('oculto', (f.tipo.value || k.tipo) !== 'despesa');
            f.tipo.addEventListener('change', natVis); natVis();
            const v = ligarForm(f, { nome: { valida: x => db.categorias.some(o => o.id !== k.id && o.tipo === (f.tipo.value || k.tipo) && o.nome.toLowerCase() === x.trim().toLowerCase()) ? 'Já existe uma categoria com esse nome.' : '' }, icone: { valida: x => [...x].length > 8 ? 'Escolha um único ícone.' : '' } });
            f.addEventListener('submit', async e => { e.preventDefault(); if (!v.validar()) return; const d = v.valores();
              const tipo = novo ? d.tipo : k.tipo;
              const dados = { nome: d.nome, icone: d.icone || null, grupo: tipo === 'despesa' ? (d.grupo || null) : null, natureza: d.natureza || null, cor: d.cor, ...(novo ? { tipo } : { ativa: d.ativa }) };
              if (await tratar(() => novo ? Dados.inserir('categorias', dados) : Dados.atualizar('categorias', k.id, dados), 'Categoria salva.')) fechar(); });
            if (!novo) cx.querySelector('#ex').onclick = async () => { const n = db.lancamentos.filter(l => l.categoria_id === k.id).length;
              if (await confirmar('Excluir categoria', `Excluir "${esc(k.nome)}"?${n ? ` Os <b>${n} lançamentos</b> dela ficam “Sem categoria”. Se preferir, apenas desative.` : ''}`, { ok: 'Excluir', perigo: true })) if (await tratar(() => Dados.excluir('categorias', k.id), 'Categoria excluída.')) fechar(); };
          } });
      };
      $('#n-cat', box).onclick = () => form();
      $$('[data-cat]', box).forEach(el => el.onclick = () => form(A.porId('categorias', el.dataset.cat)));
    } else {
      box.innerHTML = `<div class="barra-ferr"><button class="bt bt-pri" id="n-fav">${ic('mais', 18)} Novo favorecido</button><span class="peq sub">Pessoas e empresas para quem você paga ou de quem recebe.</span></div>
        <div class="painel">${db.favorecidos.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map(f => `<div class="item clicavel" data-fav="${f.id}"><span class="ic" style="background:var(--petroleo-cla);color:var(--petroleo);font-weight:800">${esc(f.nome[0].toUpperCase())}</span><span class="meio"><b>${esc(f.nome)}</b><small>${[V.fmt.doc(f.documento), f.chave_pix ? 'PIX: ' + f.chave_pix : '', V.fmt.telefone(f.telefone)].filter(Boolean).map(esc).join(' · ') || '—'}</small></span></div>`).join('') || vazio('Nenhum favorecido cadastrado.')}</div>`;
      const form = (f = null) => {
        const novo = !f; f = f || {};
        janela({ titulo: novo ? 'Novo favorecido' : 'Editar favorecido', corpo: `<form novalidate>
          ${campo({ nome: 'nome', rotulo: 'Nome ou razão social', obrig: true, max: 120, valor: f.nome })}
          ${campo({ nome: 'documento', rotulo: 'CPF ou CNPJ', valor: V.fmt.doc(f.documento), attrs: 'inputmode="numeric" placeholder="000.000.000-00 ou 00.000.000/0000-00"' })}
          <div class="grade-2">${campo({ nome: 'email', rotulo: 'E-mail', tipo: 'email', max: 254, valor: f.email, attrs: 'inputmode="email"' })}${campo({ nome: 'telefone', rotulo: 'Telefone', valor: V.fmt.telefone(f.telefone), attrs: 'inputmode="tel" placeholder="(00) 0000-0000"' })}</div>
          ${campo({ nome: 'chave_pix', rotulo: 'Chave PIX', max: 77, valor: f.chave_pix, ajuda: 'CPF, CNPJ, e-mail, celular (+55…) ou chave aleatória.' })}
          ${campo({ nome: 'obs', rotulo: 'Observação', tipo: 'textarea', max: 500, valor: f.obs })}
          <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="ex" style="margin-right:auto;color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">Salvar</button></div></form>`,
          aoAbrir: (cx, fechar) => {
            const fm = cx.querySelector('form');
            const v = ligarForm(fm, {
              nome: { valida: x => x.trim().length < 2 ? 'Nome muito curto.' : '' },
              documento: { mascara: V.mascaras.doc, valida: x => { const d = V.dig(x); return d.length === 11 ? (V.cpf(d) ? '' : 'CPF inválido.') : d.length === 14 ? (V.cnpj(d) ? '' : 'CNPJ inválido.') : 'Digite um CPF (11 números) ou CNPJ (14 números).'; } },
              email: { valida: x => V.email(x) ? '' : 'E-mail inválido.' },
              telefone: { mascara: V.mascaras.telefone, valida: x => V.telefone(x) ? '' : 'Telefone inválido (DDD + número).' },
              chave_pix: { valida: x => V.pix(x).ok ? '' : 'Chave PIX inválida.' },
            });
            const pixInfo = () => { const p = V.pix(fm.chave_pix.value); fm.querySelector('[data-campo="chave_pix"] .ajuda').textContent = p.tipo ? `Chave do tipo ${p.tipo}.` : 'CPF, CNPJ, e-mail, celular (+55…) ou chave aleatória.'; };
            fm.chave_pix.addEventListener('input', pixInfo); pixInfo();
            // CNPJ válido: busca o nome da empresa e o contato na base pública da Receita (BrasilAPI) e preenche o que estiver vazio
            let ultimoCnpj = '';
            fm.documento.addEventListener('input', async () => {
              const d = V.dig(fm.documento.value); if (d.length !== 14 || !V.cnpj(d) || d === ultimoCnpj) return; ultimoCnpj = d;
              const aj = document.createElement('small'); aj.className = 'ajuda cnpj-busca'; aj.textContent = 'Buscando os dados da empresa…';
              fm.querySelector('[data-campo="documento"]')?.querySelector('.cnpj-busca')?.remove(); fm.querySelector('[data-campo="documento"]')?.append(aj);
              const r = await Listas.cnpj(d);
              if (!r) { aj.textContent = navigator.onLine ? 'Não encontrei esse CNPJ na Receita. Preencha à mão.' : 'Sem internet: preencha à mão.'; return; }
              if (!fm.nome.value.trim()) fm.nome.value = (r.fantasia && !/^(matriz|sede|filial|dire[cç][aã]o|escrit[oó]rio)/i.test(r.fantasia) ? r.fantasia : r.nome).slice(0, 120);
              if (!fm.email.value.trim() && r.email && V.email(r.email)) fm.email.value = r.email;
              if (!fm.telefone.value.trim() && r.telefone && V.telefone(r.telefone)) fm.telefone.value = V.fmt.telefone(r.telefone);
              aj.textContent = `✓ ${r.nome}${r.situacao ? ' · ' + r.situacao : ''}`;
            });
            fm.addEventListener('submit', async e => { e.preventDefault(); if (!v.validar()) return; const d = v.valores();
              const dados = { nome: d.nome, documento: V.dig(d.documento) || null, email: d.email ? d.email.toLowerCase() : null, telefone: V.dig(d.telefone) || null, chave_pix: d.chave_pix ? V.pix(d.chave_pix).valor : null, obs: d.obs || null };
              if (await tratar(() => novo ? Dados.inserir('favorecidos', dados) : Dados.atualizar('favorecidos', f.id, dados), 'Favorecido salvo.')) fechar(); });
            if (!novo) cx.querySelector('#ex').onclick = async () => { if (await confirmar('Excluir', `Excluir "${esc(f.nome)}"? Os lançamentos continuam, sem o favorecido.`, { ok: 'Excluir', perigo: true })) if (await tratar(() => Dados.excluir('favorecidos', f.id), 'Excluído.')) fechar(); };
          } });
      };
      $('#n-fav', box).onclick = () => form();
      $$('[data-fav]', box).forEach(el => el.onclick = () => form(A.porId('favorecidos', el.dataset.fav)));
    }
  }

  // ====================================================== IMPORTAR EXTRATO (OFX / CSV)
  let previa = null;
  function importar(c) {
    c.innerHTML = `<div class="grade g-12"><div class="painel"><h3>Importar extrato do banco</h3>
        <p class="peq">Baixe o extrato no site ou aplicativo do seu banco no formato <b>OFX</b> (também chamado “Money” ou “Quicken”) ou <b>CSV</b> e escolha o arquivo aqui. O arquivo é lido <b>só no seu aparelho</b>; nada é enviado antes de você confirmar.</p>
        <form id="f-imp" novalidate>${campo({ nome: 'conta', rotulo: 'Para qual conta', tipo: 'select', obrig: true, opcoes: [['', 'Escolha…'], ...db.contas.filter(k => k.ativa).map(k => [k.id, k.nome])] })}
        <label class="campo"><span>Arquivo (.ofx ou .csv, até 5 MB)</span><input type="file" name="arq" accept=".ofx,.csv,.txt,application/x-ofx,text/csv"></label></form>
        <p class="peq sub">Lançamentos já importados antes são reconhecidos e ignorados.</p></div>
      <div class="painel" id="prev">${vazio('Escolha a conta e o arquivo.')}</div></div>`;
    const f = $('#f-imp', c);
    f.arq.addEventListener('change', async () => {
      const arq = f.arq.files[0]; if (!arq) return;
      if (!f.conta.value) { aviso('Escolha primeiro a conta.', 'erro'); f.arq.value = ''; return; }
      if (arq.size > 5 * 1024 * 1024) { aviso('Arquivo maior que 5 MB.', 'erro'); return; }
      const buf = await arq.arrayBuffer();
      let txt; try { txt = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { txt = new TextDecoder('windows-1252').decode(buf); }
      let itens = /<OFX>|OFXHEADER/i.test(txt) ? lerOFX(txt) : lerCSV(txt);
      if (!itens.length) { $('#prev', c).innerHTML = vazio('Não encontrei lançamentos no arquivo.', '<br>Confira se é um extrato OFX ou CSV com colunas de data, descrição e valor.'); return; }
      const conta = f.conta.value;
      const existe = new Set(db.lancamentos.filter(l => l.conta_id === conta).map(l => l.fitid ? 'f:' + l.fitid : `${l.data}|${l.valor}|${l.descricao.toLowerCase()}`));
      const jaTem = new Set(db.lancamentos.filter(l => l.conta_id === conta).map(l => `${l.data}|${l.valor}|${l.descricao.toLowerCase()}`));
      itens = itens.map(i => ({ ...i, dup: (i.fitid && existe.has('f:' + i.fitid)) || jaTem.has(`${i.data}|${Math.abs(i.valor)}|${i.descricao.toLowerCase()}`), categoria_id: sugerirCat(i) }));
      previa = { conta, itens };
      desenharPrevia(c);
    });
  }
  function sugerirCat(i) {
    const tipo = i.valor >= 0 ? 'receita' : 'despesa', d = i.descricao.toLowerCase();
    const ant = [...db.lancamentos].reverse().find(l => l.tipo === tipo && l.categoria_id && (l.descricao.toLowerCase() === d || (d.length > 6 && l.descricao.toLowerCase().includes(d.slice(0, 10)))));
    if (ant) return ant.categoria_id;
    const regras = [[/mercado|supermerc|atacad|hortifr|padaria|açougue/, 'Mercado'], [/posto|combust|uber|99|ipiranga|shell|estaciona|ped[aá]gio/, 'Transporte'], [/farm|drog|hospital|cl[ií]nica|laborat|m[eé]dic/, 'Saúde'],
      [/ifood|restaur|lanch|pizz|bar |burger/, 'Restaurantes'], [/netflix|spotify|prime|disney|youtube|globoplay|assinat/, 'Assinaturas'], [/energia|luz|coelba|enel|cemig|copel|[aá]gua|embasa|sabesp|internet|vivo|claro|tim |oi /, 'Contas da casa'],
      [/aluguel|condom[ií]nio|iptu/, 'Moradia'], [/escola|faculd|curso|mensalidade/, 'Educação'], [/sal[aá]rio|folha|pagto sal/, 'Salário'], [/rendimento|juros rec|dividend/, 'Rendimentos']];
    const r = regras.find(([re]) => re.test(d)); if (!r) return '';
    return db.categorias.find(k => k.nome === r[1] && k.tipo === tipo)?.id || '';
  }
  function lerOFX(t) {
    const out = [];
    const tag = (b, n) => { const m = b.match(new RegExp(`<${n}>([^<\\r\\n]*)`, 'i')); return m ? m[1].trim() : ''; };
    for (const m of t.matchAll(/<STMTTRN>([\s\S]*?)(?:<\/STMTTRN>|(?=<STMTTRN>)|<\/BANKTRANLIST>)/gi)) {
      const b = m[1], dt = tag(b, 'DTPOSTED'), v = parseFloat(tag(b, 'TRNAMT').replace(',', '.'));
      if (!/^\d{8}/.test(dt) || isNaN(v) || !v) continue;
      const data = `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)}`;
      if (!V.data(data)) continue;
      out.push({ data, valor: Math.round(v * 100) / 100, descricao: (tag(b, 'MEMO') || tag(b, 'NAME') || 'Lançamento').slice(0, 120), fitid: tag(b, 'FITID').slice(0, 100) || null });
    }
    return out;
  }
  function lerCSV(t) {
    const linhas = t.split(/\r?\n/).filter(l => l.trim());
    if (linhas.length < 2) return [];
    const sep = (linhas[0].match(/;/g) || []).length >= (linhas[0].match(/,/g) || []).length ? ';' : ',';
    const partir = l => { const r = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { r.push(cur); cur = ''; } else cur += ch; } r.push(cur); return r.map(x => x.trim()); };
    const cab = partir(linhas[0]).map(x => x.toLowerCase());
    const col = re => cab.findIndex(h => re.test(h));
    let iD = col(/data|date/), iT = col(/descri|hist|lan[cç]amento|memo|estabelec/), iV = col(/^valor|amount|valor \(r\$\)|quantia/);
    const iE = col(/entrada|cr[eé]dito/), iS = col(/sa[ií]da|d[eé]bito/);
    if (iD < 0 || iT < 0 || (iV < 0 && iE < 0)) return [];
    return linhas.slice(1).map(partir).map(c => {
      let d = c[iD] || '', data = '';
      if (/^\d{2}\/\d{2}\/\d{4}/.test(d)) data = `${d.slice(6, 10)}-${d.slice(3, 5)}-${d.slice(0, 2)}`; else if (/^\d{4}-\d{2}-\d{2}/.test(d)) data = d.slice(0, 10);
      let v = iV >= 0 ? V.valor(c[iV].replace(/^"|"$/g, '')) : (V.valor(c[iE]) || 0) - (V.valor(c[iS]) || 0);
      if (isNaN(v) && iV >= 0) { const s = c[iV].replace(/[^\d,.\-]/g, ''); v = parseFloat(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); }
      return { data, valor: Math.round(v * 100) / 100, descricao: (c[iT] || 'Lançamento').slice(0, 120), fitid: null };
    }).filter(i => V.data(i.data) && i.valor && !isNaN(i.valor) && !/saldo/i.test(i.descricao));
  }
  function desenharPrevia(c) {
    const { itens } = previa, novos = itens.filter(i => !i.dup);
    $('#prev', c).innerHTML = `<h3>Prévia <small>${itens.length} no arquivo · ${novos.length} novos · ${itens.length - novos.length} já existentes</small></h3>
      <div class="rolagem" style="max-height:60vh"><table class="tabela"><thead><tr><th><input type="checkbox" id="todos" checked aria-label="Marcar todos"></th><th>Data</th><th>Descrição</th><th>Categoria</th><th class="r">Valor</th></tr></thead><tbody>
      ${itens.map((i, k) => `<tr style="${i.dup ? 'opacity:.45' : ''}"><td><input type="checkbox" data-k="${k}" ${i.dup ? '' : 'checked'} aria-label="Importar"></td><td class="num">${UI.dataBR(i.data)}</td><td>${esc(i.descricao)}${i.dup ? ' <span class="etiqueta">já existe</span>' : ''}</td>
        <td><select class="entrada" data-cat="${k}" style="min-height:34px;padding:4px 8px">${opcoesCategorias(i.valor >= 0 ? 'receita' : 'despesa').map(([v, t]) => `<option value="${v}" ${v === i.categoria_id ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></td>
        <td class="r num ${i.valor >= 0 ? 'pos' : 'neg'}">${moeda(i.valor)}</td></tr>`).join('')}</tbody></table></div>
      <div class="acoes"><button class="bt bt-pri" id="conf">Importar selecionados</button></div>`;
    $('#todos', c).onchange = e => $$('[data-k]', c).forEach(x => (x.checked = e.target.checked));
    $('#conf', c).onclick = async e => {
      const sel = $$('[data-k]', c).filter(x => x.checked).map(x => +x.dataset.k);
      if (!sel.length) { aviso('Nenhum lançamento selecionado.', 'erro'); return; }
      const novos = sel.map(k => { const i = previa.itens[k]; return { tipo: i.valor >= 0 ? 'receita' : 'despesa', descricao: i.descricao, valor: Math.abs(i.valor), data: i.data, conta_id: previa.conta, categoria_id: $(`[data-cat="${k}"]`, c).value || null, pago: true, data_pagamento: i.data, fitid: i.fitid }; });
      await ocupado(e.target, () => tratar(() => Dados.inserir('lancamentos', novos), `${novos.length} lançamentos importados!`));
      previa = null;
    };
  }

  // ====================================================== SIMULADORES
  function simuladores(c) {
    c.innerHTML = `<div class="grade g-2">
      <div class="painel"><h3>📈 Quanto meu dinheiro vai render</h3><form id="s1" novalidate><div class="grade-2">
        ${campo({ nome: 'ini', rotulo: 'Valor inicial (R$)', valor: '1.000,00', attrs: 'inputmode="numeric"' })}${campo({ nome: 'mensal', rotulo: 'Guardar por mês (R$)', valor: '300,00', attrs: 'inputmode="numeric"' })}
        ${campo({ nome: 'taxa', rotulo: 'Rendimento (% ao ano)', valor: '10', attrs: 'inputmode="decimal"', ajuda: 'Ex.: CDI/Selic perto de 10% a.a.; poupança ~6% a.a.' })}${campo({ nome: 'anos', rotulo: 'Por quantos anos', tipo: 'number', valor: 10, attrs: 'min="1" max="60"' })}</div>
        <button class="bt bt-pri">Calcular</button></form><div id="r1" style="margin-top:14px"></div></div>
      <div class="painel"><h3>🏠 Financiamento / empréstimo</h3><form id="s2" novalidate><div class="grade-2">
        ${campo({ nome: 'valor', rotulo: 'Valor financiado (R$)', valor: '200.000,00', attrs: 'inputmode="numeric"' })}${campo({ nome: 'taxa', rotulo: 'Juros (% ao mês)', valor: '0,9', attrs: 'inputmode="decimal"' })}
        ${campo({ nome: 'meses', rotulo: 'Prazo (meses)', tipo: 'number', valor: 360, attrs: 'min="1" max="480"' })}${campo({ nome: 'sist', rotulo: 'Sistema', tipo: 'select', valor: 'price', opcoes: [['price', 'Price (parcelas iguais)'], ['sac', 'SAC (parcelas decrescentes)']] })}</div>
        <button class="bt bt-pri">Calcular</button></form><div id="r2" style="margin-top:14px"></div></div>
      <div class="painel"><h3>🛒 À vista ou parcelado?</h3><form id="s3" novalidate><div class="grade-2">
        ${campo({ nome: 'vista', rotulo: 'Preço à vista (R$)', valor: '1.800,00', attrs: 'inputmode="numeric"' })}${campo({ nome: 'parc', rotulo: 'Valor da parcela (R$)', valor: '200,00', attrs: 'inputmode="numeric"' })}
        ${campo({ nome: 'n', rotulo: 'Número de parcelas', tipo: 'number', valor: 10, attrs: 'min="2" max="72"' })}${campo({ nome: 'rend', rotulo: 'Seu dinheiro rende (% ao mês)', valor: '0,8', attrs: 'inputmode="decimal"' })}</div>
        <button class="bt bt-pri">Comparar</button></form><div id="r3" style="margin-top:14px"></div></div>
      <div class="painel"><h3>🛟 Reserva de emergência</h3><p class="peq sub">Baseado na média das suas despesas dos últimos 3 meses.</p><div id="r4"></div></div></div>`;
    const num = x => V.valor(String(x).replace(/\s|%/g, ''));
    const tx = { valida: x => { const n = num(x); return isNaN(n) || n < 0 || n > 100 ? 'Taxa inválida.' : ''; } };
    const din = { mascara: V.mascaras.dinheiro, valida: x => isNaN(V.valor(x)) ? 'Valor inválido.' : '' };
    const f1 = $('#s1', c), v1 = ligarForm(f1, { ini: din, mensal: din, taxa: tx, anos: { valida: x => +x >= 1 && +x <= 60 ? '' : 'Entre 1 e 60.' } });
    f1.onsubmit = e => { e.preventDefault(); if (!v1.validar()) return;
      const i = V.valor(f1.ini.value) || 0, m = V.valor(f1.mensal.value) || 0, ta = num(f1.taxa.value) / 100, n = +f1.anos.value * 12, im = Math.pow(1 + ta, 1 / 12) - 1;
      let s = i; const serie = []; for (let k = 1; k <= n; k++) { s = s * (1 + im) + m; if (k % 12 === 0) serie.push(r2(s)); }
      const inv = i + m * n;
      $('#r1', c).innerHTML = `<div class="grade g-3"><div><small class="sub">Você investe</small><div class="num"><b>${moeda(inv)}</b></div></div><div><small class="sub">Rendimento</small><div class="num pos"><b>${moeda(s - inv)}</b></div></div><div><small class="sub">Total no fim</small><div class="num" style="font-size:20px"><b>${moeda(s)}</b></div></div></div>${UI.linha(serie, serie.map((_, k) => 'ano ' + (k + 1)), { cor: 'var(--ouro)', altura: 160 })}<p class="peq sub">Simulação sem impostos e taxas. Não é recomendação de investimento.</p>`; };
    const f2 = $('#s2', c), v2 = ligarForm(f2, { valor: din, taxa: tx, meses: { valida: x => +x >= 1 && +x <= 480 ? '' : 'Entre 1 e 480.' } });
    f2.onsubmit = e => { e.preventDefault(); if (!v2.validar()) return;
      const P = V.valor(f2.valor.value), i = num(f2.taxa.value) / 100, n = +f2.meses.value;
      let total = 0, prim, ult;
      if (f2.sist.value === 'price') { prim = ult = i ? P * i / (1 - Math.pow(1 + i, -n)) : P / n; total = prim * n; }
      else { const amort = P / n; prim = amort + P * i; ult = amort + amort * i; for (let k = 0; k < n; k++) total += amort + (P - amort * k) * i; }
      $('#r2', c).innerHTML = `<div class="grade g-3"><div><small class="sub">${f2.sist.value === 'price' ? 'Parcela fixa' : '1ª parcela'}</small><div class="num"><b>${moeda(prim)}</b></div>${f2.sist.value === 'sac' ? `<small class="sub">última ${moeda(ult)}</small>` : ''}</div><div><small class="sub">Total pago</small><div class="num"><b>${moeda(total)}</b></div></div><div><small class="sub">Só de juros</small><div class="num neg"><b>${moeda(total - P)}</b></div></div></div>
        <p class="peq">Você paga <b>${UI.pct((total - P) / P)}</b> a mais que o valor financiado. Juros de ${UI.pct(Math.pow(1 + i, 12) - 1)} ao ano.</p>`; };
    const f3 = $('#s3', c), v3 = ligarForm(f3, { vista: din, parc: din, rend: tx, n: { valida: x => +x >= 2 && +x <= 72 ? '' : 'Entre 2 e 72.' } });
    f3.onsubmit = e => { e.preventDefault(); if (!v3.validar()) return;
      const av = V.valor(f3.vista.value), p = V.valor(f3.parc.value), n = +f3.n.value, r = num(f3.rend.value) / 100;
      const vp = r ? p * (1 - Math.pow(1 + r, -n)) / r : p * n;
      let lo = 0, hi = 1; for (let k = 0; k < 80; k++) { const mid = (lo + hi) / 2, v = p * (1 - Math.pow(1 + mid, -n)) / mid; v > av ? lo = mid : hi = mid; }
      const melhor = vp < av ? 'parcelado' : 'à vista';
      $('#r3', c).innerHTML = `<div class="dica ${melhor === 'à vista' ? '' : 'alerta'}"><span>💡</span><span>Vale mais a pena <b>${melhor}</b>. Parcelado você paga ${moeda(p * n)} (${UI.pct(p * n / av - 1)} a mais), o que equivale a juros de <b>${(lo * 100).toFixed(2).replace('.', ',')}% ao mês</b>. Deixando o dinheiro rendendo, as parcelas “custam” hoje ${moeda(vp)}.</span></div>`; };
    const ant = A.mesesAte(UI.hoje().slice(0, 7), 4).slice(0, 3), media = ant.map(A.resumoMes).reduce((s, x) => s + x.despesas, 0) / 3;
    const tem = A.contasAtivas().filter(k => ['poupanca', 'investimento'].includes(k.tipo)).reduce((s, k) => s + A.saldoConta(k, UI.hoje()), 0) + A.guardadoMetas();
    $('#r4', c).innerHTML = media ? `<div class="grade g-3"><div><small class="sub">Despesa média/mês</small><div class="num"><b>${moeda(media)}</b></div></div><div><small class="sub">Ideal (6 meses)</small><div class="num"><b>${moeda(media * 6)}</b></div></div><div><small class="sub">Você tem</small><div class="num ${tem >= media * 6 ? 'pos' : 'neg'}"><b>${moeda(tem)}</b></div></div></div>
      <div class="barra" style="height:12px;margin-top:12px"><i style="width:${Math.min(100, tem / (media * 6) * 100)}%;background:var(--ouro)"></i></div><p class="peq sub">Conta só o saldo de contas do tipo Poupança e Investimento.</p>` : vazio('Lance suas despesas para calcular.');
  }

  // ====================================================== PERFIL E SEGURANÇA
  let abaPerfil = 'dados';
  function perfil(c) {
    const p = db.perfil, pr = p.prefs || {};
    c.innerHTML = `<div class="abas">${[['dados', 'Meus dados'], ['plano', 'Meu plano'], ['pref', 'Preferências'], ['seg', 'Segurança'], ['priv', 'Privacidade (LGPD)']].map(([k, t]) => `<button data-aba="${k}" class="${abaPerfil === k ? 'ativo' : ''}">${t}</button>`).join('')}</div><div id="pf" style="max-width:720px"></div>`;
    $$('[data-aba]', c).forEach(b => b.onclick = () => { abaPerfil = b.dataset.aba; A.redesenhar(); });
    const box = $('#pf', c);
    if (abaPerfil === 'dados') {
      box.innerHTML = `<div class="painel"><form id="f-pf" novalidate>
        ${campo({ nome: 'nome', rotulo: 'Nome completo', obrig: true, max: 120, valor: p.nome })}
        <div class="grade-2">${campo({ nome: 'cpf', rotulo: 'CPF', valor: V.fmt.cpf(p.cpf), attrs: 'readonly disabled', ajuda: 'O CPF identifica sua conta e não pode ser alterado.' })}${campo({ nome: 'nascimento', rotulo: 'Nascimento', tipo: 'date', obrig: true, valor: p.nascimento, attrs: `max="${UI.hoje()}"` })}</div>
        <div class="grade-2">${campo({ nome: 'email', rotulo: 'E-mail', tipo: 'email', obrig: true, max: 254, valor: p.email })}${campo({ nome: 'telefone', rotulo: 'Celular', obrig: true, valor: V.fmt.telefone(p.telefone), attrs: 'inputmode="tel"' })}</div>
        <p class="peq sub">Cliente desde ${UI.dataBR(p.criado_em)}.</p><div class="acoes"><button class="bt bt-pri">Salvar alterações</button></div></form></div>`;
      const f = $('#f-pf', box);
      const v = ligarForm(f, { nome: { valida: x => V.nome(x) ? '' : 'Informe nome e sobrenome, sem números ou símbolos.' }, email: { valida: x => V.email(x) ? '' : 'E-mail inválido.' },
        telefone: { mascara: V.mascaras.telefone, valida: x => V.celular(x) ? '' : 'Celular inválido.' }, nascimento: { valida: x => !V.data(x, { max: UI.hoje() }) ? 'Data inválida.' : V.idade(x) < 12 ? 'Idade mínima: 12 anos.' : '' } });
      f.onsubmit = async e => { e.preventDefault(); if (!v.validar()) return; const d = v.valores();
        await ocupado(f.querySelector('button'), () => tratar(() => Dados.salvarPerfil({ nome: d.nome, email: d.email.toLowerCase(), telefone: V.dig(d.telefone), nascimento: d.nascimento }), 'Dados atualizados.')); };
    } else if (abaPerfil === 'plano') {
      const ate = p.acesso_ate, dias = ate ? Math.round((UI.paraData(ate) - UI.paraData(UI.hoje())) / 864e5) : null;
      box.innerHTML = `<div class="painel" style="margin-bottom:16px"><h3>💎 Plano Prumo</h3>
          <div class="grade g-2"><div><div class="peq sub">Situação</div><b style="font-size:18px">${p.status === 'ativo' ? '<span class="etiqueta verde">Ativo</span>' : esc(p.status)}</b></div>
          <div><div class="peq sub">Válido até</div><b style="font-size:18px">${ate ? UI.dataBR(ate) + ` <small class="sub">(${dias} dias)</small>` : 'Vitalício ♾️'}</b></div></div>
          ${ate ? `<div class="barra" style="margin:14px 0 4px"><i style="width:${Math.max(3, Math.min(100, dias / 365 * 100))}%"></i></div>` : ''}
          <p class="peq sub">Origem do acesso: ${p.origem === 'codigo' ? 'código de convite' : p.origem === 'admin' ? 'administrador' : 'pagamento PIX'}.</p>
          ${ate ? `<div class="acoes" style="justify-content:flex-start"><button class="bt bt-ouro" id="renovar">Renovar com PIX</button></div>` : ''}</div>
        <div class="painel"><h3>🎟️ Tenho um código de acesso</h3><form id="f-cod2" novalidate>${campo({ nome: 'codigo', rotulo: 'Código', obrig: true, attrs: 'autocomplete="off" placeholder="XXXX-XXXX-XXXX"' })}<div class="acoes"><button class="bt bt-sec">Usar código</button></div></form></div>`;
      const rn = $('#renovar', box);
      if (rn) rn.onclick = () => ocupado(rn, async () => {
        try { await Dados.renovar(); const s = await Dados.situacao(); const pg = s.pagamento, px = s.pix || {};
          if (!pg || !px.chave) return aviso('O PIX ainda não foi configurado pelo administrador.', 'erro');
          const cc = Pix.copiaECola({ chave: px.chave, nome: px.recebedor, cidade: px.cidade, valor: pg.valor, txid: pg.txid });
          janela({ titulo: 'Renovar acesso', corpo: `<div class="pix-caixa"><div class="pix-qr">${Pix.qrSvg(cc, 180)}</div><div><div class="num" style="font:800 28px var(--fonte-tit)">${esc(moedaTxt(pg.valor))}</div><p class="peq sub">Mais ${pg.meses || '∞'} meses somados à sua validade atual. Identificador <b>${esc(pg.txid)}</b>.</p>
            <button class="bt bt-sec" id="cp">${ic('copiar', 18)} Copiar código PIX</button></div></div>${pg.status === 'aguardando' ? '<div class="acoes"><button class="bt bt-pri" id="pg">Já paguei</button></div>' : '<p class="dica" style="margin-top:12px">Pagamento informado. Aguardando confirmação.</p>'}`,
            aoAbrir: (cx, fechar) => { cx.querySelector('#cp').onclick = () => navigator.clipboard.writeText(cc).then(() => aviso('Código PIX copiado!', 'ok'));
              const b = cx.querySelector('#pg'); if (b) b.onclick = async () => { await Dados.informarPagamento(''); aviso('Obrigado! Vamos conferir.', 'ok'); fechar(); }; } });
        } catch (e) { aviso(e.message, 'erro'); }
      });
      const fc = $('#f-cod2', box), vc = ligarForm(fc, { codigo: { mascara: x => x.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12).replace(/(.{4})(?=.)/g, '$1-'), valida: x => /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(x) ? '' : 'O código tem 12 letras e números.' } });
      fc.onsubmit = async e => { e.preventDefault(); if (!vc.validar()) return; await ocupado(fc.querySelector('button'), async () => { const r = await Dados.usarCodigo(fc.codigo.value); if (!r.ok) return vc.erro('codigo', r.erro); UI.confete(); aviso('Código aplicado! Validade estendida.', 'ok'); await Dados.carregar(); A.redesenhar(); }); };
    } else if (abaPerfil === 'pref') {
      box.innerHTML = `<div class="painel"><form id="f-pr" novalidate>
        ${campo({ nome: 'tema', rotulo: 'Aparência', tipo: 'select', valor: pr.tema || '', opcoes: [['', 'Igual ao aparelho'], ['claro', 'Clara'], ['escuro', 'Escura']] })}
        ${campo({ nome: 'inatividade', rotulo: 'Sair sozinho depois de ficar sem usar por', tipo: 'select', valor: String(pr.inatividade || 15), opcoes: [['5', '5 minutos'], ['10', '10 minutos'], ['15', '15 minutos'], ['30', '30 minutos'], ['60', '1 hora']] })}
        <label class="check"><input type="checkbox" name="ocultar" ${pr.ocultar ? 'checked' : ''}> <span>Abrir com os valores escondidos (bom para usar em público)</span></label>
        <div class="acoes"><button class="bt bt-pri">Salvar</button></div></form></div>`;
      const f = $('#f-pr', box);
      f.onsubmit = async e => { e.preventDefault();
        const prefs = { ...pr, tema: f.tema.value || null, inatividade: +f.inatividade.value, ocultar: f.ocultar.checked };
        await tratar(() => Dados.salvarPerfil({ prefs }), 'Preferências salvas.');
        localStorage.setItem('prumo_tema', prefs.tema || ''); A.aplicarTema(prefs.tema); };
    } else if (abaPerfil === 'seg') {
      box.innerHTML = `<div class="painel" style="margin-bottom:16px"><h3>${ic('cadeado', 18)} Trocar senha</h3><form id="f-sn" novalidate>
          ${campo({ nome: 'atual', rotulo: 'Senha atual', tipo: 'senha', obrig: true })}${campo({ nome: 'nova', rotulo: 'Nova senha', tipo: 'senha', obrig: true, auto: 'new-password' })}<div class="regras" id="rg"></div><div style="height:8px"></div>
          ${campo({ nome: 'nova2', rotulo: 'Repita a nova senha', tipo: 'senha', obrig: true, auto: 'new-password' })}<div class="acoes"><button class="bt bt-pri">Trocar senha</button></div></form></div>
        <div class="painel" style="margin-bottom:16px"><h3>${ic('escudo', 18)} Verificação em duas etapas</h3><div id="mfa">${Dados.mfa.disponivel ? 'Carregando…' : '<p class="peq sub">Disponível quando o aplicativo estiver ligado ao banco de dados na nuvem.</p>'}</div></div>
        <div class="painel" style="margin-bottom:16px"><h3>🔑 Código de recuperação</h3><div id="rec">Carregando…</div></div>
        <div class="painel"><h3>📜 Histórico de atividades <small>últimos 200 registros</small></h3><div id="aud">Carregando…</div></div>`;
      const f = $('#f-sn', box);
      const v = ligarForm(f, { nova: { valida: x => V.senha(x, [p.cpf, p.nascimento?.replace(/-/g, '')]) ? (x === f.atual.value ? 'A nova senha precisa ser diferente.' : '') : 'A senha não cumpre as regras.' }, nova2: { valida: x => x === f.nova.value ? '' : 'As senhas não são iguais.' } });
      const rg = () => ($('#rg', box).innerHTML = V.senhaRegras(f.nova.value, [p.cpf]).map(([t, ok]) => `<span class="${ok ? 'ok' : ''}">${t}</span>`).join('')); f.nova.oninput = rg; rg();
      f.onsubmit = async e => { e.preventDefault(); if (!v.validar()) return;
        await ocupado(f.querySelector('button'), async () => { const r = await Dados.trocarSenha(f.atual.value, f.nova.value); if (!r.ok) return v.erro('atual', r.erro); aviso('Senha alterada!', 'ok'); f.reset(); rg(); }); };
      Dados.temCodigo().then(t => { $('#rec', box).innerHTML = `<p class="peq">${t.tem ? `Você tem um código ativo, criado em ${UI.dataHoraBR(t.criado_em) || '—'}. ` : '<b class="neg">Você não tem código de recuperação ativo.</b> '}Sem ele não há como recuperar a conta se esquecer a senha.</p><button class="bt bt-sec" id="gc">Gerar novo código</button>`;
        $('#gc', box).onclick = async () => { if (t.tem && !await confirmar('Novo código', 'O código antigo deixará de funcionar. Continuar?')) return; try { const cod = await Dados.novoCodigo(); A.mostrarCodigo(cod, false, () => A.redesenhar()); } catch (e) { aviso(e.message, 'erro'); } }; });
      Dados.auditoria().then(ls => { $('#aud', box).innerHTML = ls.length ? `<div class="rolagem" style="max-height:340px"><table class="tabela"><thead><tr><th>Quando</th><th>O quê</th><th>Origem</th></tr></thead><tbody>${ls.map(a => `<tr><td class="peq num">${UI.dataHoraBR(a.momento)}</td><td class="peq">${esc(a.acao)}${a.tabela ? ' · ' + esc({ lancamentos: 'lançamento', contas: 'conta', cartoes: 'cartão', categorias: 'categoria', favorecidos: 'favorecido', orcamentos: 'orçamento', metas: 'meta', aportes: 'meta (valor)', perfis: 'perfil' }[a.tabela] || a.tabela) : ''}</td><td class="peq sub">${esc(a.ip || '')}</td></tr>`).join('')}</tbody></table></div>` : vazio('Sem registros.'); }).catch(e => ($('#aud', box).textContent = e.message));
      if (Dados.mfa.disponivel) desenharMfa($('#mfa', box));
    } else {
      box.innerHTML = `<div class="painel" style="margin-bottom:16px"><h3>Seus direitos</h3><p class="peq">Pela Lei Geral de Proteção de Dados (LGPD), você pode ver, corrigir, baixar e apagar seus dados. Seus dados não são vendidos nem compartilhados. <a href="#" id="vt">Ler os termos completos</a>.</p>
        <div class="acoes" style="justify-content:flex-start"><button class="bt bt-sec" id="exp">${ic('baixar', 18)} Baixar todos os meus dados (JSON)</button><button class="bt bt-sec" id="expc">${ic('baixar', 18)} Lançamentos em planilha (CSV)</button></div></div>
        <div class="painel" style="border-color:var(--coral)"><h3 class="neg">Excluir minha conta</h3><p class="peq">Apaga <b>definitivamente</b> sua conta e todos os dados: contas, cartões, lançamentos, metas e histórico. Não tem volta. Baixe seus dados antes, se quiser guardar.</p>
        <form id="f-ex" novalidate>${campo({ nome: 'senha', rotulo: 'Confirme sua senha', tipo: 'senha', obrig: true })}${campo({ nome: 'frase', rotulo: 'Digite EXCLUIR para confirmar', obrig: true, attrs: 'autocomplete="off"' })}<div class="acoes"><button class="bt bt-perigo">Excluir tudo para sempre</button></div></form></div>`;
      $('#vt', box).onclick = e => { e.preventDefault(); A.termos(); };
      $('#exp', box).onclick = () => { const { perfil: pp, ...resto } = db; UI.baixar(`prumo-meus-dados-${UI.hoje()}.json`, JSON.stringify({ exportado_em: new Date().toISOString(), perfil: pp, ...resto }, null, 2), 'application/json'); Dados.evento('Dados exportados'); };
      $('#expc', box).onclick = () => exportarCSV([...db.lancamentos].sort((a, b) => a.data.localeCompare(b.data)), `prumo-todos-lancamentos-${UI.hoje()}.csv`);
      const f = $('#f-ex', box), v = ligarForm(f, { frase: { valida: x => x.trim().toUpperCase() === 'EXCLUIR' ? '' : 'Digite EXCLUIR.' } });
      f.onsubmit = async e => { e.preventDefault(); if (!v.validar()) return;
        if (!await confirmar('Última confirmação', 'Tem certeza? <b>Todos os seus dados serão apagados para sempre.</b>', { ok: 'Sim, excluir', perigo: true })) return;
        await ocupado(f.querySelector('button'), async () => { const r = await Dados.excluirConta(f.senha.value); if (!r.ok) return v.erro('senha', r.erro); aviso('Conta excluída. Sentiremos sua falta.', 'ok'); location.hash = ''; location.reload(); }); };
    }
  }

  async function desenharMfa(el) {
    try {
      const fatores = await Dados.mfa.listar();
      if (fatores.length) {
        el.innerHTML = `<p class="peq"><span class="etiqueta verde">Ligada</span> Ao entrar, além da senha, pedimos o código do seu aplicativo autenticador.</p><button class="bt bt-sec" id="mfa-off" style="color:var(--coral)">Desligar</button>`;
        $('#mfa-off', el).onclick = async () => { if (!await confirmar('Desligar duas etapas', 'Sua conta ficará protegida só pela senha. Continuar?', { ok: 'Desligar', perigo: true })) return; const r = await Dados.mfa.remover(fatores[0].id); r.ok ? (aviso('Verificação em duas etapas desligada.'), desenharMfa(el)) : aviso(r.erro, 'erro'); };
      } else {
        el.innerHTML = `<p class="peq">Proteção extra: mesmo que alguém descubra sua senha, não entra sem o código que muda a cada 30 segundos no seu celular. Use um aplicativo gratuito como <b>Google Authenticator</b> ou <b>Microsoft Authenticator</b>.</p><button class="bt bt-pri" id="mfa-on">Ligar verificação em duas etapas</button>`;
        $('#mfa-on', el).onclick = async () => {
          let n; try { n = await Dados.mfa.iniciar(); } catch (e) { return aviso(e.message, 'erro'); }
          const qrSrc = /^data:image\/svg\+xml/.test(n.qr) ? n.qr : '';
          janela({ titulo: 'Ligar duas etapas', corpo: `<ol class="peq" style="padding-left:18px"><li>Abra o aplicativo autenticador e toque em <b>Adicionar (+)</b>.</li><li>Leia o QR code abaixo com a câmera (ou digite a chave).</li><li>Digite o código de 6 números que aparecer.</li></ol>
            ${qrSrc ? `<div class="qr"><img alt="QR code para o aplicativo autenticador" src="${esc(qrSrc)}"></div>` : ''}<p class="peq" style="text-align:center">Chave: <code style="user-select:all;word-break:break-all">${esc(n.segredo)}</code></p>
            <form novalidate>${campo({ nome: 'codigo', rotulo: 'Código de 6 números', obrig: true, attrs: 'inputmode="numeric" maxlength="6" autocomplete="one-time-code"' })}<div class="acoes"><button class="bt bt-pri">Confirmar e ligar</button></div></form>`,
            aoAbrir: (cx, fechar) => { const f = cx.querySelector('form'), v = ligarForm(f, { codigo: { mascara: x => V.dig(x).slice(0, 6), valida: x => /^\d{6}$/.test(x) ? '' : 'Digite os 6 números.' } });
              f.onsubmit = async e => { e.preventDefault(); if (!v.validar()) return; await ocupado(f.querySelector('button'), async () => { const r = await Dados.mfa.confirmar(n.id, f.codigo.value); if (!r.ok) return v.erro('codigo', r.erro); aviso('Verificação em duas etapas ligada! 🔒', 'ok'); fechar(); desenharMfa(el); }); }; } });
        };
      }
    } catch (e) { el.textContent = e.message; }
  }

  // ---------- Administração (vendas, códigos e usuários — nunca as finanças de ninguém) ----------
  let abaAdm = 'resumo';
  const ST_PG = { aguardando: ['Aguardando', 'ouro'], informado: ['Cliente diz que pagou', 'azul'], confirmado: ['Confirmado', 'verde'], recusado: ['Recusado', 'coral'], cancelado: ['Cancelado', ''] };
  const ST_US = { ativo: ['Ativo', 'verde'], pendente: ['Aguardando pagamento', 'ouro'], bloqueado: ['Bloqueado', 'coral'] };
  const etq = ([t, cor]) => `<span class="etiqueta ${cor}">${esc(t)}</span>`;
  const quando = d => d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  async function admin(c) {
    const ABAS = [['resumo', 'Resumo'], ['pagamentos', 'Pagamentos'], ['codigos', 'Códigos grátis'], ['usuarios', 'Usuários'], ['venda', 'Preço e PIX']];
    c.innerHTML = `<div class="abas">${ABAS.map(([k, t]) => `<button data-aba="${k}" class="${abaAdm === k ? 'ativo' : ''}">${t}</button>`).join('')}</div><div id="adm"><div class="painel"><p class="sub">Carregando…</p></div></div>`;
    $$('[data-aba]', c).forEach(b => b.onclick = () => { abaAdm = b.dataset.aba; A.redesenhar(); });
    const box = $('#adm', c);
    const recarregar = () => admin(c);
    try {
      if (abaAdm === 'resumo') {
        const r = await Dados.adm.resumo(), v = r.config || {};
        const card = (rot, val, cls = '', i = 0, aba = '') => `<div class="painel indicador entra ${aba ? 'clicavel' : ''}" style="--i:${i}" ${aba ? `data-ir="${aba}"` : ''}><div class="rot">${rot}</div><div class="val num ${cls}">${val}</div></div>`;
        box.innerHTML = `<div class="grade g-4">${card('💰 Recebido no mês', `<span data-contar="${r.receita_mes}">${esc(moedaTxt(0))}</span>`, 'pos', 0)}${card('🏦 Recebido no total', `<span data-contar="${r.receita_total}">${esc(moedaTxt(0))}</span>`, '', 1)}
          ${card('⏳ Pagamentos a conferir', r.a_confirmar, r.a_confirmar ? 'neg' : '', 2, 'pagamentos')}${card('🎟️ Códigos livres', r.codigos_livres, '', 3, 'codigos')}</div>
          <div class="grade g-4" style="margin-top:14px">${card('✅ Clientes ativos', r.ativos, 'pos', 4, 'usuarios')}${card('🕓 Aguardando pagamento', r.pendentes, '', 5, 'usuarios')}${card('⚠️ Vencem em 15 dias', r.vencendo, '', 6, 'usuarios')}${card('⛔ Vencidos', r.vencidos, r.vencidos ? 'neg' : '', 7, 'usuarios')}</div>
          <div class="painel entra" style="--i:8;margin-top:14px"><h3>Como está a venda</h3>
            <p>${v.aberto ? '<span class="etiqueta verde">Vendas abertas</span>' : '<span class="etiqueta coral">Vendas fechadas</span>'} Preço <b>${esc(moedaTxt(v.preco || 0))}</b> por ${Number(v.meses) ? `<b>${v.meses} meses</b>` : '<b>acesso vitalício</b>'}.</p>
            <p class="peq sub">Chave PIX: ${v.chave_pix ? esc(v.chave_pix) : '<b style="color:var(--coral)">não configurada — ninguém consegue pagar ainda</b>'}</p>
            <div class="acoes" style="justify-content:flex-start"><button class="bt bt-sec" data-ir="venda">Alterar preço e PIX</button></div></div>
          <p class="dica" style="margin-top:14px">🔒 Por segurança, a administração só vê cadastro, pagamentos e códigos. As finanças de cada pessoa continuam visíveis só para ela.</p>`;
        UI.animarNumeros(box);
        $$('[data-ir]', box).forEach(b => b.onclick = () => { abaAdm = b.dataset.ir; A.redesenhar(); });
      } else if (abaAdm === 'pagamentos') {
        const lista = await Dados.adm.pagamentos();
        const abertos = lista.filter(g => ['aguardando', 'informado'].includes(g.status));
        const linha = g => `<div class="item"><span class="ic">${g.status === 'confirmado' ? '✅' : g.status === 'informado' ? '📩' : g.status === 'aguardando' ? '⏳' : '✖️'}</span>
          <span class="meio"><b>${esc(g.nome || '—')}</b><small>CPF ${esc(V.fmt.cpf(g.cpf || ''))} · ${esc(V.fmt.telefone(g.telefone || ''))} · ${quando(g.criado_em)}</small>
          <small>Identificador <b class="codigo-chip">${esc(g.txid)}</b> ${etq(ST_PG[g.status] || [g.status, ''])}${g.obs_cliente ? ` · “${esc(g.obs_cliente)}”` : ''}</small></span>
          <span class="dir"><b class="num">${esc(moedaTxt(g.valor))}</b>${['aguardando', 'informado'].includes(g.status) ? `<span style="display:flex;gap:6px;margin-top:6px"><button class="bt bt-pri bt-peq" data-ok="${g.id}">Confirmar</button><button class="bt bt-sec bt-peq" data-nao="${g.id}">Recusar</button></span>` : ''}</span></div>`;
        box.innerHTML = `<div class="painel"><h3>A conferir (${abertos.length})</h3><p class="peq sub">Abra o aplicativo do seu banco, procure o PIX recebido com o mesmo valor (o identificador aparece na descrição) e só então confirme.</p>${abertos.map(linha).join('') || vazio('Nada para conferir agora. 🎉')}</div>
          <div class="painel" style="margin-top:14px"><h3>Histórico</h3>${lista.filter(g => !abertos.includes(g)).slice(0, 200).map(linha).join('') || vazio('Ainda não há pagamentos.')}</div>`;
        $$('[data-ok]', box).forEach(b => b.onclick = async () => { const g = lista.find(x => x.id === b.dataset.ok);
          if (!await confirmar('Confirmar pagamento', `Confirmar o recebimento de <b>${esc(moedaTxt(g.valor))}</b> de <b>${esc(g.nome)}</b>? O acesso será liberado na hora.`, { ok: 'Confirmar' })) return;
          await ocupado(b, async () => { const r = await Dados.adm.confirmar(g.id, true); if (r && r.ok === false) return aviso(r.erro, 'erro'); UI.confete(80); aviso('Pagamento confirmado e acesso liberado!', 'ok'); recarregar(); }); });
        $$('[data-nao]', box).forEach(b => b.onclick = async () => { const g = lista.find(x => x.id === b.dataset.nao);
          if (!await confirmar('Recusar pagamento', `Recusar o pagamento de <b>${esc(g.nome)}</b>? Use só se o PIX não chegou.`, { ok: 'Recusar', perigo: true })) return;
          await ocupado(b, async () => { await Dados.adm.confirmar(g.id, false); aviso('Pagamento recusado.', 'ok'); recarregar(); }); });
      } else if (abaAdm === 'codigos') {
        const lista = await Dados.adm.codigos();
        const st = k => k.cancelado ? etq(['Cancelado', '']) : k.usado_por ? etq([`Usado por ${k.usado_nome || '—'}`, 'azul']) : etq(['Livre', 'verde']);
        box.innerHTML = `<div class="painel"><h3>🎟️ Gerar códigos de cadastro grátis</h3><p class="peq sub">Cada código vale para <b>uma única pessoa</b>. Depois de usado, não funciona mais.</p>
            <form id="f-gc" novalidate><div class="grade-3">${campo({ nome: 'qtd', rotulo: 'Quantidade', obrig: true, valor: '1', attrs: 'inputmode="numeric"' })}
            ${campo({ nome: 'meses', rotulo: 'Acesso liberado', obrig: true, tipo: 'select', valor: '12', opcoes: [['1', '1 mês'], ['3', '3 meses'], ['6', '6 meses'], ['12', '12 meses'], ['24', '24 meses'], ['0', 'Vitalício']] })}
            ${campo({ nome: 'obs', rotulo: 'Para quem?', max: 80 })}</div><div class="acoes"><button class="bt bt-ouro">Gerar</button></div></form><div id="novos"></div></div>
          <div class="painel" style="margin-top:14px"><h3>Códigos (${lista.filter(k => !k.usado_por && !k.cancelado).length} livres)</h3>
            ${lista.map(k => `<div class="item"><span class="meio"><b class="codigo-chip">${esc(k.codigo)}</b><small>${Number(k.meses) ? k.meses + ' meses' : 'Vitalício'} · criado ${quando(k.criado_em)}${k.obs ? ' · ' + esc(k.obs) : ''}${k.usado_em ? ' · usado ' + quando(k.usado_em) : ''}</small></span>
              <span class="dir" style="display:flex;gap:6px;align-items:center">${st(k)}${!k.usado_por && !k.cancelado ? `<button class="bt bt-icone" data-cp="${esc(k.codigo)}" aria-label="Copiar">${ic('copiar', 18)}</button><button class="bt bt-icone" data-cc="${esc(k.codigo)}" aria-label="Cancelar">${ic('lixo', 18)}</button>` : ''}</span></div>`).join('') || vazio('Nenhum código gerado ainda.')}</div>`;
        const f = $('#f-gc', box), vf = ligarForm(f, { qtd: { mascara: x => x.replace(/\D/g, '').slice(0, 2), valida: x => +x >= 1 && +x <= 50 ? '' : 'De 1 a 50 por vez.' } });
        f.onsubmit = async e => { e.preventDefault(); if (!vf.validar()) return;
          await ocupado(f.querySelector('button'), async () => {
            const novos = await Dados.adm.gerarCodigos(+f.qtd.value, +f.meses.value, f.obs.value.trim());
            const txt = novos.join('\n');
            $('#novos', box).innerHTML = `<div class="dica" style="margin-top:12px"><b>Códigos novos:</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">${novos.map(x => `<span class="codigo-chip">${esc(x)}</span>`).join('')}</div><button class="bt bt-sec bt-peq" id="cp-todos">${ic('copiar', 16)} Copiar todos</button></div>`;
            $('#cp-todos', box).onclick = () => navigator.clipboard.writeText(txt).then(() => aviso('Códigos copiados!', 'ok'));
            UI.confete(50); aviso(`${novos.length} código(s) gerado(s).`, 'ok');
            setTimeout(recarregar, 4000);
          }); };
        $$('[data-cp]', box).forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.cp).then(() => aviso('Código copiado!', 'ok')));
        $$('[data-cc]', box).forEach(b => b.onclick = async () => { if (!await confirmar('Cancelar código', `Cancelar o código <b>${esc(b.dataset.cc)}</b>? Ninguém mais conseguirá usá-lo.`, { ok: 'Cancelar código', perigo: true })) return; await Dados.adm.cancelarCodigo(b.dataset.cc); aviso('Código cancelado.', 'ok'); recarregar(); });
      } else if (abaAdm === 'usuarios') {
        const lista = await Dados.adm.usuarios(), h = UI.hoje();
        let busca = '';
        box.innerHTML = `<div class="barra-ferr"><input class="entrada" id="bu" placeholder="Buscar por nome, CPF ou e-mail" style="max-width:340px"><span class="sub peq">${lista.length} cadastro(s)</span></div><div class="painel" id="lu"></div>`;
        const desenhar = () => {
          const b = busca.toLowerCase(), d = V.dig(busca);
          const f = lista.filter(u => !b || (u.nome || '').toLowerCase().includes(b) || (u.email || '').toLowerCase().includes(b) || (d && (u.cpf || '').includes(d)));
          $('#lu', box).innerHTML = f.map(u => { const venc = u.acesso_ate && u.acesso_ate < h;
            return `<div class="item"><span class="ic">${u.admin ? '🛡️' : '👤'}</span><span class="meio"><b>${esc(u.nome || '—')}</b><small>CPF ${esc(V.fmt.cpfOculto(u.cpf || ''))} · ${esc(u.email || '')} · ${esc(V.fmt.telefone(u.telefone || ''))}</small>
              <small>${etq(venc && u.status === 'ativo' ? ['Vencido', 'coral'] : ST_US[u.status] || [u.status, ''])} ${u.acesso_ate ? 'até ' + UI.dataBR(u.acesso_ate) : u.status === 'ativo' ? 'vitalício' : ''} · entrou por ${u.origem === 'codigo' ? 'código' : u.origem === 'admin' ? 'administração' : 'PIX'} · último acesso ${quando(u.ultimo_acesso)}</small></span>
              <span class="dir"><button class="bt bt-sec bt-peq" data-u="${u.id}">Gerenciar</button></span></div>`; }).join('') || vazio('Ninguém encontrado.');
          $$('[data-u]', box).forEach(bt => bt.onclick = () => gerenciar(lista.find(u => u.id === bt.dataset.u)));
        };
        const gerenciar = u => janela({ titulo: u.nome, corpo: `<p class="peq sub">Situação: ${etq(ST_US[u.status] || [u.status, ''])} ${u.acesso_ate ? 'válido até ' + UI.dataBR(u.acesso_ate) : ''}</p>
            <form novalidate>${campo({ nome: 'meses', rotulo: 'Dar mais tempo de acesso', obrig: true, tipo: 'select', valor: '1', opcoes: [['1', '+1 mês'], ['3', '+3 meses'], ['6', '+6 meses'], ['12', '+12 meses'], ['0', 'Tornar vitalício']] })}
            <div class="acoes"><button type="button" class="bt bt-sec" id="bl" style="margin-right:auto;color:var(--coral)">${u.status === 'bloqueado' ? 'Desbloquear' : 'Bloquear'}</button><button class="bt bt-pri">Liberar tempo</button></div></form>`,
          aoAbrir: (cx, fechar) => { const f = cx.querySelector('form');
            const agir = async (acao, meses = 0) => { const r = await Dados.adm.acaoUsuario(u.id, acao, meses); if (r && r.ok === false) return aviso(r.erro, 'erro'); aviso('Feito!', 'ok'); fechar(); recarregar(); };
            f.onsubmit = e => { e.preventDefault(); ocupado(f.querySelector('.bt-pri'), () => agir('estender', +f.meses.value)); };
            cx.querySelector('#bl').onclick = async () => { const bloq = u.status !== 'bloqueado';
              if (bloq && !await confirmar('Bloquear usuário', `Bloquear <b>${esc(u.nome)}</b>? A pessoa não conseguirá entrar até ser desbloqueada.`, { ok: 'Bloquear', perigo: true })) return;
              agir(bloq ? 'bloquear' : 'desbloquear'); }; } });
        $('#bu', box).oninput = e => { busca = e.target.value; desenhar(); };
        desenhar();
      } else if (abaAdm === 'venda') {
        const v = (await Dados.adm.resumo()).config || {};
        box.innerHTML = `<div class="grade g-2"><div class="painel"><h3>💲 Preço e recebimento</h3><form id="f-venda" novalidate>
            <div class="grade-2">${campo({ nome: 'preco', rotulo: 'Preço do acesso', obrig: true, valor: V.mascaras.dinheiro(Number(v.preco || 0).toFixed(2)), attrs: 'inputmode="numeric"' })}
            ${campo({ nome: 'meses', rotulo: 'O pagamento libera', obrig: true, tipo: 'select', valor: String(v.meses ?? 12), opcoes: [['1', '1 mês'], ['3', '3 meses'], ['6', '6 meses'], ['12', '12 meses'], ['24', '24 meses'], ['0', 'Acesso vitalício']] })}</div>
            ${campo({ nome: 'chave_pix', rotulo: 'Sua chave PIX', obrig: true, valor: v.chave_pix || '', ajuda: 'CPF, CNPJ, e-mail, celular ou chave aleatória.' })}
            <div class="grade-2">${campo({ nome: 'recebedor', rotulo: 'Nome de quem recebe', obrig: true, max: 25, valor: v.recebedor || '', ajuda: 'Como está no banco (até 25 letras).' })}${campo({ nome: 'cidade', rotulo: 'Cidade', obrig: true, max: 15, valor: v.cidade || '' })}</div>
            ${campo({ nome: 'whatsapp', rotulo: 'WhatsApp para suporte', valor: v.whatsapp ? V.fmt.telefone(v.whatsapp) : '', attrs: 'inputmode="tel"' })}
            <label class="check"><input type="checkbox" name="aberto" ${v.aberto ? 'checked' : ''}> <span>Vendas abertas (novas pessoas podem se cadastrar pagando)</span></label>
            <div class="acoes"><button class="bt bt-pri">Salvar</button></div></form></div>
          <div class="painel"><h3>👀 Como o cliente vai ver</h3><div id="prev-pix"></div><p class="dica" style="margin-top:12px">Faça um teste: pague R$ 0,01 para essa chave com o QR abaixo (usando um valor de teste) e veja se o nome do recebedor aparece certinho no seu banco.</p></div></div>`;
        const f = $('#f-venda', box);
        const vf = ligarForm(f, {
          preco: valorRegra(1),
          chave_pix: { valida: x => V.pix(x).ok && x.trim() ? '' : 'Chave PIX inválida. Confira o CPF, CNPJ, e-mail ou celular.' },
          recebedor: { valida: x => x.trim().length >= 3 ? '' : 'Informe o nome.' },
          cidade: { valida: x => x.trim().length >= 2 ? '' : 'Informe a cidade.' },
          whatsapp: { mascara: V.mascaras.telefone, valida: x => !x || V.celular(x) ? '' : 'Celular inválido.' } });
        const previa = () => { const k = V.pix(f.chave_pix.value), preco = V.valor(f.preco.value);
          if (!k.ok || !k.valor || isNaN(preco)) { $('#prev-pix', box).innerHTML = '<p class="sub">Preencha a chave PIX e o preço para ver o QR code.</p>'; return; }
          const cc = Pix.copiaECola({ chave: k.valor, nome: f.recebedor.value, cidade: f.cidade.value, valor: preco, txid: 'PRUMOTESTE' });
          $('#prev-pix', box).innerHTML = `<div class="pix-caixa"><div class="pix-qr">${Pix.qrSvg(cc, 170)}</div><div><div class="num" style="font:800 26px var(--fonte-tit)">${esc(moedaTxt(preco))}</div><p class="peq sub">Chave ${esc(k.tipo)} · ${esc(f.recebedor.value || '—')} · ${esc(f.cidade.value || '—')}</p></div></div>`; };
        f.addEventListener('input', previa); previa();
        f.onsubmit = async e => { e.preventDefault(); if (!vf.validar()) return;
          await ocupado(f.querySelector('.bt-pri'), async () => {
            const r = await Dados.adm.salvarConfig({ preco: V.valor(f.preco.value), meses: +f.meses.value, chave_pix: V.pix(f.chave_pix.value).valor, recebedor: f.recebedor.value.trim(), cidade: f.cidade.value.trim(), whatsapp: f.whatsapp.value ? V.dig(f.whatsapp.value) : null, aberto: f.aberto.checked });
            if (r && r.ok === false) return aviso(r.erro, 'erro');
            aviso('Configuração de venda salva!', 'ok'); });
        };
      }
    } catch (e) { box.innerHTML = `<div class="painel">${vazio('Não foi possível carregar.', esc(e.message || String(e)))}</div>`; }
  }

  return { painel, pagar, receber, contas, orcamentos, metas, relatorios, cadastros, importar, simuladores, perfil, formLancamento, novaDespesa, novaReceita, formTransferencia, admin };
})();
