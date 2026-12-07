/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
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
  // Mês de referência: setas para ir de um em um, ou toque no nome para escolher direto o mês e o ano
  const navMes = () => `<div class="mes-nav"><button class="bt bt-icone" data-mes="-1" aria-label="Mês anterior">${ic('esq')}</button><button type="button" class="mes-atual" data-escolher-mes aria-haspopup="dialog" title="Escolher mês e ano">${ic('cal', 16)}<span>${UI.nomeMes(E.mes)}</span></button><button class="bt bt-icone" data-mes="1" aria-label="Próximo mês">${ic('dir')}</button></div>`;
  const ligarMes = c => {
    $$('[data-mes]', c).forEach(b => b.addEventListener('click', () => { E.mes = UI.somaMes(E.mes + '-01', +b.dataset.mes).slice(0, 7); A.redesenhar(); }));
    $$('[data-escolher-mes]', c).forEach(b => b.addEventListener('click', () => escolherMes(b)));
  };
  function escolherMes(ancora) {
    const ant = $('.pop-mes'); if (ant) { ant.remove(); return; }
    let ano = +E.mes.slice(0, 4);
    const pop = document.createElement('div'); pop.className = 'pop-mes'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Escolher mês e ano');
    const r = ancora.getBoundingClientRect();
    pop.style.top = `${r.bottom + scrollY + 8}px`; pop.style.left = `${Math.max(8, Math.min(r.left + scrollX, innerWidth - 300))}px`;
    const hojeYm = UI.hoje().slice(0, 7);
    const desenhar = () => {
      pop.innerHTML = `<div class="pm-ano"><button type="button" data-ano="-1" aria-label="Ano anterior">${ic('esq', 18)}</button><b>${ano}</b><button type="button" data-ano="1" aria-label="Próximo ano">${ic('dir', 18)}</button></div>
        <div class="pm-meses">${UI.MES_CURTO.map((m, i) => { const ym = `${ano}-${String(i + 1).padStart(2, '0')}`; return `<button type="button" data-ym="${ym}" class="${ym === E.mes ? 'ativo' : ''} ${ym === hojeYm ? 'hoje' : ''}">${m}</button>`; }).join('')}</div>
        <button type="button" class="pm-hoje" data-ym="${hojeYm}">Ir para o mês atual</button>`;
      pop.querySelectorAll('[data-ano]').forEach(b => b.onclick = () => { ano += +b.dataset.ano; desenhar(); });
      pop.querySelectorAll('[data-ym]').forEach(b => b.onclick = () => { E.mes = b.dataset.ym; fechar(); A.redesenhar(); });
    };
    const fechar = () => { pop.remove(); removeEventListener('pointerdown', fora, true); removeEventListener('keydown', esc1, true); };
    const fora = e => { if (!pop.contains(e.target) && !ancora.contains(e.target)) fechar(); };
    const esc1 = e => { if (e.key === 'Escape') fechar(); };
    desenhar(); document.body.appendChild(pop);
    setTimeout(() => { addEventListener('pointerdown', fora, true); addEventListener('keydown', esc1, true); }, 0);
  }
  const vazio = (t, s = '') => `<div class="vazio"><b>${t}</b>${s}</div>`;
  const tratar = async (fn, ok) => { try { await fn(); ok && aviso(ok, 'ok'); A.redesenhar(); return true; } catch (e) { aviso(e.message || String(e), 'erro'); return false; } };
  // Lista de categorias: obrigatória nos lançamentos (sem categoria, os relatórios e orçamentos ficam incompletos)
  const opcoesCategorias = (tipo, atual, rotuloVazio = 'Selecione a categoria…') => [['', rotuloVazio], ...db.categorias.filter(c => c.tipo === tipo && (c.ativa || c.id === atual)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(c => [c.id, `${c.icone || ''} ${c.nome}`])];
  const ordenar = (lista, k = 'nome') => lista.slice().sort((a, b) => String(a[k] || '').localeCompare(String(b[k] || ''), 'pt-BR'));
  const NAT = { fixo: '📌 Fixo', variavel: '〰️ Variável' };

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
        <div class="painel vivo entra" style="--i:5"><h3>⚖️ Custos fixos × variáveis <a class="bt bt-link peq" href="#/relatorios?fixvar" data-aba-rel="fixvar">detalhar</a></h3>
          ${fx.total ? `<div class="fixvar" role="img" aria-label="Fixos ${UI.pct(fx.fixo / fx.total)}, variáveis ${UI.pct(fx.variavel / fx.total)}"><i style="width:${fx.fixo / fx.total * 100}%;background:var(--petroleo)"></i><i style="width:${fx.variavel / fx.total * 100}%;background:var(--ouro)"></i></div>
          <div class="grade g-2" style="margin:14px 0 8px;gap:10px"><div><div class="peq sub"><i class="ponto" style="background:var(--petroleo)"></i> Fixos</div><b class="num val-medio">${moeda(fx.fixo)}</b><div class="peq sub">${UI.pct(fx.fixo / fx.total)} das despesas${r.receitas ? ` · ${UI.pct(fx.fixo / r.receitas)} da renda` : ''}</div></div>
            <div><div class="peq sub"><i class="ponto" style="background:var(--ouro)"></i> Variáveis</div><b class="num val-medio">${moeda(fx.variavel)}</b><div class="peq sub">${UI.pct(fx.variavel / fx.total)} das despesas</div></div></div>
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
      <div class="grade g-3" style="margin-top:16px">
        ${rotinaMes(ym, r)}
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
    novasConquistas(); window.Extras?.passos(c);
  }

  const moedaAnim = v => `<span class="valor-sens" data-contar="${Number(v) || 0}">${esc(moedaTxt(0))}</span>`;

  // ---------- Rotina do mês: o "fechamento" que todo bom gestor faz, conferido sozinho ----------
  function rotinaMes(ym, r) {
    const h = UI.hoje(), mesAtual = ym === h.slice(0, 7);
    const atrasadas = A.pendencias().filter(p => p.data < h && p.tipo === 'despesa').length;
    const guardou = A.soma(db.aportes.filter(a => a.valor > 0 && a.data.slice(0, 7) === ym)) + A.soma(r.desp.filter(l => A.porId('categorias', l.categoria_id)?.grupo === 'futuro'));
    const semCat = r.rec.concat(r.desp).filter(l => !l.categoria_id).length;
    const estouro = db.orcamentos.filter(o => A.gastoCategoria(ym, o.categoria_id) > o.valor).length;
    const itens = [
      ['Lançar as receitas do mês', r.receitas > 0, '#/receber'],
      ['Lançar as despesas do mês', r.despesas > 0, '#/pagar'],
      ['Ficar sem contas atrasadas', !atrasadas, '#/pagar'],
      ['Definir limites (orçamentos)', db.orcamentos.length > 0 && !estouro, '#/orcamentos'],
      ['Guardar dinheiro numa meta', guardou > 0, '#/metas'],
      ['Tudo com categoria', !semCat && (r.rec.length + r.desp.length) > 0, '#/pagar'],
    ];
    const ok = itens.filter(x => x[1]).length;
    return `<div class="painel"><h3>✅ Rotina do mês <small>${ok} de ${itens.length}${mesAtual ? '' : ' · ' + UI.MES_CURTO[+ym.slice(5) - 1]}</small></h3>
      <div class="barra" style="margin:-4px 0 12px"><i style="width:${ok / itens.length * 100}%;background:var(--verde-graf)"></i></div>
      <div class="rotina">${itens.map(([t, feito, link]) => `<a href="${link}" class="${feito ? 'feito' : ''}"><span class="rt-ck">${feito ? ic('check', 13) : ''}</span>${t}</a>`).join('')}</div></div>`;
  }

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
      { e: '📌', t: 'Fixos sob controle', dica: 'Mantenha os fixos abaixo de 50% da renda no mês.', ok: (() => { const r = A.resumoMes(h.slice(0, 7)); return r.receitas > 0 && fixVar(h.slice(0, 7)).fixo / r.receitas < .5; })() },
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
    const dv = resumoDividas();
    if (dv.parcelas && dv.renda) { const p = dv.parcelas / dv.renda; if (p > .3) d.push(['perigo', `As parcelas de dívidas comprometem <b>${UI.pct(p)}</b> da sua renda. O limite saudável é 30%. Veja “Dívidas e patrimônio”.`]); }
    if (dv.caras.length) d.push(['alerta', `A dívida <b>${esc(dv.caras[0].nome)}</b> cobra ${pctTxt(dv.caras[0].taxa)} ao mês. Trocar por um crédito mais barato ou quitá-la primeiro economiza muito.`]);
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
    const outros = F.busca.trim() ? db.lancamentos.filter(l => l.tipo === tipo && l.data.slice(0, 7) !== ym && passa(l)).sort((a, b) => b.data.localeCompare(a.data)) : [];
    const faturas = desp && !F.categoria && !F.natureza && !F.busca && F.status !== 'pago' ? A.pendencias().filter(p => p.fatura && p.data.slice(0, 7) === ym && (!F.origem || p.cartao.id === F.origem)) : [];
    const total = A.soma(doMes), pagoV = A.soma(doMes.filter(l => l.pago && !l.cartao_id)), noCartao = A.soma(doMes.filter(l => l.cartao_id));
    const faltaV = A.soma(doMes.filter(l => !l.pago && !l.cartao_id)), atrasV = A.soma(atrasadas);
    const secao = (titulo, itens, extra = '', cls = '') => itens.length ? `<div class="painel secao-fluxo ${cls}" style="margin-bottom:14px"><h3>${titulo} <small>${itens.length} · ${moeda(A.soma(itens))}</small></h3><div class="lista">${extra}${itens.map(x => itemLanc(x)).join('')}</div></div>` : '';

    const cal = modoFluxo[chave] === 'cal';
    c.innerHTML = `<div class="barra-mov">
        <nav class="alternar alt-vis alt-mov" data-pos="${desp ? 0 : 1}" aria-label="Contas a pagar ou a receber">
          <a href="#/pagar" class="${desp ? 'ativo' : ''}" ${desp ? 'aria-current="page"' : ''}>${ic('pagar', 16)} Contas a pagar</a>
          <a href="#/receber" class="${desp ? '' : 'ativo'}" ${desp ? '' : 'aria-current="page"'}>${ic('receber', 16)} Contas a receber</a></nav>
        <div class="barra-dir">${navMes()}
          <div class="alternar alt-vis" data-pos="${cal ? 1 : 0}" role="group" aria-label="Forma de ver"><button data-m="lista" class="${cal ? '' : 'ativo'}" aria-pressed="${!cal}">${ic('lista', 16)} Lista</button><button data-m="cal" class="${cal ? 'ativo' : ''}" aria-pressed="${cal}">${ic('cal', 16)} Calendário</button></div></div></div>
      <div class="grade g-4" style="margin-bottom:14px">
        <div class="painel indicador topo-${T.cls}"><div class="rot">${desp ? 'Despesas' : 'Receitas'} do mês</div><div class="val num ${desp ? 'neg' : 'pos'}">${moeda(total)}</div><div class="det">${doMes.length} lançamento(s)</div></div>
        <div class="painel indicador"><div class="rot">✅ ${T.pago}</div><div class="val num">${moeda(pagoV)}</div>${desp && noCartao ? `<div class="det">+ ${moeda(noCartao)} no cartão</div>` : ''}</div>
        <div class="painel indicador"><div class="rot">⏳ ${T.falta}</div><div class="val num">${moeda(faltaV)}</div></div>
        <div class="painel indicador"><div class="rot">⚠️ Atrasadas</div><div class="val num ${atrasadas.length ? 'neg' : ''}">${atrasadas.length}</div><div class="det">${moeda(atrasV)}</div></div></div>
      <div class="barra-ferr filtros">
        <input class="entrada" type="search" id="f-busca" placeholder="Buscar descrição, categoria, valor…" value="${esc(F.busca)}" maxlength="60" aria-label="Buscar">
        <select class="entrada" id="f-status" aria-label="Situação">${[['', 'Todas'], ['pendente', 'Pendentes'], ['pago', T.pagos], ['atrasado', 'Atrasadas']].map(([v, t]) => `<option value="${v}" ${F.status === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <select class="entrada" id="f-cat" aria-label="Categoria"><option value="">Todas as categorias</option><option value="-" ${F.categoria === '-' ? 'selected' : ''}>Sem categoria</option>${ordenar(db.categorias.filter(k => k.tipo === tipo)).map(k => `<option value="${k.id}" ${F.categoria === k.id ? 'selected' : ''}>${esc(k.icone || '')} ${esc(k.nome)}</option>`).join('')}</select>
        <select class="entrada" id="f-origem" aria-label="Conta ou cartão"><option value="">${desp ? 'Todas as contas e cartões' : 'Todas as contas'}</option>${ordenar(db.contas).map(k => `<option value="${k.id}" ${F.origem === k.id ? 'selected' : ''}>${esc(k.nome)}</option>`).join('')}${desp ? db.cartoes.map(k => `<option value="${k.id}" ${F.origem === k.id ? 'selected' : ''}>💳 ${esc(k.nome)}</option>`).join('') : ''}</select>
        ${desp ? `<select class="entrada" id="f-nat" aria-label="Custo fixo ou variável">${[['', 'Fixos e variáveis'], ['fixo', 'Só custos fixos'], ['variavel', 'Só custos variáveis']].map(([v, t]) => `<option value="${v}" ${F.natureza === v ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}
      </div>
      <div id="fl"></div>`;
    const fl = $('#fl', c);
    if (modoFluxo[chave] === 'lista') {
      const fat = faturas.length ? faturas.map((p, i) => itemPendencia(p, i)).join('') : '';
      fl.innerHTML = (secao('⚠️ Atrasadas', atrasadas, '', 'alerta')
        + (aVencer.length || fat ? `<div class="painel secao-fluxo" style="margin-bottom:14px"><h3>📅 A vencer <small>${aVencer.length + faturas.length} · ${moeda(A.soma(aVencer) + A.soma(faturas))}</small></h3><div class="lista">${fat}${aVencer.map(x => itemLanc(x)).join('')}</div></div>` : '')
        + secao(desp ? '💳 Compras no cartão (entram na fatura)' : '', cartao)
        + secao(`✅ ${T.pagos}`, feitas)
        + (outros.length ? `<div class="painel secao-fluxo" style="margin-bottom:14px"><h3>🔎 Em outros meses <small>${outros.length} · ${moeda(A.soma(outros))}</small></h3><div class="lista">${outros.slice(0, 80).map(l => itemLanc(l, true)).join("")}</div>${outros.length > 80 ? `<p class="peq sub">Mostrando os 80 mais recentes. Refine a busca para ver outros.</p>` : ""}</div>` : ""))
        || `<div class="painel">${vazio(T.vazio, '<br>Toque no botão redondo <b>+</b> para lançar.')}</div>`;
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
        janela({ titulo: UI.diaExtenso(d) + ' · ' + UI.dataBR(d), corpo: `${x.length ? `<div class="lista">${x.map(x => itemLanc(x)).join('')}</div>` : vazio('Nada neste dia.')}
          <div class="acoes"><button class="bt bt-${T.cls}" id="nd">${ic(T.ico, 18)} ${T.novo} neste dia</button></div>`,
          aoAbrir: (cx, fechar) => { ligarItensLanc(cx); cx.querySelector('#nd').onclick = () => { fechar(); formLancamento(null, { tipo, data: d, pago: d <= h }); }; $$('[data-lanc],[data-alterna]', cx).forEach(b => b.addEventListener('click', () => setTimeout(fechar, 50))); } });
      }));
    }
    ligarMes(c); ligarItensLanc(fl);

    $$('[data-m]', c).forEach(b => b.addEventListener('click', () => { modoFluxo[chave] = b.dataset.m; A.redesenhar(); }));
    let t; $('#f-busca', c).addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { F.busca = e.target.value; A.redesenhar(); const i = $('#f-busca'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); });
    [['#f-origem', 'origem'], ['#f-cat', 'categoria'], ['#f-nat', 'natureza'], ['#f-status', 'status']].forEach(([s, k]) => { const el = $(s, c); if (el) el.addEventListener('change', e => { F[k] = e.target.value; A.redesenhar(); }); });
  }
  // Contas mensais sem fim: mantém sempre 12 meses lançados à frente (roda ao abrir o aplicativo)
  const MESES_FRENTE = 12;
  async function estenderRecorrencias() {
    const grupos = {};
    db.lancamentos.filter(l => l.recorrente && l.grupo).forEach(l => (grupos[l.grupo] ||= []).push(l));
    const limite = UI.somaMes(UI.hoje(), MESES_FRENTE - 1).slice(0, 7), novos = [];
    for (const lista of Object.values(grupos)) {
      lista.sort((a, b) => a.data.localeCompare(b.data));
      const primeiro = lista[0], ultimo = lista[lista.length - 1], dia = +primeiro.data.slice(8);
      const cartao = ultimo.cartao_id ? A.porId('cartoes', ultimo.cartao_id) : null;
      let k = 1, data = UI.somaMes(ultimo.data, 1, dia);
      while (data.slice(0, 7) <= limite && k <= MESES_FRENTE) {
        const { id, criado_em, atualizado_em, fitid, user_id, ...base } = ultimo;
        novos.push({ ...base, data, pago: false, data_pagamento: null, fatura: cartao ? A.calcFatura(cartao, data) : null });
        k++; data = UI.somaMes(ultimo.data, k, dia);
      }
    }
    if (novos.length) await Dados.inserir('lancamentos', novos);
  }

  const novaDespesa = (padrao = {}) => formLancamento(null, { tipo: 'despesa', ...padrao });
  const novaReceita = (padrao = {}) => formLancamento(null, { tipo: 'receita', ...padrao });

  function itemLanc(l, comData = false) {
    const cor = l.tipo === 'receita' ? 'pos' : l.tipo === 'despesa' ? 'neg' : '';
    const sinal = l.tipo === 'receita' ? '+' : l.tipo === 'despesa' ? '−' : '';
    const ico = l.tipo === 'transferencia' ? '⇄' : l.tipo === 'fatura' ? '💳' : A.iconeCat(l.categoria_id);
    const fundo = l.tipo === 'transferencia' ? 'var(--azul-cla)' : l.tipo === 'fatura' ? 'var(--petroleo-cla)' : A.corCat(l.categoria_id) + '22';
    const atras = !l.pago && !l.cartao_id && l.data < UI.hoje();
    const podeMarcar = !l.cartao_id && l.tipo !== 'fatura';
    return `<div class="item clicavel" data-lanc="${l.id}">
      ${podeMarcar ? `<button class="marcar ${l.pago ? 'feito' : ''}" data-alterna="${l.id}" title="${l.pago ? 'Marcar como pendente' : 'Marcar como pago'}" aria-label="${l.pago ? 'Pago. Marcar como pendente' : 'Pendente. Marcar como pago'}">${ic('check', 14)}</button>` : '<span style="width:26px"></span>'}
      <span class="ic" style="background:${esc(fundo)}">${esc(ico)}</span>
      <span class="meio"><b>${esc(l.descricao)}</b><small>${comData ? UI.dataBR(l.data) + ' · ' : ''}${l.tipo === 'transferencia' ? 'Transferência' : l.tipo === 'fatura' ? 'Pagamento de fatura' : esc(A.nomeCat(l.categoria_id))} · ${esc(A.origem(l))}${l.cartao_id && l.tipo === 'despesa' ? ' · fatura ' + UI.mesAno(l.fatura) : ''}${l.recorrente ? ' · 🔁 todo mês' : ''}${l.divisao ? ' · ✂️ dividida' : ''}${(l.tags || []).length ? ' · #' + l.tags.map(esc).join(' #') : ''}</small></span>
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
    const contasOp = ordenar(db.contas.filter(k => k.ativa || k.id === l.conta_id));
    const opF = [...contasOp.map(k => ['c:' + k.id, '🏦 ' + k.nome]), ...(desp ? ordenar(db.cartoes.filter(k => k.ativo || k.id === l.cartao_id)).map(k => ['k:' + k.id, '💳 ' + k.nome]) : [])];
    const serie = l.grupo ? db.lancamentos.filter(x => x.grupo === l.grupo) : [];
    const tagsUsadas = [...new Set(db.lancamentos.flatMap(x => x.tags || []))];
    const corpo = `<form id="f-lanc" novalidate>
      <div class="lanc-cab ${desp ? 'despesa' : 'receita'}"><span class="ico">${ic(desp ? 'pagar' : 'receber', 22)}</span><div><b>${desp ? 'Saída de dinheiro' : 'Entrada de dinheiro'}</b><small>${desp ? 'Conta, compra, boleto ou pagamento' : 'Salário, venda, PIX recebido ou rendimento'}</small></div></div>
      <div class="grade-2">${campo({ nome: 'valor', rotulo: 'Valor (R$)', obrig: true, valor: UI.valorEdit(l.valor), attrs: 'inputmode="numeric" placeholder="0,00" autocomplete="off"' })}
      ${campo({ nome: 'data', rotulo: desp ? 'Data / vencimento' : 'Data / previsão', tipo: 'date', obrig: true, valor: l.data })}</div>
      ${campo({ nome: 'descricao', rotulo: 'Descrição', obrig: true, max: 120, valor: novo ? (l.descricao || '') : l.descricao, attrs: `list="l-desc" autocomplete="off" placeholder="${desp ? 'Ex.: Supermercado' : 'Ex.: Salário'}"` })}${UI.sugestoes('l-desc', [...descricoes.reverse(), ...SUG])}
      <div class="grade-2">${campo({ nome: 'forma', rotulo: desp ? 'Pago com' : 'Entra na conta', tipo: 'select', obrig: true, valor: opF.some(o => o[0] === formaAtual) ? formaAtual : opF[0]?.[0], opcoes: opF.length ? opF : [['', 'Cadastre uma conta primeiro']] })}
        <div>${campo({ nome: 'categoria_id', rotulo: 'Categoria', tipo: 'select', obrig: true, valor: l.categoria_id ?? '', opcoes: opcoesCategorias(tipo, l.categoria_id) })}<div class="nat-info" id="nat-info"></div>
          ${novo ? `<button type="button" class="bt bt-link bt-dividir" id="b-dividir">✂️ Dividir em várias categorias</button>` : ''}</div></div>
      <div id="divisao"></div>
      ${!novo && l.divisao ? (() => { const ps = db.lancamentos.filter(x => x.divisao === l.divisao); return `<div class="info-serie">✂️ <span>Parte de uma compra dividida em <b>${ps.length} categorias</b> (total ${moeda(A.soma(ps))}).</span></div>`; })() : ''}
      <label class="check" id="cx-pago"><input type="checkbox" name="pago" ${l.pago ? 'checked' : ''}> <span>${desp ? 'Já paguei' : 'Já recebi'}</span></label>
      ${novo ? `<div class="grade-2">${campo({ nome: 'repetir', rotulo: 'Repetição', tipo: 'select', obrig: true, valor: 'nao', opcoes: [['nao', 'Acontece uma vez só'], ['mensal', 'Todo mês (sem data para acabar)'], ['parcelado', 'Parcelado (divide o valor)']] })}
        <div id="cx-vezes" class="oculto">${campo({ nome: 'vezes', rotulo: 'Número de parcelas', tipo: 'number', obrig: true, valor: 2, attrs: 'min="2" max="420" inputmode="numeric"' })}</div></div>
        <p class="peq sub oculto" id="info-mensal">🔁 O Prumo lança este valor todo mês, sempre com 12 meses à frente, até você encerrar a repetição.</p>`
        : l.recorrente ? `<div class="info-serie">🔁 <span>Repete <b>todo mês</b>, sem data para acabar.</span><button type="button" class="bt bt-link" id="b-encerrar">Encerrar repetição</button></div>`
        : l.parcelas ? `<div class="info-serie">🧾 <span>Parcela <b>${l.parcela} de ${l.parcelas}</b>.</span></div>` : ''}
      <details ${l.favorecido_id || (l.tags || []).length || l.obs ? 'open' : ''}><summary class="peq" style="cursor:pointer;margin-bottom:10px;color:var(--petroleo);font-weight:600">Mais detalhes (${desp ? 'favorecido' : 'pagador'}, etiquetas, observação)</summary>
        ${campo({ nome: 'favorecido_id', rotulo: desp ? 'Para quem pagou' : 'Quem pagou', tipo: 'select', valor: l.favorecido_id || '', opcoes: [['', 'Nenhum'], ...ordenar(db.favorecidos).map(f => [f.id, f.nome])] })}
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
        el.innerHTML = k ? `<span>${k.natureza === 'fixo' ? '📌 Custo <b>fixo</b>' : '〰️ Custo <b>variável</b>'} (definido na categoria)</span>` : '';
      };
      const atualizaPago = () => {
        const cartao = f.forma?.value.startsWith('k:');
        $('#cx-pago', f).classList.toggle('oculto', !!cartao);
        if (f.repetir) { const o = f.repetir.querySelector('[value=parcelado]'); o.textContent = cartao ? 'Parcelado no cartão' : 'Parcelado (divide o valor)'; }
      };
      f.forma.addEventListener('change', atualizaPago); f.categoria_id.addEventListener('change', natInfo);
      atualizaPago(); natInfo();
      const vezesVis = () => { const p = f.repetir?.value === 'parcelado'; $('#cx-vezes', f)?.classList.toggle('oculto', !p); f.vezes && (f.vezes.disabled = !p); $('#info-mensal', f)?.classList.toggle('oculto', f.repetir?.value !== 'mensal'); };
      if (f.repetir) { f.repetir.addEventListener('change', vezesVis); vezesVis(); }
      // ---- dividir o mesmo valor entre várias categorias (ex.: compra do mercado com comida e limpeza) ----
      let partes = null;
      const caixaDiv = $('#divisao', f), btDiv = $('#b-dividir', f), campoCat = f.querySelector('[data-campo="categoria_id"]');
      const somaPartes = () => r2(partes.reduce((s, p) => s + (V.valor(p.valor) || 0), 0));
      const faltaDiv = () => { const tot = V.valor(f.valor.value) || 0, fx = r2(tot - somaPartes()), el = $('#p-falta', caixaDiv); if (!el) return;
        el.innerHTML = !tot ? 'Informe primeiro o valor total lá em cima.' : Math.abs(fx) < .005 ? '✅ Valor todo distribuído.' : fx > 0 ? `Falta distribuir <b class="num">${moeda(fx)}</b>` : `Passou <b class="num neg">${moeda(-fx)}</b> do total`; };
      const desenharPartes = () => {
        const ativo = !!partes;
        f.categoria_id.required = !ativo; campoCat?.classList.toggle('oculto', ativo); $('#nat-info', f).classList.toggle('oculto', ativo);
        if (f.repetir) { if (ativo) f.repetir.value = 'nao'; f.repetir.disabled = ativo; vezesVis(); }
        if (btDiv) btDiv.textContent = ativo ? '✕ Cancelar a divisão' : '✂️ Dividir em várias categorias';
        if (!ativo) { caixaDiv.innerHTML = ''; return; }
        const ops = opcoesCategorias(tipo, null, 'Categoria…');
        caixaDiv.innerHTML = `<div class="partes"><div class="partes-cab">Divida o valor total entre as categorias</div>
          ${partes.map((p, i) => `<div class="parte"><select class="entrada" data-pc="${i}" aria-label="Categoria da parte ${i + 1}">${ops.map(([v, t]) => `<option value="${esc(v)}" ${v === p.cat ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
            <input class="entrada num" data-pv="${i}" value="${esc(p.valor)}" inputmode="numeric" placeholder="0,00" aria-label="Valor da parte ${i + 1}">${partes.length > 2 ? `<button type="button" class="bt bt-icone" data-px="${i}" aria-label="Tirar esta parte">${ic('fechar', 16)}</button>` : ''}</div>`).join('')}
          <div class="partes-pe"><button type="button" class="bt bt-link" id="p-mais">${ic('mais', 15)} Adicionar categoria</button><span class="peq" id="p-falta"></span></div></div>`;
        $$('[data-pc]', caixaDiv).forEach(s => s.onchange = () => { partes[+s.dataset.pc].cat = s.value; });
        $$('[data-pv]', caixaDiv).forEach(x => x.oninput = () => { x.value = V.mascaras.dinheiro(x.value); partes[+x.dataset.pv].valor = x.value; faltaDiv(); });
        $$('[data-px]', caixaDiv).forEach(b => b.onclick = () => { partes.splice(+b.dataset.px, 1); desenharPartes(); });
        $('#p-mais', caixaDiv).onclick = () => { partes.push({ cat: '', valor: '' }); desenharPartes(); };
        faltaDiv();
      };
      if (btDiv) btDiv.onclick = () => { partes = partes ? null : [{ cat: f.categoria_id.value, valor: '' }, { cat: '', valor: '' }]; desenharPartes(); };
      f.valor.addEventListener('input', () => partes && faltaDiv());
      const enc = $('#b-encerrar', f);
      if (enc) enc.onclick = async () => {
        const futuras = serie.filter(x => x.data >= l.data && !x.pago);
        if (!await confirmar('Encerrar repetição', `A conta <b>${esc(l.descricao)}</b> deixa de se repetir. ${futuras.length ? `Os <b>${futuras.length} lançamento(s) ainda não ${desp ? 'pagos' : 'recebidos'}</b> a partir de ${UI.dataBR(l.data)} serão apagados.` : ''} O que já foi ${desp ? 'pago' : 'recebido'} continua no histórico.`, { ok: 'Encerrar', perigo: true })) return;
        const resto = serie.filter(x => !futuras.includes(x)).map(x => x.id);
        if (await tratar(async () => { if (futuras.length) await Dados.excluir('lancamentos', futuras.map(x => x.id)); if (resto.length) await Dados.atualizar('lancamentos', resto, { recorrente: false }); }, 'Repetição encerrada.')) fechar();
      };
      // sugere a categoria pela descrição já usada antes
      f.descricao.addEventListener('change', () => {
        const ant = [...db.lancamentos].reverse().find(x => x.descricao.replace(/ \(\d+\/\d+\)$/, '').toLowerCase() === f.descricao.value.trim().toLowerCase() && x.tipo === tipo);
        if (ant && !f.categoria_id.value) { f.categoria_id.value = ant.categoria_id || ''; natInfo(); }
      });
      const v = ligarForm(f, {
        valor: valorRegra(), data: dataRegra,
        descricao: { valida: x => x.trim().length ? '' : 'Informe a descrição.' },
        vezes: { mascara: x => V.mascaras.inteiro(x, 3), valida: x => (f.repetir?.value !== 'parcelado' || (+x >= 2 && +x <= 420 && Number.isInteger(+x))) ? '' : 'De 2 a 420 parcelas.' },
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
          if (novo && partes) {   // compra dividida: uma parte por categoria, todas ligadas
            if (partes.some(p => !p.cat || !(V.valor(p.valor) > 0))) { aviso('Escolha a categoria e o valor de cada parte (ou tire a parte vazia).', 'erro'); return; }
            if (Math.abs(somaPartes() - base.valor) >= .005) { aviso(`A soma das partes (${moedaTxt(somaPartes())}) precisa ser igual ao valor total (${moedaTxt(base.valor)}).`, 'erro'); return; }
            const divisao = Dados.uuid();
            if (await tratar(() => Dados.inserir('lancamentos', partes.map(p => ({ ...base, categoria_id: p.cat, valor: r2(V.valor(p.valor)), divisao }))), `${desp ? 'Despesa' : 'Receita'} salva, dividida em ${partes.length} categorias.`)) fechar();
            return;
          }
          if (novo) {
            const mensal = d.repetir === 'mensal';
            const n = d.repetir === 'parcelado' ? +d.vezes : mensal ? MESES_FRENTE : 1, grupo = n > 1 ? Dados.uuid() : null;
            const itens = [];
            const parcelaV = d.repetir === 'parcelado' ? Math.floor(base.valor / n * 100) / 100 : base.valor;
            for (let k = 0; k < n; k++) {
              const data = UI.somaMes(d.data, k, +d.data.slice(8));
              const it = { ...base, data, grupo, ...(mensal ? { recorrente: true } : {}) };
              if (d.repetir === 'parcelado') { it.valor = k === n - 1 ? r2(base.valor - parcelaV * (n - 1)) : parcelaV; it.parcela = k + 1; it.parcelas = n; it.descricao = `${base.descricao} (${k + 1}/${n})`; }
              if (cartao) it.fatura = A.calcFatura(cartao, data);
              if (k > 0 && !cartao) { it.pago = data <= UI.hoje() ? base.pago : false; it.data_pagamento = it.pago ? data : null; }
              itens.push(it);
            }
            if (itens.some(i => i.valor <= 0)) { aviso('Valor pequeno demais para tantas parcelas.', 'erro'); return; }
            if (await tratar(() => Dados.inserir('lancamentos', itens), mensal ? `${desp ? 'Despesa' : 'Receita'} mensal salva: se repete todo mês.` : n > 1 ? `${n} parcelas criadas.` : (desp ? 'Despesa salva.' : 'Receita salva.'))) fechar();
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
        $('#b-dup', f).onclick = () => { fechar(); const { id, grupo, parcela, parcelas, criado_em, fitid, divisao, ...resto } = l; formLancamento(null, { ...resto, descricao: l.descricao.replace(/ \(\d+\/\d+\)$/, ''), data: UI.hoje() }); };
        $('#b-exc', f).onclick = async () => {
          let ids = [l.id];
          if (l.divisao && db.lancamentos.filter(x => x.divisao === l.divisao).length > 1) {
            const todas = db.lancamentos.filter(x => x.divisao === l.divisao);
            const r = await escolher('Excluir', 'Este lançamento é uma parte de uma compra dividida em categorias. O que deseja excluir?', [{ rotulo: 'Só esta parte', valor: 'um' }, { rotulo: `A compra inteira (${todas.length} partes · ${moedaTxt(A.soma(todas))})`, valor: 'todos' }]);
            if (!r) return;
            if (r === 'todos') ids = todas.map(x => x.id);
          } else if (l.grupo) {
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
      <div class="grade-2">${campo({ nome: 'de', rotulo: 'Sai da conta', tipo: 'select', obrig: true, valor: l.conta_id || '', opcoes: [['', 'Selecione a conta…'], ...ordenar(contas).map(k => [k.id, `${k.nome} (${moedaTxt(A.saldoConta(k, UI.hoje()))})`])] })}${campo({ nome: 'para', rotulo: 'Vai para a conta', tipo: 'select', obrig: true, valor: l.conta_destino_id || '', opcoes: [['', 'Selecione a conta…'], ...ordenar(contas).map(k => [k.id, k.nome])] })}</div>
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
    const totalHoje = A.saldoTotal(h), totalFim = r2(ativas.reduce((s, k) => s + A.saldoConta(k, fim, true), 0));
    c.innerHTML = `<div class="painel painel-contas"><h3><span class="h3-tit">Contas</span><span class="h3-acoes"><button class="bt-transf" id="n-transf" ${ativas.length < 2 ? 'disabled title="Cadastre pelo menos duas contas para transferir"' : ''}>${ic('transf', 16)} Transferir</button><button class="bt-cab bt-cab-pri" id="n-conta">${ic('mais', 15)} Nova conta</button></span></h3>
        ${ordenar(ativas).map(k => `<div class="item clicavel" data-conta="${k.id}"><span class="ic" style="background:${esc(k.cor)};color:#fff">${ic(k.tipo === 'carteira' ? 'carteira' : 'contas', 18)}</span><span class="meio"><b>${esc(k.nome)}</b><small>${TIPOS_CONTA[k.tipo]}${k.banco ? ' · ' + esc(k.banco) : ''}</small></span>
          <span class="dir"><b class="num ${A.saldoConta(k, h) < 0 ? 'neg' : ''}">${moeda(A.saldoConta(k, h))}</b><small class="sub"><span class="so-pc">previsto </span>fim do mês ${moeda(A.saldoConta(k, fim, true))}</small></span>
          <button class="bt-conferir" data-conferir="${k.id}" title="Conferir o saldo com o extrato do banco" aria-label="Conferir saldo com o banco">${ic('check', 14)}<span>Conferir</span></button></div>`).join('') || vazio('Nenhuma conta ativa.')}
        <div class="total-contas"><span class="tc-rot">${ic('carteira', 18)} Total em contas hoje</span><span class="tc-val"><b class="num ${totalHoje < 0 ? 'neg' : ''}">${moeda(totalHoje)}</b><small class="sub">previsto no fim do mês ${moeda(totalFim)}</small></span></div>
        ${arquivadas.length ? `<details style="margin-top:10px"><summary class="peq sub" style="cursor:pointer">Contas arquivadas (${arquivadas.length})</summary>${arquivadas.map(k => `<div class="item clicavel" data-conta="${k.id}"><span class="ic" style="background:var(--borda)">${ic('contas', 18)}</span><span class="meio"><b>${esc(k.nome)}</b></span><span class="dir num">${moeda(A.saldoConta(k, h))}</span></div>`).join('')}</details>` : ''}</div>
      <div class="painel painel-cartoes" style="margin-top:16px"><h3><span class="h3-tit">Cartões de crédito</span><button class="bt-cab bt-cab-pri" id="n-cartao">${ic('mais', 15)} Novo cartão</button></h3>
      <div class="grade g-3">${db.cartoes.map(k => { const f = A.faturaAtual(k), usado = A.limiteUsado(k);
        return `<div class="cartao-cc" data-cartao="${k.id}" style="background:linear-gradient(135deg, ${esc(k.cor)}, #111a20);${k.ativo ? '' : 'opacity:.5'}" tabindex="0" role="button" aria-label="Ver faturas do ${esc(k.nome)}">
          <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">${esc(k.nome)}</b><span class="peq" style="opacity:.8;text-transform:uppercase">${esc(k.bandeira || '')}</span></div>
          <div><div class="peq" style="opacity:.8">Fatura atual · vence ${UI.dataBR(f.vencimento)}</div><div class="num" style="font-size:21px;font-weight:800">${moeda(f.total)}</div></div>
          <div><div class="barra"><i style="width:${Math.min(100, usado / (k.limite || 1) * 100)}%"></i></div><div class="peq" style="display:flex;justify-content:space-between;margin-top:5px;opacity:.85"><span>Disponível ${moeda(k.limite - usado)}</span><span>Fecha dia ${k.dia_fechamento}</span></div></div></div>`; }).join('') || `<div style="grid-column:1/-1">${vazio('Nenhum cartão cadastrado.', '<br>Cadastre para acompanhar faturas e limite.')}</div>`}</div></div>`;
    $('#n-conta', c).onclick = () => formConta();
    $('#n-cartao', c).onclick = () => formCartao();
    $('#n-transf', c).onclick = () => formTransferencia(null, { conta_id: ativas[0]?.id, conta_destino_id: ativas[1]?.id });
    $$('[data-conta]', c).forEach(e => e.addEventListener('click', () => formConta(A.porId('contas', e.dataset.conta))));
    $$('[data-conferir]', c).forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); ajustarSaldo(A.porId('contas', b.dataset.conferir)); }));
    $$('[data-cartao]', c).forEach(e => { const abrir = () => verFaturas(A.porId('cartoes', e.dataset.cartao)); e.addEventListener('click', abrir); e.addEventListener('keydown', ev => ev.key === 'Enter' && abrir()); });
  }

  function formConta(k = null) {
    const novo = !k; k = k || { tipo: 'corrente', saldo_inicial: 0, cor: '#0E4A5A', ativa: true };
    janela({ titulo: novo ? 'Nova conta' : 'Editar conta', corpo: `<form novalidate>
      ${campo({ nome: 'nome', rotulo: 'Nome da conta', obrig: true, max: 60, valor: k.nome, attrs: 'list="lista-nomes-conta" autocomplete="off" placeholder="Ex.: Nubank, Itaú, Carteira"' })}${UI.sugestoes('lista-nomes-conta', ['Carteira', 'Conta corrente', 'Poupança', 'Conta salário', ...Listas.bancos().slice(0, 40)])}
      <div class="grade-2">${campo({ nome: 'tipo', rotulo: 'Tipo', tipo: 'select', obrig: true, valor: k.tipo, opcoes: Object.entries(TIPOS_CONTA) })}
      ${campo({ nome: 'banco', rotulo: 'Banco / instituição', obrig: k.tipo !== 'carteira', max: 60, valor: k.banco, attrs: 'list="lista-bancos" autocomplete="off" placeholder="Comece a digitar o nome do banco"' })}</div>${UI.sugestoes('lista-bancos', Listas.bancos())}
      ${campo({ nome: 'saldo_inicial', rotulo: 'Saldo inicial (R$)', obrig: true, sinal: true, valor: UI.valorEdit(k.saldo_inicial ?? 0), ajuda: 'Quanto havia na conta antes do primeiro lançamento. Para saldo negativo, comece com o sinal “-”.' })}
      ${seletorCor(k.cor)}
      ${novo ? '' : `<label class="check"><input type="checkbox" name="ativa" ${k.ativa ? 'checked' : ''}> <span>Conta ativa (desmarque para arquivar sem perder o histórico)</span></label>`}
      <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="aj" style="margin-right:auto">Ajustar saldo</button><button type="button" class="bt bt-sec" id="ex" style="color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">Salvar</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'); ligarCores(f);
        // carteira (dinheiro vivo) não tem banco; os outros tipos precisam dizer qual é
        const bancoObrig = () => { const ob = f.tipo.value !== 'carteira', cx2 = f.querySelector('[data-campo="banco"]'); f.banco.required = ob;
          cx2.querySelector('span').innerHTML = 'Banco / instituição' + (ob ? ' <b class="obrig" aria-hidden="true">*</b>' : ' <small class="sub">(opcional)</small>'); };
        f.tipo.addEventListener('change', bancoObrig); bancoObrig();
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
    const pend = db.lancamentos.filter(l => !l.pago && !l.cartao_id && (l.conta_id === k.id || l.conta_destino_id === k.id) && l.data <= UI.hoje());
    janela({ titulo: 'Conferir saldo — ' + k.nome, corpo: `<form novalidate><div class="conf-saldo"><small>Saldo no Prumo hoje</small><b class="num">${moeda(atual)}</b></div>
      <p class="peq sub">Abra o aplicativo do banco e digite abaixo o saldo que aparece lá. Se for diferente, o Prumo mostra a diferença e lança um ajuste para os dois ficarem iguais.</p>
      ${pend.length ? `<div class="nota-info" style="margin-bottom:12px">${ic('alerta', 18)}<p>Antes, confira: há <b>${pend.length} lançamento(s) até hoje ainda marcado(s) como não pago(s)</b> nesta conta (${moeda(A.soma(pend))}). Se já foram pagos no banco, marque-os primeiro.</p></div>` : ''}
      ${campo({ nome: 'real', rotulo: 'Saldo no banco hoje (R$)', obrig: true, sinal: true, ajuda: 'Para saldo negativo, comece com o sinal “-”.' })}<p class="peq" id="conf-dif"></p><div class="acoes"><button class="bt bt-pri">Conferir e ajustar</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'); const v = ligarForm(f, { real: { valida: x => isNaN(V.valor(x)) ? 'Valor inválido.' : '' } });
        f.real.addEventListener('input', () => { const n = V.valor(f.real.value), el = $('#conf-dif', f); if (isNaN(n) || !f.real.value) { el.textContent = ''; return; }
          const d = r2(n - atual); el.innerHTML = !d ? '✅ Os saldos batem.' : `Diferença: <b class="num ${d > 0 ? 'pos' : 'neg'}">${d > 0 ? '+' : '−'} ${moeda(Math.abs(d))}</b> — vira um lançamento de “Ajuste de saldo”.`; });
        f.addEventListener('submit', async e => {
          e.preventDefault(); if (!v.validar()) return;
          const dif = r2(V.valor(f.real.value) - atual); if (!dif) { aviso('Tudo certo: o saldo do Prumo bate com o do banco. ✅', 'ok'); fechar(); return; }
          if (await tratar(() => Dados.inserir('lancamentos', { tipo: dif > 0 ? 'receita' : 'despesa', descricao: 'Ajuste de saldo', valor: Math.abs(dif), data: UI.hoje(), conta_id: k.id, pago: true, data_pagamento: UI.hoje() }), 'Saldo ajustado.')) fechar();
        });
      } });
  }

  function formCartao(k = null) {
    const novo = !k; k = k || { dia_fechamento: 1, dia_vencimento: 10, limite: 0, cor: '#5B3C88', ativo: true, bandeira: 'mastercard' };
    janela({ titulo: novo ? 'Novo cartão de crédito' : 'Editar cartão', corpo: `<form novalidate>
      ${campo({ nome: 'nome', rotulo: 'Nome do cartão', obrig: true, max: 60, valor: k.nome, attrs: 'list="lista-cartoes" autocomplete="off" placeholder="Ex.: Nubank, Inter Gold"' })}${UI.sugestoes('lista-cartoes', Listas.nomesCartao())}
      <div class="grade-2">${campo({ nome: 'bandeira', rotulo: 'Bandeira', tipo: 'select', obrig: true, valor: k.bandeira, opcoes: [['visa', 'Visa'], ['mastercard', 'Mastercard'], ['elo', 'Elo'], ['amex', 'American Express'], ['hipercard', 'Hipercard'], ['outra', 'Outra']] })}
      ${campo({ nome: 'limite', rotulo: 'Limite (R$)', obrig: true, valor: UI.valorEdit(k.limite) })}</div>
      <div class="grade-2">${campo({ nome: 'dia_fechamento', rotulo: 'Dia do fechamento', obrig: true, valor: k.dia_fechamento, attrs: 'inputmode="numeric" maxlength="2" placeholder="1 a 31"' })}
      ${campo({ nome: 'dia_vencimento', rotulo: 'Dia do vencimento', obrig: true, valor: k.dia_vencimento, attrs: 'inputmode="numeric" maxlength="2" placeholder="1 a 31"' })}</div>
      ${campo({ nome: 'conta_id', rotulo: 'Conta que paga a fatura', tipo: 'select', obrig: true, valor: k.conta_id || (db.contas.find(x => x.ativa && x.tipo === 'corrente')?.id || ''), opcoes: [['', 'Selecione a conta…'], ...ordenar(db.contas.filter(x => x.ativa || x.id === k.conta_id)).map(x => [x.id, x.nome])] })}
      ${seletorCor(k.cor)}
      ${novo ? '' : `<label class="check"><input type="checkbox" name="ativo" ${k.ativo ? 'checked' : ''}> <span>Cartão ativo</span></label>`}
      <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="ex" style="margin-right:auto;color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">Salvar</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'); ligarCores(f);
        const dia = { mascara: V.mascaras.dia, valida: x => Number.isInteger(+x) && +x >= 1 && +x <= 31 ? '' : 'Dia entre 1 e 31.' };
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
          <div class="lista">${f.itens.map(x => itemLanc(x)).join('')}</div>
          ${(() => { const prox = lista.map((x, i) => ({ ...x, i })).filter(x => x.vencimento > f.vencimento).slice(0, 8);
            return prox.length ? `<div class="prox-fat"><small>Próximas faturas (compras parceladas já lançadas)</small><div class="pf-lista">${prox.map(x => `<button type="button" class="pf-item" data-ir="${x.i}"><span>${UI.MES_CURTO[+x.vencimento.slice(5, 7) - 1]}/${x.vencimento.slice(2, 4)}</span><b class="num">${moeda(x.total)}</b></button>`).join('')}</div></div>` : ''; })()}
          <div class="acoes"><button class="bt bt-sec" id="ed">${ic('editar', 18)} Editar cartão</button><button class="bt bt-sec" id="nc">${ic('mais', 18)} Nova compra</button>${aberto ? `<button class="bt bt-pri" id="pg">Pagar fatura</button>` : ''}</div>`;
        cx.querySelector('#fa').onclick = () => { idx--; desenhar(); }; cx.querySelector('#fp').onclick = () => { idx++; desenhar(); };
        $$('[data-ir]', cx).forEach(b => b.onclick = () => { idx = +b.dataset.ir; desenhar(); });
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
      ${campo({ nome: 'conta', rotulo: 'Pagar com a conta', tipo: 'select', obrig: true, valor: k.conta_id || '', opcoes: [['', 'Selecione a conta…'], ...db.contas.filter(x => x.ativa).map(x => [x.id, `${x.nome} (saldo ${moedaTxt(A.saldoConta(x, UI.hoje()))})`])] })}
      <div class="grade-2">${campo({ nome: 'data', rotulo: 'Data do pagamento', tipo: 'date', obrig: true, valor: UI.hoje() })}${campo({ nome: 'valor', rotulo: 'Valor pago (R$)', obrig: true, valor: UI.valorEdit(total), attrs: 'inputmode="numeric"', ajuda: 'Pagou só uma parte? Digite o valor pago.' })}</div>
      <p class="peq sub" id="pf-info">O pagamento sai da conta escolhida e as compras ficam marcadas como pagas.</p>
      <div class="acoes"><button class="bt bt-pri">Confirmar pagamento</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const fm = cx.querySelector('form'); const v = ligarForm(fm, { data: dataRegra, valor: { ...valorRegra(), valida: x => { const n = V.valor(x); return isNaN(n) || n <= 0 ? 'Valor inválido.' : n > total + .005 ? `O valor não pode passar de ${moedaTxt(total)}.` : ''; } } });
        const info = () => { const n = V.valor(fm.valor.value) || 0, resto = r2(total - n);
          $('#pf-info', fm).innerHTML = resto > .004 ? `💡 Pagamento parcial: os <b>${moeda(resto)}</b> que faltam vão para a <b>próxima fatura</b> como “Saldo restante”. Atenção: o banco costuma cobrar juros sobre esse valor — quando a fatura chegar, ajuste com o valor cobrado.` : 'O pagamento sai da conta escolhida e as compras ficam marcadas como pagas.'; };
        fm.valor.addEventListener('input', info);
        fm.addEventListener('submit', async e => {
          e.preventDefault(); if (!v.validar()) return;
          const pago = r2(V.valor(fm.valor.value)), resto = r2(total - pago);
          const ok = await tratar(async () => {
            await Dados.inserir('lancamentos', { tipo: 'fatura', descricao: 'Pagamento da fatura ' + k.nome + (resto > .004 ? ' (parcial)' : ''), valor: pago, data: fm.data.value, pago: true, data_pagamento: fm.data.value, conta_id: fm.conta.value, cartao_id: k.id, fatura: venc });
            await Dados.atualizar('lancamentos', aberto.map(i => i.id), { pago: true, data_pagamento: fm.data.value });
            if (resto > .004) {   // o que faltou entra como compra na próxima fatura
              let data = venc, fat = A.calcFatura(k, data); if (fat <= venc) { data = UI.somaMes(venc, 1); fat = A.calcFatura(k, data); }
              const cat = db.categorias.find(x => x.tipo === 'despesa' && /dívida|juros/i.test(x.nome));
              await Dados.inserir('lancamentos', { tipo: 'despesa', descricao: `Saldo restante da fatura ${UI.mesAno(venc)}`, valor: resto, data, pago: false, data_pagamento: null, conta_id: null, cartao_id: k.id, fatura: fat, categoria_id: cat?.id || null, tags: ['saldo-fatura'], obs: 'Valor que ficou da fatura anterior (não é compra nova: não entra nos gastos do mês).' });
            }
          }, resto > .004 ? 'Pagamento parcial registrado. O restante foi para a próxima fatura.' : 'Fatura paga!');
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
            <td class="r"><button class="bt-orc ${o ? 'tem' : ''}" data-orc="${k.id}" title="${o ? 'Editar o limite' : 'Definir um limite'} de ${esc(k.nome)}">${o ? ic('editar', 14) + ' Editar' : ic('mais', 14) + ' Definir'}</button></td></tr>`; }).join('')}</tbody></table></div></div>`;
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
  // Rendimento de investimento: entra na meta sem sair de nenhuma conta (pode ser negativo, se o investimento caiu)
  const rendeuMeta = m => A.soma(db.aportes.filter(a => a.meta_id === m.id && a.rendimento));
  function formRendimento(m) {
    const atual = acumuladoMeta(m);
    janela({ titulo: 'Rendimento — ' + m.nome, corpo: `<form novalidate><div class="conf-saldo"><small>Guardado nesta meta hoje (no Prumo)</small><b class="num">${moeda(atual)}</b></div>
      <div class="alternar alt-vis" data-pos="0" role="group" aria-label="Como informar" style="margin:4px 0 14px"><button type="button" data-modo="saldo" class="ativo">Informar o saldo de hoje</button><button type="button" data-modo="valor">Informar quanto rendeu</button></div>
      <div id="rd-saldo">${campo({ nome: 'saldo', rotulo: 'Quanto vale o investimento hoje (R$)', valor: '', sinal: true, ajuda: 'Veja no aplicativo do banco ou da corretora. O Prumo calcula o rendimento sozinho.' })}</div>
      <div id="rd-valor" class="oculto">${campo({ nome: 'valor', rotulo: 'Quanto rendeu (R$)', valor: '', sinal: true, ajuda: 'Se o investimento caiu, comece com o sinal “-”.' })}</div>
      <div class="grade-2">${campo({ nome: 'data', rotulo: 'Data', tipo: 'date', obrig: true, valor: UI.hoje() })}<div></div></div>
      <p class="peq" id="rd-info"></p><div class="acoes"><button class="bt bt-ouro">Registrar rendimento</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'); let modo = 'saldo';
        const v = ligarForm(f, { data: dataRegra });
        const calc = () => modo === 'saldo' ? r2((V.valor(f.saldo.value) || 0) - atual) : r2(V.valor(f.valor.value) || 0);
        const info = () => { const d = calc(), semValor = !(modo === 'saldo' ? f.saldo.value : f.valor.value);
          $('#rd-info', f).innerHTML = semValor ? '' : !d ? 'Sem rendimento para registrar.' : `Rendimento de <b class="num ${d > 0 ? 'pos' : 'neg'}">${moeda(d)}</b>${atual > 0 ? ` (${(d / atual * 100).toLocaleString(UI.LOCAL, { maximumFractionDigits: 2 })}% sobre o guardado)` : ''}.`; };
        f.saldo.addEventListener('input', info); f.valor.addEventListener('input', info);
        $$('[data-modo]', f).forEach(b => b.onclick = () => { modo = b.dataset.modo; $$('[data-modo]', f).forEach(x => x.classList.toggle('ativo', x === b)); b.parentElement.dataset.pos = modo === 'saldo' ? 0 : 1;
          $('#rd-saldo', f).classList.toggle('oculto', modo !== 'saldo'); $('#rd-valor', f).classList.toggle('oculto', modo === 'saldo'); info(); });
        f.addEventListener('submit', async e => { e.preventDefault(); if (!v.validar()) return; const d = calc();
          if (!d) { aviso('Informe o valor de hoje ou quanto rendeu.', 'erro'); return; }
          if (await tratar(() => Dados.inserir('aportes', { meta_id: m.id, valor: d, data: f.data.value, obs: d > 0 ? 'Rendimento' : 'Desvalorização', conta_id: null, rendimento: true }), d > 0 ? 'Rendimento registrado! 📈' : 'Desvalorização registrada.')) fechar(); });
      } });
  }
  function metas(c) {
    const ativas = db.metas.filter(m => !m.concluida), feitas = db.metas.filter(m => m.concluida);
    const card = m => { const acc = acumuladoMeta(m), falta = Math.max(0, m.valor_alvo - acc), n = mesesAte(m.prazo), p = acc / m.valor_alvo;
      return `<div class="painel"><div style="display:flex;gap:12px;align-items:center"><span class="ic" style="width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:24px;background:${esc(m.cor)}22">${esc(m.icone || '🎯')}</span>
        <div style="flex:1;min-width:0"><b style="font-size:16px">${esc(m.nome)}</b><div class="peq sub">${m.prazo ? 'até ' + UI.dataBR(m.prazo) : 'sem prazo'}</div></div><button class="bt bt-icone" data-ed-meta="${m.id}" aria-label="Editar meta">${ic('editar', 18)}</button></div>
        <div style="display:flex;justify-content:space-between;margin:14px 0 6px"><b class="num">${moeda(acc)}</b><span class="sub num">de ${moeda(m.valor_alvo)}</span></div>
        <div class="barra" style="height:12px"><i style="width:${Math.min(100, p * 100)}%;background:${esc(m.cor)}"></i></div>
        <p class="peq" style="margin:10px 0">${p >= 1 ? '🎉 Meta atingida!' : n ? `Guarde <b>${moeda(falta / n)}</b> por mês durante ${n} ${n === 1 ? 'mês' : 'meses'} para chegar lá.` : `Faltam <b>${moeda(falta)}</b>.`}</p>
        ${(() => { const rd = rendeuMeta(m), base = acc - rd; return rd ? `<p class="peq rend-meta ${rd > 0 ? 'pos' : 'neg'}">📈 ${rd > 0 ? 'Rendeu' : 'Caiu'} <b class="num">${moeda(Math.abs(rd))}</b>${base > 0 ? ` (${(rd / base * 100).toLocaleString(UI.LOCAL, { maximumFractionDigits: 1 })}% sobre o que você guardou)` : ''}</p>` : ''; })()}
        <div class="acoes" style="justify-content:flex-start"><button class="bt bt-ouro" data-aporte="${m.id}">${ic('mais', 18)} Guardar</button><button class="bt bt-sec" data-retira="${m.id}">Retirar</button><button class="bt bt-sec" data-rend="${m.id}">📈 Rendeu</button><button class="bt bt-link" data-hist="${m.id}">Histórico</button></div></div>`; };
    const guardado = A.guardadoMetas(), emContas = A.soma(db.contas.filter(k => k.ativa).map(k => ({ valor: A.saldoConta(k) })));
    c.innerHTML = `<button id="n-meta" hidden></button>
      <div class="grade g-3" style="margin-bottom:14px">
        <div class="painel indicador topo-receita"><div class="rot">${ic('cofre', 16)} Guardado em metas e investimentos</div><div class="val num">${moeda(guardado)}</div><div class="det">É seu: é um bem (ativo), só está separado</div></div>
        <div class="painel indicador"><div class="rot">Disponível nas contas</div><div class="val num">${moeda(emContas)}</div><div class="det">Saldo para o dia a dia</div></div>
        <div class="painel indicador"><div class="rot">Patrimônio (contas + guardado)</div><div class="val num">${moeda(emContas + guardado)}</div><div class="det">Guardar não diminui o patrimônio</div></div></div>
      <div class="nota-info" style="margin:0 0 14px">${ic('cofre', 18)}<p>Ao <b>guardar</b>, o dinheiro sai do saldo da conta e vai para a reserva da meta — não é despesa. Ao <b>retirar</b>, ele volta para a conta. Rendimentos entram sem sair de nenhuma conta.</p></div>
      <div class="grade g-3">${ativas.map(card).join('') || `<div class="painel">${vazio('Nenhuma meta ainda.', '<br>Reserva de emergência, viagem, carro, aposentadoria…')}</div>`}</div>
      ${feitas.length ? `<h3 style="margin:22px 0 12px">Concluídas</h3><div class="grade g-3">${feitas.map(card).join('')}</div>` : ''}`;
    $('#n-meta', c).onclick = () => formMeta();
    $$('[data-ed-meta]', c).forEach(b => b.onclick = () => formMeta(A.porId('metas', b.dataset.edMeta)));
    $$('[data-aporte]', c).forEach(b => b.onclick = () => formAporte(A.porId('metas', b.dataset.aporte), 1));
    $$('[data-retira]', c).forEach(b => b.onclick = () => formAporte(A.porId('metas', b.dataset.retira), -1));
    $$('[data-rend]', c).forEach(b => b.onclick = () => formRendimento(A.porId('metas', b.dataset.rend)));
    $$('[data-hist]', c).forEach(b => b.onclick = () => { const m = A.porId('metas', b.dataset.hist), ls = db.aportes.filter(a => a.meta_id === m.id).sort((a, b) => b.data.localeCompare(a.data));
      janela({ titulo: 'Histórico — ' + m.nome, corpo: ls.length ? `<div class="lista">${ls.map(a => `<div class="item"><span class="meio"><b>${a.rendimento ? (a.valor > 0 ? '📈 Rendimento' : '📉 Desvalorização') : a.valor > 0 ? 'Guardado' : 'Retirado'}</b><small>${UI.dataBR(a.data)} · ${a.conta_id ? (a.valor > 0 ? 'saiu de ' : 'voltou para ') + esc(A.porId('contas', a.conta_id)?.nome || 'conta') : 'sem conta'}${a.obs ? ' · ' + esc(a.obs) : ''}</small></span><span class="dir"><b class="num ${a.valor > 0 ? 'pos' : 'neg'}">${moeda(a.valor)}</b></span><button class="bt bt-icone" data-rm-ap="${a.id}" aria-label="Excluir">${ic('lixo', 16)}</button></div>`).join('')}</div>` : vazio('Nenhuma movimentação.'),
        aoAbrir: (cx, fechar) => $$('[data-rm-ap]', cx).forEach(x => x.onclick = async () => { if (await confirmar('Excluir', 'Excluir esta movimentação da meta?', { ok: 'Excluir', perigo: true })) { await tratar(() => Dados.excluir('aportes', x.dataset.rmAp), 'Excluído.'); fechar(); } }) }); });
  }

  function formMeta(m = null) {
    const novo = !m; m = m || { cor: '#E2A93B', icone: '🎯' };
    janela({ titulo: novo ? 'Nova meta' : 'Editar meta', corpo: `<form novalidate>
      ${campo({ nome: 'nome', rotulo: 'Nome da meta', obrig: true, max: 60, valor: m.nome, attrs: 'placeholder="Ex.: Reserva de emergência"' })}
      <div class="grade-2">${campo({ nome: 'valor_alvo', rotulo: 'Quanto quer juntar (R$)', obrig: true, valor: UI.valorEdit(m.valor_alvo), attrs: 'inputmode="numeric"' })}
      ${campo({ nome: 'prazo', rotulo: 'Até quando', tipo: 'date', obrig: true, valor: m.prazo, attrs: `min="${UI.hoje()}"`, ajuda: 'Com o prazo, o Prumo calcula quanto guardar por mês.' })}</div>
      ${UI.seletorIcone(m.icone)}
      ${seletorCor(m.cor)}
      ${novo ? campo({ nome: 'inicial', rotulo: 'Já tenho guardado (R$)', valor: '' }) : `<label class="check"><input type="checkbox" name="concluida" ${m.concluida ? 'checked' : ''}> <span>Meta concluída</span></label>`}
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
      <div class="grade-2">${campo({ nome: 'valor', rotulo: 'Valor (R$)', obrig: true })}${campo({ nome: 'data', rotulo: 'Data', tipo: 'date', obrig: true, valor: UI.hoje() })}</div>
      ${campo({ nome: 'conta', rotulo: sinal > 0 ? 'De onde sai o dinheiro' : 'Para onde volta o dinheiro', tipo: 'select', obrig: true, valor: db.contas.find(x => x.ativa)?.id || '', opcoes: [['', 'Selecione…'], ...ordenar(db.contas.filter(x => x.ativa)).map(x => [x.id, `${sinal > 0 ? 'Sai da conta' : 'Volta para a conta'} ${x.nome} (${moedaTxt(A.saldoConta(x, UI.hoje()))})`]), ['-', sinal > 0 ? 'Rendimento ou dinheiro de fora (não sai de nenhuma conta)' : 'Não volta para nenhuma conta (gastei direto)']] })}
      <div class="nota-info">${ic('cofre', 18)}<p>${sinal > 0 ? 'Isso <b>não é uma despesa</b>. O dinheiro continua sendo seu: ele só sai do saldo da conta e fica guardado na meta. Seu patrimônio não muda.' : 'O valor sai da meta e volta para o saldo da conta escolhida. Isso não conta como receita.'}</p></div>
      ${campo({ nome: 'obs', rotulo: 'Observação', max: 200 })}
      <div class="acoes"><button class="bt ${sinal > 0 ? 'bt-ouro' : 'bt-pri'}">${sinal > 0 ? 'Guardar' : 'Retirar'}</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'), v = ligarForm(f, { valor: valorRegra(), data: dataRegra });
        f.addEventListener('submit', async e => {
          e.preventDefault(); if (!v.validar()) return; const d = v.valores(), val = V.valor(d.valor);
          if (sinal < 0 && val > acumuladoMeta(m)) { v.erro('valor', 'Valor maior que o guardado na meta.'); return; }
          const ok = await tratar(() => Dados.inserir('aportes', { meta_id: m.id, valor: sinal * val, data: d.data, obs: d.obs || null, conta_id: d.conta && d.conta !== '-' ? d.conta : null }),
            sinal > 0 ? 'Valor guardado! 💪' : 'Retirada registrada.');
          if (ok) { fechar(); if (sinal > 0 && acumuladoMeta(m) >= m.valor_alvo) { UI.confete(140); aviso(`🎉 Parabéns! Você atingiu a meta “${m.nome}”!`, 'ok'); } }
        });
      } });
  }

  // ====================================================== DÍVIDAS E PATRIMÔNIO
  // Patrimônio líquido = o que você tem (contas + metas + bens) − o que você deve (dívidas + cartões em aberto).
  const TIPOS_DIV = { emprestimo: 'Empréstimo pessoal', consignado: 'Consignado', financiamento: 'Financiamento (casa, carro…)', cheque_especial: 'Cheque especial', cartao: 'Cartão (rotativo / parcelamento de fatura)', pessoa: 'Dívida com pessoa', outro: 'Outra' };
  const TIPOS_BEM = { imovel: ['Imóvel', '🏠'], veiculo: ['Veículo', '🚗'], empresa: ['Empresa / participação', '💼'], eletronico: ['Eletrônicos e equipamentos', '💻'], outro: ['Outro bem', '📦'] };
  const pctTxt = v => `${Number(v || 0).toFixed(2).replace('.', ',').replace(/,00$/, '')}%`;
  // meses para quitar no sistema de parcelas iguais; null = a parcela não cobre nem os juros
  function mesesQuitar(d) {
    const i = (Number(d.taxa) || 0) / 100, S = Number(d.saldo) || 0, P = Number(d.parcela) || 0;
    if (!S) return 0; if (!P) return null;
    if (!i) return Math.ceil(S / P);
    if (P <= S * i) return null;
    return Math.ceil(-Math.log(1 - i * S / P) / Math.log(1 + i));
  }
  function jurosQuitar(d) { // soma exata dos juros mês a mês até quitar
    const i = (Number(d.taxa) || 0) / 100, P = Number(d.parcela) || 0; let S = Number(d.saldo) || 0, j = 0, k = 0;
    while (S > 0.005 && k++ < 600) { const m = S * i; j += m; S = S + m - P; }
    return r2(j);
  }
  function resumoDividas() {
    const ativas = (db.dividas || []).filter(d => !d.quitada);
    const renda = A.mesesAte(UI.hoje().slice(0, 7), 4).slice(0, 3).map(A.resumoMes).reduce((s, x) => s + x.receitas, 0) / 3;
    return { ativas, total: A.soma(ativas, d => d.saldo), parcelas: A.soma(ativas, d => d.parcela), renda: r2(renda),
      caras: ativas.filter(d => d.taxa >= 6).sort((a, b) => b.taxa - a.taxa) };
  }
  function patrimonio(c) {
    const h = UI.hoje(), dv = resumoDividas();
    const emContas = A.saldoTotal(h), metasG = A.guardadoMetas(), bens = A.soma(db.bens || []), cartoes = A.soma(db.cartoes, k => A.limiteUsado(k));
    const ativos = r2(Math.max(0, emContas) + metasG + bens), passivos = r2(dv.total + cartoes + Math.max(0, -emContas)), liquido = r2(ativos - passivos);
    const compr = dv.renda ? dv.parcelas / dv.renda : 0;
    // ordem para quitar (avalanche): primeiro a de juros mais altos
    const ordem = dv.ativas.slice().sort((a, b) => b.taxa - a.taxa || a.saldo - b.saldo);
    const card = d => { const n = mesesQuitar(d), pos = ordem.indexOf(d) + 1;
      return `<div class="item clicavel" data-div="${d.id}"><span class="ic" style="background:var(--coral-cla);color:var(--coral);font-weight:800">${d.quitada ? '✓' : pos + 'º'}</span>
        <span class="meio"><b>${esc(d.nome)}</b><small>${esc(TIPOS_DIV[d.tipo] || '')}${d.credor ? ' · ' + esc(d.credor) : ''} · juros ${pctTxt(d.taxa)} ao mês${d.dia ? ' · vence dia ' + d.dia : ''}</small>
        <small class="${n === null && !d.quitada ? 'neg' : ''}">${d.quitada ? 'Quitada 🎉' : n === null ? '⚠️ A parcela não cobre os juros: a dívida só cresce' : n ? `Parcela ${moedaTxt(d.parcela)} · quita em ~${n} ${n === 1 ? 'mês' : 'meses'} (${UI.nomeMes(UI.somaMes(h, n).slice(0, 7))})` : ''}</small></span>
        <span class="dir"><b class="num neg">${moeda(d.saldo)}</b><small class="sub">saldo devedor</small></span></div>`; };
    c.innerHTML = `<div class="grade g-4" style="margin-bottom:14px">
        <div class="painel indicador topo-receita"><div class="rot">${ic('cofre', 16)} O que você tem</div><div class="val num pos">${moeda(ativos)}</div><div class="det">contas + metas + bens</div></div>
        <div class="painel indicador topo-despesa"><div class="rot">${ic('alerta', 16)} O que você deve</div><div class="val num neg">${moeda(passivos)}</div><div class="det">dívidas + cartões em aberto</div></div>
        <div class="painel indicador destaque"><div class="rot">${ic('balanca', 16)} Patrimônio líquido</div><div class="val num">${moeda(liquido)}</div><div class="det">${liquido >= 0 ? 'você tem mais do que deve' : 'você deve mais do que tem'}</div></div>
        <div class="painel indicador"><div class="rot">📉 Renda comprometida</div><div class="val num ${compr > .3 ? 'neg' : ''}">${dv.renda ? UI.pct(compr) : '—'}</div><div class="det">parcelas ${moeda(dv.parcelas)}/mês · ideal até 30%</div></div></div>
      ${dv.caras.length ? `<div class="dica perigo" style="margin-bottom:14px"><span>⛔</span><span><b>${esc(dv.caras[0].nome)}</b> cobra ${pctTxt(dv.caras[0].taxa)} ao mês (${UI.pct(Math.pow(1 + dv.caras[0].taxa / 100, 12) - 1)} ao ano). Quite primeiro as dívidas mais caras ou troque por um crédito mais barato (consignado, por exemplo).</span></div>` : ''}
      <div class="grade g-2">
        <div class="painel"><h3><span class="h3-tit">Dívidas <small>${dv.ativas.length} ativa(s) · ${moeda(dv.total)}</small></span><button class="bt-cab" id="n-div">${ic('mais', 15)} Nova dívida</button></h3>
          ${ordem.length ? `<p class="peq sub" style="margin:-4px 0 8px">A numeração mostra a ordem sugerida para quitar: primeiro a de juros mais altos (método “avalanche”), que economiza mais dinheiro.</p><div class="lista">${ordem.map(card).join('')}</div>` : vazio('Nenhuma dívida cadastrada. 🎉', '<br>Cadastre empréstimos e financiamentos para ver quando ficam quitados.')}
          ${(db.dividas || []).some(d => d.quitada) ? `<details style="margin-top:10px"><summary class="peq sub" style="cursor:pointer">Dívidas quitadas (${db.dividas.filter(d => d.quitada).length})</summary><div class="lista">${db.dividas.filter(d => d.quitada).map(card).join('')}</div></details>` : ''}
          </div>
        <div class="painel"><h3><span class="h3-tit">Bens <small>${moeda(bens)}</small></span><button class="bt-cab" id="n-bem">${ic('mais', 15)} Novo bem</button></h3>
          ${(db.bens || []).length ? `<div class="lista">${ordenar(db.bens).map(b => `<div class="item clicavel" data-bem="${b.id}"><span class="ic" style="background:var(--ouro-cla)">${(TIPOS_BEM[b.tipo] || TIPOS_BEM.outro)[1]}</span><span class="meio"><b>${esc(b.nome)}</b><small>${esc((TIPOS_BEM[b.tipo] || TIPOS_BEM.outro)[0])}${b.obs ? ' · ' + esc(b.obs) : ''}</small></span><span class="dir"><b class="num">${moeda(b.valor)}</b><small class="sub">valor estimado</small></span></div>`).join('')}</div>` : vazio('Nenhum bem cadastrado.', '<br>Casa, carro, moto, equipamentos… entram no seu patrimônio.')}
          <div class="patr-barra" style="margin-top:14px">${UI.rosca([{ nome: 'Contas', valor: Math.max(0, emContas), cor: '#16325C' }, { nome: 'Metas e investimentos', valor: metasG, cor: '#D4A537' }, { nome: 'Bens', valor: bens, cor: '#2BB3A3' }].filter(x => x.valor > 0), { rotulo: 'Você tem' })}</div></div></div>`;
    $('#n-div', c).onclick = () => formDivida();
    $('#n-bem', c).onclick = () => formBem();
    $$('[data-div]', c).forEach(el => el.onclick = () => formDivida(A.porId('dividas', el.dataset.div)));
    $$('[data-bem]', c).forEach(el => el.onclick = () => formBem(A.porId('bens', el.dataset.bem)));
  }
  function novoPatrimonio() {
    janela({ titulo: 'O que você quer cadastrar?', corpo: `<div class="escolha-lanc">
      <button class="cartao-lanc despesa" data-q="d"><span class="ico">${ic('alerta', 26)}</span><b>Dívida</b><small>Empréstimo, financiamento, cheque especial</small></button>
      <button class="cartao-lanc receita" data-q="b"><span class="ico">${ic('casa', 26)}</span><b>Bem</b><small>Imóvel, veículo, equipamento</small></button></div>`,
      aoAbrir: (cx, fechar) => cx.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { fechar(); b.dataset.q === 'd' ? formDivida() : formBem(); }) });
  }
  function formDivida(d = null) {
    const novo = !d; d = d || { tipo: 'emprestimo', taxa: 0 };
    janela({ titulo: novo ? 'Nova dívida' : 'Editar dívida', corpo: `<form novalidate>
      <div class="grade-2">${campo({ nome: 'nome', rotulo: 'Nome', obrig: true, max: 60, valor: d.nome, attrs: 'placeholder="Ex.: Financiamento do carro"' })}${campo({ nome: 'tipo', rotulo: 'Tipo', tipo: 'select', obrig: true, valor: d.tipo, opcoes: Object.entries(TIPOS_DIV) })}</div>
      ${campo({ nome: 'credor', rotulo: 'Com quem (banco ou pessoa)', obrig: true, max: 80, valor: d.credor, attrs: 'list="lista-bancos-d" autocomplete="off"' })}${UI.sugestoes('lista-bancos-d', Listas.bancos())}
      <div class="grade-2">${campo({ nome: 'saldo', rotulo: 'Quanto falta pagar hoje (R$)', obrig: true, valor: UI.valorEdit(d.saldo), ajuda: 'O saldo devedor que aparece no banco.' })}${campo({ nome: 'taxa', rotulo: 'Juros (% ao mês)', obrig: true, valor: String(d.taxa ?? 0).replace('.', ','), ajuda: 'Está no contrato. Ex.: 1,99' })}</div>
      <div class="grade-2">${campo({ nome: 'parcela', rotulo: 'Parcela mensal (R$)', obrig: true, valor: UI.valorEdit(d.parcela) })}${campo({ nome: 'dia', rotulo: 'Dia do vencimento', valor: d.dia || '', attrs: 'inputmode="numeric" maxlength="2" placeholder="1 a 31"' })}</div>
      <div id="sim-div" class="nota-info"></div>
      ${campo({ nome: 'obs', rotulo: 'Observação', tipo: 'textarea', max: 500, valor: d.obs || '' })}
      ${novo ? '' : `<label class="check"><input type="checkbox" name="quitada" ${d.quitada ? 'checked' : ''}> <span>Dívida quitada</span></label>`}
      <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="ex" style="margin-right:auto;color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">Salvar</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form');
        const v = ligarForm(f, { saldo: valorRegra(0), parcela: valorRegra(0), taxa: { valida: x => { const n = V.valor(x); return isNaN(n) || n < 0 || n > 100 ? 'Taxa entre 0 e 100%.' : ''; } }, dia: { mascara: V.mascaras.dia, valida: x => +x >= 1 && +x <= 31 ? '' : 'Dia entre 1 e 31.' } });
        const sim = () => { const x = { saldo: V.valor(f.saldo.value) || 0, taxa: V.valor(f.taxa.value) || 0, parcela: V.valor(f.parcela.value) || 0 }, n = mesesQuitar(x);
          $('#sim-div', f).innerHTML = !x.saldo ? '' : n === null ? `${ic('alerta', 18)}<p>Com essa parcela a dívida <b>não diminui</b>: os juros do mês (${moedaTxt(x.saldo * x.taxa / 100)}) são maiores que a parcela.</p>`
            : `${ic('cal', 18)}<p>Quita em <b>${n} ${n === 1 ? 'mês' : 'meses'}</b> (${UI.nomeMes(UI.somaMes(UI.hoje(), n).slice(0, 7))}). Você ainda vai pagar <b>${moedaTxt(jurosQuitar(x))}</b> de juros.</p>`; };
        f.addEventListener('input', sim); sim();
        f.addEventListener('submit', async e => { e.preventDefault(); if (!v.validar()) return; const x = v.valores();
          const dados = { nome: x.nome, tipo: x.tipo, credor: x.credor || null, saldo: V.valor(x.saldo), taxa: V.valor(x.taxa) || 0, parcela: V.valor(x.parcela) || 0, dia: x.dia ? +x.dia : null, obs: x.obs || null, ...(novo ? {} : { quitada: x.quitada }) };
          if (await tratar(() => novo ? Dados.inserir('dividas', dados) : Dados.atualizar('dividas', d.id, dados), 'Dívida salva.')) fechar(); });
        if (!novo) cx.querySelector('#ex').onclick = async () => { if (await confirmar('Excluir dívida', `Excluir "${esc(d.nome)}"?`, { ok: 'Excluir', perigo: true })) if (await tratar(() => Dados.excluir('dividas', d.id), 'Dívida excluída.')) fechar(); };
      } });
  }
  function formBem(b = null) {
    const novo = !b; b = b || { tipo: 'imovel' };
    janela({ titulo: novo ? 'Novo bem' : 'Editar bem', corpo: `<form novalidate>
      <div class="grade-2">${campo({ nome: 'nome', rotulo: 'Nome', obrig: true, max: 60, valor: b.nome, attrs: 'placeholder="Ex.: Apartamento, Moto CG 160"' })}${campo({ nome: 'tipo', rotulo: 'Tipo', tipo: 'select', obrig: true, valor: b.tipo, opcoes: Object.entries(TIPOS_BEM).map(([k, [t, e]]) => [k, `${e} ${t}`]) })}</div>
      ${campo({ nome: 'valor', rotulo: 'Quanto vale hoje (R$)', obrig: true, valor: UI.valorEdit(b.valor), ajuda: 'Valor de venda estimado (para veículos, use a tabela FIPE).' })}
      ${campo({ nome: 'obs', rotulo: 'Observação', tipo: 'textarea', max: 500, valor: b.obs || '' })}
      <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="ex" style="margin-right:auto;color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">Salvar</button></div></form>`,
      aoAbrir: (cx, fechar) => {
        const f = cx.querySelector('form'), v = ligarForm(f, { valor: valorRegra() });
        f.addEventListener('submit', async e => { e.preventDefault(); if (!v.validar()) return; const x = v.valores();
          const dados = { nome: x.nome, tipo: x.tipo, valor: V.valor(x.valor), obs: x.obs || null };
          if (await tratar(() => novo ? Dados.inserir('bens', dados) : Dados.atualizar('bens', b.id, dados), 'Bem salvo.')) fechar(); });
        if (!novo) cx.querySelector('#ex').onclick = async () => { if (await confirmar('Excluir bem', `Excluir "${esc(b.nome)}"?`, { ok: 'Excluir', perigo: true })) if (await tratar(() => Dados.excluir('bens', b.id), 'Bem excluído.')) fechar(); };
      } });
  }

  // ====================================================== RELATÓRIOS
  let abaRel = 'categorias', periodoRel = '1';
  function relatorios(c) {
    const ym = E.mes;
    const meses = periodoRel === 'ano' ? Array.from({ length: 12 }, (_, i) => `${ym.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`) : A.mesesAte(ym, +periodoRel);
    const rotPer = periodoRel === '1' ? UI.nomeMes(ym) : periodoRel === 'ano' ? 'Ano de ' + ym.slice(0, 4) : `${UI.nomeMes(meses[0])} a ${UI.nomeMes(meses[meses.length - 1])}`;
    const lanc = db.lancamentos.filter(l => meses.includes(l.data.slice(0, 7)) && A.consumo(l));
    c.innerHTML = `<div class="abas">${[['categorias', 'Por categoria'], ['fixvar', 'Fixos × variáveis'], ['fluxo', 'Fluxo de caixa'], ['patrimonio', 'Patrimônio'], ['regra', 'Regra 50-30-20'], ['favorecidos', 'Por favorecido'], ['ir', 'Imposto de Renda']].map(([k, t]) => `<button data-aba="${k}" class="${abaRel === k ? 'ativo' : ''}">${t}</button>`).join('')}</div>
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
    } else if (abaRel === 'ir') {
      // Resumo para a declaração do Imposto de Renda (ano-calendário = ano do mês escolhido)
      const ano = ym.slice(0, 4), fimAno = `${ano}-12-31`, doAno = db.lancamentos.filter(l => l.data.slice(0, 4) === ano && A.consumo(l));
      const DEDUZ = [['Saúde', /saúde|saude|médic|medic|odonto|dentist|hospital|clínica|clinica|exame|psic|fisio|plano de saúde/i], ['Educação', /educa|escola|faculdade|colégio|colegio|curso|universidade|mensalidade escolar/i], ['Previdência privada', /previd|pgbl/i], ['Pensão alimentícia', /pensão|pensao/i]];
      const tipoDed = l => { const t = A.nomeCat(l.categoria_id) + ' ' + l.descricao; return DEDUZ.find(([, re]) => re.test(t))?.[0]; };
      const ded = doAno.filter(l => l.tipo === 'despesa' && tipoDed(l)).sort((a, b) => a.data.localeCompare(b.data));
      const rec = {}; doAno.filter(l => l.tipo === 'receita').forEach(l => (rec[A.nomeCat(l.categoria_id)] = (rec[A.nomeCat(l.categoria_id)] || 0) + l.valor));
      const contasFim = db.contas.map(k => ({ k, v: A.saldoConta(k, fimAno) })).filter(x => Math.abs(x.v) > .004);
      const metasFim = db.metas.map(m => ({ m, v: A.soma(db.aportes.filter(a => a.meta_id === m.id && a.data <= fimAno)) })).filter(x => x.v > .004);
      const T_BEM = { imovel: 'Imóvel', veiculo: 'Veículo', empresa: 'Participação em empresa', eletronico: 'Eletrônico', outro: 'Outro bem' };
      const tab = (cab, linhas, total) => `<div class="rolagem"><table class="tabela"><thead><tr>${cab.map((h, i) => `<th class="${i === cab.length - 1 ? 'r' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}${total != null ? `<tr><td colspan="${cab.length - 1}"><b>Total</b></td><td class="r num"><b>${moeda(total)}</b></td></tr>` : ''}</tbody></table></div>`;
      rel.innerHTML = `<div class="nota-info" style="margin-bottom:16px">${ic('info', 18)}<p>Resumo do <b>ano-calendário ${ano}</b> para ajudar a preencher a declaração (entregue em ${+ano + 1}). Confira sempre com os informes de rendimentos do seu empregador, do banco e da corretora — eles são o documento oficial.</p></div>
        <div class="grade g-2">
          <div class="painel"><h3>💼 Rendimentos recebidos em ${ano}</h3>${Object.keys(rec).length ? tab(['Categoria', 'Total no ano'], Object.entries(rec).sort((a, b) => b[1] - a[1]).map(([n, v]) => `<tr><td>${esc(n)}</td><td class="r num">${moeda(v)}</td></tr>`), A.soma(Object.values(rec).map(v => ({ valor: v })))) : vazio('Nenhuma receita lançada no ano.')}
            <p class="peq sub">Salário vai em “Rendimentos tributáveis recebidos de pessoa jurídica”; rendimentos de poupança e alguns investimentos são isentos.</p></div>
          <div class="painel"><h3>🏠 Bens e direitos em 31/12/${ano}</h3>${tab(['Bem ou conta', 'Valor'], [
              ...contasFim.map(x => `<tr><td>${esc(x.k.nome)}${x.k.banco ? ` <small class="sub">· ${esc(x.k.banco)}</small>` : ''} <small class="sub">(saldo em conta)</small></td><td class="r num">${moeda(x.v)}</td></tr>`),
              ...metasFim.map(x => `<tr><td>${esc(x.m.nome)} <small class="sub">(guardado/investido)</small></td><td class="r num">${moeda(x.v)}</td></tr>`),
              ...(db.bens || []).map(b => `<tr><td>${esc(b.nome)} <small class="sub">(${T_BEM[b.tipo] || 'Bem'} · valor atual)</small></td><td class="r num">${moeda(b.valor)}</td></tr>`)],
              A.soma(contasFim, x => x.v) + A.soma(metasFim, x => x.v) + A.soma(db.bens || []))}
            <p class="peq sub">Na declaração, imóveis e veículos entram pelo <b>valor de compra</b> (não pelo valor de mercado).</p></div></div>
        <div class="painel" style="margin-top:16px"><h3>🧾 Despesas que podem ser dedutíveis em ${ano} <small class="num">${moeda(A.soma(ded))}</small></h3>
          ${ded.length ? tab(['Data', 'Tipo', 'Descrição', 'Pago a', 'CPF/CNPJ', 'Valor'], ded.map(l => { const fv = A.porId('favorecidos', l.favorecido_id); return `<tr><td class="num">${UI.dataBR(l.data)}</td><td>${tipoDed(l)}</td><td>${esc(l.descricao)}</td><td>${esc(fv?.nome || '—')}</td><td class="sub">${fv?.documento ? esc(V.fmt.doc(fv.documento)) : '<span class="neg">falta</span>'}</td><td class="r num">${moeda(l.valor)}</td></tr>`; }), A.soma(ded))
            : vazio('Nenhuma despesa de saúde, educação, previdência ou pensão no ano.', '<br>O Prumo reconhece pela categoria ou pela descrição.')}
          <p class="peq sub">A Receita pede o <b>CPF ou CNPJ de quem recebeu</b>. Para aparecer aqui, escolha o favorecido em “Mais detalhes” ao lançar (cadastre em Categorias e favorecidos). Educação tem limite anual por pessoa; saúde não tem limite.</p></div>
        <div class="painel" style="margin-top:16px"><h3>💳 Dívidas e ônus</h3>${(db.dividas || []).filter(d => !d.quitada).length ? tab(['Dívida', 'Credor', 'Saldo atual'], db.dividas.filter(d => !d.quitada).map(d => `<tr><td>${esc(d.nome)}</td><td>${esc(d.credor || '—')}</td><td class="r num">${moeda(d.saldo)}</td></tr>`), A.soma(db.dividas.filter(d => !d.quitada), d => d.saldo)) : vazio('Nenhuma dívida em aberto cadastrada.')}
          <p class="peq sub">Declare as dívidas acima de R$ 5.000,00 em 31/12. O valor aqui é o saldo de hoje: confira o saldo em 31/12 no extrato do credor.</p></div>`;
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
      const lst = tipo => db.categorias.filter(k => k.tipo === tipo).sort((a, b) => (b.ativa - a.ativa) || a.nome.localeCompare(b.nome)).map(k => `<div class="item clicavel" data-cat="${k.id}" style="${k.ativa ? '' : 'opacity:.5'}"><span class="ic" style="background:${esc(k.cor)}22">${esc(k.icone || '•')}</span><span class="meio"><b>${esc(k.nome)}</b><small>${tipo === 'despesa' ? NAT[k.natureza === 'fixo' ? 'fixo' : 'variavel'] + ' · ' : ''}${k.grupo ? GRUPOS[k.grupo] : tipo === 'receita' ? 'Receita' : 'Sem grupo'}${k.ativa ? '' : ' · desativada'}</small></span><span class="dir sub peq">${db.lancamentos.filter(l => l.categoria_id === k.id).length} lanç.</span></div>`).join('');
      box.innerHTML = `<button id="n-cat" hidden></button><div class="grade g-2"><div class="painel"><h3>Despesas</h3>${lst('despesa')}</div><div class="painel"><h3>Receitas</h3>${lst('receita')}</div></div>`;
      const form = (k = null) => {
        const novo = !k; k = k || { tipo: 'despesa', cor: '#5E6B75', icone: '📦', grupo: 'estilo', ativa: true };
        janela({ titulo: novo ? 'Nova categoria' : 'Editar categoria', corpo: `<form novalidate>
          ${campo({ nome: 'nome', rotulo: 'Nome', obrig: true, max: 40, valor: k.nome })}
          ${UI.seletorIcone(k.icone)}
          <div class="grade-2">${campo({ nome: 'tipo', rotulo: 'Tipo', tipo: 'select', valor: k.tipo, opcoes: [['despesa', 'Despesa'], ['receita', 'Receita']], attrs: novo ? '' : 'disabled' })}
          ${campo({ nome: 'grupo', rotulo: 'Grupo (regra 50-30-20)', tipo: 'select', obrig: true, valor: k.grupo || '', opcoes: [['', 'Selecione o grupo…'], ...Object.entries(GRUPOS)] })}</div>
          ${campo({ nome: 'natureza', rotulo: 'Tipo de custo', tipo: 'select', obrig: true, ajuda: 'Vale para todos os lançamentos desta categoria.', valor: k.natureza || 'variavel', opcoes: [['fixo', 'Fixo — se repete todo mês (aluguel, escola, plano)'], ['variavel', 'Variável — muda conforme o uso (mercado, lazer)']] })}
          ${seletorCor(k.cor)}${novo ? '' : `<label class="check"><input type="checkbox" name="ativa" ${k.ativa ? 'checked' : ''}> <span>Categoria ativa</span></label>`}
          <div class="acoes">${novo ? '' : `<button type="button" class="bt bt-sec" id="ex" style="margin-right:auto;color:var(--coral)">${ic('lixo', 18)} Excluir</button>`}<button class="bt bt-pri">Salvar</button></div></form>`,
          aoAbrir: (cx, fechar) => {
            const f = cx.querySelector('form'); ligarCores(f); UI.ligarIcones(f);
            // receitas não têm grupo 50-30-20 nem tipo de custo
            const natVis = () => { const desp = (f.tipo.value || k.tipo) === 'despesa';
              ['natureza', 'grupo'].forEach(n => f.querySelector(`[data-campo="${n}"]`).classList.toggle('oculto', !desp)); f.grupo.required = desp; };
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
      box.innerHTML = `<div class="barra-ferr"><button id="n-fav" hidden></button><span class="peq sub">Pessoas e empresas para quem você paga ou de quem recebe.</span></div>
        <div class="painel">${db.favorecidos.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map(f => `<div class="item clicavel" data-fav="${f.id}"><span class="ic" style="background:var(--petroleo-cla);color:var(--petroleo);font-weight:800">${esc(f.nome[0].toUpperCase())}</span><span class="meio"><b>${esc(f.nome)}</b><small>${[V.fmt.doc(f.documento), f.chave_pix ? 'PIX: ' + f.chave_pix : '', V.fmt.telefone(f.telefone)].filter(Boolean).map(esc).join(' · ') || '—'}</small></span></div>`).join('') || vazio('Nenhum favorecido cadastrado.')}</div>`;
      const form = (f = null) => {
        const novo = !f; f = f || {};
        janela({ titulo: novo ? 'Novo favorecido' : 'Editar favorecido', corpo: `<form novalidate>
          ${campo({ nome: 'nome', rotulo: 'Nome ou razão social', obrig: true, max: 120, valor: f.nome })}
          ${campo({ nome: 'documento', rotulo: 'CPF ou CNPJ', obrig: true, valor: V.fmt.doc(f.documento), attrs: 'inputmode="numeric" placeholder="000.000.000-00 ou 00.000.000/0000-00"' })}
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
        <form id="f-imp" novalidate>${campo({ nome: 'conta', rotulo: 'Para qual conta', tipo: 'select', obrig: true, opcoes: [['', 'Selecione a conta…'], ...ordenar(db.contas.filter(k => k.ativa)).map(k => [k.id, k.nome])] })}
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
        <td><select class="entrada" data-cat="${k}" style="min-height:34px;padding:4px 8px">${opcoesCategorias(i.valor >= 0 ? 'receita' : 'despesa', null, 'Sem categoria').map(([v, t]) => `<option value="${v}" ${v === i.categoria_id ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></td>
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
    c.innerHTML = `<div class="abas">${[['dados', 'Meus dados'], ['plano', 'Meu plano'], ['pref', 'Preferências'], ['seg', 'Segurança'], ['familia', 'Família'], ['priv', 'Privacidade (LGPD)']].map(([k, t]) => `<button data-aba="${k}" class="${abaPerfil === k ? 'ativo' : ''}">${t}</button>`).join('')}</div><div id="pf" style="max-width:720px"></div>`;
    $$('[data-aba]', c).forEach(b => b.onclick = () => { abaPerfil = b.dataset.aba; A.redesenhar(); });
    const box = $('#pf', c);
    if (abaPerfil === 'dados') {
      box.innerHTML = `<div class="painel"><form id="f-pf" novalidate>
        ${campo({ nome: 'nome', rotulo: 'Nome completo', obrig: true, max: 120, valor: p.nome })}
        <div class="grade-2">${campo({ nome: 'cpf', rotulo: 'CPF (seu login)', obrig: true, valor: V.fmt.cpf(p.cpf), attrs: 'readonly disabled', ajuda: '🔒 O CPF é o seu login de acesso e não pode ser alterado.' })}${campo({ nome: 'nascimento', rotulo: 'Nascimento', tipo: 'date', obrig: true, valor: p.nascimento, attrs: `max="${UI.hoje()}"` })}</div>
        <div class="grade-2">${campo({ nome: 'email', rotulo: 'E-mail', tipo: 'email', obrig: true, max: 254, valor: p.email })}${campo({ nome: 'telefone', rotulo: 'Celular', obrig: true, valor: V.fmt.telefone(p.telefone), attrs: 'inputmode="tel"' })}</div>
        <p class="peq sub">Cliente desde ${UI.dataBR(p.criado_em)}.</p><div class="acoes"><button class="bt bt-pri">Salvar alterações</button></div></form></div>`;
      const f = $('#f-pf', box);
      const v = ligarForm(f, { nome: { valida: x => V.nome(x) ? '' : 'Informe nome e sobrenome, sem números ou símbolos.' }, email: { valida: x => V.email(x) ? '' : 'E-mail inválido.' },
        telefone: { mascara: V.mascaras.telefone, valida: x => V.celular(x) ? '' : 'Celular inválido.' }, nascimento: { valida: x => !V.data(x, { max: UI.hoje() }) ? 'Data inválida.' : V.idade(x) < 12 ? 'Idade mínima: 12 anos.' : '' } });
      f.onsubmit = async e => { e.preventDefault(); if (!v.validar()) return; const d = v.valores();
        await ocupado(f.querySelector('button'), () => tratar(() => Dados.salvarPerfil({ nome: d.nome, email: d.email.toLowerCase(), telefone: V.dig(d.telefone), nascimento: d.nascimento }), 'Dados atualizados.')); };
    } else if (abaPerfil === 'plano') {
      const ate = p.acesso_ate, dias = ate ? Math.round((UI.paraData(ate) - UI.paraData(UI.hoje())) / 864e5) : null;
      const origem = p.origem === 'codigo' ? 'Cortesia (código de convite)' : p.origem === 'admin' ? 'Liberado pela administração' : 'Pagamento por PIX';
      box.innerHTML = `<div class="painel plano-card" style="margin-bottom:16px"><div class="plano-topo"><span class="plano-selo">💎</span><div><b>Plano Prumo</b><small>${esc(origem)}</small></div>
          <span class="etiqueta ${p.status === 'ativo' && (!ate || dias >= 0) ? 'verde' : 'coral'}">${p.status === 'ativo' && (!ate || dias >= 0) ? 'Ativo' : 'Vencido'}</span></div>
          <div class="grade g-2" style="margin-top:14px"><div><div class="peq sub">Válido até</div><b class="val-medio">${ate ? UI.dataBR(ate) : 'Vitalício ♾️'}</b></div>
          <div><div class="peq sub">Tempo restante</div><b class="val-medio">${ate ? (dias >= 0 ? `${dias} dia(s)` : 'vencido') : 'sem prazo'}</b></div></div>
          ${ate ? `<div class="barra" style="margin:14px 0 0"><i style="width:${Math.max(3, Math.min(100, dias / 365 * 100))}%"></i></div>` : ''}</div>
        <div id="cobranca"></div>
        <div class="painel"><h3>🔄 Renovação e mudança de plano</h3>
          <div class="renov-passos">
            <div class="rp"><span class="rp-ic">${ic('cal', 18)}</span><div><b>Para renovar, é só pagar</b><p>Nos últimos 15 dias do seu período, o PIX de renovação aparece aqui sozinho. Pague pelo QR Code ou pelo código copia e cola: assim que o pagamento for conferido, a validade é estendida. Não precisa falar com ninguém.</p></div></div>
            <div class="rp"><span class="rp-ic">${ic('perfil', 18)}</span><div><b>Para mudar de plano ou combinar um valor</b><p>Fale com a administração do Prumo. O administrador ajusta o plano e o valor (inclusive com desconto) e a nova cobrança aparece aqui, com o PIX pronto.</p></div></div></div>
          <div class="acoes" style="justify-content:flex-start" id="contato-adm"><span class="sub peq">Carregando contato…</span></div></div>`;
      Dados.situacao().then(async s => {
        let pg = s?.pagamento;
        if (!pg && ate && dias <= 15) { try { await Dados.renovar(); s = await Dados.situacao(); pg = s?.pagamento; } catch (e) { console.warn(e); } }   // fim do período: o PIX de renovação aparece sozinho
        const px = s?.pix || {};
        const zap = px.whatsapp ? `https://wa.me/55${V.dig(px.whatsapp)}?text=${encodeURIComponent(`Olá! Sou ${p.nome} (CPF ${V.fmt.cpfOculto(p.cpf)}) e quero falar sobre o meu plano do Prumo.`)}` : '';
        $('#contato-adm', box).innerHTML = (!pg && ate ? `<button class="bt bt-pri" id="renovar-ja">${ic('check', 18)} Renovar agora</button>` : '')
          + (zap ? `<a class="bt bt-zap" target="_blank" rel="noopener noreferrer" href="${esc(zap)}">💬 Falar com o administrador</a>` : '')
          + `<a class="bt bt-sec" href="mailto:administracao@vixsulempreendimentos.com.br?subject=${encodeURIComponent('Plano do Prumo')}">✉️ Enviar e-mail</a>`;
        const rj = $('#renovar-ja', box); if (rj) rj.onclick = () => ocupado(rj, async () => { try { await Dados.renovar(); A.redesenhar(); } catch (e) { aviso(e.message, 'erro'); } });
        if (window.Extras?.naLoja) {   // no aplicativo da Play Store a renovação é feita pelo site
          $('#contato-adm', box).innerHTML = `<p class="peq">Para renovar ou mudar de plano, acesse <b>admvilson.github.io/prumo</b> pelo navegador do celular ou do computador e entre com o seu CPF.</p>`;
          return;
        }
        if (!pg) return;
        if (s?.pix_auto) {   // PIX automático: o QR Code vem do Mercado Pago e a liberação é sozinha
          $('#cobranca', box).innerHTML = `<div class="painel cobranca" style="margin-bottom:16px"><h3>🧾 Cobrança em aberto <span class="etiqueta ouro">aguardando pagamento</span></h3>
            <p class="peq sub" style="margin-top:0">${pg.meses ? `Mais ${pg.meses} ${pg.meses === 1 ? 'mês' : 'meses'} de acesso` : 'Acesso vitalício'}${pg.obs_admin ? ` · ${esc(pg.obs_admin)}` : ''}</p><div id="pix-auto"></div></div>`;
          const ok = await Extras.pixAutomatico($('#pix-auto', box), () => { aviso('Pagamento confirmado! Seu acesso já foi renovado. 🎉', 'ok'); UI.confete(120); setTimeout(() => location.reload(), 1800); });
          if (ok) return;   // se o PIX automático falhar, mostra o PIX comum logo abaixo
        }
        const cc = px.chave ? Pix.copiaECola({ chave: px.chave, nome: px.recebedor, cidade: px.cidade, valor: pg.valor, txid: pg.txid }) : '';
        $('#cobranca', box).innerHTML = `<div class="painel cobranca" style="margin-bottom:16px"><h3>🧾 Cobrança em aberto ${pg.status === 'informado' ? '<span class="etiqueta azul">pagamento informado</span>' : '<span class="etiqueta ouro">aguardando pagamento</span>'}</h3>
          ${cc ? `<div class="pix-caixa"><div class="pix-qr">${Pix.qrSvg(cc, 170)}</div><div><div class="num val-grande">${esc(moedaTxt(pg.valor))}</div>
            <p class="peq sub">${pg.meses ? `Mais ${pg.meses} ${pg.meses === 1 ? 'mês' : 'meses'} de acesso` : 'Acesso vitalício'} · identificador <b>${esc(pg.txid)}</b>${pg.obs_admin ? `<br>${esc(pg.obs_admin)}` : ''}</p>
            <button class="bt bt-sec" id="cp-pix">${ic('copiar', 18)} Copiar código PIX</button></div></div>
            ${pg.status === 'aguardando' ? '<div class="acoes"><button class="bt bt-pri" id="ja-paguei">Já paguei</button></div>' : '<p class="dica" style="margin-top:12px">Recebemos seu aviso. Assim que o PIX for conferido, a validade é atualizada.</p>'}`
          : '<p class="peq sub">O PIX ainda não foi configurado. Fale com o administrador.</p>'}</div>`;
        const cp = $('#cp-pix', box); if (cp) cp.onclick = () => navigator.clipboard.writeText(cc).then(() => aviso('Código PIX copiado! Cole no aplicativo do seu banco.', 'ok'));
        const jp = $('#ja-paguei', box); if (jp) jp.onclick = () => ocupado(jp, async () => { await Dados.informarPagamento(''); aviso('Obrigado! Vamos conferir o pagamento.', 'ok'); A.redesenhar(); });
      }).catch(() => { $('#contato-adm', box).innerHTML = `<a class="bt bt-sec" href="mailto:administracao@vixsulempreendimentos.com.br">✉️ Enviar e-mail</a>`; });
    } else if (abaPerfil === 'pref') {
      box.innerHTML = `<div class="painel"><form id="f-pr" novalidate>
${campo({ nome: 'idioma', rotulo: 'Idioma', tipo: 'select', valor: Idioma.atual, opcoes: Idioma.OPCOES.map(o => [o[0], o[2] + ' ' + o[1]]), attrs: 'data-sem-traducao' })}
        ${campo({ nome: 'tema', rotulo: 'Aparência', tipo: 'select', valor: pr.tema || '', opcoes: [['', 'Igual ao aparelho'], ['claro', 'Clara'], ['escuro', 'Escura']] })}
        ${campo({ nome: 'inatividade', rotulo: 'Sair sozinho depois de ficar sem usar por', tipo: 'select', valor: String(pr.inatividade || 15), opcoes: [['5', '5 minutos'], ['10', '10 minutos'], ['15', '15 minutos'], ['30', '30 minutos'], ['60', '1 hora']] })}
        <label class="check"><input type="checkbox" name="ocultar" ${pr.ocultar ? 'checked' : ''}> <span>Abrir com os valores escondidos (bom para usar em público)</span></label>
        <div class="acoes"><button class="bt bt-pri">Salvar</button></div></form></div>`;
      const f = $('#f-pr', box);
      f.onsubmit = async e => { e.preventDefault();
        const prefs = { ...pr, tema: f.tema.value || null, inatividade: +f.inatividade.value, ocultar: f.ocultar.checked, idioma: f.idioma.value };
        await tratar(() => Dados.salvarPerfil({ prefs }), 'Preferências salvas.');
        localStorage.setItem('prumo_tema', prefs.tema || ''); A.aplicarTema(prefs.tema); if (prefs.idioma !== Idioma.atual) Idioma.definir(prefs.idioma); };
      window.Extras?.prefsLembretes(box);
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
      window.Extras?.prefsBloqueio(box);
    } else if (abaPerfil === 'familia') {
      window.Extras?.familiaTela(box);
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
  const quando = d => d ? new Date(d).toLocaleString(UI.LOCAL, { dateStyle: 'short', timeStyle: 'short' }) : '—';
  async function admin(c) {
    const ABAS = [['resumo', 'Resumo'], ['pagamentos', 'Pagamentos'], ['codigos', 'Códigos grátis'], ['usuarios', 'Usuários'], ['venda', 'Preço e PIX'], ['erros', 'Erros do app']];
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
        const MESES_OP = [['1', '1 mês'], ['3', '3 meses'], ['6', '6 meses'], ['12', '12 meses'], ['24', '24 meses'], ['0', 'Vitalício']];
        const gerenciar = async u => { const cfgV = (await Dados.adm.resumo().catch(() => ({}))).config || {}, base = Number(cfgV.preco) || 0;
          janela({ titulo: u.nome, largo: true, corpo: `<p class="peq sub" style="margin-top:0">Situação: ${etq(ST_US[u.status] || [u.status, ''])} ${u.acesso_ate ? 'válido até ' + UI.dataBR(u.acesso_ate) : u.status === 'ativo' ? 'vitalício' : ''} · CPF ${esc(V.fmt.cpfOculto(u.cpf || ''))}</p>
            <div class="painel" style="margin-bottom:12px"><h3>🧾 Cobrar este cliente <small>com desconto, se quiser</small></h3>
            <form id="f-cobrar" novalidate><div class="grade-3">${campo({ nome: 'cheio', rotulo: 'Preço de tabela (R$)', valor: UI.valorEdit(base), attrs: 'readonly', opcional: false })}
              ${campo({ nome: 'desc', rotulo: 'Desconto (%)', valor: '0', opcional: false })}${campo({ nome: 'valor', rotulo: 'Valor a pagar (R$)', obrig: true, valor: UI.valorEdit(base) })}</div>
              <div class="grade-2">${campo({ nome: 'meses', rotulo: 'O pagamento libera', tipo: 'select', obrig: true, valor: String(cfgV.meses ?? 12), opcoes: MESES_OP })}${campo({ nome: 'obs', rotulo: 'Recado para o cliente', max: 200, attrs: 'placeholder="Ex.: desconto de cliente fiel"' })}</div>
              <p class="peq sub">A cobrança aparece para o cliente em <b>Meus dados e segurança → Meu plano</b>, com o PIX pronto. Quando o PIX chegar, confirme em “Pagamentos”.</p>
              <div class="acoes"><button class="bt bt-ouro">Gerar cobrança</button></div></form></div>
            <div class="painel"><h3>🎁 Liberar sem cobrar</h3><form id="f-liberar" novalidate>${campo({ nome: 'meses', rotulo: 'Dar mais tempo de acesso', obrig: true, tipo: 'select', valor: '1', opcoes: [['1', '+1 mês'], ['3', '+3 meses'], ['6', '+6 meses'], ['12', '+12 meses'], ['0', 'Tornar vitalício']] })}
            <div class="acoes"><button type="button" class="bt bt-sec" id="bl" style="margin-right:auto;color:var(--coral)">${u.status === 'bloqueado' ? 'Desbloquear' : 'Bloquear'}</button><button class="bt bt-pri">Liberar tempo</button></div></form></div>`,
          aoAbrir: (cx, fechar) => { const f = cx.querySelector('#f-liberar'), fc = cx.querySelector('#f-cobrar');
            const agir = async (acao, meses = 0) => { const r = await Dados.adm.acaoUsuario(u.id, acao, meses); if (r && r.ok === false) return aviso(r.erro, 'erro'); aviso('Feito!', 'ok'); fechar(); recarregar(); };
            f.onsubmit = e => { e.preventDefault(); ocupado(f.querySelector('.bt-pri'), () => agir('estender', +f.meses.value)); };
            const vc = ligarForm(fc, { desc: { valida: x => { const n = V.valor(x); return isNaN(n) || n < 0 || n >= 100 ? 'De 0 a 99%.' : ''; } }, valor: valorRegra(1) });
            // desconto ⇄ valor: mudar um recalcula o outro
            fc.desc.addEventListener('input', () => { const d = V.valor(fc.desc.value || '0'); if (!isNaN(d) && base) fc.valor.value = UI.valorEdit(r2(base * (1 - Math.min(99, d) / 100))); });
            fc.valor.addEventListener('input', () => { const v = V.valor(fc.valor.value); if (!isNaN(v) && base) fc.desc.value = String(Math.max(0, Math.round((1 - v / base) * 1000) / 10)).replace('.', ','); });
            fc.onsubmit = e => { e.preventDefault(); if (!vc.validar()) return;
              ocupado(fc.querySelector('.bt-ouro'), async () => { const r = await Dados.adm.cobrar(u.id, V.valor(fc.valor.value), +fc.meses.value, fc.obs.value.trim()); if (r && r.ok === false) return aviso(r.erro, 'erro'); aviso('Cobrança gerada! O cliente já vê o PIX no plano dele.', 'ok'); fechar(); recarregar(); }); };
            cx.querySelector('#bl').onclick = async () => { const bloq = u.status !== 'bloqueado';
              if (bloq && !await confirmar('Bloquear usuário', `Bloquear <b>${esc(u.nome)}</b>? A pessoa não conseguirá entrar até ser desbloqueada.`, { ok: 'Bloquear', perigo: true })) return;
              agir(bloq ? 'bloquear' : 'desbloquear'); }; } }); };
        $('#bu', box).oninput = e => { busca = e.target.value; desenhar(); };
        desenhar();
      } else if (abaAdm === 'venda') {
        const v = (await Dados.adm.resumo()).config || {};
        box.innerHTML = `<div class="grade g-2"><div class="painel"><h3>💲 Preço e recebimento</h3><form id="f-venda" novalidate>
            <div class="grade-2">${campo({ nome: 'preco', rotulo: 'Preço do acesso (R$)', obrig: true, valor: V.mascaras.dinheiro(Number(v.preco || 0).toFixed(2)), attrs: 'inputmode="numeric"' })}
            ${campo({ nome: 'meses', rotulo: 'O pagamento libera', obrig: true, tipo: 'select', valor: String(v.meses ?? 12), opcoes: [['1', '1 mês'], ['3', '3 meses'], ['6', '6 meses'], ['12', '12 meses'], ['24', '24 meses'], ['0', 'Acesso vitalício']] })}</div>
            ${campo({ nome: 'chave_pix', rotulo: 'Sua chave PIX', obrig: true, valor: v.chave_pix || '', ajuda: 'CPF, CNPJ, e-mail, celular ou chave aleatória.' })}
            <div class="grade-2">${campo({ nome: 'recebedor', rotulo: 'Nome de quem recebe', obrig: true, max: 25, valor: v.recebedor || '', ajuda: 'Como está no banco (até 25 letras).' })}${campo({ nome: 'cidade', rotulo: 'Cidade', obrig: true, max: 15, valor: v.cidade || '' })}</div>
            ${campo({ nome: 'whatsapp', rotulo: 'WhatsApp da administração', obrig: true, ajuda: 'Os clientes usam este número para falar sobre o plano.', valor: v.whatsapp ? V.fmt.telefone(v.whatsapp) : '', attrs: 'inputmode="tel"' })}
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
        // PIX automático (Mercado Pago): o cliente paga e o acesso é liberado sozinho
        const pa = document.createElement('div'); pa.className = 'painel'; pa.style.marginTop = '16px';
        pa.innerHTML = `<h3>⚡ PIX automático <small>Mercado Pago</small></h3>
          <p class="peq" style="margin-top:0">Com o PIX automático, o cliente paga e o acesso é <b>liberado sozinho em segundos</b> — você não precisa conferir cada pagamento. O Mercado Pago cobra uma pequena taxa por PIX recebido (consulte a taxa atual no site deles).</p>
          <p class="peq">${v.pix_auto ? '<span class="etiqueta verde">Ligado</span> Os clientes já recebem o QR Code do Mercado Pago.' : '<span class="etiqueta">Desligado</span> Os clientes recebem o PIX da sua chave e você confirma em “Pagamentos”.'}</p>
          <details style="margin:8px 0 12px"><summary class="peq" style="cursor:pointer;font-weight:600;color:var(--petroleo)">Como ligar (só precisa fazer uma vez)</summary><ol class="peq passos-num">
            <li>Crie uma conta no <b>Mercado Pago</b> (pode ser a da empresa) e entre em <b>Seu negócio → Configurações → Credenciais</b> (ou em “Suas integrações”).</li>
            <li>Copie o <b>Access Token de produção</b> (começa com <code>APP_USR-</code>).</li>
            <li>No Supabase, projeto Prumo: <b>Edge Functions → Secrets → Add new secret</b>. Nome: <code>MP_ACCESS_TOKEN</code>, valor: o token copiado. Salve.</li>
            <li>Volte aqui e toque em <b>Ligar PIX automático</b>. Faça um teste com um cliente de teste.</li></ol></details>
          <div class="acoes" style="justify-content:flex-start"><button class="bt ${v.pix_auto ? 'bt-sec' : 'bt-pri'}" id="pa-tg">${v.pix_auto ? 'Desligar PIX automático' : 'Ligar PIX automático'}</button></div>`;
        box.appendChild(pa);
        pa.querySelector('#pa-tg').onclick = e => ocupado(e.currentTarget, async () => {
          if (!v.pix_auto && !await confirmar('Ligar PIX automático', 'Você já colocou o <b>MP_ACCESS_TOKEN</b> no Supabase? Sem ele, os clientes verão o PIX comum.', { ok: 'Já coloquei, ligar' })) return;
          try { await Dados.adm.pixAuto(!v.pix_auto); aviso(v.pix_auto ? 'PIX automático desligado.' : 'PIX automático ligado!', 'ok'); recarregar(); } catch (er) { aviso(er.message, 'erro'); } });
      } else if (abaAdm === 'erros') {
        const lista = await Dados.adm.erros();
        const grupos = {}; lista.forEach(e => { const k = e.mensagem; (grupos[k] ||= { ...e, n: 0, pessoas: new Set() }); grupos[k].n++; if (e.nome) grupos[k].pessoas.add(e.nome); });
        const gs = Object.values(grupos).sort((a, b) => b.momento.localeCompare(a.momento));
        box.innerHTML = `<div class="painel"><h3>🐞 Erros do aplicativo <small>últimos 90 dias</small></h3>
          <p class="peq sub" style="margin-top:0">Quando algo dá errado no aparelho de um cliente, o Prumo registra aqui a mensagem técnica (nunca valores nem dados financeiros). Envie estas mensagens para quem cuida do sistema corrigir.</p>
          ${gs.length ? `<div class="lista">${gs.map(e => `<details class="item-erro"><summary><span class="etiqueta ${e.n > 5 ? 'coral' : 'ouro'}">${e.n}×</span> <b>${esc(e.mensagem)}</b><small class="sub"> · último ${quando(e.momento)} · versão ${esc(e.versao || '?')} · tela ${esc(e.tela || '?')} · ${e.pessoas.size} pessoa(s)</small></summary>
            <pre class="pilha">${esc(e.pilha || '(sem detalhes)')}\n\n${esc(e.navegador || '')}</pre></details>`).join('')}</div>
            <div class="acoes" style="justify-content:flex-start"><button class="bt bt-sec" id="er-cp">${ic('copiar', 18)} Copiar tudo</button><button class="bt bt-sec" id="er-lp" style="color:var(--coral)">Limpar a lista</button></div>` : vazio('Nenhum erro registrado. 🎉')}</div>`;
        const cp = $('#er-cp', box); if (cp) cp.onclick = () => navigator.clipboard.writeText(gs.map(e => `[${e.n}x] ${e.mensagem} (v${e.versao}, ${e.tela})\n${e.pilha || ''}\n${e.navegador || ''}`).join('\n\n')).then(() => aviso('Copiado!', 'ok'));
        const lp = $('#er-lp', box); if (lp) lp.onclick = async () => { if (await confirmar('Limpar erros', 'Apagar todos os erros registrados?', { ok: 'Limpar', perigo: true })) { await Dados.adm.limparErros(); recarregar(); } };
      }
    } catch (e) { box.innerHTML = `<div class="painel">${vazio('Não foi possível carregar.', esc(e.message || String(e)))}</div>`; }
  }

  return { abaPerfil: a => (abaPerfil = a), painel, pagar, receber, contas, orcamentos, metas, patrimonio, novoPatrimonio, relatorios, cadastros, importar, simuladores, perfil, formLancamento, novaDespesa, novaReceita, formTransferencia, admin, estenderRecorrencias };
})();
