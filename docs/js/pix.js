/*! Prumo — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados. Software proprietário: proibida a cópia, modificação ou distribuição sem autorização escrita. */
/* Prumo — gera o "PIX copia e cola" (BR Code do Banco Central) e o QR code, sem serviço externo */
'use strict';
const Pix = (() => {
  const limpa = (s, n) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .\-]/g, '').toUpperCase().trim().slice(0, n);
  const campo = (id, v) => id + String(v.length).padStart(2, '0') + v;
  function crc16(s) {
    let c = 0xFFFF;
    for (let i = 0; i < s.length; i++) {
      c ^= s.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
    return c.toString(16).toUpperCase().padStart(4, '0');
  }
  // chave: CPF/CNPJ só números, e-mail, +55DDDNUMERO ou aleatória
  function copiaECola({ chave, nome, cidade, valor, txid }) {
    const conta = campo('00', 'br.gov.bcb.pix') + campo('01', chave);
    let s = campo('00', '01') + campo('26', conta) + campo('52', '0000') + campo('53', '986') +
      (valor ? campo('54', Number(valor).toFixed(2)) : '') + campo('58', 'BR') + campo('59', limpa(nome, 25) || 'RECEBEDOR') +
      campo('60', limpa(cidade, 15) || 'BRASIL') + campo('62', campo('05', (txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***'));
    s += '6304';
    return s + crc16(s);
  }
  function qrSvg(texto, tamanho = 220) {
    const q = qrcode(0, 'M'); q.addData(texto); q.make();
    const n = q.getModuleCount(), m = 2, t = n + m * 2;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m},${r + m}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" width="${tamanho}" height="${tamanho}" shape-rendering="crispEdges" role="img" aria-label="QR code do PIX"><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="#0B1B33"/></svg>`;
  }
  return { copiaECola, qrSvg, crc16 };
})();
