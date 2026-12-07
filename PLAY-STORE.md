# Como colocar o Prumo na Play Store

O Prumo já está pronto para virar aplicativo da Play Store. O próprio site vira o aplicativo (um “aplicativo web confiável”), então **toda atualização do site chega sozinha no aplicativo da loja**: não precisa mandar versão nova para o Google a cada mudança.

O que já está feito no Prumo:

- Manifesto do aplicativo completo (nome, descrição, ícones, ícone redondo, atalhos).
- Funciona sem internet e tem ícone próprio.
- Página pública da **Política de Privacidade**: https://admvilson.github.io/prumo/privacidade.html
- Página pública de **como excluir a conta**: https://admvilson.github.io/prumo/excluir-conta.html
- Quando o Prumo é aberto pelo aplicativo da loja, ele **esconde o preço e o PIX** e diz para renovar pelo site. Isso é obrigatório: o Google não deixa vender assinatura dentro do aplicativo por outro meio que não seja a cobrança do Google.

---

## Passo 1 — Criar a conta de desenvolvedor no Google (uma vez só)

1. Entre em https://play.google.com/console com a conta Google da empresa.
2. Escolha **Organização** (conta da Vixsul). Para isso o Google pede o número **D-U-N-S** da empresa. Ele é grátis e pode ser pedido em https://www.dnb.com/pt-br (demora alguns dias).
3. Pague a taxa única de **US$ 25** (é a única coisa paga do caminho; não tem mensalidade).
4. Confirme a identidade e o telefone quando o Google pedir.

> Conta de **pessoa física** também funciona, mas o Google exige que 12 pessoas testem o aplicativo por 14 dias antes de publicar. Na conta de organização isso não é exigido.

## Passo 2 — Gerar o pacote do aplicativo (grátis)

1. Entre em https://www.pwabuilder.com
2. No campo do endereço, cole: `https://admvilson.github.io/prumo/` e toque em **Start**.
3. Toque em **Package for stores** → **Android** → **Generate Package**.
4. Antes de gerar, abra **Options** e preencha:
   - **Package ID:** `br.com.vixsul.prumo`
   - **App name:** `Prumo — finanças pessoais` · **Short name:** `Prumo`
   - **Start URL:** `/prumo/?origem=playstore` (é assim que o Prumo sabe que está na loja)
   - **Signing key:** **Create new** (o PWABuilder cria a chave de assinatura)
5. Baixe o arquivo .zip. Dentro dele vem:
   - o arquivo `.aab` (é esse que vai para a Play Store);
   - o arquivo `signing.keystore` e o texto com as senhas da chave → **guarde os dois num lugar seguro (pen drive e nuvem)**. Sem eles não dá para atualizar o aplicativo depois;
   - o arquivo `assetlinks.json`.

## Passo 3 — Ligar o site ao aplicativo (tira a barra de endereço)

O Google confere que o site e o aplicativo são do mesmo dono por um arquivo chamado `assetlinks.json`. Ele precisa ficar em
`https://admvilson.github.io/.well-known/assetlinks.json` (na raiz do endereço, fora da pasta /prumo).

Para isso é preciso um segundo repositório no GitHub chamado **admvilson.github.io**, só com esse arquivo. **Peça ao Claude: “crie o assetlinks do Prumo”** e mande o arquivo `assetlinks.json` que veio no .zip. Ele cria o repositório e confere.

> Depois que o aplicativo estiver na loja, o Google cria uma segunda chave (a “chave de assinatura do app”). Ela aparece no Play Console em **Testar e lançar → Configuração → Integridade do app → Assinatura de apps**. Copie a **Impressão digital do certificado SHA-256** de lá e peça ao Claude para colocar também no `assetlinks.json`. Sem isso, o aplicativo abre com uma barra de endereço em cima.

## Passo 4 — Criar o aplicativo no Play Console

1. **Criar app** → nome `Prumo — finanças pessoais`, idioma Português (Brasil), **App**, **Gratuito** (o download é grátis; o acesso é vendido pelo site).
2. Em **Painel → Configurar seu app**, responda:
   - **Política de Privacidade:** `https://admvilson.github.io/prumo/privacidade.html`
   - **Acesso ao app:** “Todas ou algumas funcionalidades são restritas” → informe um **CPF e senha de teste** com acesso liberado (crie um usuário de teste e libere em Administração → Usuários → Dar mais tempo de acesso).
   - **Anúncios:** Não, o app não tem anúncios.
   - **Classificação de conteúdo:** categoria “Utilitário/Produtividade”; responda “Não” para tudo → fica Livre.
   - **Público-alvo:** 18 anos ou mais.
   - **App de notícias:** Não. **Apps governamentais:** Não.
   - **Recursos financeiros:** marque **“Gestão de finanças pessoais / orçamento”**. Não é banco, empréstimo, nem investimento.
   - **Segurança dos dados:** veja o Passo 5.
   - **Exclusão de conta:** `https://admvilson.github.io/prumo/excluir-conta.html`
3. **Página da loja principal:** descrição curta (até 80 letras), por exemplo:
   `Contas, cartões, metas e orçamento num só lugar. Sem anúncios.`
   Descrição completa: use o texto da página inicial do Prumo.
   Ícone 512×512: `docs/img/icone-512.png`. Imagem de destaque 1024×500 e pelo menos 2 capturas de tela do celular (dá para tirar do modo demonstração; peça ao Claude).

## Passo 5 — Segurança dos dados (respostas)

- **O app coleta ou compartilha dados?** Sim, coleta. **Criptografados em trânsito?** Sim. **O usuário pode pedir exclusão?** Sim.
- **Dados coletados** (todos “obrigatórios” para o funcionamento, **não compartilhados**, finalidade “Funcionalidade do app” e “Gerenciamento da conta”):
  - Informações pessoais: nome, e-mail, telefone, CPF (“Outras informações”), data de nascimento.
  - Informações financeiras: “Outras informações financeiras” (os lançamentos que a pessoa registra) e “Histórico de compras” (pagamento do plano).
  - Fotos: opcional (foto de perfil).
  - Informações e desempenho do app: “Registros de falhas” e “Diagnóstico” (finalidade “Análise”).
- **Compartilhamento:** marque “Não”. Hospedagem e o Mercado Pago contam como “prestadores de serviço”, e o Google não considera isso compartilhamento.

## Passo 6 — Enviar e publicar

1. **Testar e lançar → Produção → Criar nova versão** → envie o arquivo `.aab` do Passo 2.
2. Nome da versão: o mesmo do Prumo (ex.: 2.3.0). Notas: “Primeira versão na Play Store”.
3. **Países:** Brasil (ou todos).
4. **Enviar para revisão.** O Google costuma responder em 1 a 7 dias.

---

## Perguntas comuns

**Preciso mandar versão nova para a loja a cada mudança no Prumo?**
Não. O aplicativo abre o site, então tudo o que for publicado no site já aparece no aplicativo. Só é preciso mandar versão nova se mudar o nome, o ícone ou o endereço.

**E o pagamento do plano?**
Dentro do aplicativo da loja, o Prumo não mostra preço nem PIX: ele explica que a renovação é feita pelo site `admvilson.github.io/prumo`. Quem já tem acesso usa normalmente. Se um dia quiser vender dentro do aplicativo, é preciso usar a cobrança do Google (o Google fica com 15% nas assinaturas).

**E o iPhone (App Store)?**
A Apple cobra US$ 99 por ano e não aceita aplicativos que só abrem um site. No iPhone o caminho continua sendo instalar pelo Safari (Compartilhar → Adicionar à Tela de Início), que é grátis.
