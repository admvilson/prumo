# Prumo — controle financeiro pessoal

Aplicativo de finanças pessoais, feito para funcionar no computador e no celular (pode ser instalado na tela inicial). Versão 2.0.

- **Site:** pasta `docs/` (publicada pelo GitHub Pages, grátis)
- **Banco de dados:** Supabase, plano grátis — estrutura completa em `supabase/schema.sql`
- **Identidade visual:** `docs/marca.html`

## O que o aplicativo faz
Painel com saldo real e previsto, saúde financeira (nota de 0 a 100), conquistas e sequência de dias · **custos fixos × variáveis** (no painel, nos lançamentos e no relatório próprio, com ponto de equilíbrio) · lançamentos de receitas, despesas e transferências (parcelados e repetidos) · contas e cartões de crédito com faturas calculadas sozinhas · contas a pagar e a receber (lista e calendário) · orçamento por categoria com alertas · metas com aportes · relatórios com planilha CSV e impressão/PDF · importação de extrato OFX/CSV · simuladores · categorias e favorecidos (CPF/CNPJ, PIX) · tema claro/escuro · esconder valores.

## Venda (só entra quem paga ou tem código)
- A conta só é criada de duas formas: **pagando por PIX** ou com um **código de cadastro grátis** gerado pelo administrador.
- Cada código vale para **uma única pessoa** (o banco garante isso, mesmo com dois cadastros ao mesmo tempo).
- O PIX é gerado no próprio aplicativo (QR code e “copia e cola” do Banco Central), **sem taxa**. O administrador confere o PIX no banco e clica em **Confirmar** na tela **Administração**; o acesso é liberado na hora.
- Na tela **Administração**: resumo de vendas, pagamentos a conferir, gerar/cancelar códigos, liberar tempo ou bloquear usuários, preço e chave PIX. O administrador **não vê** as finanças de ninguém.

## Segurança
- Login por **CPF + senha**; senha forte obrigatória; limite de 5 erros por CPF e 20 por endereço a cada 15 minutos.
- Senhas e códigos guardados só como hash (bcrypt).
- Regras de acesso no banco (RLS): cada pessoa só lê e altera os próprios dados, e só enquanto o acesso estiver ativo e válido.
- O usuário não consegue mudar sozinho a própria situação, validade ou permissão de administrador.
- Verificação em duas etapas opcional (aplicativo autenticador).
- Validação de CPF, CNPJ, e-mail, celular, PIX, datas e valores no aplicativo **e** no banco.
- Histórico de atividades, saída automática por inatividade, CSP, SRI, proteção contra fórmulas em CSV.
- LGPD: baixar todos os dados e excluir a conta pelo próprio aplicativo.

## Ligar ao banco de dados (sem criar projeto novo)
O plano grátis do Supabase permite só 2 projetos. O Prumo fica **dentro de um projeto que já existe**, em áreas separadas (`prumo` e `prumo_privado`), sem tocar nas tabelas dos outros sistemas.
1. No projeto escolhido, abrir **SQL Editor**, colar `supabase/schema.sql` e clicar em **Run**. No fim aparece o **código de administrador** — guarde.
2. Em **Project Settings → Data API → Exposed schemas**: acrescentar `prumo`.
3. Em **Authentication → Sign In / Providers → Email**: desligar **Confirm email**.
4. Copiar a **Project URL** e a chave **anon / publishable** para `docs/js/config.js` e publicar.
5. Criar a sua conta no site usando **Tenho um código** com o código de administrador. Depois, em **Administração → Preço e PIX**, colocar o preço e a sua chave PIX.

Sem esses dados, o aplicativo abre em **modo demonstração** (dados só no navegador; código de teste `DEMO-PRUM-2026`).

## Testar no computador
`serve.ps1` abre o aplicativo em http://localhost:8430.
