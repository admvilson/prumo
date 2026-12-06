# Prumo — controle financeiro pessoal

Aplicativo gratuito de finanças pessoais, feito para funcionar no computador e no celular (pode ser instalado na tela inicial).

- **Site:** pasta `docs/` (publicada pelo GitHub Pages, grátis)
- **Banco de dados:** Supabase, plano grátis — estrutura completa em `supabase/schema.sql`
- **Identidade visual:** `docs/marca.html`

## O que o aplicativo faz
Painel com saldo real e previsto · lançamentos de receitas, despesas e transferências (parcelados e repetidos) · contas e cartões de crédito com faturas calculadas sozinhas e pagamento de fatura · contas a pagar e a receber (lista e calendário) · orçamento por categoria com alertas · metas com aportes · relatórios (categorias, fluxo de caixa, patrimônio, regra 50-30-20, favorecidos) com planilha CSV e impressão/PDF · importação de extrato OFX/CSV · simuladores (investimento, financiamento Price/SAC, à vista × parcelado, reserva de emergência) · categorias e favorecidos (CPF/CNPJ, PIX) · tema claro/escuro · esconder valores.

## Segurança
- Login por **CPF + senha**; senha forte obrigatória; limite de 5 erros por CPF e 20 por endereço a cada 15 minutos.
- Senhas e códigos de recuperação guardados só como hash (bcrypt).
- Regras de acesso no banco (RLS): cada pessoa só lê e altera os próprios dados.
- Verificação em duas etapas opcional (aplicativo autenticador).
- Validação de CPF, CNPJ, e-mail, celular, PIX, datas e valores no aplicativo **e** no banco.
- Histórico de atividades gravado pelo banco, saída automática por inatividade, política de segurança de conteúdo (CSP), biblioteca externa com selo de integridade (SRI), proteção contra fórmulas em CSV.
- LGPD: baixar todos os dados e excluir a conta pelo próprio aplicativo.

## Ligar ao banco de dados
1. Criar um projeto no Supabase (grátis).
2. Rodar `supabase/schema.sql` no **SQL Editor**.
3. Em **Authentication → Sign In / Providers → Email**: desligar **Confirm email**; senha mínima 8 com letras, números e símbolos.
4. Copiar a **Project URL** e a chave **anon / publishable** para `docs/js/config.js`.

Sem esses dados, o aplicativo abre em **modo demonstração** (dados só no navegador).

## Testar no computador
`serve.ps1` abre o aplicativo em http://localhost:8430.
