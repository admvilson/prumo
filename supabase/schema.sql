-- =====================================================================
--  PRUMO — controle financeiro pessoal (versão 2: com venda de acesso)
--  Tudo fica no esquema "prumo" (e no privado "prumo_privado"), separado de
--  qualquer outro sistema que use o mesmo projeto do Supabase.
--  Rodar inteiro no SQL Editor. Pode ser rodado de novo.
--
--  Depois de rodar:
--   1. Settings > API (Data API) > Exposed schemas: acrescentar  prumo
--   2. Authentication > Sign In / Providers > Email: "Confirm email" DESLIGADO
--   3. Anotar o código de administrador que aparece no fim (use no cadastro)
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;
create schema if not exists prumo;
create schema if not exists prumo_privado;
revoke all on schema prumo_privado from public, anon, authenticated;
grant usage on schema prumo to anon, authenticated;
grant usage on schema prumo_privado to authenticated;

-- ---------------------------------------------------------------------
-- 1. Validações
-- ---------------------------------------------------------------------
create or replace function prumo.so_digitos(t text) returns text
language sql immutable as $$ select regexp_replace(coalesce(t,''), '\D', '', 'g') $$;

create or replace function prumo.valida_cpf(p text) returns boolean
language plpgsql immutable as $$
declare d text := prumo.so_digitos(p); s int; r int; i int;
begin
  if length(d) <> 11 or d ~ '^(\d)\1{10}$' then return false; end if;
  s := 0; for i in 1..9 loop s := s + substr(d,i,1)::int * (11-i); end loop;
  r := (s*10) % 11; if r = 10 then r := 0; end if;
  if r <> substr(d,10,1)::int then return false; end if;
  s := 0; for i in 1..10 loop s := s + substr(d,i,1)::int * (12-i); end loop;
  r := (s*10) % 11; if r = 10 then r := 0; end if;
  return r = substr(d,11,1)::int;
end $$;

create or replace function prumo.valida_cnpj(p text) returns boolean
language plpgsql immutable as $$
declare d text := prumo.so_digitos(p); s int; r int; i int;
  p1 int[] := array[5,4,3,2,9,8,7,6,5,4,3,2];
  p2 int[] := array[6,5,4,3,2,9,8,7,6,5,4,3,2];
begin
  if length(d) <> 14 or d ~ '^(\d)\1{13}$' then return false; end if;
  s := 0; for i in 1..12 loop s := s + substr(d,i,1)::int * p1[i]; end loop;
  r := s % 11; r := case when r < 2 then 0 else 11 - r end;
  if r <> substr(d,13,1)::int then return false; end if;
  s := 0; for i in 1..13 loop s := s + substr(d,i,1)::int * p2[i]; end loop;
  r := s % 11; r := case when r < 2 then 0 else 11 - r end;
  return r = substr(d,14,1)::int;
end $$;

create or replace function prumo.valida_email(p text) returns boolean
language sql immutable as $$
  select p is not null and length(p) <= 254
     and p ~* '^[a-z0-9._%+\-]+@[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$'
     and p !~ '\.\.'
$$;

create or replace function prumo.valida_telefone(p text) returns boolean
language sql immutable as $$
  select prumo.so_digitos(p) ~ '^(1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])(9\d{8}|[2-5]\d{7})$'
$$;

create or replace function prumo.valida_pix(p text) returns boolean
language sql immutable as $$
  select p is null or p = ''
      or prumo.valida_cpf(p) or prumo.valida_cnpj(p) or prumo.valida_email(p)
      or (p ~ '^\+55\d{10,11}$' and prumo.valida_telefone(substr(p,4)))
      or lower(p) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
$$;

create or replace function prumo.valida_cor(p text) returns boolean
language sql immutable as $$ select p is null or p ~ '^#[0-9A-Fa-f]{6}$' $$;

-- ---------------------------------------------------------------------
-- 2. Tabelas
-- ---------------------------------------------------------------------
create table if not exists prumo.perfis (
  id          uuid primary key references auth.users(id) on delete cascade,
  nome        text not null check (length(trim(nome)) between 3 and 120 and nome !~ '[0-9<>{}@#$%&*_=+|/\\]'),
  cpf         text not null unique check (cpf ~ '^\d{11}$' and prumo.valida_cpf(cpf)),
  email       text not null check (prumo.valida_email(email)),
  telefone    text not null check (telefone ~ '^\d{10,11}$' and prumo.valida_telefone(telefone)),
  nascimento  date check (nascimento between date '1900-01-01' and date '2100-01-01'),
  status      text not null default 'pendente' check (status in ('pendente','ativo','bloqueado')),
  acesso_ate  date,                -- null = vitalício (quando ativo)
  admin       boolean not null default false,
  origem      text check (origem in ('pix','codigo','admin')),
  prefs       jsonb not null default '{}'::jsonb check (pg_column_size(prefs) < 8000),
  aceite_termos timestamptz not null default now(),
  criado_em   timestamptz not null default now()
);

create table if not exists prumo.contas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome          text not null check (length(trim(nome)) between 1 and 60),
  tipo          text not null default 'corrente' check (tipo in ('corrente','poupanca','carteira','investimento','outro')),
  banco         text check (banco is null or length(banco) <= 60),
  saldo_inicial numeric(14,2) not null default 0 check (abs(saldo_inicial) < 1000000000000),
  cor           text default '#16325C' check (prumo.valida_cor(cor)),
  ativa         boolean not null default true,
  criado_em     timestamptz not null default now()
);

create table if not exists prumo.cartoes (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome            text not null check (length(trim(nome)) between 1 and 60),
  bandeira        text check (bandeira is null or bandeira in ('visa','mastercard','elo','amex','hipercard','outra')),
  limite          numeric(14,2) not null default 0 check (limite >= 0 and limite < 100000000),
  dia_fechamento  int not null check (dia_fechamento between 1 and 31),
  dia_vencimento  int not null check (dia_vencimento between 1 and 31),
  conta_id        uuid references prumo.contas(id) on delete set null,
  cor             text default '#3A2E6B' check (prumo.valida_cor(cor)),
  ativo           boolean not null default true,
  criado_em       timestamptz not null default now()
);

create table if not exists prumo.categorias (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome      text not null check (length(trim(nome)) between 1 and 40),
  tipo      text not null check (tipo in ('receita','despesa')),
  grupo     text check (grupo is null or grupo in ('essencial','estilo','futuro')),
  natureza  text check (natureza is null or natureza in ('fixo','variavel')),
  cor       text default '#5E6B75' check (prumo.valida_cor(cor)),
  icone     text check (icone is null or length(icone) <= 8),
  ativa     boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (user_id, tipo, nome)
);

create table if not exists prumo.favorecidos (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome      text not null check (length(trim(nome)) between 2 and 120),
  documento text check (documento is null or (documento ~ '^\d{11}$' and prumo.valida_cpf(documento))
                                         or (documento ~ '^\d{14}$' and prumo.valida_cnpj(documento))),
  email     text check (email is null or prumo.valida_email(email)),
  telefone  text check (telefone is null or (telefone ~ '^\d{10,11}$' and prumo.valida_telefone(telefone))),
  chave_pix text check (chave_pix is null or (length(chave_pix) <= 77 and prumo.valida_pix(chave_pix))),
  obs       text check (obs is null or length(obs) <= 500),
  criado_em timestamptz not null default now()
);

create table if not exists prumo.lancamentos (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo            text not null check (tipo in ('receita','despesa','transferencia','fatura')),
  descricao       text not null check (length(trim(descricao)) between 1 and 120),
  valor           numeric(14,2) not null check (valor > 0 and valor < 1000000000),
  data            date not null check (data between date '1990-01-01' and date '2100-12-31'),
  pago            boolean not null default false,
  data_pagamento  date,
  conta_id        uuid references prumo.contas(id) on delete cascade,
  conta_destino_id uuid references prumo.contas(id) on delete cascade,
  cartao_id       uuid references prumo.cartoes(id) on delete cascade,
  fatura          date,
  categoria_id    uuid references prumo.categorias(id) on delete set null,
  favorecido_id   uuid references prumo.favorecidos(id) on delete set null,
  natureza        text check (natureza is null or natureza in ('fixo','variavel')),
  grupo           uuid,
  parcela         int check (parcela is null or parcela between 1 and 420),
  parcelas        int check (parcelas is null or parcelas between 1 and 420),
  tags            text[] not null default '{}' check (cardinality(tags) <= 10),
  obs             text check (obs is null or length(obs) <= 1000),
  fitid           text check (fitid is null or length(fitid) <= 100),
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  constraint lanc_forma check (
    (tipo in ('receita','despesa') and ((conta_id is not null and cartao_id is null) or (conta_id is null and cartao_id is not null and tipo = 'despesa')) and conta_destino_id is null)
    or (tipo = 'transferencia' and conta_id is not null and conta_destino_id is not null and conta_id <> conta_destino_id and cartao_id is null)
    or (tipo = 'fatura' and conta_id is not null and cartao_id is not null and fatura is not null)
  ),
  constraint lanc_cartao_fatura check (cartao_id is null or fatura is not null)
);
create index if not exists lanc_user_data on prumo.lancamentos(user_id, data);
create index if not exists lanc_grupo on prumo.lancamentos(grupo);
create unique index if not exists lanc_fitid on prumo.lancamentos(user_id, conta_id, fitid) where fitid is not null;

create table if not exists prumo.orcamentos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  categoria_id uuid not null references prumo.categorias(id) on delete cascade,
  valor        numeric(14,2) not null check (valor > 0 and valor < 100000000),
  criado_em    timestamptz not null default now(),
  unique (user_id, categoria_id)
);

create table if not exists prumo.metas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome       text not null check (length(trim(nome)) between 2 and 60),
  valor_alvo numeric(14,2) not null check (valor_alvo > 0 and valor_alvo < 1000000000),
  prazo      date check (prazo is null or prazo between date '2000-01-01' and date '2150-12-31'),
  icone      text check (icone is null or length(icone) <= 8),
  cor        text default '#D4A537' check (prumo.valida_cor(cor)),
  concluida  boolean not null default false,
  criado_em  timestamptz not null default now()
);

create table if not exists prumo.aportes (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  meta_id   uuid not null references prumo.metas(id) on delete cascade,
  valor     numeric(14,2) not null check (valor <> 0 and abs(valor) < 1000000000),
  data      date not null default current_date,
  obs       text check (obs is null or length(obs) <= 200),
  conta_id  uuid references prumo.contas(id) on delete set null,   -- de qual conta o dinheiro saiu (ou para onde voltou)
  criado_em timestamptz not null default now()
);
alter table prumo.aportes add column if not exists conta_id uuid references prumo.contas(id) on delete set null;

create table if not exists prumo.auditoria (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users(id) on delete cascade,
  acao      text not null,
  tabela    text,
  registro  text,
  ip        text,
  momento   timestamptz not null default now()
);
create index if not exists aud_user on prumo.auditoria(user_id, momento desc);

-- ---------- Venda de acesso ----------
create table if not exists prumo.config_venda (
  id          int primary key default 1 check (id = 1),
  preco       numeric(10,2) not null default 29.90 check (preco >= 1 and preco < 100000),
  meses       int not null default 12 check (meses between 0 and 120),   -- 0 = vitalício
  chave_pix   text check (chave_pix is null or prumo.valida_pix(chave_pix)),
  recebedor   text check (recebedor is null or length(recebedor) between 3 and 25),
  cidade      text check (cidade is null or length(cidade) between 2 and 15),
  whatsapp    text check (whatsapp is null or prumo.valida_telefone(whatsapp)),
  aberto      boolean not null default true,   -- aceitar novos cadastros pagos
  atualizado_em timestamptz not null default now()
);
insert into prumo.config_venda (id) values (1) on conflict do nothing;

create table if not exists prumo.pagamentos (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  txid          text not null unique check (txid ~ '^[A-Z0-9]{10,25}$'),
  valor         numeric(10,2) not null check (valor > 0),
  meses         int not null check (meses between 0 and 120),
  status        text not null default 'aguardando' check (status in ('aguardando','informado','confirmado','recusado','cancelado')),
  informado_em  timestamptz,
  obs_cliente   text check (obs_cliente is null or length(obs_cliente) <= 300),
  confirmado_em timestamptz,
  confirmado_por uuid references auth.users(id) on delete set null,
  criado_em     timestamptz not null default now()
);
create index if not exists pag_user on prumo.pagamentos(user_id, criado_em desc);

create table if not exists prumo.codigos (
  codigo     text primary key check (codigo ~ '^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  meses      int not null default 12 check (meses between 0 and 120),
  torna_admin boolean not null default false,
  obs        text check (obs is null or length(obs) <= 120),
  criado_por uuid references auth.users(id) on delete set null,
  criado_em  timestamptz not null default now(),
  usado_por  uuid references auth.users(id) on delete set null,
  usado_em   timestamptz,
  cancelado  boolean not null default false
);

create table if not exists prumo_privado.tentativas (
  id bigint generated always as identity primary key, chave text not null, sucesso boolean not null, momento timestamptz not null default now()
);
create index if not exists tent_chave on prumo_privado.tentativas(chave, momento desc);
create table if not exists prumo_privado.recuperacao (
  user_id uuid primary key references auth.users(id) on delete cascade, hash text not null, criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. Apoio à segurança
-- ---------------------------------------------------------------------
create or replace function prumo_privado.ip() returns text
language sql stable as $$
  select left(split_part(coalesce(nullif(current_setting('request.headers', true),'')::json->>'x-forwarded-for',''), ',', 1), 64)
$$;

create or replace function prumo_privado.aal_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt()->>'aal','aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;

-- Acesso liberado: pago (ou com código), dentro da validade e não bloqueado
create or replace function prumo_privado.acesso_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from prumo.perfis p where p.id = auth.uid() and p.status = 'ativo' and (p.acesso_ate is null or p.acesso_ate >= current_date))
$$;

create or replace function prumo_privado.dono(uid uuid) returns boolean
language sql stable as $$ select uid = auth.uid() and prumo_privado.aal_ok() and prumo_privado.acesso_ok() $$;

create or replace function prumo_privado.eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select prumo_privado.aal_ok() and exists (select 1 from prumo.perfis p where p.id = auth.uid() and p.admin and p.status = 'ativo')
$$;

create or replace function prumo_privado.bloqueado(p_chave text, p_limite int) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) >= p_limite from prumo_privado.tentativas where chave = p_chave and not sucesso and momento > now() - interval '15 minutes'
$$;

create or replace function prumo_privado.txid() returns text
language plpgsql as $$
declare alf text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(14); s text := 'PRUMO'; i int;
begin for i in 0..13 loop s := s || substr(alf, (get_byte(b, i) % 32) + 1, 1); end loop; return s; end $$;

create or replace function prumo_privado.novo_codigo() returns text
language plpgsql as $$
declare alf text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(12); s text := ''; i int;
begin
  for i in 0..11 loop s := s || substr(alf, (get_byte(b, i) % 32) + 1, 1); end loop;
  return substr(s,1,4)||'-'||substr(s,5,4)||'-'||substr(s,9,4);
end $$;

-- ---------------------------------------------------------------------
-- 4. Gatilhos
-- ---------------------------------------------------------------------
-- Novo usuário do Prumo (os de outros sistemas no mesmo projeto são ignorados)
create or replace function prumo_privado.novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); c record; v_cod text; cfg record;
begin
  if coalesce(m->>'app','') <> 'prumo' then return new; end if;
  v_cod := upper(nullif(trim(m->>'codigo'),''));
  select * into cfg from prumo.config_venda where id = 1;

  insert into prumo.perfis (id, nome, cpf, email, telefone, nascimento, status, origem)
  values (new.id, trim(m->>'nome'), prumo.so_digitos(m->>'cpf'), lower(new.email), prumo.so_digitos(m->>'telefone'),
          nullif(m->>'nascimento','')::date, 'pendente', case when v_cod is null then 'pix' else 'codigo' end);

  if v_cod is not null then
    -- usa o código uma única vez (a linha fica travada até o fim da transação)
    update prumo.codigos set usado_por = new.id, usado_em = now()
     where codigo = v_cod and usado_por is null and not cancelado
     returning * into c;
    if not found then raise exception 'CODIGO_INVALIDO'; end if;
    update prumo.perfis set status = 'ativo', admin = c.torna_admin, origem = case when c.torna_admin then 'admin' else 'codigo' end,
           acesso_ate = case when c.meses = 0 then null else current_date + make_interval(months => c.meses) end
     where id = new.id;
  else
    if not cfg.aberto then raise exception 'VENDAS_FECHADAS'; end if;
    insert into prumo.pagamentos (user_id, txid, valor, meses) values (new.id, prumo_privado.txid(), cfg.preco, cfg.meses);
  end if;

  insert into prumo.categorias (user_id, nome, tipo, grupo, natureza, cor, icone) values
   (new.id,'Salário','receita',null,'fixo','#0F9D74','💼'),
   (new.id,'Renda extra','receita',null,'variavel','#2BB3A3','✨'),
   (new.id,'Rendimentos','receita',null,'variavel','#3A7BD5','📈'),
   (new.id,'Outras receitas','receita',null,'variavel','#7A8B94','➕'),
   (new.id,'Moradia','despesa','essencial','fixo','#16325C','🏠'),
   (new.id,'Mercado','despesa','essencial','variavel','#E0524A','🛒'),
   (new.id,'Transporte','despesa','essencial','variavel','#3A7BD5','🚗'),
   (new.id,'Saúde','despesa','essencial','fixo','#0F9D74','🩺'),
   (new.id,'Educação','despesa','essencial','fixo','#6B5BD2','📚'),
   (new.id,'Contas da casa','despesa','essencial','fixo','#2B8FB3','💡'),
   (new.id,'Restaurantes','despesa','estilo','variavel','#E8833A','🍽️'),
   (new.id,'Lazer','despesa','estilo','variavel','#D04E8A','🎉'),
   (new.id,'Compras','despesa','estilo','variavel','#A2664A','🛍️'),
   (new.id,'Assinaturas','despesa','estilo','fixo','#5E6B75','📺'),
   (new.id,'Cuidados pessoais','despesa','estilo','variavel','#C9A227','💇'),
   (new.id,'Dívidas e juros','despesa','essencial','fixo','#8C2F39','⚠️'),
   (new.id,'Outras despesas','despesa','estilo','variavel','#7A8B94','📦');
  insert into prumo.contas (user_id, nome, tipo, cor) values (new.id, 'Carteira', 'carteira', '#D4A537');
  insert into prumo.auditoria (user_id, acao, ip) values (new.id, 'Conta criada' || case when v_cod is null then ' (aguardando pagamento)' else ' com código de acesso' end, prumo_privado.ip());
  return new;
end $$;

drop trigger if exists prumo_novo_usuario on auth.users;
create trigger prumo_novo_usuario after insert on auth.users
  for each row execute function prumo_privado.novo_usuario();

create or replace function prumo_privado.email_alterado() returns trigger
language plpgsql security definer set search_path = '' as $$
begin update prumo.perfis set email = lower(new.email) where id = new.id; return new; end $$;
drop trigger if exists prumo_email_alterado on auth.users;
create trigger prumo_email_alterado after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function prumo_privado.email_alterado();

-- O usuário não muda dono, CPF, status, validade nem vira administrador sozinho
create or replace function prumo_privado.protege() returns trigger
language plpgsql as $$
begin
  if tg_table_name = 'perfis' then
    if new.id <> old.id or new.cpf <> old.cpf then raise exception 'CPF não pode ser alterado'; end if;
    if current_user = 'authenticated' and (new.email <> old.email or new.status <> old.status or new.admin <> old.admin
       or new.acesso_ate is distinct from old.acesso_ate or new.origem is distinct from old.origem) then
      raise exception 'Operação não permitida';
    end if;
  elsif new.user_id <> old.user_id then
    raise exception 'Operação não permitida';
  end if;
  if tg_table_name = 'lancamentos' then new.atualizado_em := now(); end if;
  return new;
end $$;

create or replace function prumo_privado.confere_refs() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'lancamentos' then
    if (new.conta_id is not null and not exists (select 1 from prumo.contas where id = new.conta_id and user_id = new.user_id))
    or (new.conta_destino_id is not null and not exists (select 1 from prumo.contas where id = new.conta_destino_id and user_id = new.user_id))
    or (new.cartao_id is not null and not exists (select 1 from prumo.cartoes where id = new.cartao_id and user_id = new.user_id))
    or (new.categoria_id is not null and not exists (select 1 from prumo.categorias where id = new.categoria_id and user_id = new.user_id))
    or (new.favorecido_id is not null and not exists (select 1 from prumo.favorecidos where id = new.favorecido_id and user_id = new.user_id)) then
      raise exception 'Referência inválida';
    end if;
  elsif tg_table_name = 'cartoes' then
    if new.conta_id is not null and not exists (select 1 from prumo.contas where id = new.conta_id and user_id = new.user_id) then raise exception 'Referência inválida'; end if;
  elsif tg_table_name = 'orcamentos' then
    if not exists (select 1 from prumo.categorias where id = new.categoria_id and user_id = new.user_id) then raise exception 'Referência inválida'; end if;
  elsif tg_table_name = 'aportes' then
    if not exists (select 1 from prumo.metas where id = new.meta_id and user_id = new.user_id)
    or (new.conta_id is not null and not exists (select 1 from prumo.contas where id = new.conta_id and user_id = new.user_id)) then raise exception 'Referência inválida'; end if;
  end if;
  return new;
end $$;

create or replace function prumo_privado.audita() returns trigger
language plpgsql security definer set search_path = '' as $$
declare j jsonb; uid uuid; acao text;
begin
  if tg_op = 'DELETE' then j := to_jsonb(old); else j := to_jsonb(new); end if;
  uid := coalesce((j->>'user_id')::uuid, (j->>'id')::uuid);
  if not exists (select 1 from auth.users where id = uid) then return null; end if;
  acao := case tg_op when 'INSERT' then 'Inclusão' when 'UPDATE' then 'Alteração' else 'Exclusão' end;
  insert into prumo.auditoria (user_id, acao, tabela, registro, ip) values (uid, acao, tg_table_name, j->>'id', prumo_privado.ip());
  return null;
exception when others then return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['contas','cartoes','categorias','favorecidos','lancamentos','orcamentos','metas','aportes','perfis'] loop
    execute format('drop trigger if exists prumo_protege on prumo.%I', t);
    execute format('create trigger prumo_protege before update on prumo.%I for each row execute function prumo_privado.protege()', t);
    execute format('drop trigger if exists prumo_audita on prumo.%I', t);
    execute format('create trigger prumo_audita after insert or update or delete on prumo.%I for each row execute function prumo_privado.audita()', t);
  end loop;
  foreach t in array array['lancamentos','cartoes','orcamentos','aportes'] loop
    execute format('drop trigger if exists prumo_refs on prumo.%I', t);
    execute format('create trigger prumo_refs before insert or update on prumo.%I for each row execute function prumo_privado.confere_refs()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 5. Regras de acesso (RLS)
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['perfis','contas','cartoes','categorias','favorecidos','lancamentos','orcamentos','metas','aportes','auditoria','config_venda','pagamentos','codigos'] loop
    execute format('alter table prumo.%I enable row level security', t);
    execute format('revoke all on prumo.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['contas','cartoes','categorias','favorecidos','lancamentos','orcamentos','metas','aportes'] loop
    execute format('drop policy if exists dono on prumo.%I', t);
    execute format('create policy dono on prumo.%I for all to authenticated using (prumo_privado.dono(user_id)) with check (prumo_privado.dono(user_id))', t);
    execute format('grant select, insert, update, delete on prumo.%I to authenticated', t);
  end loop;
end $$;
revoke all on all tables in schema prumo_privado from anon, authenticated;

-- O próprio perfil: sempre visível ao dono (mesmo aguardando pagamento), para mostrar a situação
drop policy if exists perfil_ver on prumo.perfis;
create policy perfil_ver on prumo.perfis for select to authenticated using (id = auth.uid() and prumo_privado.aal_ok());
drop policy if exists perfil_mudar on prumo.perfis;
create policy perfil_mudar on prumo.perfis for update to authenticated using (id = auth.uid() and prumo_privado.aal_ok()) with check (id = auth.uid());
grant select, update (nome, telefone, nascimento, prefs) on prumo.perfis to authenticated;

drop policy if exists aud_ver on prumo.auditoria;
create policy aud_ver on prumo.auditoria for select to authenticated using (user_id = auth.uid() and prumo_privado.aal_ok());
grant select on prumo.auditoria to authenticated;

drop policy if exists pag_ver on prumo.pagamentos;
create policy pag_ver on prumo.pagamentos for select to authenticated using (user_id = auth.uid() and prumo_privado.aal_ok());
grant select on prumo.pagamentos to authenticated;
-- config_venda e codigos: só por funções (nenhum acesso direto)

-- ---------------------------------------------------------------------
-- 6. Funções do aplicativo
-- ---------------------------------------------------------------------
create or replace function prumo.login_cpf(p_cpf text, p_senha text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_cpf text := prumo.so_digitos(p_cpf); v_ip text := prumo_privado.ip(); u record; ok boolean := false;
begin
  if length(coalesce(p_senha,'')) > 128 then return jsonb_build_object('ok', false, 'erro', 'CPF ou senha incorretos.'); end if;
  if prumo_privado.bloqueado('cpf:'||v_cpf, 5) or prumo_privado.bloqueado('ip:'||v_ip, 20) then
    return jsonb_build_object('ok', false, 'erro', 'Muitas tentativas. Aguarde 15 minutos e tente de novo.');
  end if;
  select au.email, au.encrypted_password into u from prumo.perfis p join auth.users au on au.id = p.id
   where p.cpf = v_cpf and au.deleted_at is null and (au.banned_until is null or au.banned_until < now()) and p.status <> 'bloqueado';
  if found then ok := u.encrypted_password = extensions.crypt(p_senha, u.encrypted_password);
  else perform extensions.crypt(coalesce(p_senha,''), '$2a$10$abcdefghijklmnopqrstuu'); end if;
  insert into prumo_privado.tentativas (chave, sucesso) values ('cpf:'||v_cpf, ok), ('ip:'||v_ip, ok);
  delete from prumo_privado.tentativas where momento < now() - interval '2 days';
  if ok then return jsonb_build_object('ok', true, 'email', u.email); end if;
  return jsonb_build_object('ok', false, 'erro', 'CPF ou senha incorretos.');
end $$;

-- Confere um código de convite antes do cadastro (limite de tentativas por IP)
create or replace function prumo.verificar_codigo(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_ip text := prumo_privado.ip(); c record; achou boolean;
begin
  if prumo_privado.bloqueado('cod:'||v_ip, 10) then return jsonb_build_object('ok', false, 'erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  select * into c from prumo.codigos where codigo = upper(trim(p_codigo)) and usado_por is null and not cancelado;
  achou := found;
  insert into prumo_privado.tentativas (chave, sucesso) values ('cod:'||v_ip, achou);
  if not achou then return jsonb_build_object('ok', false, 'erro', 'Código inválido ou já utilizado.'); end if;
  return jsonb_build_object('ok', true, 'meses', c.meses);
end $$;

-- Dados públicos da venda (preço, plano) para a página inicial
create or replace function prumo.config_publica() returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object('preco', preco, 'meses', meses, 'aberto', aberto and chave_pix is not null, 'whatsapp', whatsapp) from prumo.config_venda where id = 1
$$;

-- Situação do acesso + dados para o PIX do pagamento em aberto
create or replace function prumo.minha_situacao() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p record; cfg record; v_pg jsonb;
begin
  if auth.uid() is null then return null; end if;
  select * into p from prumo.perfis where id = auth.uid();
  if not found then return jsonb_build_object('status', 'sem_perfil'); end if;
  select * into cfg from prumo.config_venda where id = 1;
  select jsonb_build_object('id', g.id, 'txid', g.txid, 'valor', g.valor, 'meses', g.meses, 'status', g.status, 'criado_em', g.criado_em) into v_pg
    from prumo.pagamentos g where g.user_id = auth.uid() and g.status in ('aguardando','informado') order by g.criado_em desc limit 1;
  return jsonb_build_object('status', p.status, 'acesso_ate', p.acesso_ate, 'admin', p.admin,
    'liberado', p.status = 'ativo' and (p.acesso_ate is null or p.acesso_ate >= current_date),
    'pagamento', v_pg,
    'pix', jsonb_build_object('chave', cfg.chave_pix, 'recebedor', cfg.recebedor, 'cidade', cfg.cidade, 'whatsapp', cfg.whatsapp));
end $$;

-- Cliente avisa que pagou (o administrador confere no extrato e confirma)
create or replace function prumo.informar_pagamento(p_obs text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false); end if;
  update prumo.pagamentos set status = 'informado', informado_em = now(), obs_cliente = left(p_obs, 300)
   where user_id = auth.uid() and status = 'aguardando';
  insert into prumo.auditoria (user_id, acao, ip) values (auth.uid(), 'Informou pagamento PIX', prumo_privado.ip());
  return jsonb_build_object('ok', true);
end $$;

-- Renovar: cria uma nova cobrança (se não houver uma em aberto)
create or replace function prumo.renovar_acesso() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cfg record;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false); end if;
  if exists (select 1 from prumo.pagamentos where user_id = auth.uid() and status in ('aguardando','informado')) then return jsonb_build_object('ok', true); end if;
  select * into cfg from prumo.config_venda where id = 1;
  insert into prumo.pagamentos (user_id, txid, valor, meses) values (auth.uid(), prumo_privado.txid(), cfg.preco, cfg.meses);
  return jsonb_build_object('ok', true);
end $$;

-- Usar um código de acesso numa conta já criada (renovação gratuita)
create or replace function prumo.usar_codigo(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_ip text := prumo_privado.ip(); c record; atual date;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'erro', 'Não autorizado.'); end if;
  if prumo_privado.bloqueado('cod:'||v_ip, 10) then return jsonb_build_object('ok', false, 'erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  update prumo.codigos set usado_por = auth.uid(), usado_em = now() where codigo = upper(trim(p_codigo)) and usado_por is null and not cancelado returning * into c;
  if not found then
    insert into prumo_privado.tentativas (chave, sucesso) values ('cod:'||v_ip, false);
    return jsonb_build_object('ok', false, 'erro', 'Código inválido ou já utilizado.');
  end if;
  select acesso_ate into atual from prumo.perfis where id = auth.uid();
  update prumo.perfis set status = 'ativo', admin = admin or c.torna_admin,
    acesso_ate = case when c.meses = 0 then null else greatest(coalesce(atual, current_date), current_date) + make_interval(months => c.meses) end
   where id = auth.uid() and status <> 'bloqueado';
  update prumo.pagamentos set status = 'cancelado' where user_id = auth.uid() and status in ('aguardando','informado');
  insert into prumo.auditoria (user_id, acao, ip) values (auth.uid(), 'Acesso liberado com código', v_ip);
  return jsonb_build_object('ok', true);
end $$;

create or replace function prumo.gerar_codigo_recuperacao() returns text
language plpgsql security definer set search_path = '' as $$
declare cod text; alf text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(16); i int;
begin
  if auth.uid() is null or not prumo_privado.aal_ok() then raise exception 'Não autorizado'; end if;
  cod := ''; for i in 0..15 loop cod := cod || substr(alf, (get_byte(b, i) % 32) + 1, 1); end loop;
  insert into prumo_privado.recuperacao (user_id, hash) values (auth.uid(), extensions.crypt(cod, extensions.gen_salt('bf', 10)))
  on conflict (user_id) do update set hash = excluded.hash, criado_em = now();
  insert into prumo.auditoria (user_id, acao, ip) values (auth.uid(), 'Novo código de recuperação', prumo_privado.ip());
  return substr(cod,1,4)||'-'||substr(cod,5,4)||'-'||substr(cod,9,4)||'-'||substr(cod,13,4);
end $$;

create or replace function prumo.redefinir_senha(p_cpf text, p_codigo text, p_nova text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_cpf text := prumo.so_digitos(p_cpf); v_ip text := prumo_privado.ip(); v_uid uuid; v_hash text; ok boolean := false;
  v_cod text := upper(regexp_replace(coalesce(p_codigo,''), '[^A-Za-z0-9]', '', 'g'));
begin
  if prumo_privado.bloqueado('rec:'||v_cpf, 5) or prumo_privado.bloqueado('ip:'||v_ip, 20) then
    return jsonb_build_object('ok', false, 'erro', 'Muitas tentativas. Aguarde 15 minutos e tente de novo.');
  end if;
  if length(coalesce(p_nova,'')) not between 8 and 72 or p_nova !~ '[a-z]' or p_nova !~ '[A-Z]' or p_nova !~ '\d' or p_nova !~ '[^A-Za-z0-9]' then
    return jsonb_build_object('ok', false, 'erro', 'A nova senha não atende às regras de segurança.');
  end if;
  select p.id, r.hash into v_uid, v_hash from prumo.perfis p join prumo_privado.recuperacao r on r.user_id = p.id where p.cpf = v_cpf;
  if found then ok := v_hash = extensions.crypt(v_cod, v_hash); else perform extensions.crypt(v_cod, '$2a$10$abcdefghijklmnopqrstuu'); end if;
  insert into prumo_privado.tentativas (chave, sucesso) values ('rec:'||v_cpf, ok), ('ip:'||v_ip, ok);
  if not ok then return jsonb_build_object('ok', false, 'erro', 'CPF ou código de recuperação incorretos.'); end if;
  update auth.users set encrypted_password = extensions.crypt(p_nova, extensions.gen_salt('bf', 10)), updated_at = now() where id = v_uid;
  delete from auth.sessions where user_id = v_uid;
  delete from prumo_privado.recuperacao where user_id = v_uid;
  insert into prumo.auditoria (user_id, acao, ip) values (v_uid, 'Senha redefinida com código de recuperação', v_ip);
  return jsonb_build_object('ok', true);
end $$;

create or replace function prumo.tem_codigo_recuperacao() returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object('tem', count(*) > 0, 'criado_em', max(criado_em)) from prumo_privado.recuperacao where user_id = auth.uid()
$$;

create or replace function prumo.registrar_evento(p_acao text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  if p_acao not in ('Entrada no sistema','Saída do sistema','Senha alterada','Duas etapas ligada','Duas etapas desligada','Dados exportados','Saída por inatividade') then return; end if;
  insert into prumo.auditoria (user_id, acao, ip) values (auth.uid(), p_acao, prumo_privado.ip());
end $$;

create or replace function prumo.excluir_minha_conta(p_senha text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_hash text;
begin
  if auth.uid() is null or not prumo_privado.aal_ok() then return jsonb_build_object('ok', false, 'erro', 'Não autorizado.'); end if;
  if prumo_privado.bloqueado('del:'||auth.uid()::text, 5) then return jsonb_build_object('ok', false, 'erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  select encrypted_password into v_hash from auth.users where id = auth.uid();
  if v_hash is null or v_hash <> extensions.crypt(coalesce(p_senha,''), v_hash) then
    insert into prumo_privado.tentativas (chave, sucesso) values ('del:'||auth.uid()::text, false);
    return jsonb_build_object('ok', false, 'erro', 'Senha incorreta.');
  end if;
  delete from auth.users where id = auth.uid();
  return jsonb_build_object('ok', true);
end $$;

create or replace function prumo.ping() returns text language sql as $$ select 'ok' $$;

-- ---------------------------------------------------------------------
-- 7. Funções do ADMINISTRADOR (não dão acesso às finanças de ninguém)
-- ---------------------------------------------------------------------
create or replace function prumo.adm_resumo() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  return jsonb_build_object(
    'ativos', (select count(*) from prumo.perfis where status = 'ativo' and (acesso_ate is null or acesso_ate >= current_date)),
    'pendentes', (select count(*) from prumo.perfis where status = 'pendente'),
    'vencendo', (select count(*) from prumo.perfis where status = 'ativo' and acesso_ate between current_date and current_date + 15),
    'vencidos', (select count(*) from prumo.perfis where status = 'ativo' and acesso_ate < current_date),
    'a_confirmar', (select count(*) from prumo.pagamentos where status in ('aguardando','informado')),
    'receita_total', (select coalesce(sum(valor),0) from prumo.pagamentos where status = 'confirmado'),
    'receita_mes', (select coalesce(sum(valor),0) from prumo.pagamentos where status = 'confirmado' and confirmado_em >= date_trunc('month', now())),
    'codigos_livres', (select count(*) from prumo.codigos where usado_por is null and not cancelado),
    'config', (select to_jsonb(c) from prumo.config_venda c where id = 1));
end $$;

create or replace function prumo.adm_usuarios() returns setof jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  return query select jsonb_build_object('id', p.id, 'nome', p.nome, 'cpf', p.cpf, 'email', p.email, 'telefone', p.telefone, 'status', p.status,
      'acesso_ate', p.acesso_ate, 'admin', p.admin, 'origem', p.origem, 'criado_em', p.criado_em,
      'ultimo_acesso', (select max(momento) from prumo.auditoria a where a.user_id = p.id and a.acao = 'Entrada no sistema'))
    from prumo.perfis p order by p.criado_em desc limit 2000;
end $$;

create or replace function prumo.adm_pagamentos() returns setof jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  return query select to_jsonb(g) || jsonb_build_object('nome', p.nome, 'cpf', p.cpf, 'telefone', p.telefone)
    from prumo.pagamentos g join prumo.perfis p on p.id = g.user_id order by (g.status in ('informado','aguardando')) desc, g.criado_em desc limit 1000;
end $$;

create or replace function prumo.adm_confirmar_pagamento(p_id uuid, p_aprovar boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g record; atual date;
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  select * into g from prumo.pagamentos where id = p_id and status in ('aguardando','informado') for update;
  if not found then return jsonb_build_object('ok', false, 'erro', 'Pagamento não encontrado ou já tratado.'); end if;
  if not p_aprovar then
    update prumo.pagamentos set status = 'recusado', confirmado_em = now(), confirmado_por = auth.uid() where id = p_id;
    return jsonb_build_object('ok', true);
  end if;
  update prumo.pagamentos set status = 'confirmado', confirmado_em = now(), confirmado_por = auth.uid() where id = p_id;
  select acesso_ate into atual from prumo.perfis where id = g.user_id;
  update prumo.perfis set status = case when status = 'bloqueado' then status else 'ativo' end,
    acesso_ate = case when g.meses = 0 then null else greatest(coalesce(atual, current_date), current_date) + make_interval(months => g.meses) end
   where id = g.user_id;
  insert into prumo.auditoria (user_id, acao) values (g.user_id, 'Pagamento confirmado: acesso liberado');
  return jsonb_build_object('ok', true);
end $$;

create or replace function prumo.adm_gerar_codigos(p_qtd int, p_meses int, p_obs text) returns setof text
language plpgsql security definer set search_path = '' as $$
declare i int; c text;
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  if p_qtd not between 1 and 100 or p_meses not between 0 and 120 then raise exception 'Quantidade ou meses inválidos'; end if;
  for i in 1..p_qtd loop
    loop c := prumo_privado.novo_codigo(); exit when not exists (select 1 from prumo.codigos where codigo = c); end loop;
    insert into prumo.codigos (codigo, meses, obs, criado_por) values (c, p_meses, left(nullif(trim(p_obs),''), 120), auth.uid());
    return next c;
  end loop;
end $$;

create or replace function prumo.adm_codigos() returns setof jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  return query select to_jsonb(c) || jsonb_build_object('usado_nome', p.nome) from prumo.codigos c left join prumo.perfis p on p.id = c.usado_por
   where not c.torna_admin order by c.criado_em desc limit 2000;
end $$;

create or replace function prumo.adm_cancelar_codigo(p_codigo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  update prumo.codigos set cancelado = true where codigo = p_codigo and usado_por is null;
end $$;

create or replace function prumo.adm_usuario_acao(p_id uuid, p_acao text, p_meses int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare atual date;
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  if p_id = auth.uid() and p_acao = 'bloquear' then return jsonb_build_object('ok', false, 'erro', 'Você não pode bloquear a si mesmo.'); end if;
  select acesso_ate into atual from prumo.perfis where id = p_id;
  if p_acao = 'bloquear' then update prumo.perfis set status = 'bloqueado' where id = p_id;
  elsif p_acao = 'desbloquear' then update prumo.perfis set status = 'ativo' where id = p_id;
  elsif p_acao = 'estender' and p_meses between 0 and 120 then
    update prumo.perfis set status = 'ativo', acesso_ate = case when p_meses = 0 then null else greatest(coalesce(atual, current_date), current_date) + make_interval(months => p_meses) end where id = p_id;
  else return jsonb_build_object('ok', false, 'erro', 'Ação inválida.'); end if;
  insert into prumo.auditoria (user_id, acao) values (p_id, 'Administrador: ' || p_acao);
  return jsonb_build_object('ok', true);
end $$;

create or replace function prumo.adm_salvar_config(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  update prumo.config_venda set preco = (p->>'preco')::numeric, meses = (p->>'meses')::int, chave_pix = nullif(p->>'chave_pix',''),
    recebedor = nullif(p->>'recebedor',''), cidade = nullif(p->>'cidade',''), whatsapp = nullif(prumo.so_digitos(p->>'whatsapp'),''),
    aberto = coalesce((p->>'aberto')::boolean, true), atualizado_em = now() where id = 1;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- 8. Permissões das funções
-- ---------------------------------------------------------------------
revoke all on all functions in schema prumo from public, anon, authenticated;
revoke all on all functions in schema prumo_privado from public, anon, authenticated;
grant execute on function prumo_privado.aal_ok(), prumo_privado.acesso_ok(), prumo_privado.dono(uuid) to authenticated;
grant execute on function prumo.so_digitos(text), prumo.valida_cpf(text), prumo.valida_cnpj(text), prumo.valida_email(text),
  prumo.valida_telefone(text), prumo.valida_pix(text), prumo.valida_cor(text) to anon, authenticated;
grant execute on function prumo.login_cpf(text,text), prumo.redefinir_senha(text,text,text), prumo.verificar_codigo(text),
  prumo.config_publica(), prumo.ping() to anon, authenticated;
grant execute on function prumo.minha_situacao(), prumo.informar_pagamento(text), prumo.renovar_acesso(), prumo.usar_codigo(text),
  prumo.gerar_codigo_recuperacao(), prumo.tem_codigo_recuperacao(), prumo.registrar_evento(text), prumo.excluir_minha_conta(text),
  prumo.adm_resumo(), prumo.adm_usuarios(), prumo.adm_pagamentos(), prumo.adm_confirmar_pagamento(uuid,boolean),
  prumo.adm_gerar_codigos(int,int,text), prumo.adm_codigos(), prumo.adm_cancelar_codigo(text), prumo.adm_usuario_acao(uuid,text,int),
  prumo.adm_salvar_config(jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- 9. Código do ADMINISTRADOR (dono do sistema). Use no cadastro, em "Tenho um código".
--    Só é criado se ainda não existir nenhum administrador nem código de administrador livre.
-- ---------------------------------------------------------------------
do $$
declare c text;
begin
  if not exists (select 1 from prumo.perfis where admin) and not exists (select 1 from prumo.codigos where torna_admin and usado_por is null and not cancelado) then
    c := prumo_privado.novo_codigo();
    insert into prumo.codigos (codigo, meses, torna_admin, obs) values (c, 0, true, 'Administrador');
  end if;
end $$;
select codigo as "CÓDIGO DO ADMINISTRADOR (anote)" from prumo.codigos where torna_admin and usado_por is null and not cancelado;
