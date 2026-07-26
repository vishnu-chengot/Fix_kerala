-- RepairFlow — single-tenant → multi-tenant SaaS.
-- Additive migration. Do NOT edit 0001/0002 (already applied; migrations are append-only).
--
-- Adds: companies, company_id on every operational table + profiles, a super_admin
-- role, tenant-scoped RLS via SECURITY DEFINER helpers, auto-stamp triggers (so the
-- existing client never has to send company_id), owner price override, job_parts ↔
-- inventory link, must_change_password, and a public submit_feedback RPC.

-- ===========================================================================
-- 1. companies
-- ===========================================================================
create table if not exists public.companies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  logo_url    text,
  currency    text not null default 'INR',
  address     text,
  phone       text,
  plan        text not null default 'free' check (plan in ('free','pro','enterprise')),
  created_at  timestamptz not null default now()
);

-- ===========================================================================
-- 2. Default company to receive all existing (single-tenant) rows
-- ===========================================================================
insert into public.companies (id, name, slug, currency)
values ('00000000-0000-0000-0000-0000000000c0', 'RepairFlow Demo', 'demo', 'INR')
on conflict (id) do nothing;

-- ===========================================================================
-- 3. Add company_id (nullable first so the ALTER never fails on existing rows)
-- ===========================================================================
alter table public.profiles        add column if not exists company_id uuid references public.companies (id) on delete cascade;
alter table public.customers       add column if not exists company_id uuid references public.companies (id) on delete cascade;
alter table public.devices         add column if not exists company_id uuid references public.companies (id) on delete cascade;
alter table public.repair_jobs     add column if not exists company_id uuid references public.companies (id) on delete cascade;
alter table public.job_services    add column if not exists company_id uuid references public.companies (id) on delete cascade;
alter table public.job_parts       add column if not exists company_id uuid references public.companies (id) on delete cascade;
alter table public.job_updates     add column if not exists company_id uuid references public.companies (id) on delete cascade;
alter table public.parts_inventory add column if not exists company_id uuid references public.companies (id) on delete cascade;
alter table public.reviews         add column if not exists company_id uuid references public.companies (id) on delete cascade;
alter table public.warranties      add column if not exists company_id uuid references public.companies (id) on delete cascade;

-- ===========================================================================
-- 4. Backfill every existing row + existing staff profiles → default company
-- ===========================================================================
do $$
declare t text; c uuid := '00000000-0000-0000-0000-0000000000c0';
begin
  foreach t in array array[
    'profiles','customers','devices','repair_jobs','job_services','job_parts',
    'job_updates','parts_inventory','reviews','warranties'
  ] loop
    execute format('update public.%I set company_id = %L where company_id is null;', t, c);
  end loop;
end $$;

-- Operational tables: company_id is now mandatory. (profiles stays nullable: a
-- super_admin has no company.)
alter table public.customers       alter column company_id set not null;
alter table public.devices         alter column company_id set not null;
alter table public.repair_jobs     alter column company_id set not null;
alter table public.job_services    alter column company_id set not null;
alter table public.job_parts       alter column company_id set not null;
alter table public.job_updates     alter column company_id set not null;
alter table public.parts_inventory alter column company_id set not null;
alter table public.reviews         alter column company_id set not null;
alter table public.warranties      alter column company_id set not null;

create index if not exists profiles_company_idx        on public.profiles (company_id);
create index if not exists customers_company_idx       on public.customers (company_id);
create index if not exists devices_company_idx         on public.devices (company_id);
create index if not exists repair_jobs_company_idx     on public.repair_jobs (company_id);
create index if not exists job_services_company_idx    on public.job_services (company_id);
create index if not exists job_parts_company_idx       on public.job_parts (company_id);
create index if not exists job_updates_company_idx     on public.job_updates (company_id);
create index if not exists parts_inventory_company_idx on public.parts_inventory (company_id);
create index if not exists reviews_company_idx         on public.reviews (company_id);
create index if not exists warranties_company_idx      on public.warranties (company_id);

-- ===========================================================================
-- 5. super_admin role + (role, company_id) pairing constraint
-- ===========================================================================
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('super_admin','owner','manager','technician','front_desk'));

alter table public.profiles drop constraint if exists profiles_company_role_chk;
alter table public.profiles add constraint profiles_company_role_chk check (
  (role = 'super_admin' and company_id is null) or
  (role <> 'super_admin' and company_id is not null)
);

-- ===========================================================================
-- 6. RLS helper functions
-- SECURITY DEFINER is the fix for "infinite recursion detected in policy for
-- relation profiles": these read profiles as the function OWNER, bypassing RLS,
-- so a profiles policy that calls them does not re-enter its own policy.
-- `set search_path = public` is mandatory on definer functions (hijack guard).
-- ===========================================================================
create or replace function public.auth_company_id()
returns uuid language sql stable security definer set search_path = public
as $$ select company_id from public.profiles where id = auth.uid() $$;

create or replace function public.auth_is_super_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce((select role = 'super_admin' from public.profiles where id = auth.uid()), false) $$;

create or replace function public.auth_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

revoke all on function public.auth_company_id()     from public;
revoke all on function public.auth_is_super_admin() from public;
revoke all on function public.auth_role()           from public;
grant execute on function public.auth_company_id()     to authenticated;
grant execute on function public.auth_is_super_admin() to authenticated;
grant execute on function public.auth_role()           to authenticated;

-- ===========================================================================
-- 7. Auto-stamp company_id on insert
-- Keeps the existing client (useJobMutations.ts etc.) working unchanged: it never
-- sends company_id, so we default it from the caller. The policy `with check` still
-- validates the stamped value, so a client cannot smuggle a foreign company_id.
-- ===========================================================================
create or replace function public.stamp_company_id()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.company_id is null then new.company_id := public.auth_company_id(); end if;
  return new;
end $$;

-- Child tables derive company_id from their parent job when not supplied.
create or replace function public.stamp_company_from_job()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.company_id is null then
    new.company_id := coalesce(
      (select company_id from public.repair_jobs where id = new.job_id),
      public.auth_company_id()
    );
  end if;
  return new;
end $$;

drop trigger if exists customers_stamp_company on public.customers;
create trigger customers_stamp_company before insert on public.customers
  for each row execute function public.stamp_company_id();
drop trigger if exists devices_stamp_company on public.devices;
create trigger devices_stamp_company before insert on public.devices
  for each row execute function public.stamp_company_id();
drop trigger if exists repair_jobs_stamp_company on public.repair_jobs;
create trigger repair_jobs_stamp_company before insert on public.repair_jobs
  for each row execute function public.stamp_company_id();
drop trigger if exists parts_inventory_stamp_company on public.parts_inventory;
create trigger parts_inventory_stamp_company before insert on public.parts_inventory
  for each row execute function public.stamp_company_id();
drop trigger if exists warranties_stamp_company on public.warranties;
create trigger warranties_stamp_company before insert on public.warranties
  for each row execute function public.stamp_company_id();
drop trigger if exists reviews_stamp_company on public.reviews;
create trigger reviews_stamp_company before insert on public.reviews
  for each row execute function public.stamp_company_id();

drop trigger if exists job_services_stamp_company on public.job_services;
create trigger job_services_stamp_company before insert on public.job_services
  for each row execute function public.stamp_company_from_job();
drop trigger if exists job_parts_stamp_company on public.job_parts;
create trigger job_parts_stamp_company before insert on public.job_parts
  for each row execute function public.stamp_company_from_job();
drop trigger if exists job_updates_stamp_company on public.job_updates;
create trigger job_updates_stamp_company before insert on public.job_updates
  for each row execute function public.stamp_company_from_job();

-- ===========================================================================
-- 8. Replace blanket staff_all with tenant-scoped policies
-- ===========================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'customers','devices','repair_jobs','job_services','job_parts',
    'job_updates','parts_inventory','warranties'
  ] loop
    execute format('drop policy if exists "staff_all" on public.%I;', t);
    execute format(
      'create policy "tenant_select" on public.%I for select to authenticated
         using (public.auth_is_super_admin() or company_id = public.auth_company_id());', t);
    execute format(
      'create policy "tenant_modify" on public.%I for all to authenticated
         using      (public.auth_is_super_admin() or company_id = public.auth_company_id())
         with check (public.auth_is_super_admin() or company_id = public.auth_company_id());', t);
  end loop;
end $$;

-- ===========================================================================
-- 9. profiles, reviews, companies policies
-- ===========================================================================
-- profiles: see self + co-workers (same company) + super_admin sees all.
drop policy if exists "profiles_read"        on public.profiles;
drop policy if exists "profiles_self_write"  on public.profiles;
drop policy if exists "profiles_self_insert" on public.profiles;
drop policy if exists "profiles_self_update" on public.profiles;
drop policy if exists "profiles_admin_manage" on public.profiles;

create policy "profiles_read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.auth_is_super_admin() or company_id = public.auth_company_id());

-- A user may edit their own profile (name, avatar, must_change_password).
create policy "profiles_self_update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Owners/managers may manage their company's staff (e.g. change roles) but can
-- never mint a super_admin (escalation guard).
create policy "profiles_admin_manage" on public.profiles for update to authenticated
  using (not public.auth_is_super_admin()
         and public.auth_role() in ('owner','manager')
         and company_id = public.auth_company_id())
  with check (public.auth_role() in ('owner','manager')
         and company_id = public.auth_company_id()
         and role <> 'super_admin');
-- Inserts into profiles come only from handle_new_user() (definer) and the edge
-- function (service role) — both bypass RLS — so no insert policy is needed.

-- reviews: keep public read (ratings wall); writes are tenant-scoped.
drop policy if exists "reviews_public_read" on public.reviews;
drop policy if exists "reviews_staff_write" on public.reviews;
create policy "reviews_public_read" on public.reviews for select to anon, authenticated using (true);
create policy "reviews_staff_write" on public.reviews for all to authenticated
  using      (public.auth_is_super_admin() or company_id = public.auth_company_id())
  with check (public.auth_is_super_admin() or company_id = public.auth_company_id());

-- companies
alter table public.companies enable row level security;
drop policy if exists "companies_read"          on public.companies;
drop policy if exists "companies_super_all"     on public.companies;
drop policy if exists "companies_owner_update"  on public.companies;
create policy "companies_read" on public.companies for select to authenticated
  using (public.auth_is_super_admin() or id = public.auth_company_id());
create policy "companies_super_all" on public.companies for all to authenticated
  using (public.auth_is_super_admin()) with check (public.auth_is_super_admin());
create policy "companies_owner_update" on public.companies for update to authenticated
  using (id = public.auth_company_id() and public.auth_role() = 'owner')
  with check (id = public.auth_company_id() and public.auth_role() = 'owner');

-- ===========================================================================
-- 10. handle_new_user(): stamp role + company from signup/edge-function metadata
-- ===========================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_company uuid := nullif(new.raw_user_meta_data->>'company_id','')::uuid;
  v_role    text := coalesce(nullif(new.raw_user_meta_data->>'role',''), 'technician');
  v_name    text := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
  v_mcp     boolean := coalesce((new.raw_user_meta_data->>'must_change_password')::boolean, false);
begin
  insert into public.profiles (id, full_name, role, company_id, must_change_password)
  values (new.id, v_name, v_role, v_company, v_mcp)
  on conflict (id) do nothing;
  return new;
end $$;
-- (Trigger on_auth_user_created from 0001 already calls this function.)

-- ===========================================================================
-- 11. Feature columns for later phases
-- ===========================================================================
-- must_change_password (forced reset on first login for edge-function-created staff)
alter table public.profiles add column if not exists must_change_password boolean not null default false;

-- job_parts ↔ inventory link (+ quantity + price snapshot). part_id nullable so
-- off-catalog / existing rows remain valid.
alter table public.job_parts
  add column if not exists part_id    uuid references public.parts_inventory (id) on delete set null,
  add column if not exists quantity   int not null default 1 check (quantity > 0),
  add column if not exists unit_price numeric(10,2) not null default 0;

-- Owner price override on a job. null = use the computed total_cost.
alter table public.repair_jobs add column if not exists price_override numeric(10,2);

-- ===========================================================================
-- 12. track_repair: surface the effective price; drop internal company_id
-- ===========================================================================
create or replace function public.track_repair(p_token uuid)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'job', (to_jsonb(j) - 'customer_id' - 'assigned_to' - 'company_id')
             || jsonb_build_object('effective_total', coalesce(j.price_override, j.total_cost)),
    'device', to_jsonb(d) - 'company_id' - 'customer_id',
    'customer_first_name', split_part(coalesce(c.full_name, ''), ' ', 1),
    'currency', coalesce(co.currency, 'INR'),
    'services', coalesce((
      select jsonb_agg((to_jsonb(s) - 'company_id') order by s.created_at)
      from public.job_services s where s.job_id = j.id), '[]'::jsonb),
    'updates', coalesce((
      select jsonb_agg((to_jsonb(u) - 'company_id') order by u.created_at)
      from public.job_updates u where u.job_id = j.id), '[]'::jsonb),
    'parts', coalesce((
      select jsonb_agg((to_jsonb(p) - 'company_id') order by p.created_at)
      from public.job_parts p where p.job_id = j.id), '[]'::jsonb)
  )
  from public.repair_jobs j
  left join public.devices d on d.id = j.device_id
  left join public.customers c on c.id = j.customer_id
  left join public.companies co on co.id = j.company_id
  where j.public_token = p_token;
$$;
grant execute on function public.track_repair(uuid) to anon, authenticated;

-- ===========================================================================
-- 13. submit_feedback: anonymous customers leave a review from /track/:token.
-- Definer bypasses RLS; company_id is derived from the token's job, so the review
-- lands in the correct tenant. The token is the authorization.
-- ===========================================================================
create or replace function public.submit_feedback(
  p_token uuid, p_rating int, p_comment text, p_customer_name text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_job public.repair_jobs;
begin
  select * into v_job from public.repair_jobs where public_token = p_token;
  if not found then raise exception 'invalid token'; end if;
  if p_rating < 1 or p_rating > 5 then raise exception 'rating out of range'; end if;
  if exists (select 1 from public.reviews where job_id = v_job.id) then
    raise exception 'feedback already submitted for this job';
  end if;

  insert into public.reviews (job_id, company_id, customer_name, service_label, rating, comment)
  values (
    v_job.id, v_job.company_id,
    coalesce(nullif(p_customer_name, ''), 'Anonymous'),
    (select name from public.job_services s where s.job_id = v_job.id order by s.created_at limit 1),
    p_rating, nullif(p_comment, '')
  );
end $$;
grant execute on function public.submit_feedback(uuid, int, text, text) to anon, authenticated;
