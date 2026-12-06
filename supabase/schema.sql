-- =====================================================================
--  PRUMO — controle financeiro pessoal
--  Banco de dados (Supabase / PostgreSQL). Rodar inteiro no SQL Editor.
--  Pode ser rodado de novo: tudo usa "if not exists" / "or replace".
--
--  Segurança:
--   * Cada pessoa só enxerga e altera os PRÓPRIOS dados (RLS por auth.uid()).
--   * Se a pessoa ligou a verificação em duas etapas, os dados só abrem
--     depois do código do aplicativo autenticador (sessão aal2).
--   * Todos os campos são validados também aqui no banco (CPF, CNPJ,
--     e-mail, telefone, PIX, valores, datas, tamanhos de texto).
--   * Login por CPF com limite de tentativas por CPF e por endereço IP.
--   * Recuperação de senha por código de recuperação (guardado só como hash).
--   * Histórico de atividades (auditoria) gravado por gatilho, sem edição.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 1. Funções de validação
-- ---------------------------------------------------------------------
create or replace function public.so_digitos(t text) returns text
language sql immutable as $$ select regexp_replace(coalesce(t,''), '\D', '', 'g') $$;

create or replace function public.valida_cpf(p text) returns boolean
language plpgsql immutable as $$
declare d text := public.so_digitos(p); s int; r int; i int;
begin
  if length(d) <> 11 or d ~ '^(\d)\1{10}$' then return false; end if;
  s := 0; for i in 1..9 loop s := s + substr(d,i,1)::int * (11-i); end loop;
  r := (s*10) % 11; if r = 10 then r := 0; end if;
  if r <> substr(d,10,1)::int then return false; end if;
  s := 0; for i in 1..10 loop s := s + substr(d,i,1)::int * (12-i); end loop;
  r := (s*10) % 11; if r = 10 then r := 0; end if;
  return r = substr(d,11,1)::int;
end $$;

create or replace function public.valida_cnpj(p text) returns boolean
language plpgsql immutable as $$
declare d text := public.so_digitos(p); s int; r int; i int;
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

create or replace function public.valida_email(p text) returns boolean
language sql immutable as $$
  select p is not null and length(p) <= 254
     and p ~* '^[a-z0-9._%+\-]+@[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9\-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$'
     and p !~ '\.\.'
$$;

-- Telefone brasileiro: DDD válido + 8 dígitos (fixo, começa com 2-5) ou 9 dígitos (celular, começa com 9)
create or replace function public.valida_telefone(p text) returns boolean
language sql immutable as $$
  select public.so_digitos(p) ~ '^(1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])(9\d{8}|[2-5]\d{7})$'
$$;

create or replace function public.valida_pix(p text) returns boolean
language sql immutable as $$
  select p is null or p = ''
      or public.valida_cpf(p) or public.valida_cnpj(p) or public.valida_email(p)
      or (p ~ '^\+55\d{10,11}$' and public.valida_telefone(substr(p,4)))
      or lower(p) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
$$;

create or replace function public.valida_cor(p text) returns boolean
language sql immutable as $$ select p is null or p ~ '^#[0-9A-Fa-f]{6}$' $$;

-- ---------------------------------------------------------------------
-- 2. Tabelas
-- ---------------------------------------------------------------------
create table if not exists public.perfis (
  id          uuid primary key references auth.users(id) on delete cascade,
  nome        text not null check (length(trim(nome)) between 3 and 120 and nome !~ '[0-9<>{}@#$%&*_=+|/\\]'),
  cpf         text not null unique check (cpf ~ '^\d{11}$' and public.valida_cpf(cpf)),
  email       text not null check (public.valida_email(email)),
  telefone    text not null check (telefone ~ '^\d{10,11}$' and public.valida_telefone(telefone)),
  nascimento  date check (nascimento between date '1900-01-01' and date '2100-01-01'),
  prefs       jsonb not null default '{}'::jsonb check (pg_column_size(prefs) < 8000),
  aceite_termos timestamptz not null default now(),
  criado_em   timestamptz not null default now()
);

create table if not exists public.contas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome          text not null check (length(trim(nome)) between 1 and 60),
  tipo          text not null default 'corrente' check (tipo in ('corrente','poupanca','carteira','investimento','outro')),
  banco         text check (banco is null or length(banco) <= 60),
  saldo_inicial numeric(14,2) not null default 0 check (abs(saldo_inicial) < 1000000000000),
  cor           text default '#0E4A5A' check (public.valida_cor(cor)),
  ativa         boolean not null default true,
  criado_em     timestamptz not null default now()
);

create table if not exists public.cartoes (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome            text not null check (length(trim(nome)) between 1 and 60),
  bandeira        text check (bandeira is null or bandeira in ('visa','mastercard','elo','amex','hipercard','outra')),
  limite          numeric(14,2) not null default 0 check (limite >= 0 and limite < 100000000),
  dia_fechamento  int not null check (dia_fechamento between 1 and 31),
  dia_vencimento  int not null check (dia_vencimento between 1 and 31),
  conta_id        uuid references public.contas(id) on delete set null,
  cor             text default '#3A2E6B' check (public.valida_cor(cor)),
  ativo           boolean not null default true,
  criado_em       timestamptz not null default now()
);

create table if not exists public.categorias (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome      text not null check (length(trim(nome)) between 1 and 40),
  tipo      text not null check (tipo in ('receita','despesa')),
  grupo     text check (grupo is null or grupo in ('essencial','estilo','futuro')),
  cor       text default '#5E6B75' check (public.valida_cor(cor)),
  icone     text check (icone is null or length(icone) <= 8),
  ativa     boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (user_id, tipo, nome)
);

create table if not exists public.favorecidos (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome      text not null check (length(trim(nome)) between 2 and 120),
  documento text check (documento is null or (documento ~ '^\d{11}$' and public.valida_cpf(documento))
                                         or (documento ~ '^\d{14}$' and public.valida_cnpj(documento))),
  email     text check (email is null or public.valida_email(email)),
  telefone  text check (telefone is null or (telefone ~ '^\d{10,11}$' and public.valida_telefone(telefone))),
  chave_pix text check (chave_pix is null or (length(chave_pix) <= 77 and public.valida_pix(chave_pix))),
  obs       text check (obs is null or length(obs) <= 500),
  criado_em timestamptz not null default now()
);

create table if not exists public.lancamentos (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo            text not null check (tipo in ('receita','despesa','transferencia','fatura')),
  descricao       text not null check (length(trim(descricao)) between 1 and 120),
  valor           numeric(14,2) not null check (valor > 0 and valor < 1000000000),
  data            date not null check (data between date '1990-01-01' and date '2100-12-31'),
  pago            boolean not null default false,
  data_pagamento  date,
  conta_id        uuid references public.contas(id) on delete cascade,
  conta_destino_id uuid references public.contas(id) on delete cascade,
  cartao_id       uuid references public.cartoes(id) on delete cascade,
  fatura          date,           -- vencimento da fatura do cartão a que a compra pertence
  categoria_id    uuid references public.categorias(id) on delete set null,
  favorecido_id   uuid references public.favorecidos(id) on delete set null,
  grupo           uuid,           -- liga parcelas e repetições
  parcela         int check (parcela is null or parcela between 1 and 420),
  parcelas        int check (parcelas is null or parcelas between 1 and 420),
  tags            text[] not null default '{}' check (cardinality(tags) <= 10),
  obs             text check (obs is null or length(obs) <= 1000),
  fitid           text check (fitid is null or length(fitid) <= 100),  -- código do extrato importado (evita duplicar)
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  constraint lanc_forma check (
    (tipo in ('receita','despesa') and ((conta_id is not null and cartao_id is null) or (conta_id is null and cartao_id is not null and tipo = 'despesa')) and conta_destino_id is null)
    or (tipo = 'transferencia' and conta_id is not null and conta_destino_id is not null and conta_id <> conta_destino_id and cartao_id is null)
    or (tipo = 'fatura' and conta_id is not null and cartao_id is not null and fatura is not null)
  ),
  constraint lanc_cartao_fatura check (cartao_id is null or fatura is not null)
);
create index if not exists lanc_user_data on public.lancamentos(user_id, data);
create index if not exists lanc_grupo on public.lancamentos(grupo);
create unique index if not exists lanc_fitid on public.lancamentos(user_id, conta_id, fitid) where fitid is not null;

create table if not exists public.orcamentos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  categoria_id uuid not null references public.categorias(id) on delete cascade,
  valor        numeric(14,2) not null check (valor > 0 and valor < 100000000),
  criado_em    timestamptz not null default now(),
  unique (user_id, categoria_id)
);

create table if not exists public.metas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome       text not null check (length(trim(nome)) between 2 and 60),
  valor_alvo numeric(14,2) not null check (valor_alvo > 0 and valor_alvo < 1000000000),
  prazo      date check (prazo is null or prazo between date '2000-01-01' and date '2150-12-31'),
  icone      text check (icone is null or length(icone) <= 8),
  cor        text default '#E2A93B' check (public.valida_cor(cor)),
  concluida  boolean not null default false,
  criado_em  timestamptz not null default now()
);

create table if not exists public.aportes (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  meta_id   uuid not null references public.metas(id) on delete cascade,
  valor     numeric(14,2) not null check (valor <> 0 and abs(valor) < 1000000000),
  data      date not null default current_date,
  obs       text check (obs is null or length(obs) <= 200),
  criado_em timestamptz not null default now()
);

create table if not exists public.auditoria (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users(id) on delete cascade,
  acao      text not null,
  tabela    text,
  registro  text,
  ip        text,
  momento   timestamptz not null default now()
);
create index if not exists aud_user on public.auditoria(user_id, momento desc);

-- Tabelas privadas (fora do alcance da API)
create table if not exists privado.tentativas (
  id      bigint generated always as identity primary key,
  chave   text not null,
  sucesso boolean not null,
  momento timestamptz not null default now()
);
create index if not exists tent_chave on privado.tentativas(chave, momento desc);

create table if not exists privado.recuperacao (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  hash       text not null,
  criado_em  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. Funções de apoio à segurança
-- ---------------------------------------------------------------------
create or replace function privado.ip() returns text
language sql stable as $$
  select left(split_part(coalesce(nullif(current_setting('request.headers', true),'')::json->>'x-forwarded-for',''), ',', 1), 64)
$$;

-- Verdadeiro se a sessão atual cumpre a verificação em duas etapas (quando ela estiver ligada)
create or replace function privado.aal_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt()->>'aal','aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;
grant usage on schema privado to authenticated;
revoke all on all functions in schema privado from public, anon;
grant execute on function privado.aal_ok() to authenticated;

create or replace function privado.dono(uid uuid) returns boolean
language sql stable as $$ select uid = auth.uid() and privado.aal_ok() $$;
grant execute on function privado.dono(uuid) to authenticated;

-- Limite de tentativas: no máximo 5 erros por CPF e 20 por IP a cada 15 minutos
create or replace function privado.bloqueado(p_chave text, p_limite int) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) >= p_limite from privado.tentativas
   where chave = p_chave and not sucesso and momento > now() - interval '15 minutes'
$$;

-- ---------------------------------------------------------------------
-- 4. Gatilhos
-- ---------------------------------------------------------------------

-- Novo usuário: cria o perfil (com validação) e as categorias padrão
create or replace function privado.novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.perfis (id, nome, cpf, email, telefone, nascimento)
  values (new.id, trim(m->>'nome'), public.so_digitos(m->>'cpf'), lower(new.email),
          public.so_digitos(m->>'telefone'), nullif(m->>'nascimento','')::date);

  insert into public.categorias (user_id, nome, tipo, grupo, cor, icone) values
   (new.id,'Salário','receita',null,'#1E9E6A','💼'),
   (new.id,'Renda extra','receita',null,'#2BB3A3','✨'),
   (new.id,'Rendimentos','receita',null,'#3A7BD5','📈'),
   (new.id,'Outras receitas','receita',null,'#7A8B94','➕'),
   (new.id,'Moradia','despesa','essencial','#0E4A5A','🏠'),
   (new.id,'Mercado','despesa','essencial','#E2574C','🛒'),
   (new.id,'Transporte','despesa','essencial','#3A7BD5','🚗'),
   (new.id,'Saúde','despesa','essencial','#1E9E6A','🩺'),
   (new.id,'Educação','despesa','essencial','#6B5BD2','📚'),
   (new.id,'Contas da casa','despesa','essencial','#2B8FB3','💡'),
   (new.id,'Restaurantes','despesa','estilo','#E8833A','🍽️'),
   (new.id,'Lazer','despesa','estilo','#D04E8A','🎉'),
   (new.id,'Compras','despesa','estilo','#A2664A','🛍️'),
   (new.id,'Assinaturas','despesa','estilo','#5E6B75','📺'),
   (new.id,'Cuidados pessoais','despesa','estilo','#C9A227','💇'),
   (new.id,'Investimentos','despesa','futuro','#E2A93B','🏦'),
   (new.id,'Dívidas e juros','despesa','essencial','#8C2F39','⚠️'),
   (new.id,'Outras despesas','despesa','estilo','#7A8B94','📦');

  insert into public.contas (user_id, nome, tipo, cor) values (new.id, 'Carteira', 'carteira', '#E2A93B');
  insert into public.auditoria (user_id, acao, ip) values (new.id, 'Conta criada', privado.ip());
  return new;
end $$;

drop trigger if exists prumo_novo_usuario on auth.users;
create trigger prumo_novo_usuario after insert on auth.users
  for each row execute function privado.novo_usuario();

-- Mantém o e-mail do perfil igual ao do login
create or replace function privado.email_alterado() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.perfis set email = lower(new.email) where id = new.id;
  return new;
end $$;
drop trigger if exists prumo_email_alterado on auth.users;
create trigger prumo_email_alterado after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function privado.email_alterado();

-- Ninguém troca o dono de um registro nem o próprio CPF
create or replace function privado.protege() returns trigger
language plpgsql as $$
begin
  if tg_table_name = 'perfis' then
    if new.id <> old.id or new.cpf <> old.cpf or (new.email <> old.email and current_user = 'authenticated') then
      raise exception 'CPF e e-mail não podem ser alterados por aqui';
    end if;
  elsif new.user_id <> old.user_id then
    raise exception 'Operação não permitida';
  end if;
  if tg_table_name = 'lancamentos' then new.atualizado_em := now(); end if;
  return new;
end $$;

-- Garante que contas, cartões, categorias etc. citados num registro sejam do mesmo dono
create or replace function privado.confere_refs() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'lancamentos' then
    if (new.conta_id is not null and not exists (select 1 from public.contas where id = new.conta_id and user_id = new.user_id))
    or (new.conta_destino_id is not null and not exists (select 1 from public.contas where id = new.conta_destino_id and user_id = new.user_id))
    or (new.cartao_id is not null and not exists (select 1 from public.cartoes where id = new.cartao_id and user_id = new.user_id))
    or (new.categoria_id is not null and not exists (select 1 from public.categorias where id = new.categoria_id and user_id = new.user_id))
    or (new.favorecido_id is not null and not exists (select 1 from public.favorecidos where id = new.favorecido_id and user_id = new.user_id)) then
      raise exception 'Referência inválida';
    end if;
  elsif tg_table_name = 'cartoes' then
    if new.conta_id is not null and not exists (select 1 from public.contas where id = new.conta_id and user_id = new.user_id) then
      raise exception 'Referência inválida'; end if;
  elsif tg_table_name = 'orcamentos' then
    if not exists (select 1 from public.categorias where id = new.categoria_id and user_id = new.user_id) then
      raise exception 'Referência inválida'; end if;
  elsif tg_table_name = 'aportes' then
    if not exists (select 1 from public.metas where id = new.meta_id and user_id = new.user_id) then
      raise exception 'Referência inválida'; end if;
  end if;
  return new;
end $$;

-- Histórico de atividades
create or replace function privado.audita() returns trigger
language plpgsql security definer set search_path = '' as $$
declare j jsonb; uid uuid; acao text;
begin
  if tg_op = 'DELETE' then j := to_jsonb(old); else j := to_jsonb(new); end if;
  uid := coalesce((j->>'user_id')::uuid, (j->>'id')::uuid);
  -- quando a conta inteira está sendo excluída, não há o que registrar
  if not exists (select 1 from auth.users where id = uid) then return null; end if;
  acao := case tg_op when 'INSERT' then 'Inclusão' when 'UPDATE' then 'Alteração' else 'Exclusão' end;
  insert into public.auditoria (user_id, acao, tabela, registro, ip)
  values (uid, acao, tg_table_name, j->>'id', privado.ip());
  return null;
exception when others then return null;   -- auditoria nunca impede a operação
end $$;

do $$
declare t text;
begin
  foreach t in array array['contas','cartoes','categorias','favorecidos','lancamentos','orcamentos','metas','aportes','perfis'] loop
    execute format('drop trigger if exists prumo_protege on public.%I', t);
    execute format('create trigger prumo_protege before update on public.%I for each row execute function privado.protege()', t);
    execute format('drop trigger if exists prumo_audita on public.%I', t);
    execute format('create trigger prumo_audita after insert or update or delete on public.%I for each row execute function privado.audita()', t);
  end loop;
  foreach t in array array['lancamentos','cartoes','orcamentos','aportes'] loop
    execute format('drop trigger if exists prumo_refs on public.%I', t);
    execute format('create trigger prumo_refs before insert or update on public.%I for each row execute function privado.confere_refs()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 5. Regras de acesso (RLS)
-- ---------------------------------------------------------------------
alter table public.perfis      enable row level security;
alter table public.contas      enable row level security;
alter table public.cartoes     enable row level security;
alter table public.categorias  enable row level security;
alter table public.favorecidos enable row level security;
alter table public.lancamentos enable row level security;
alter table public.orcamentos  enable row level security;
alter table public.metas       enable row level security;
alter table public.aportes     enable row level security;
alter table public.auditoria   enable row level security;

revoke all on all tables in schema public from anon;
revoke all on all tables in schema privado from anon, authenticated;

drop policy if exists perfil_ver on public.perfis;
create policy perfil_ver on public.perfis for select to authenticated using (privado.dono(id));
drop policy if exists perfil_mudar on public.perfis;
create policy perfil_mudar on public.perfis for update to authenticated using (privado.dono(id)) with check (privado.dono(id));
revoke insert, delete on public.perfis from authenticated;

do $$
declare t text;
begin
  foreach t in array array['contas','cartoes','categorias','favorecidos','lancamentos','orcamentos','metas','aportes'] loop
    execute format('drop policy if exists dono on public.%I', t);
    execute format('create policy dono on public.%I for all to authenticated using (privado.dono(user_id)) with check (privado.dono(user_id))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

drop policy if exists aud_ver on public.auditoria;
create policy aud_ver on public.auditoria for select to authenticated using (privado.dono(user_id));
revoke insert, update, delete on public.auditoria from authenticated;
grant select on public.auditoria to authenticated;
grant select, update on public.perfis to authenticated;

-- ---------------------------------------------------------------------
-- 6. Funções chamadas pelo aplicativo
-- ---------------------------------------------------------------------

-- Login por CPF: confere a senha aqui (com limite de tentativas) e devolve o e-mail de login.
-- A resposta de erro é sempre a mesma, para não revelar se o CPF existe.
create or replace function public.login_cpf(p_cpf text, p_senha text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_cpf text := public.so_digitos(p_cpf); v_ip text := privado.ip(); u record; ok boolean := false;
begin
  if length(coalesce(p_senha,'')) > 128 then return jsonb_build_object('ok', false, 'erro', 'CPF ou senha incorretos.'); end if;
  if privado.bloqueado('cpf:'||v_cpf, 5) or privado.bloqueado('ip:'||v_ip, 20) then
    return jsonb_build_object('ok', false, 'erro', 'Muitas tentativas. Aguarde 15 minutos e tente de novo.');
  end if;
  select au.email, au.encrypted_password into u
    from public.perfis p join auth.users au on au.id = p.id
   where p.cpf = v_cpf and au.deleted_at is null and (au.banned_until is null or au.banned_until < now());
  if found then
    ok := u.encrypted_password = extensions.crypt(p_senha, u.encrypted_password);
  else
    perform extensions.crypt(coalesce(p_senha,''), '$2a$10$abcdefghijklmnopqrstuu');  -- mesmo tempo de resposta
  end if;
  insert into privado.tentativas (chave, sucesso) values ('cpf:'||v_cpf, ok), ('ip:'||v_ip, ok);
  delete from privado.tentativas where momento < now() - interval '2 days';
  if ok then return jsonb_build_object('ok', true, 'email', u.email); end if;
  return jsonb_build_object('ok', false, 'erro', 'CPF ou senha incorretos.');
end $$;

-- Gera um novo código de recuperação (mostrado uma única vez; aqui fica só o hash)
create or replace function public.gerar_codigo_recuperacao() returns text
language plpgsql security definer set search_path = '' as $$
declare cod text; alf text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(16); i int;
begin
  if auth.uid() is null or not privado.aal_ok() then raise exception 'Não autorizado'; end if;
  cod := '';
  for i in 0..15 loop cod := cod || substr(alf, (get_byte(b, i) % 32) + 1, 1); end loop;
  insert into privado.recuperacao (user_id, hash) values (auth.uid(), extensions.crypt(cod, extensions.gen_salt('bf', 10)))
  on conflict (user_id) do update set hash = excluded.hash, criado_em = now();
  insert into public.auditoria (user_id, acao, ip) values (auth.uid(), 'Novo código de recuperação', privado.ip());
  return substr(cod,1,4)||'-'||substr(cod,5,4)||'-'||substr(cod,9,4)||'-'||substr(cod,13,4);
end $$;

-- Redefine a senha com CPF + código de recuperação. O código é trocado depois do uso.
create or replace function public.redefinir_senha(p_cpf text, p_codigo text, p_nova text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_cpf text := public.so_digitos(p_cpf); v_ip text := privado.ip(); v_uid uuid; v_hash text; ok boolean := false;
  v_cod text := upper(regexp_replace(coalesce(p_codigo,''), '[^A-Za-z0-9]', '', 'g'));
begin
  if privado.bloqueado('rec:'||v_cpf, 5) or privado.bloqueado('ip:'||v_ip, 20) then
    return jsonb_build_object('ok', false, 'erro', 'Muitas tentativas. Aguarde 15 minutos e tente de novo.');
  end if;
  if length(coalesce(p_nova,'')) not between 8 and 72 or p_nova !~ '[a-z]' or p_nova !~ '[A-Z]' or p_nova !~ '\d' or p_nova !~ '[^A-Za-z0-9]' then
    return jsonb_build_object('ok', false, 'erro', 'A nova senha não atende às regras de segurança.');
  end if;
  select p.id, r.hash into v_uid, v_hash from public.perfis p join privado.recuperacao r on r.user_id = p.id where p.cpf = v_cpf;
  if found then ok := v_hash = extensions.crypt(v_cod, v_hash);
  else perform extensions.crypt(v_cod, '$2a$10$abcdefghijklmnopqrstuu'); end if;
  insert into privado.tentativas (chave, sucesso) values ('rec:'||v_cpf, ok), ('ip:'||v_ip, ok);
  if not ok then return jsonb_build_object('ok', false, 'erro', 'CPF ou código de recuperação incorretos.'); end if;
  update auth.users set encrypted_password = extensions.crypt(p_nova, extensions.gen_salt('bf', 10)), updated_at = now() where id = v_uid;
  delete from auth.sessions where user_id = v_uid;                     -- encerra as sessões abertas
  delete from privado.recuperacao where user_id = v_uid;               -- o código vale uma vez só
  insert into public.auditoria (user_id, acao, ip) values (v_uid, 'Senha redefinida com código de recuperação', v_ip);
  return jsonb_build_object('ok', true);
end $$;

-- Informa se a pessoa já tem código de recuperação (sem revelar o código)
create or replace function public.tem_codigo_recuperacao() returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object('tem', count(*) > 0, 'criado_em', max(criado_em)) from privado.recuperacao where user_id = auth.uid()
$$;

-- Registra eventos de acesso (entrada, saída, troca de senha, duas etapas)
create or replace function public.registrar_evento(p_acao text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  if p_acao not in ('Entrada no sistema','Saída do sistema','Senha alterada','Duas etapas ligada','Duas etapas desligada','Dados exportados','Saída por inatividade') then return; end if;
  insert into public.auditoria (user_id, acao, ip) values (auth.uid(), p_acao, privado.ip());
end $$;

-- Exclui a conta e TODOS os dados (direito previsto na LGPD). Pede a senha de novo.
create or replace function public.excluir_minha_conta(p_senha text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_hash text;
begin
  if auth.uid() is null or not privado.aal_ok() then return jsonb_build_object('ok', false, 'erro', 'Não autorizado.'); end if;
  if privado.bloqueado('del:'||auth.uid()::text, 5) then return jsonb_build_object('ok', false, 'erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  select encrypted_password into v_hash from auth.users where id = auth.uid();
  if v_hash is null or v_hash <> extensions.crypt(coalesce(p_senha,''), v_hash) then
    insert into privado.tentativas (chave, sucesso) values ('del:'||auth.uid()::text, false);
    return jsonb_build_object('ok', false, 'erro', 'Senha incorreta.');
  end if;
  delete from auth.users where id = auth.uid();
  return jsonb_build_object('ok', true);
end $$;

-- Usado pelo GitHub para manter o projeto gratuito ativo
create or replace function public.ping() returns text language sql as $$ select 'ok' $$;

revoke all on function public.login_cpf(text,text) from public;
revoke all on function public.redefinir_senha(text,text,text) from public;
revoke all on function public.gerar_codigo_recuperacao() from public, anon;
revoke all on function public.tem_codigo_recuperacao() from public, anon;
revoke all on function public.registrar_evento(text) from public, anon;
revoke all on function public.excluir_minha_conta(text) from public, anon;
grant execute on function public.login_cpf(text,text) to anon, authenticated;
grant execute on function public.redefinir_senha(text,text,text) to anon, authenticated;
grant execute on function public.gerar_codigo_recuperacao() to authenticated;
grant execute on function public.tem_codigo_recuperacao() to authenticated;
grant execute on function public.registrar_evento(text) to authenticated;
grant execute on function public.excluir_minha_conta(text) to authenticated;
grant execute on function public.ping() to anon, authenticated;

-- Funções internas: só as usadas pelas regras de acesso ficam liberadas
revoke all on all functions in schema privado from public, anon, authenticated;
grant execute on function privado.aal_ok() to authenticated;
grant execute on function privado.dono(uuid) to authenticated;

-- Fim. Confira em "Authentication > Sign In / Providers > Email": "Confirm email" desligado
-- e "Minimum password length" = 8 com letras maiúsculas, minúsculas, números e símbolos.
