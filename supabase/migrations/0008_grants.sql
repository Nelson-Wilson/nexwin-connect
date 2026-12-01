-- ═══════════════════════════════════════════════════════════════════════
--  Permissões dos roles da API (anon / authenticated / service_role)
--
--  As migrações anteriores criam as tabelas e as políticas RLS, mas não
--  concedem privilégios de tabela. Num projecto Supabase novo isso pode
--  resultar em `permission denied for table ...` mesmo com RLS correcta,
--  porque o PostgREST precisa de GRANT além da política.
--
--  Princípio: o RLS continua a ser a fronteira de segurança. Os GRANT
--  apenas permitem que o role chegue à tabela; as políticas decidem que
--  linhas/colunas pode ler ou escrever.
--
--  Aplicar depois de 0007. Idempotente: pode ser corrida mais de uma vez.
-- ═══════════════════════════════════════════════════════════════════════

grant usage on schema public to anon, authenticated, service_role;

-- ───────────────────────────────────────────────────────────────────────
-- 1) Leitura pública (loja, homepage e sitemap)
--    `users` fica de fora: contém emails e perfis privados.
-- ───────────────────────────────────────────────────────────────────────
grant select on table
  public.businesses,
  public.categories,
  public.products,
  public.promotions,
  public.testimonials,
  public.banners,
  public.settings,
  public.site_stats
to anon, authenticated;

-- ───────────────────────────────────────────────────────────────────────
-- 2) Escrita autenticada (painel/onboarding)
--    O RLS restringe cada escrita ao dono do respectivo business_id.
--    Não se concede DELETE: a aplicação usa soft delete (deleted_at).
-- ───────────────────────────────────────────────────────────────────────
grant select, insert, update on table
  public.businesses,
  public.categories,
  public.products,
  public.promotions,
  public.testimonials,
  public.banners,
  public.settings
to authenticated;

-- O perfil é criado no signup e actualizado pelo próprio utilizador.
grant select, insert, update on table public.users to authenticated;

-- ───────────────────────────────────────────────────────────────────────
-- 3) service_role — apenas operações administrativas/server-side.
--    Continua a ignorar RLS, mas precisa dos privilégios de tabela.
-- ───────────────────────────────────────────────────────────────────────
grant all privileges on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- ───────────────────────────────────────────────────────────────────────
-- 4) Função pública do contador de visitas
-- ───────────────────────────────────────────────────────────────────────
do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'increment_page_view'
  ) then
    execute 'grant execute on function public.increment_page_view() to anon, authenticated, service_role';
  end if;
end $$;

-- ───────────────────────────────────────────────────────────────────────
-- 5) Novos objectos criados no futuro pelo role que corre esta migração
--    (normalmente `postgres` no SQL Editor).
-- ───────────────────────────────────────────────────────────────────────
alter default privileges in schema public
  grant select on tables to anon, authenticated;

alter default privileges in schema public
  grant insert, update on tables to authenticated;

alter default privileges in schema public
  grant all on tables to service_role;

alter default privileges in schema public
  grant usage, select on sequences to authenticated, service_role;
