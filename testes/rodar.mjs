// Prumo — teste automático. Abre o aplicativo no modo demonstração (sem banco de dados), cria uma conta com dados
// de exemplo, passa por todas as telas e abas e confere alguns cálculos. Se aparecer qualquer erro, o teste falha.
// Roda sozinho no GitHub a cada publicação (.github/workflows/testes.yml).
import { chromium } from 'playwright';

const BASE = process.env.PRUMO_URL || 'http://localhost:8080/teste-demo.html';
const erros = [], passos = [];
const ok = (cond, msg) => { if (!cond) erros.push('Falhou: ' + msg); else passos.push('ok  ' + msg); };
const espera = ms => new Promise(r => setTimeout(r, ms));

const nav = await chromium.launch();
const pagina = await nav.newPage({ viewport: { width: 1200, height: 800 }, locale: 'pt-BR', timezoneId: 'America/Bahia' });
pagina.on('pageerror', e => erros.push('Erro na página: ' + e.message));
pagina.on('console', m => { if (m.type() === 'error' && !/favicon|serviceWorker|Failed to load resource/i.test(m.text())) erros.push('Console: ' + m.text()); });
pagina.on('dialog', d => d.accept());

try {
  // ---------- cadastro na demonstração
  await pagina.goto(BASE);
  await pagina.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await pagina.goto(BASE);
  await pagina.locator('[data-ir="cadastro"]').first().click();
  const f = pagina.locator('#f-cad');
  await f.locator('[name=nome]').fill('Maria Teste Robô');
  await f.locator('[name=cpf]').fill('52998224725');
  await f.locator('[name=nascimento]').fill('1990-05-10');
  await f.locator('[name=email]').fill('robo@exemplo.com');
  await f.locator('[name=telefone]').fill('71999991234');
  await f.locator('[name=senha]').fill('Kq8#vLz2!pWx7t');
  await f.locator('[name=senha2]').fill('Kq8#vLz2!pWx7t');
  await f.locator('[name=termos]').check();
  await pagina.locator('#b-criar').click();
  await pagina.locator('#guardei').check({ timeout: 15000 });
  await pagina.locator('#cont').click();
  passos.push('ok  conta criada');

  // tela de pagamento da demonstração → simula o PIX confirmado
  for (let i = 0; i < 20; i++) {
    if (await pagina.evaluate(() => typeof App !== 'undefined' && App.db?.contas?.length > 0 && !!document.querySelector('.menu, nav a[href^="#/"]'))) break;
    const jaPaguei = pagina.getByRole('button', { name: /Já paguei/ });
    if (await jaPaguei.count()) await jaPaguei.first().click().catch(() => { });
    const sim = pagina.locator('#simular');
    if (await sim.count()) await sim.click().catch(() => { });
    await espera(700);
  }
  ok(await pagina.evaluate(() => App.db.contas.length > 0), 'aplicativo aberto com os dados de exemplo');

  // ---------- todas as telas e abas
  const rotas = await pagina.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/"]')].map(a => a.getAttribute('href')))]);
  ok(rotas.length >= 8, `menu com ${rotas.length} telas`);
  for (const r of rotas) {
    await pagina.evaluate(h => { location.hash = h; }, r);
    await espera(600);
    const abas = await pagina.locator('main .abas button').count();
    for (let i = 0; i < abas; i++) { await pagina.locator('main .abas button').nth(i).click().catch(() => { }); await espera(300); }
    const quebrou = await pagina.getByText('Algo deu errado nesta tela').count();
    ok(!quebrou, `tela ${r} (${abas} abas) abre sem erro`);
  }

  // ---------- cálculos
  const calc = await pagina.evaluate(async () => {
    const hoje = UI.hoje(), ym = hoje.slice(0, 7), conta = App.contasAtivas()[0];
    const modelo = App.db.lancamentos.find(l => l.tipo === 'despesa' && !l.cartao_id) || {};
    const novo = (extra) => { const l = { ...modelo, ...extra }; delete l.id; delete l.divisao; delete l.recorrencia_id; delete l.serie; return l; };
    const r0 = App.resumoMes(ym).despesas, s0 = App.saldoConta(conta);
    await Dados.inserir('lancamentos', novo({ tipo: 'despesa', descricao: 'Teste do robô', valor: 123.45, data: hoje, data_pagamento: hoje, pago: true, conta_id: conta.id, cartao_id: null, tags: [] }));
    const r1 = App.resumoMes(ym).despesas, s1 = App.saldoConta(conta);
    await Dados.inserir('lancamentos', novo({ tipo: 'despesa', descricao: 'Saldo de fatura', valor: 50, data: hoje, pago: false, conta_id: conta.id, cartao_id: null, tags: ['saldo-fatura'] }));
    const r2 = App.resumoMes(ym).despesas;
    await Dados.inserir('lancamentos', novo({ tipo: 'receita', descricao: 'Receita do robô', valor: 1000, data: hoje, data_pagamento: hoje, pago: true, conta_id: conta.id, cartao_id: null, tags: [] }));
    const s2 = App.saldoConta(conta);
    return { despesaSomou: App.r2(r1 - r0), saldoCaiu: App.r2(s0 - s1), saldoFaturaFora: App.r2(r2 - r1), receitaSomou: App.r2(s2 - s1) };
  });
  ok(calc.despesaSomou === 123.45, `despesa entra no total do mês (${calc.despesaSomou})`);
  ok(calc.saldoCaiu === 123.45, `despesa paga sai do saldo da conta (${calc.saldoCaiu})`);
  ok(calc.saldoFaturaFora === 0, `saldo de fatura parcial não conta como gasto novo (${calc.saldoFaturaFora})`);
  ok(calc.receitaSomou === 1000, `receita recebida entra no saldo (${calc.receitaSomou})`);

  // ---------- idiomas
  // depois de recarregar, a demonstração pode abrir no menu do aplicativo ou na página inicial: vale qualquer uma traduzida
  for (const [cod, certo, errado] of [['en', /Dashboard|Bank-grade protection/, /Proteção de nível bancário|Movimentações/],
                                      ['es', /Panel|Protección de nivel bancario/, /Proteção de nível bancário|Movimentações/]]) {
    await pagina.evaluate(c => localStorage.setItem('prumo_idioma', c), cod);
    await pagina.goto(BASE + '#/painel'); await espera(2000);
    const txt = await pagina.locator('body').innerText();
    ok(certo.test(txt) && !errado.test(txt), `idioma ${cod} traduz a tela` + (certo.test(txt) && !errado.test(txt) ? '' : ' — tela: ' + txt.replace(/\s+/g, ' ').slice(0, 300)));
  }
  await pagina.evaluate(() => localStorage.setItem('prumo_idioma', 'pt'));
} catch (e) {
  erros.push('O teste parou: ' + e.message);
  await pagina.screenshot({ path: 'testes/falha.png', fullPage: true }).catch(() => { });
}
await nav.close();

console.log(passos.join('\n'));
if (erros.length) { console.log('\n' + erros.join('\n')); process.exit(1); }
console.log(`\nTudo certo: ${passos.length} conferências.`);
