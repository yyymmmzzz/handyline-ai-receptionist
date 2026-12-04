-- 021_rls_tenant_policies.sql
--
-- The behaviour change of the auth + multi-tenancy work: replace the five
-- "Demo: read all" policies with tenant-scoped SELECT policies, and take every
-- write privilege away from the browser roles.
--
-- After this, the anon key reads nothing at all, an owner reads only their own
-- tenant, an admin reads everything, and the only way to write is a route
-- handler using the service role.
--
-- Idempotent: safe to re-run.

begin;

-- ---------------------------------------------------------------------------
-- 1. Drop the demo policies.
-- ---------------------------------------------------------------------------
drop policy if exists "Demo: read all bosses" on public.bosses;
drop policy if exists "Demo: read all call_events" on public.call_events;
drop policy if exists "Demo: read all customers" on public.customers;
drop policy if exists "Demo: read all notifications" on public.notifications;
drop policy if exists "Demo: read all work_orders" on public.work_orders;

-- ---------------------------------------------------------------------------
-- 2. Tenant-scoped SELECT policies.
--
-- `anon` gets no policy on purpose: with RLS enabled and no policy, it reads
-- nothing even if a request gets past middleware.
-- ---------------------------------------------------------------------------
drop policy if exists bosses_tenant_select on public.bosses;
create policy bosses_tenant_select on public.bosses
  for select to authenticated
  using (id = public.current_user_boss_id() or public.is_admin());

drop policy if exists work_orders_tenant_select on public.work_orders;
create policy work_orders_tenant_select on public.work_orders
  for select to authenticated
  using (boss_id = public.current_user_boss_id() or public.is_admin());

drop policy if exists customers_tenant_select on public.customers;
create policy customers_tenant_select on public.customers
  for select to authenticated
  using (boss_id = public.current_user_boss_id() or public.is_admin());

drop policy if exists notifications_tenant_select on public.notifications;
create policy notifications_tenant_select on public.notifications
  for select to authenticated
  using (boss_id = public.current_user_boss_id() or public.is_admin());

-- Rows whose work_order_id was null could not be attributed to a tenant, so
-- their boss_id stays null and only an admin sees them.
drop policy if exists call_events_tenant_select on public.call_events;
create policy call_events_tenant_select on public.call_events
  for select to authenticated
  using (boss_id = public.current_user_boss_id() or public.is_admin());

-- Our own LLM cost data. Never a merchant-facing table.
drop policy if exists llm_usage_admin_select on public.llm_usage;
create policy llm_usage_admin_select on public.llm_usage
  for select to authenticated
  using (public.is_admin());

drop policy if exists users_select on public.users;
create policy users_select on public.users
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. No writes from the browser, ever.
--
-- Every write goes through a route handler that reads the tenant from the
-- session and uses the service role.
-- ---------------------------------------------------------------------------
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;

revoke all on public.app_secrets from anon, authenticated;
revoke all on public.users from anon;

commit;
