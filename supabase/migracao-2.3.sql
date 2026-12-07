-- =====================================================================
-- Prumo 2.3 — conta da família, divisão de lançamentos, rendimentos,
-- registro de erros do aplicativo e PIX automático (Mercado Pago)
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

-- 1. Lançamento dividido em várias categorias (as partes ficam ligadas)
alter table prumo.lancamentos add column if not exists divisao uuid;
create index if not exists lanc_divisao on prumo.lancamentos(divisao) where divisao is not null;

-- 2. Rendimento de investimento (entra na meta sem sair de nenhuma conta)
alter table prumo.aportes add column if not exists rendimento boolean not null default false;

-- ---------------------------------------------------------------------
-- 3. CONTA DA FAMÍLIA
-- Quem entra na família passa a ver e lançar nas finanças de quem convidou
-- (o "dono"). Os dados próprios ficam guardados e voltam se sair da família.
-- ---------------------------------------------------------------------
create table if not exists prumo.familia (
  membro    uuid primary key references auth.users(id) on delete cascade,
  dono      uuid not null references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now(),
  check (membro <> dono)
);
create index if not exists familia_dono on prumo.familia(dono);

create table if not exists prumo_privado.convites_familia (
  codigo    text primary key,
  dono      uuid not null references auth.users(id) on delete cascade,
  expira    timestamptz not null default now() + interval '48 hours',
  usado_por uuid references auth.users(id) on delete set null
);

alter table prumo.familia enable row level security;
revoke all on prumo.familia from anon, authenticated;

-- De quem são as finanças que esta pessoa está usando (a própria ou a do dono da família)
create or replace function prumo_privado.espaco() returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce((select f.dono from prumo.familia f where f.membro = auth.uid()), auth.uid())
$$;
grant execute on function prumo_privado.espaco() to authenticated;

-- Acesso liberado: o próprio plano ou o plano do dono da família
create or replace function prumo_privado.acesso_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from prumo.perfis p where p.id = auth.uid() and p.status = 'ativo' and (p.acesso_ate is null or p.acesso_ate >= current_date))
      or (prumo_privado.espaco() <> auth.uid()
          and not exists (select 1 from prumo.perfis p where p.id = auth.uid() and p.status = 'bloqueado')
          and exists (select 1 from prumo.perfis d where d.id = prumo_privado.espaco() and d.status = 'ativo' and (d.acesso_ate is null or d.acesso_ate >= current_date)))
$$;

create or replace function prumo_privado.dono(uid uuid) returns boolean
language sql stable as $$ select uid = prumo_privado.espaco() and prumo_privado.aal_ok() and prumo_privado.acesso_ok() $$;

-- novos registros vão para o espaço certo (o próprio ou o da família)
do $$
declare t text;
begin
  foreach t in array array['contas','cartoes','categorias','favorecidos','lancamentos','orcamentos','metas','aportes','dividas','bens'] loop
    execute format('alter table prumo.%I alter column user_id set default prumo_privado.espaco()', t);
  end loop;
end $$;

create or replace function prumo.familia_info() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_dono uuid;
begin
  if auth.uid() is null then return null; end if;
  select dono into v_dono from prumo.familia where membro = auth.uid();
  if v_dono is not null then
    return jsonb_build_object('papel', 'membro', 'espaco', v_dono,
      'dono_nome', (select nome from prumo.perfis where id = v_dono));
  end if;
  return jsonb_build_object('papel', case when exists (select 1 from prumo.familia where dono = auth.uid()) then 'dono' else null end,
    'espaco', auth.uid(),
    'membros', coalesce((select jsonb_agg(jsonb_build_object('id', f.membro, 'nome', p.nome, 'desde', f.criado_em) order by f.criado_em)
                         from prumo.familia f join prumo.perfis p on p.id = f.membro where f.dono = auth.uid()), '[]'::jsonb));
end $$;

create or replace function prumo.familia_convidar() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_cod text;
begin
  if auth.uid() is null or not prumo_privado.aal_ok() then return jsonb_build_object('ok', false, 'erro', 'Não autorizado.'); end if;
  if exists (select 1 from prumo.familia where membro = auth.uid()) then return jsonb_build_object('ok', false, 'erro', 'Você já participa da família de outra pessoa. Saia dela para criar a sua.'); end if;
  if (select count(*) from prumo.familia where dono = auth.uid()) >= 4 then return jsonb_build_object('ok', false, 'erro', 'A família já tem o máximo de 4 pessoas convidadas.'); end if;
  delete from prumo_privado.convites_familia where dono = auth.uid() and usado_por is null;
  v_cod := upper(substr(md5(gen_random_uuid()::text), 1, 4) || '-' || substr(md5(gen_random_uuid()::text), 1, 4));
  insert into prumo_privado.convites_familia (codigo, dono) values (v_cod, auth.uid());
  insert into prumo.auditoria (user_id, acao) values (auth.uid(), 'Convite de família gerado');
  return jsonb_build_object('ok', true, 'codigo', v_cod, 'expira', now() + interval '48 hours');
end $$;

create or replace function prumo.familia_entrar(p_codigo text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record;
begin
  if auth.uid() is null or not prumo_privado.aal_ok() then return jsonb_build_object('ok', false, 'erro', 'Não autorizado.'); end if;
  if prumo_privado.bloqueado('fam:'||auth.uid()::text, 8) then return jsonb_build_object('ok', false, 'erro', 'Muitas tentativas. Aguarde 15 minutos.'); end if;
  select * into c from prumo_privado.convites_familia where codigo = upper(trim(p_codigo)) and usado_por is null and expira > now() for update;
  if not found then
    insert into prumo_privado.tentativas (chave, sucesso) values ('fam:'||auth.uid()::text, false);
    return jsonb_build_object('ok', false, 'erro', 'Código inválido ou vencido. Peça um novo a quem convidou.');
  end if;
  if c.dono = auth.uid() then return jsonb_build_object('ok', false, 'erro', 'Esse convite é seu. Envie para a pessoa que vai entrar.'); end if;
  if exists (select 1 from prumo.familia where dono = auth.uid()) then return jsonb_build_object('ok', false, 'erro', 'Você já tem pessoas na sua família. Remova-as antes de entrar em outra.'); end if;
  if exists (select 1 from prumo.familia where membro = c.dono) then return jsonb_build_object('ok', false, 'erro', 'Quem convidou participa de outra família.'); end if;
  if (select count(*) from prumo.familia where dono = c.dono) >= 4 then return jsonb_build_object('ok', false, 'erro', 'Essa família já está completa.'); end if;
  insert into prumo.familia (membro, dono) values (auth.uid(), c.dono) on conflict (membro) do update set dono = excluded.dono, criado_em = now();
  update prumo_privado.convites_familia set usado_por = auth.uid() where codigo = c.codigo;
  insert into prumo.auditoria (user_id, acao) values (c.dono, 'Pessoa entrou na família: ' || coalesce((select nome from prumo.perfis where id = auth.uid()), '?'));
  insert into prumo.auditoria (user_id, acao) values (auth.uid(), 'Entrou na família de ' || coalesce((select nome from prumo.perfis where id = c.dono), '?'));
  return jsonb_build_object('ok', true);
end $$;

create or replace function prumo.familia_sair(p_membro uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'erro', 'Não autorizado.'); end if;
  if p_membro is null then   -- a própria pessoa sai
    delete from prumo.familia where membro = auth.uid();
    insert into prumo.auditoria (user_id, acao) values (auth.uid(), 'Saiu da família');
  else                       -- o dono remove alguém
    delete from prumo.familia where membro = p_membro and dono = auth.uid();
    if not found then return jsonb_build_object('ok', false, 'erro', 'Pessoa não encontrada na sua família.'); end if;
    insert into prumo.auditoria (user_id, acao) values (auth.uid(), 'Pessoa removida da família');
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- a situação do cliente considera o plano do dono da família e informa se o PIX automático está ligado
alter table prumo.config_venda add column if not exists pix_auto boolean not null default false;
create or replace function prumo.minha_situacao() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p record; d record; cfg record; v_pg jsonb; v_lib boolean; v_dono uuid;
begin
  if auth.uid() is null then return null; end if;
  select * into p from prumo.perfis where id = auth.uid();
  if not found then return jsonb_build_object('status', 'sem_perfil'); end if;
  select * into cfg from prumo.config_venda where id = 1;
  select f.dono into v_dono from prumo.familia f where f.membro = auth.uid();
  v_lib := p.status = 'ativo' and (p.acesso_ate is null or p.acesso_ate >= current_date);
  if not v_lib and v_dono is not null then
    select * into d from prumo.perfis where id = v_dono;
    v_lib := p.status <> 'bloqueado' and d.status = 'ativo' and (d.acesso_ate is null or d.acesso_ate >= current_date);
  end if;
  select jsonb_build_object('id', g.id, 'txid', g.txid, 'valor', g.valor, 'meses', g.meses, 'status', g.status, 'criado_em', g.criado_em, 'obs_admin', g.obs_admin) into v_pg
    from prumo.pagamentos g where g.user_id = auth.uid() and g.status in ('aguardando','informado') order by g.criado_em desc limit 1;
  return jsonb_build_object('status', p.status, 'acesso_ate', p.acesso_ate, 'admin', p.admin,
    'liberado', v_lib, 'familia', v_dono is not null,
    'pagamento', v_pg, 'pix_auto', cfg.pix_auto,
    'pix', jsonb_build_object('chave', cfg.chave_pix, 'recebedor', cfg.recebedor, 'cidade', cfg.cidade, 'whatsapp', cfg.whatsapp));
end $$;

-- o administrador liga ou desliga o PIX automático
create or replace function prumo.adm_pix_auto(p_ligar boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  update prumo.config_venda set pix_auto = p_ligar, atualizado_em = now() where id = 1;
  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- 4. PIX AUTOMÁTICO: a função do servidor (prumo-pix) guarda aqui o
-- pagamento gerado no Mercado Pago e confirma sozinha quando é pago.
-- ---------------------------------------------------------------------
alter table prumo.pagamentos add column if not exists gateway_id text;
alter table prumo.pagamentos add column if not exists gateway_qr text;

create or replace function prumo.pix_confirmar_auto(p_id uuid, p_valor numeric, p_gateway text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare g record; atual date;
begin
  select * into g from prumo.pagamentos where id = p_id for update;
  if not found then return jsonb_build_object('ok', false, 'erro', 'pagamento não encontrado'); end if;
  if g.status = 'confirmado' then return jsonb_build_object('ok', true, 'ja', true); end if;
  if g.status not in ('aguardando','informado') then return jsonb_build_object('ok', false, 'erro', 'situação ' || g.status); end if;
  if round(p_valor, 2) < g.valor then return jsonb_build_object('ok', false, 'erro', 'valor menor que o cobrado'); end if;
  update prumo.pagamentos set status = 'confirmado', confirmado_em = now(), gateway_id = coalesce(p_gateway, gateway_id) where id = p_id;
  select acesso_ate into atual from prumo.perfis where id = g.user_id;
  update prumo.perfis set status = case when status = 'bloqueado' then status else 'ativo' end,
    acesso_ate = case when g.meses = 0 then null else greatest(coalesce(atual, current_date), current_date) + make_interval(months => g.meses) end
   where id = g.user_id;
  insert into prumo.auditoria (user_id, acao) values (g.user_id, 'PIX confirmado automaticamente: acesso liberado');
  return jsonb_build_object('ok', true);
end $$;
revoke all on function prumo.pix_confirmar_auto(uuid, numeric, text) from public, anon, authenticated;
grant execute on function prumo.pix_confirmar_auto(uuid, numeric, text) to service_role;
grant usage on schema prumo_privado to service_role;

create or replace function prumo.pix_guardar(p_id uuid, p_gateway text, p_qr text) returns void
language sql security definer set search_path = '' as $$
  update prumo.pagamentos set gateway_id = p_gateway, gateway_qr = p_qr where id = p_id
$$;
revoke all on function prumo.pix_guardar(uuid, text, text) from public, anon, authenticated;
grant execute on function prumo.pix_guardar(uuid, text, text) to service_role;
grant select on prumo.pagamentos, prumo.perfis, prumo.config_venda to service_role;

-- ---------------------------------------------------------------------
-- 5. ERROS DO APLICATIVO: quando algo dá errado no aparelho de alguém,
-- fica registrado para o administrador ver (sem nenhum dado financeiro).
-- ---------------------------------------------------------------------
create table if not exists prumo.erros (
  id        bigint generated always as identity primary key,
  user_id   uuid references auth.users(id) on delete set null,
  momento   timestamptz not null default now(),
  versao    text, tela text, mensagem text not null, pilha text, navegador text
);
create index if not exists erros_momento on prumo.erros(momento desc);
alter table prumo.erros enable row level security;
revoke all on prumo.erros from anon, authenticated;

create or replace function prumo.registrar_erro(p_versao text, p_tela text, p_msg text, p_pilha text, p_nav text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if prumo_privado.bloqueado('err:' || coalesce(auth.uid()::text, prumo_privado.ip()), 30) then return; end if;
  insert into prumo_privado.tentativas (chave, sucesso) values ('err:' || coalesce(auth.uid()::text, prumo_privado.ip()), false);
  insert into prumo.erros (user_id, versao, tela, mensagem, pilha, navegador)
  values (auth.uid(), left(p_versao, 20), left(p_tela, 40), left(coalesce(p_msg, '?'), 500), left(p_pilha, 2000), left(p_nav, 300));
  delete from prumo.erros where momento < now() - interval '90 days';
end $$;
revoke all on function prumo.registrar_erro(text,text,text,text,text) from public;
grant execute on function prumo.registrar_erro(text,text,text,text,text) to anon, authenticated;

create or replace function prumo.adm_erros() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  return query select jsonb_build_object('id', e.id, 'momento', e.momento, 'versao', e.versao, 'tela', e.tela, 'mensagem', e.mensagem, 'pilha', e.pilha, 'navegador', e.navegador, 'nome', p.nome)
    from prumo.erros e left join prumo.perfis p on p.id = e.user_id order by e.momento desc limit 300;
end $$;

create or replace function prumo.adm_limpar_erros() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not prumo_privado.eh_admin() then raise exception 'Não autorizado'; end if;
  delete from prumo.erros where true;
end $$;

do $$
declare f text;
begin
  foreach f in array array['familia_info()','familia_convidar()','familia_entrar(text)','familia_sair(uuid)','minha_situacao()','adm_pix_auto(boolean)','adm_erros()','adm_limpar_erros()'] loop
    execute format('revoke all on function prumo.%s from public, anon', f);
    execute format('grant execute on function prumo.%s to authenticated', f);
  end loop;
end $$;

notify pgrst, 'reload schema';
