/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — listas para os campos (bancos do Brasil, dados de CNPJ), buscadas na BrasilAPI (grátis, pública)
   e guardadas no aparelho para funcionar também sem internet. Nada pessoal é enviado. */
'use strict';
const Listas = (() => {
  const API = 'https://brasilapi.com.br/api';
  // Lista básica (usada enquanto a internet não responde)
  const BANCOS_BASE = ['Banco do Brasil', 'Caixa Econômica Federal', 'Itaú Unibanco', 'Bradesco', 'Santander', 'Nubank', 'Banco Inter', 'C6 Bank',
    'PicPay', 'Mercado Pago', 'PagBank (PagSeguro)', 'BTG Pactual', 'XP Investimentos', 'Banco Original', 'Banco Pan', 'Neon', 'Next', 'Sicoob', 'Sicredi',
    'Banrisul', 'BRB - Banco de Brasília', 'Banco do Nordeste', 'Banco da Amazônia', 'Safra', 'Banco BMG', 'Banco Daycoval', 'Agibank', 'Banestes',
    'Rico', 'Clear', 'Nu Invest', 'Modal', 'Will Bank', 'Stone', 'InfinitePay', 'Ame Digital', 'RecargaPay', 'Banco Votorantim (BV)', 'Cora', 'Unicred', 'Cresol'];
  const NOMES_CARTAO = ['Nubank', 'Itaú', 'Bradesco', 'Santander', 'Banco do Brasil Ourocard', 'Caixa', 'Inter', 'C6 Carbon', 'XP Visa Infinite', 'BTG',
    'Mercado Pago', 'PicPay Card', 'Porto Seguro', 'Credicard', 'Will Bank', 'Neon', 'Next', 'Pan', 'Sicredi', 'Sicoob', 'Renner', 'Riachuelo', 'C&A', 'Magalu', 'Americanas'];
  const CHAVE = 'prumo_lista_bancos', VALIDADE = 30 * 864e5;
  const limpa = s => String(s || '').replace(/\s+/g, ' ').trim();

  let cacheBancos = null;
  function bancos() {
    if (cacheBancos) return cacheBancos;
    try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g?.lista?.length) cacheBancos = g.lista; } catch { }
    return cacheBancos || BANCOS_BASE;
  }
  async function atualizarBancos() {
    try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g && Date.now() - g.em < VALIDADE) return; } catch { }
    if (!navigator.onLine) return;
    try {
      const r = await fetch(API + '/banks/v1', { referrerPolicy: 'no-referrer' });
      if (!r.ok) return;
      const dados = await r.json();
      const nomes = dados.map(b => limpa(b.name || b.fullName)).filter(n => n && n.length <= 60);
      const lista = [...new Set([...BANCOS_BASE, ...nomes])].sort((a, b) => a.localeCompare(b, 'pt-BR'));
      localStorage.setItem(CHAVE, JSON.stringify({ em: Date.now(), lista })); cacheBancos = lista;
    } catch { }
  }

  // Dados públicos de um CNPJ (razão social, nome fantasia, telefone, e-mail) — só quando a pessoa digita um CNPJ
  async function cnpj(num) {
    const d = String(num || '').replace(/\D/g, '');
    if (d.length !== 14 || !navigator.onLine) return null;
    try {
      const r = await fetch(`${API}/cnpj/v1/${d}`, { referrerPolicy: 'no-referrer' });
      if (!r.ok) return null;
      const j = await r.json();
      return { nome: limpa(j.razao_social), fantasia: limpa(j.nome_fantasia), telefone: String(j.ddd_telefone_1 || '').replace(/\D/g, ''), email: limpa(j.email).toLowerCase(), situacao: limpa(j.descricao_situacao_cadastral) };
    } catch { return null; }
  }

  setTimeout(atualizarBancos, 3000);
  return { bancos, nomesCartao: () => NOMES_CARTAO, cnpj, atualizarBancos };
})();
