/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — utilidades de tela, ícones, janelas, avisos e gráficos */
'use strict';
const UI = (() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);

  // números e datas no jeito de cada idioma (o dinheiro continua sendo em reais)
  const LOCAL = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[window.Idioma?.atual] || 'pt-BR';
  const fmtMoeda = new Intl.NumberFormat(LOCAL, { style: 'currency', currency: 'BRL' });
  const moeda = v => `<span class="valor-sens">${esc(fmtMoeda.format(Number(v) || 0))}</span>`;
  const moedaTxt = v => fmtMoeda.format(Number(v) || 0);
  const valorEdit = v => v == null || v === '' ? '' : Number(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const pct = v => (isFinite(v) ? Math.round(v * 100) : 0) + '%';

  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hoje = () => iso(new Date());
  const paraData = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const somaMes = (s, n, diaFixo) => {
    const [a, m, d] = s.split('-').map(Number);
    const alvo = new Date(a, m - 1 + n, 1), ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
    return iso(new Date(alvo.getFullYear(), alvo.getMonth(), Math.min(diaFixo || d, ultimo)));
  };
  const somaDias = (s, n) => { const d = paraData(s); d.setDate(d.getDate() + n); return iso(d); };
  const dataBR = s => { if (!s) return ''; const [a, m, d] = s.slice(0, 10).split('-'); return LOCAL === 'en-US' ? `${m}/${d}/${a}` : `${d}/${m}/${a}`; };
  const mesAno = s => s ? `${s.slice(5, 7)}/${s.slice(0, 4)}` : '';
  const dataHoraBR = s => s ? new Date(s).toLocaleString(LOCAL, { dateStyle: 'short', timeStyle: 'short' }) : '';
  const nomeMes = ym => { const [a, m] = ym.split('-').map(Number); return `${MESES[m - 1]} ${a}`; };
  const diaExtenso = s => { const d = paraData(s); const h = hoje(); if (s === h) return 'Hoje'; if (s === somaDias(h, -1)) return 'Ontem'; if (s === somaDias(h, 1)) return 'Amanhã'; return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`; };

  // ---------- Ícones (traço simples, 24x24) ----------
  const P = {
    painel: 'M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z',
    lanc: 'M4 6h16M4 12h16M4 18h10',
    contas: 'M3 10h18M5 10V20M19 10V20M9 10v10M15 10v10M2 21h20M12 3l10 5H2z',
    agenda: 'M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    orc: 'M12 2a10 10 0 1 0 10 10H12z M14 2.2A10 10 0 0 1 21.8 10H14z',
    metas: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    relat: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    cad: 'M20 7h-9M14 17H5M17 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    importar: 'M12 3v12M7 10l5 5 5-5M4 21h16',
    simul: 'M4 4h16v16H4zM8 8h3M8 12h8M8 16h8M14.5 6.5v3M13 8h3',
    perfil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
    mais: 'M12 5v14M5 12h14', fechar: 'M6 6l12 12M18 6L6 18', check: 'M5 12l5 5L20 7',
    esq: 'M15 18l-6-6 6-6', globo: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9s1.3-6.3 3.8-9z', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5', baixo: 'M6 9l6 6 6-6', dir: 'M9 18l6-6-6-6', olho: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    olhoF: 'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.9 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2',
    sair: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3',
    lixo: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14', editar: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
    cadeado: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4', escudo: 'M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z',
    lua: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z', sol: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
    baixar: 'M12 3v12M7 10l5 5 5-5M4 21h16', celular: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2', imprimir: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
    copiar: 'M9 9h11v11H9zM5 15H4V4h11v1', cartao: 'M2 6h20v12H2zM2 10h20M6 15h4',
    alerta: 'M12 3l10 18H2zM12 10v4M12 17.5v.5', ideia: 'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z',
    seta: 'M7 17L17 7M8 7h9v9', duplicar: 'M8 8h12v12H8zM4 16V4h12', filtro: 'M3 5h18l-7 8v6l-4 2v-8z',
    pagar: 'M12 4v14M6 12l6 6 6-6M4 21h16', receber: 'M12 20V6M6 12l6-6 6 6M4 3h16',
    sino: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4', digital: 'M12 11v3M8.5 8.5A5 5 0 0 1 17 12v1.5M7 12a5 5 0 0 0 .3 1.7M12 7a5 5 0 0 0-5 5M9.5 20a9 9 0 0 1-2-5M14 20.5a12 12 0 0 0 1-5M17.5 18a14 14 0 0 0 .5-3M4.5 9a8 8 0 0 1 15 0M4 13.5V12', nuvemOk: 'M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18zM9.5 13.5l2 2 3.5-3.5', camera: 'M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', nuvem: 'M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18z',
    semrede: 'M2 2l20 20M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 4.2-2.6M14.8 10.3A10 10 0 0 1 19 12.9M1.4 9a15 15 0 0 1 4.3-2.7M10.7 5.1A15 15 0 0 1 22.6 9M12 20h.01',
    mov: 'M7 20V5M3 9l4-4 4 4M17 4v15M13 15l4 4 4-4', lista: 'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
    cal: 'M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01',
    balanca: 'M12 3v18M7 21h10M4 7h16M4 7l-3 7a3 3 0 0 0 6 0zM20 7l-3 7a3 3 0 0 0 6 0z', casa: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
    carteira: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-4 2 4M16 14h.01', baixarApp: 'M12 3v11M7 9l5 5 5-5M5 21h14',
    transf: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4', cofre: 'M3 5h18v15H3zM7 20v2M17 20v2M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 9V7M15 12h2',
  };
  const ic = (n, t = 20) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || ''}"/></svg>`;

  // ---------- Avisos rápidos ----------
  function aviso(msg, tipo = '') {
    let box = $('.avisos');
    if (!box) { box = document.createElement('div'); box.className = 'avisos'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const el = document.createElement('div'); el.className = 'aviso ' + tipo; el.textContent = msg;
    box.appendChild(el); setTimeout(() => el.remove(), tipo === 'erro' ? 6000 : 3500);
  }

  // ---------- Janela ----------
  let pilha = [];
  function janela({ titulo, corpo, largo = false, aoAbrir, aoFechar }) {
    const f = document.createElement('div'); f.className = 'fundo-modal';
    f.innerHTML = `<div class="modal ${largo ? 'largo' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
      <div class="modal-cab"><h2>${esc(titulo)}</h2><button class="bt bt-icone" data-fechar aria-label="Fechar">${ic('fechar')}</button></div>
      <div class="modal-corpo">${corpo}</div></div>`;
    const anterior = document.activeElement;
    const fechar = () => { f.remove(); pilha = pilha.filter(x => x !== obj); aoFechar && aoFechar(); anterior && anterior.focus && anterior.focus(); };
    const obj = { el: f, fechar };
    f.addEventListener('mousedown', e => { if (e.target === f) fechar(); });
    f.querySelector('[data-fechar]').addEventListener('click', fechar);
    document.body.appendChild(f); pilha.push(obj);
    const primeiro = f.querySelector('input:not([type=hidden]):not([readonly]), select, textarea');
    if (primeiro && matchMedia('(min-width: 641px)').matches) setTimeout(() => primeiro.focus(), 50);
    aoAbrir && aoAbrir(f.querySelector('.modal-corpo'), fechar);
    return obj;
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && pilha.length) pilha[pilha.length - 1].fechar(); });

  const confirmar = (titulo, texto, { ok = 'Confirmar', perigo = false } = {}) => new Promise(res => {
    let r = false;
    janela({ titulo, corpo: `<p>${texto}</p><div class="acoes"><button class="bt bt-sec" data-n>Cancelar</button><button class="bt ${perigo ? 'bt-perigo' : 'bt-pri'}" data-s>${esc(ok)}</button></div>`,
      aoAbrir: (c, fechar) => { c.querySelector('[data-n]').onclick = fechar; c.querySelector('[data-s]').onclick = () => { r = true; fechar(); }; setTimeout(() => c.querySelector('[data-s]').focus(), 50); },
      aoFechar: () => res(r) });
  });

  const escolher = (titulo, texto, opcoes) => new Promise(res => {
    let r = null;
    janela({ titulo, corpo: `<p>${texto}</p><div class="acoes">${opcoes.map((o, i) => `<button class="bt ${i === opcoes.length - 1 ? 'bt-pri' : 'bt-sec'}" data-i="${i}">${esc(o.rotulo)}</button>`).join('')}</div>`,
      aoAbrir: (c, fechar) => c.querySelectorAll('[data-i]').forEach(b => (b.onclick = () => { r = opcoes[+b.dataset.i].valor; fechar(); })),
      aoFechar: () => res(r) });
  });

  // ---------- Campos de formulário com validação ----------
  // def: {nome, rotulo, tipo, valor, mascara, obrig, valida:(v,form)=>msg|'' , opcoes:[[v,t]], ajuda, attrs}
  // Campos de dinheiro: rótulo com "(R$)" ganha o "R$" dentro da caixa e a máscara 1.234,56 sozinho.
  // Campos de porcentagem: rótulo com "(%" ganha o "%" e a máscara 0,95.
  function campo(d) {
    const id = 'c_' + d.nome + '_' + Math.random().toString(36).slice(2, 7);
    const moedaCampo = d.moeda ?? /\(R\$\)/.test(d.rotulo || ''), pctCampo = d.pct ?? /\(%/.test(d.rotulo || '');
    const rotulo = String(d.rotulo || '').replace(/\s*\(R\$\)/, '');
    const extraMask = moedaCampo ? `data-moeda="${d.sinal ? 'sinal' : '1'}" inputmode="${d.sinal ? 'text' : 'numeric'}" autocomplete="off" placeholder="0,00"` : pctCampo ? 'data-pct inputmode="decimal" autocomplete="off"' : '';
    const outros = extraMask ? (d.attrs || '').replace(/inputmode="[^"]*"|placeholder="0,00"|autocomplete="off"/g, '') : (d.attrs || '');
    const attrs = `id="${id}" name="${esc(d.nome)}" ${d.obrig ? 'required aria-required="true"' : ''} ${extraMask} ${outros}`;
    let input;
    if (d.tipo === 'select') input = `<select ${attrs}>${(d.opcoes || []).map(([v, t, extra]) => `<option value="${esc(v)}" ${String(v) === String(d.valor ?? '') ? 'selected' : ''} ${extra || ''}>${esc(t)}</option>`).join('')}</select>`;
    else if (d.tipo === 'textarea') input = `<textarea ${attrs} maxlength="${d.max || 1000}">${esc(d.valor)}</textarea>`;
    else if (d.tipo === 'senha') input = `<div class="senha-caixa"><input type="password" ${attrs} value="${esc(d.valor)}" maxlength="72" autocomplete="${d.auto || 'current-password'}"><button type="button" data-ver-senha aria-label="Mostrar senha">${ic('olho', 18)}</button></div>`;
    else input = `<input type="${d.tipo || 'text'}" ${attrs} value="${esc(d.valor)}" ${d.max ? `maxlength="${d.max}"` : moedaCampo ? 'maxlength="18"' : ''}>`;
    if (moedaCampo) input = `<div class="caixa-un"><i>R$</i>${input}</div>`;
    else if (pctCampo) input = `<div class="caixa-un fim">${input}<i>%</i></div>`;
    const marca = d.obrig ? ' <b class="obrig" aria-hidden="true">*</b>' : d.opcional === false || /readonly/.test(d.attrs || '') ? '' : ' <small class="sub">(opcional)</small>';
    return `<label class="campo" data-campo="${esc(d.nome)}"><span>${esc(rotulo)}${marca}</span>${input}${d.ajuda ? `<small class="ajuda">${d.ajuda}</small>` : ''}<small class="msg" aria-live="polite"></small></label>`;
  }

  function ligarForm(form, regras = {}) {
    const msgDe = (nome) => {
      const el = form.elements[nome]; if (!el) return '';
      const r = regras[nome]; const v = el.value;
      if (el.required && !String(v).trim()) return 'Campo obrigatório.';
      if (r?.valida && (String(v).trim() || r.sempre)) return r.valida(v, form) || '';
      if (String(v).trim() && el.dataset?.moeda && isNaN(V.valor(v))) return 'Valor inválido. Ex.: 1.250,00';
      return '';
    };
    const mostrar = (nome, msg) => {
      const box = form.querySelector(`[data-campo="${nome}"]`); if (!box) return;
      box.classList.toggle('erro', !!msg); box.classList.toggle('ok', !msg && !!form.elements[nome].value);
      box.querySelector('.msg').textContent = msg;
      form.elements[nome].setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    // máscara automática em todo campo de dinheiro ou porcentagem que não tenha regra própria de máscara
    [...form.querySelectorAll('[data-moeda],[data-pct]')].forEach(el => {
      if (regras[el.name]?.mascara) return;
      const m = el.dataset.moeda === 'sinal' ? V.mascaras.dinheiroSinal : el.dataset.moeda ? V.mascaras.dinheiro : V.mascaras.pct;
      regras[el.name] = { ...(regras[el.name] || {}), mascara: m };
    });
    // e-mail sem espaços e em minúsculas; dias do mês só de 1 a 31
    [...form.querySelectorAll('input[type=email]')].forEach(el => { if (!regras[el.name]?.mascara) regras[el.name] = { ...(regras[el.name] || {}), mascara: V.mascaras.email }; });
    Object.entries(regras).forEach(([nome, r]) => {
      const el = form.elements[nome]; if (!el) return;
      if (r.mascara) el.addEventListener('input', () => {
        const pos = el.value.length - el.selectionStart; el.value = r.mascara(el.value);
        try { el.setSelectionRange(el.value.length - pos, el.value.length - pos); } catch { }
      });
      el.addEventListener('blur', () => el.value && mostrar(nome, msgDe(nome)));
      el.addEventListener('input', () => { if (form.querySelector(`[data-campo="${nome}"]`)?.classList.contains('erro')) mostrar(nome, msgDe(nome)); });
    });
    form.querySelectorAll('[data-ver-senha]').forEach(b => b.addEventListener('click', () => {
      const i = b.previousElementSibling; const ver = i.type === 'password'; i.type = ver ? 'text' : 'password';
      b.innerHTML = ic(ver ? 'olhoF' : 'olho', 18); b.setAttribute('aria-label', ver ? 'Esconder senha' : 'Mostrar senha');
    }));
    return {
      validar() {
        let primeiro = null;
        [...form.elements].filter(e => e.name).forEach(e => { const m = msgDe(e.name); mostrar(e.name, m); if (m && !primeiro) primeiro = e; });
        if (primeiro) { primeiro.focus(); return false; }
        return true;
      },
      valores() { const o = {}; [...form.elements].filter(e => e.name).forEach(e => (o[e.name] = e.type === 'checkbox' ? e.checked : e.value.trim())); return o; },
      erro: mostrar,
    };
  }

  async function ocupado(botao, fn) {
    const t = botao.innerHTML; botao.disabled = true; botao.textContent = 'Aguarde…';
    try { return await fn(); } finally { botao.disabled = false; botao.innerHTML = t; }
  }

  // ---------- Gráficos (SVG feito à mão, sem bibliotecas externas) ----------
  function rosca(itens, { total, rotulo = 'Total' } = {}) {
    const soma = itens.reduce((s, i) => s + i.valor, 0);
    if (!soma) return '<div class="vazio">Sem dados no período.</div>';
    const R = 70, r = 46, cx = 90, cy = 90; let a = -Math.PI / 2;
    const arcos = itens.map((i, k) => {
      const ang = (i.valor / soma) * Math.PI * 2, a2 = a + ang - (itens.length > 1 ? .012 : 0);
      const g = ang > Math.PI ? 1 : 0;
      const p = (rad, raio) => `${cx + raio * Math.cos(rad)},${cy + raio * Math.sin(rad)}`;
      const d = itens.length === 1 ? `M${cx},${cy - R}A${R},${R} 0 1 1 ${cx - .01},${cy - R}L${cx - .01},${cy - r}A${r},${r} 0 1 0 ${cx},${cy - r}Z`
        : `M${p(a, R)}A${R},${R} 0 ${g} 1 ${p(a2, R)}L${p(a2, r)}A${r},${r} 0 ${g} 0 ${p(a, r)}Z`;
      a += ang; return `<path class="fatia" style="--i:${k}" d="${d}" fill="${esc(i.cor)}"><title>${esc(i.nome)}: ${esc(moedaTxt(i.valor))} (${pct(i.valor / soma)})</title></path>`;
    }).join('');
    return `<div class="graf"><svg viewBox="0 0 180 180" style="max-width:190px;margin:auto" role="img" aria-label="Gráfico de rosca">${arcos}
      <text x="90" y="83" text-anchor="middle" style="font-size:11.5px">${esc(rotulo)}</text>
      <text x="90" y="103" text-anchor="middle" class="valor-sens" style="font-size:${moedaTxt(total ?? soma).length > 13 ? 13 : 15.5}px;font-weight:800;fill:var(--texto)">${esc(moedaTxt(total ?? soma).replace(/,\d\d$/, ''))}</text></svg></div>`;
  }

  // Barras e linha são redesenhadas na largura real do espaço: as letras ficam sempre do mesmo tamanho (12px), no celular e no computador.
  const GRAFS = new Map(); let gid = 0;
  function registrar(desenhar, cls) {
    const id = ++gid; GRAFS.set(id, desenhar);
    return `<div class="graf graf-vivo ${cls}" data-gid="${id}">${desenhar(600)}</div>`;
  }
  const obsTam = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(ents => ents.forEach(e => {
    const el = e.target, w = Math.round(e.contentRect.width), f = GRAFS.get(+el.dataset.gid);
    if (!f || !w || Math.abs(w - (+el.dataset.w || 0)) < 4) return;
    el.dataset.w = w; el.innerHTML = f(w);
  })) : null;
  if (obsTam && typeof MutationObserver !== 'undefined') new MutationObserver(() => {
    document.querySelectorAll('.graf-vivo:not([data-obs])').forEach(el => { el.dataset.obs = 1; obsTam.observe(el); });
    if (GRAFS.size > 60) { const vivos = new Set([...document.querySelectorAll('.graf-vivo')].map(el => +el.dataset.gid)); [...GRAFS.keys()].forEach(k => vivos.has(k) || GRAFS.delete(k)); }
  }).observe(document.documentElement, { childList: true, subtree: true });

  function barras(series, rotulos, { altura = 220 } = {}) {
    const leg = series.map(s => `<span><i class="ponto" style="background:${s.cor}"></i>${esc(s.nome)}</span>`).join('');
    return registrar(W => {
      W = Math.max(240, W);
      const max = Math.max(1, ...series.flatMap(s => s.valores));
      const H = W < 480 ? Math.round(altura * .85) : altura, esq = 46, pe = 24, topo = 10, n = rotulos.length, larg = (W - esq) / n;
      const bw = Math.max(4, Math.min(28, (larg - 10 - 4 * (series.length - 1)) / series.length));
      const esc2 = v => H - pe - (v / max) * (H - pe - topo);
      const cabe = Math.max(1, Math.ceil(n / Math.max(1, Math.floor((W - esq) / 40))));   // rótulos de baixo sem encavalar
      let linhas = '';
      for (let k = 0; k <= 3; k++) { const v = max * k / 3, y = esc2(v); linhas += `<line x1="${esq}" x2="${W}" y1="${y}" y2="${y}" stroke="var(--borda)" stroke-dasharray="${k ? '3 4' : ''}"/><text x="${esq - 8}" y="${y + 4}" text-anchor="end" class="valor-sens">${esc(abrev(v))}</text>`; }
      const grupos = rotulos.map((r, i) => {
        const x0 = esq + i * larg + (larg - bw * series.length - 4 * (series.length - 1)) / 2;
        return series.map((s, j) => { const v = s.valores[i], y = esc2(v); return `<rect style="--i:${i}" x="${x0 + j * (bw + 4)}" y="${y}" width="${bw}" height="${Math.max(0, H - pe - y)}" rx="${Math.min(5, bw / 3)}" fill="${s.cor}"><title>${esc(s.nome)} — ${esc(r)}: ${esc(moedaTxt(v))}</title></rect>`; }).join('')
          + (i % cabe ? '' : `<text x="${esq + i * larg + larg / 2}" y="${H - 6}" text-anchor="middle">${esc(r)}</text>`);
      }).join('');
      return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Gráfico de barras">${linhas}${grupos}</svg><div class="graf-leg">${leg}</div>`;
    }, 'graf-barras');
  }

  function linha(valores, rotulos, { cor = 'var(--petroleo)', altura = 200 } = {}) {
    return registrar(W => {
      W = Math.max(240, W);
      const H = W < 480 ? Math.round(altura * .85) : altura, esq = 50, pe = 24, topo = 12;
      const min = Math.min(0, ...valores), max = Math.max(1, ...valores);
      const x = i => esq + i * ((W - esq - 12) / Math.max(1, valores.length - 1));
      const y = v => H - pe - ((v - min) / (max - min || 1)) * (H - pe - topo);
      const pts = valores.map((v, i) => `${x(i)},${y(v)}`).join(' ');
      let grade = '';
      for (let k = 0; k <= 3; k++) { const v = min + (max - min) * k / 3; grade += `<line x1="${esq}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--borda)" stroke-dasharray="3 4"/><text x="${esq - 8}" y="${y(v) + 4}" text-anchor="end" class="valor-sens">${esc(abrev(v))}</text>`; }
      if (min < 0) grade += `<line x1="${esq}" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="var(--texto-3)"/>`;
      const passo = Math.max(1, Math.ceil(rotulos.length / Math.max(2, Math.floor((W - esq) / 48))));
      return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Gráfico de linha">${grade}
        <polygon points="${x(0)},${y(Math.max(min, 0))} ${pts} ${x(valores.length - 1)},${y(Math.max(min, 0))}" fill="${cor}" opacity=".1"/>
        <polyline points="${pts}" fill="none" stroke="${cor}" stroke-width="2.5" stroke-linejoin="round"/>
        ${valores.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="var(--superficie)" stroke="${cor}" stroke-width="2"><title>${esc(rotulos[i])}: ${esc(moedaTxt(v))}</title></circle>`).join('')}
        ${rotulos.map((r, i) => i % passo ? '' : `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(r)}</text>`).join('')}</svg>`;
    }, 'graf-linha');
  }

  const abrev = v => { const a = Math.abs(v); return (v < 0 ? '-' : '') + (a >= 1e6 ? (a / 1e6).toFixed(1).replace('.', ',') + 'mi' : a >= 1e3 ? (a / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace('.', ',') + 'mil' : Math.round(a)); };

  // Números que "contam" até o valor (prende o olhar e dá vida ao painel)
  const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function contar(el, alvo, ms = 1100) {
    if (!el) return;
    if (semMovimento()) { el.textContent = moedaTxt(alvo); return; }
    const ini = performance.now();
    const passo = t => { const p = Math.min(1, (t - ini) / ms), e = 1 - Math.pow(1 - p, 4); el.textContent = moedaTxt(alvo * e); if (p < 1) requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  }
  function animarNumeros(raiz = document) { raiz.querySelectorAll('[data-contar]').forEach(el => contar(el, +el.dataset.contar)); }

  // Comemoração (meta batida, fatura paga, acesso liberado)
  function confete(n = 90) {
    if (semMovimento()) return;
    const box = document.createElement('div'); box.className = 'confete';
    const cores = ['#D4A537', '#F3D27A', '#16325C', '#2458C7', '#12A37C', '#E0524A'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i');
      c.style.cssText = `left:${Math.random() * 100}%;background:${cores[i % cores.length]};--d:${1.8 + Math.random() * 1.6}s;--dx:${(Math.random() - .5) * 240}px;--r:${(Math.random() - .5) * 1080}deg;animation-delay:${Math.random() * .4}s;width:${6 + Math.random() * 6}px`;
      box.appendChild(c);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 4000);
  }

  // Brilho no ponto exato do toque nos botões
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest?.('.bt'); if (!b) return;
    const r = b.getBoundingClientRect(); b.style.setProperty('--x', `${e.clientX - r.left}px`); b.style.setProperty('--y', `${e.clientY - r.top}px`);
  }, { passive: true });

  // ---------- Seletor de ícones (emojis por assunto, com busca e campo livre) ----------
  const EMOJIS = {
    'Dinheiro': '💰 💵 💳 🏦 💸 🪙 💎 📈 📉 🧾 💹 🏧 🤑 🐷 🛟 ⚖️',
    'Casa': '🏠 🏡 🏢 🔑 🛋️ 🛏️ 🚿 🧹 🧺 💡 🔌 🔥 💧 📶 📺 🛠️',
    'Comida': '🛒 🍽️ 🍔 🍕 🍣 🥗 🍞 🥩 🍎 ☕ 🍺 🍷 🧃 🍰 🍦 🥖',
    'Transporte': '🚗 🛵 🏍️ 🚌 🚕 🚇 🚲 ⛽ 🅿️ 🛣️ ✈️ 🚢 🚆 🛞 🔧 🚙',
    'Saúde': '🩺 💊 🏥 🦷 👓 🧘 🏋️ 🏃 🧴 💇 💅 🧠 ❤️ 🩹 🧪 🌿',
    'Educação e trabalho': '📚 🎓 ✏️ 🏫 💼 💻 🖥️ 📱 🖨️ 📊 📝 🧑‍💻 🔬 🎨 🎵 📖',
    'Lazer': '🎉 🎬 🎮 🎤 🎧 🏖️ ⛱️ 🏕️ 🎢 ⚽ 🏀 🎾 🎲 🎭 📷 🎁',
    'Família e pets': '👶 🧸 👨‍👩‍👧 💍 💒 🐶 🐱 🐾 🎂 🌸 👗 👟 🛍️ 💄 🧒 👵',
    'Metas': '🎯 🏆 🚀 ⭐ 🌟 🧭 🗺️ 🌎 🏝️ 🗼 🏔️ 🛳️ 🧓 🏁 📅 ✅',
    'Outros': '📦 ➕ ✨ ⚠️ 🔒 📌 🧩 🙏 ⛪ 🎗️ 🤝 📮 🌱 ♻️ 🧯 ❓',
  };
  function seletorIcone(atual = '', nome = 'icone') {
    return `<div class="campo sel-icone" data-campo="${esc(nome)}"><span>Ícone</span>
      <div class="ico-atual"><button type="button" class="ico-prev" data-abrir-ico aria-label="Escolher ícone">${esc(atual || '🙂')}</button>
        <span class="peq sub">Toque para escolher entre ${Object.values(EMOJIS).join(' ').split(' ').length} ícones ou cole qualquer emoji.</span></div>
      <div class="ico-painel oculto"><div class="ico-abas">${Object.keys(EMOJIS).map((k, i) => `<button type="button" data-ico-aba="${i}" class="${i ? '' : 'ativo'}">${esc(EMOJIS[k].split(' ')[0])}<span>${esc(k)}</span></button>`).join('')}</div>
        <div class="ico-grade"></div>
        <label class="ico-livre"><span class="peq sub">Outro emoji:</span><input type="text" maxlength="8" placeholder="Cole aqui" data-ico-livre aria-label="Outro emoji"></label></div>
      <input type="hidden" name="${esc(nome)}" value="${esc(atual)}"><small class="msg"></small></div>`;
  }
  function ligarIcones(form) {
    form.querySelectorAll('.sel-icone').forEach(box => {
      const oculto = box.querySelector('input[type=hidden]'), prev = box.querySelector('.ico-prev'), painel = box.querySelector('.ico-painel'), grade = box.querySelector('.ico-grade');
      const marcar = e => { oculto.value = e; prev.textContent = e; prev.classList.remove('pulsa'); void prev.offsetWidth; prev.classList.add('pulsa'); };
      const aba = i => { box.querySelectorAll('[data-ico-aba]').forEach(b => b.classList.toggle('ativo', +b.dataset.icoAba === i));
        grade.innerHTML = Object.values(EMOJIS)[i].split(' ').map(e => `<button type="button" data-ico="${esc(e)}" class="${e === oculto.value ? 'ativo' : ''}">${esc(e)}</button>`).join('');
        grade.querySelectorAll('[data-ico]').forEach(b => b.onclick = () => { grade.querySelectorAll('[data-ico]').forEach(x => x.classList.remove('ativo')); b.classList.add('ativo'); marcar(b.dataset.ico); }); };
      prev.onclick = () => { painel.classList.toggle('oculto'); if (!grade.innerHTML) aba(0); };
      box.querySelectorAll('[data-ico-aba]').forEach(b => b.onclick = () => aba(+b.dataset.icoAba));
      box.querySelector('[data-ico-livre]').addEventListener('input', e => { const v = [...e.target.value.trim()].slice(0, 2).join(''); if (v && /\p{Extended_Pictographic}/u.test(v)) marcar(v); });
    });
  }

  // Lista de sugestões (datalist) para qualquer campo de texto
  const sugestoes = (id, itens) => `<datalist id="${esc(id)}">${[...new Set(itens.filter(Boolean))].map(t => `<option value="${esc(t)}">`).join('')}</datalist>`;

  function baixar(nome, conteudo, tipo = 'text/plain;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
    const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  return { $, $$, esc, moeda, moedaTxt, valorEdit, pct, MESES, MES_CURTO, iso, hoje, paraData, somaMes, somaDias, dataBR, mesAno, LOCAL, dataHoraBR, nomeMes, diaExtenso,
    ic, aviso, janela, confirmar, escolher, campo, ligarForm, ocupado, rosca, barras, linha, abrev, baixar, contar, animarNumeros, confete, seletorIcone, ligarIcones, sugestoes, EMOJIS };
})();
