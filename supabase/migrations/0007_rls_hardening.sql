-- ═══════════════════════════════════════════════════════════════════════
--  Endurecimento das políticas RLS
--
--  1. A loja e o seu conteúdo (produtos, categorias, banners, etc.) só são
--     legíveis publicamente quando a loja está activa. O dono continua a
--     ver os seus próprios rascunhos no painel.
--  2. A escrita exige que a loja pertença ao utilizador e que não esteja
--     apagada.
--  3. Um utilizador autenticado não pode mudar o `business_id`, o `role`
--     nem o `id` do seu perfil em public.users.
--  4. Um dono não pode transferir a loja (`owner_id`), mudar o `plan` nem
--     a data de criação directamente pela API.
--
--  Aplicar depois de 0006. Idempotente: pode ser corrida mais de uma vez.
-- ═══════════════════════════════════════════════════════════════════════

-- ───────────────────────────────────────────────────────────────────────
-- 1) Loja: leitura pública apenas de lojas activas
--    O dono continua a conseguir ler a própria loja em onboarding/suspensa.
-- ───────────────────────────────────────────────────────────────────────
drop policy if exists "businesses_public_read" on public.businesses;
create policy "businesses_public_read" on public.businesses
  for select using (
    deleted_at is null
    and (status = 'active' or owner_id = (select auth.uid()))
  );

-- ───────────────────────────────────────────────────────────────────────
-- 1 + 2) Conteúdo das lojas
-- ───────────────────────────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array['categories','products','promotions','testimonials','banners','settings']
  loop
    execute format('drop policy if exists "%1$s_public_read" on public.%1$s;', t);
    execute format(
      'create policy "%1$s_public_read" on public.%1$s
         for select using (
           deleted_at is null
           and exists (
             select 1 from public.businesses b
             where b.id = business_id
               and b.deleted_at is null
               and (b.status = ''active'' or b.owner_id = (select auth.uid()))
           )
         );',
      t
    );

    execute format('drop policy if exists "%1$s_owner_write" on public.%1$s;', t);
    execute format(
      'create policy "%1$s_owner_write" on public.%1$s
         for all
         using (
           exists (
             select 1 from public.businesses b
             where b.id = business_id
               and b.owner_id = (select auth.uid())
               and b.deleted_at is null
           )
         )
         with check (
           exists (
             select 1 from public.businesses b
             where b.id = business_id
               and b.owner_id = (select auth.uid())
               and b.deleted_at is null
           )
         );',
      t
    );
  end loop;
end $$;

-- ───────────────────────────────────────────────────────────────────────
-- 3) Perfil de utilizador: campos imutáveis
-- ───────────────────────────────────────────────────────────────────────
create or replace function public.protect_user_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() é NULL para o service_role (operações administrativas).
  if (select auth.uid()) is not null then
    if new.id is distinct from old.id then
      raise exception 'users.id não pode ser alterado.';
    end if;
    if new.business_id is distinct from old.business_id then
      raise exception 'users.business_id não pode ser alterado pelo utilizador.';
    end if;
    if new.role is distinct from old.role then
      raise exception 'users.role não pode ser alterado pelo utilizador.';
    end if;
    if new.created_at is distinct from old.created_at then
      raise exception 'users.created_at não pode ser alterado.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_users_protect_columns on public.users;
create trigger trg_users_protect_columns
  before update on public.users
  for each row execute function public.protect_user_columns();

-- ───────────────────────────────────────────────────────────────────────
-- 4) Loja: campos administrativos imutáveis para o dono
-- ───────────────────────────────────────────────────────────────────────
create or replace function public.protect_business_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select auth.uid()) is not null then
    if new.owner_id is distinct from old.owner_id then
      raise exception 'businesses.owner_id não pode ser alterado pelo dono.';
    end if;
    if new.plan is distinct from old.plan then
      raise exception 'businesses.plan só pode ser alterado pela plataforma.';
    end if;
    if new.created_at is distinct from old.created_at then
      raise exception 'businesses.created_at não pode ser alterado.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_businesses_protect_columns on public.businesses;
create trigger trg_businesses_protect_columns
  before update on public.businesses
  for each row execute function public.protect_business_columns();

-- ───────────────────────────────────────────────────────────────────────
-- 5) Garantir que os triggers de updated_at continuam a existir
--    (as migrações 0001 já os criam; repetir aqui é inofensivo).
-- ───────────────────────────────────────────────────────────────────────
drop trigger if exists trg_businesses_updated_at on public.businesses;
create trigger trg_businesses_updated_at
  before update on public.businesses
  for each row execute function public.set_updated_at();

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();
