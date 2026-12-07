/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — validações e máscaras (as mesmas regras também estão no banco) */
'use strict';
const V = (() => {
  const dig = s => String(s ?? '').replace(/\D/g, '');

  function cpf(v) {
    const d = dig(v);
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    for (let t = 9; t < 11; t++) {
      let s = 0;
      for (let i = 0; i < t; i++) s += +d[i] * (t + 1 - i);
      const r = ((s * 10) % 11) % 10;
      if (r !== +d[t]) return false;
    }
    return true;
  }

  function cnpj(v) {
    const d = dig(v);
    if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
    const calc = n => {
      let s = 0, p = n - 7;
      for (let i = 0; i < n; i++) { s += +d[i] * p--; if (p < 2) p = 9; }
      const r = s % 11;
      return r < 2 ? 0 : 11 - r;
    };
    return calc(12) === +d[12] && calc(13) === +d[13];
  }

  const email = v => {
    const s = String(v ?? '').trim();
    return s.length <= 254 && !/\.\./.test(s) &&
      /^[a-z0-9._%+\-]+@[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/i.test(s);
  };

  const DDD = /^(1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])/;
  const telefone = v => {
    const d = dig(v);
    return DDD.test(d) && (/^\d{2}9\d{8}$/.test(d) || /^\d{2}[2-5]\d{7}$/.test(d));
  };
  const celular = v => telefone(v) && dig(v).length === 11;

  const cep = v => /^\d{8}$/.test(dig(v)) && !/^0{8}$/.test(dig(v));

  function data(v, { min = '1900-01-01', max = '2100-12-31' } = {}) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return false;
    const [a, m, d] = v.split('-').map(Number);
    const dt = new Date(Date.UTC(a, m - 1, d));
    if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return false;
    return v >= min && v <= max;
  }

  function idade(nasc) {
    const [a, m, d] = nasc.split('-').map(Number), h = new Date();
    let i = h.getFullYear() - a;
    if (h.getMonth() + 1 < m || (h.getMonth() + 1 === m && h.getDate() < d)) i--;
    return i;
  }

  const nome = v => {
    const s = String(v ?? '').trim();
    return s.length >= 3 && s.length <= 120 && !/[0-9<>{}@#$%&*_=+|/\\]/.test(s) && /\S+\s+\S+/.test(s);
  };

  // Senha forte: 8+ caracteres, maiúscula, minúscula, número e símbolo; sem repetir o CPF/data
  function senhaRegras(s, extras = []) {
    s = String(s ?? '');
    const r = [
      ['8 caracteres ou mais', s.length >= 8 && s.length <= 72],
      ['letra maiúscula', /[A-Z]/.test(s)],
      ['letra minúscula', /[a-z]/.test(s)],
      ['número', /\d/.test(s)],
      ['símbolo (!@#…)', /[^A-Za-z0-9]/.test(s)],
      ['sem dados pessoais', !extras.filter(x => x && x.length >= 4).some(x => s.toLowerCase().includes(String(x).toLowerCase()))],
    ];
    return r;
  }
  const senha = (s, extras) => senhaRegras(s, extras).every(x => x[1]);
  function senhaForca(s) {
    if (!s) return 0;
    let p = 0;
    if (s.length >= 8) p++; if (s.length >= 12) p++;
    if (/[A-Z]/.test(s) && /[a-z]/.test(s)) p++;
    if (/\d/.test(s)) p++; if (/[^A-Za-z0-9]/.test(s)) p++;
    if (/(.)\1{2,}/.test(s) || /(1234|abcd|senha|qwer|password)/i.test(s)) p -= 2;
    return Math.max(0, Math.min(4, p - 1));
  }

  function pix(v) {
    const s = String(v ?? '').trim();
    if (!s) return { ok: true, tipo: null };
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return { ok: true, tipo: 'aleatória', valor: s.toLowerCase() };
    if (email(s)) return { ok: true, tipo: 'e-mail', valor: s.toLowerCase() };
    if (/^\+55/.test(s) || /^\(?\d{2}\)?\s?9/.test(s) && dig(s).length === 11 && !cpf(s)) {
      const d = dig(s).replace(/^55(?=\d{10,11}$)/, '');
      if (telefone(d)) return { ok: true, tipo: 'telefone', valor: '+55' + d };
    }
    if (dig(s).length === 11 && cpf(s) && /^[\d.\-\s]+$/.test(s)) return { ok: true, tipo: 'CPF', valor: dig(s) };
    if (dig(s).length === 14 && cnpj(s) && /^[\d.\-\/\s]+$/.test(s)) return { ok: true, tipo: 'CNPJ', valor: dig(s) };
    return { ok: false };
  }

  // Converte "1.234,56" / "1234.56" / "R$ 10" em número; NaN se inválido
  function valor(v) {
    if (typeof v === 'number') return v;
    let s = String(v ?? '').replace(/[R$\s]/g, '');
    if (!s) return NaN;
    if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return NaN;
    return Math.round(parseFloat(s) * 100) / 100;
  }

  const cor = v => /^#[0-9a-f]{6}$/i.test(v || '');

  // ---------- Máscaras (aplicadas enquanto digita) ----------
  const mascaras = {
    cpf: v => dig(v).slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
    cnpj: v => dig(v).slice(0, 14).replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2'),
    doc: v => dig(v).length <= 11 ? mascaras.cpf(v) : mascaras.cnpj(v),
    telefone: v => {
      const d = dig(v).slice(0, 11);
      if (d.length <= 2) return d.length ? '(' + d : '';
      if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
      if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
      return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    },
    cep: v => dig(v).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
    dinheiro: v => {
      const d = dig(v).replace(/^0+/, '').slice(0, 12);
      if (!d) return '';
      const n = (parseInt(d, 10) / 100).toFixed(2);
      const [i, c] = n.split('.');
      return i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + c;
    },
    // dinheiro que pode ser negativo (saldo de conta): "-1.250,00"
    dinheiroSinal: v => { const neg = /^\s*-/.test(String(v)); const m = mascaras.dinheiro(v); return neg ? '-' + m : m; },
    // porcentagem com até 2 casas: "0,95" / "12,5"
    pct: v => { let s = String(v).replace(/\./g, ',').replace(/[^\d,]/g, ''); const i = s.indexOf(','); if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/,/g, '').slice(0, 2); return s.replace(/^0+(?=\d)/, '').slice(0, 6); },
    inteiro: (v, max = 3) => dig(v).slice(0, max),
    dia: v => { const d = dig(v).slice(0, 2); return +d > 31 ? '31' : d; },
    email: v => String(v).replace(/\s/g, '').toLowerCase().slice(0, 254),
    convite: v => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12).replace(/(.{4})(?=.)/g, '$1-'),
    codigo: v => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16).replace(/(.{4})(?=.)/g, '$1-'),
  };

  const fmt = {
    cpf: v => mascaras.cpf(v), cnpj: v => mascaras.cnpj(v), doc: v => v ? mascaras.doc(v) : '',
    telefone: v => v ? mascaras.telefone(v) : '',
    cpfOculto: v => { const d = dig(v); return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : ''; },
  };

  return { dig, cpf, cnpj, email, telefone, celular, cep, data, idade, nome, senha, senhaRegras, senhaForca, pix, valor, cor, mascaras, fmt };
})();
