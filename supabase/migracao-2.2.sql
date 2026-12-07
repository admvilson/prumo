-- Prumo 2.2 — © 2026 Vixsul Empreendimentos LTDA (CNPJ 64.518.375/0001-20). Todos os direitos reservados.
-- Dívidas, bens (patrimônio), repetição mensal sem fim e cobrança personalizada pelo administrador.

-- 1. Lançamento que se repete todo mês, sem data para acabar
alter table prumo.lancamentos add column if not exists recorrente boolean not null default false;

-- 2. Dívidas (empréstimos, financiamentos, cheque especial…)
create table if not exists prumo.dividas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome        text not null check (length(trim(nome)) between 2 and 60),
  credor      text check (credor is null or length(credor) <= 80),
  tipo        text not null default 'emprestimo' check (tipo in ('emprestimo','financiamento','consignado','cheque_especial','cartao','pessoa','outro')),
  saldo       numeric(14,2) not null check (saldo >= 0 and saldo < 1000000000),
  taxa        numeric(7,4) not null default 0 check (taxa >= 0 and taxa <= 100),
  parcela     numeric(14,2) not null default 0 check (parcela >= 0 and parcela < 1000000000),
  dia         int check (dia is null or dia between 1 and 31),
  obs         text check (obs is null or length(obs) <= 500),
  quitada     boolean not null default false,
  criado_em   timestamptz not null default now()
);

-- 3. Bens (imóveis, veículos e outros) para o patrimônio
create table if not exists prumo.bens (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome        text not null check (length(trim(nome)) between 2 and 60),
  tipo        text not null default 'outro' check (tipo in ('imovel','veiculo','empresa','eletronico','outro')),
  valor       numeric(14,2) not null check (valor > 0 and valor < 1000000000),
  obs         text check (obs is null or length(obs) <= 500),
  criado_em   timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['dividas','bens'] loop
    execute format('drop trigger if exists prumo_protege on prumo.%I', t);
    execute format('create trigger prumo_protege before update on prumo.%I for each row execute function prumo_privado.protege()', t);
    execute format('drop trigger if exists prumo_audita on prumo.%I', t);
    execute format('create trigger prumo_audita after insert or update or delete on prumo.%I for each row execute function prumo_privado.audita()', t);
    execute format('alter table prumo.%I enable row level security', t);
    execute format('revoke all on prumo.%I from anon, authenticated', t);
    execute format('drop policy if exists dono on prumo.%I', t);
    execute format('create policy dono on prumo.%I for all to authenticated using (prumo_privado.dono(user_id)) with check (prumo_privado.dono(user_id))', t);
    execute format('grant select, insert, update, delete on prumo.%I to authenticated', t);
  end loop;
end $$;

-- 4. Cobrança personalizada: o administrador define o valor (com desconto) e o tempo de acesso de um cliente
alter table prumo.pagamentos add column if not exists obs_admin text check (obs_admin is null or length(obs_admin) <= 200);

create or replace function prumo.adm_cobrar(p_id uuid, p_valor numeric, p_meses int, p_obs text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  if p_valor is null or p_valor <= 0 or p_valor >= 100000000 then return jsonb_build_object('ok', false, 'erro', 'Valor inválido.'); end if;
  if p_meses not between 0 and 120 then return jsonb_build_object('ok', false, 'erro', 'Prazo inválido.'); end if;
  if not exists (select 1 from prumo.perfis where id = p_id) then return jsonb_build_object('ok', false, 'erro', 'Cliente não encontrado.'); end if;
  update prumo.pagamentos set status = 'cancelado' where user_id = p_id and status in ('aguardando','informado');
  insert into prumo.pagamentos (user_id, txid, valor, meses, obs_admin) values (p_id, prumo_privado.txid(), round(p_valor, 2), p_meses, left(nullif(trim(p_obs),''), 200));
  insert into prumo.auditoria (user_id, acao) values (p_id, 'Administrador gerou cobrança de R$ ' || to_char(p_valor, 'FM999G999G990D00'));
  return jsonb_build_object('ok', true);
end $$;
revoke all on function prumo.adm_cobrar(uuid,numeric,int,text) from public, anon, authenticated;
grant execute on function prumo.adm_cobrar(uuid,numeric,int,text) to authenticated;

-- 5. A situação do cliente mostra também a observação da cobrança
create or replace function prumo.minha_situacao() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p record; cfg record; v_pg jsonb;
begin
  if auth.uid() is null then return null; end if;
  select * into p from prumo.perfis where id = auth.uid();
  if not found then return jsonb_build_object('status', 'sem_perfil'); end if;
  select * into cfg from prumo.config_venda where id = 1;
  select jsonb_build_object('id', g.id, 'txid', g.txid, 'valor', g.valor, 'meses', g.meses, 'status', g.status, 'criado_em', g.criado_em, 'obs_admin', g.obs_admin) into v_pg
    from prumo.pagamentos g where g.user_id = auth.uid() and g.status in ('aguardando','informado') order by g.criado_em desc limit 1;
  return jsonb_build_object('status', p.status, 'acesso_ate', p.acesso_ate, 'admin', p.admin,
    'liberado', p.status = 'ativo' and (p.acesso_ate is null or p.acesso_ate >= current_date),
    'pagamento', v_pg,
    'pix', jsonb_build_object('chave', cfg.chave_pix, 'recebedor', cfg.recebedor, 'cidade', cfg.cidade, 'whatsapp', cfg.whatsapp));
end $$;

notify pgrst, 'reload schema';
