-- Prumo 2.1: metas e investimentos ligados à conta (o dinheiro sai da conta, mas não é despesa)
alter table prumo.aportes add column if not exists conta_id uuid references prumo.contas(id) on delete set null;
create index if not exists aportes_conta on prumo.aportes(conta_id);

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

-- categoria antiga 'Investimentos' (de despesa) some de quem nunca a usou
delete from prumo.categorias k where k.nome = 'Investimentos' and k.tipo = 'despesa' and not exists (select 1 from prumo.lancamentos l where l.categoria_id = k.id) and not exists (select 1 from prumo.orcamentos o where o.categoria_id = k.id);
notify pgrst, 'reload schema';
