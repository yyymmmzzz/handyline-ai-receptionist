-- 020_auth_tenancy_foundation.sql
--
-- Sub-project 1 of the SaaS work: auth + multi-tenancy.
-- THIS MIGRATION IS ADDITIVE ONLY. It changes nothing for the running app:
-- no policy is dropped, no privilege is revoked, no existing column changes
-- meaning. The behaviour change happens in 021 (RLS swap) after the login
-- code has shipped.
--
-- Idempotent: safe to re-run.

begin;

-- ---------------------------------------------------------------------------
-- 1. users — maps a Supabase Auth identity to a tenant.
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id         uuid primary key references auth.users(id) on delete cascade,
  boss_id    uuid references public.bosses(id) on delete restrict,
  role       text not null check (role in ('owner', 'admin')),
  email      text,
  created_at timestamptz not null default now(),
  constraint users_owner_needs_boss check (role <> 'owner' or boss_id is not null)
);

create index if not exists users_boss_id_idx on public.users (boss_id);

alter table public.users enable row level security;

-- ---------------------------------------------------------------------------
-- 2. Policy helpers.
--
-- security definer is required: a policy on `users` that selects from `users`
-- recurses forever. These run with the definer's rights, so they read the
-- table without re-entering RLS.
-- ---------------------------------------------------------------------------
create or replace function public.current_user_boss_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select boss_id from public.users where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.current_user_boss_id() to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Tenant columns on the two event tables that lack them.
--
-- Backfilled from work_orders. Rows whose work_order_id is null cannot be
-- attributed to a tenant; they keep boss_id = null and are visible to admin
-- only once the policies land.
-- ---------------------------------------------------------------------------
alter table public.notifications add column if not exists boss_id uuid references public.bosses(id);
alter table public.call_events  add column if not exists boss_id uuid references public.bosses(id);

update public.notifications n
   set boss_id = w.boss_id
  from public.work_orders w
 where w.id = n.work_order_id
   and n.boss_id is null;

update public.call_events c
   set boss_id = w.boss_id
  from public.work_orders w
 where w.id = c.work_order_id
   and c.boss_id is null;

create index if not exists notifications_boss_id_idx on public.notifications (boss_id);
create index if not exists call_events_boss_id_idx  on public.call_events (boss_id);

-- ---------------------------------------------------------------------------
-- 4. app_secrets — server-side shared secrets that must not depend on a
--    Vercel environment variable.
--
-- RLS on, no policies, privileges revoked from anon/authenticated: only the
-- service role can read it.
-- ---------------------------------------------------------------------------
create table if not exists public.app_secrets (
  name       text primary key,
  value      text not null,
  created_at timestamptz not null default now()
);

alter table public.app_secrets enable row level security;

revoke all on public.app_secrets from anon, authenticated;

commit;
