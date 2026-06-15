-- RepairFlow — electronics repair shop management
-- Schema, RLS policies, public tracking RPC, and signup trigger.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums (as text check constraints for easy evolution)
-- ---------------------------------------------------------------------------
-- device_type:   smartphone | laptop | tablet | console | wearable | other
-- job_status:    intake | diagnosis | awaiting_approval | parts_ordered
--                | in_repair | awaiting_payment | ready_for_pickup
--                | completed | delayed | canceled
-- part_status:   processing | shipped | received | installed
-- warranty_status: active | expiring | expired

-- ---------------------------------------------------------------------------
-- profiles (shop staff) — 1:1 with auth.users
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default 'Technician',
  role        text not null default 'technician' check (role in ('owner', 'manager', 'technician', 'front_desk')),
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- customers
-- ---------------------------------------------------------------------------
create table if not exists public.customers (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null,
  email       text,
  phone       text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- devices
-- ---------------------------------------------------------------------------
create table if not exists public.devices (
  id            uuid primary key default gen_random_uuid(),
  customer_id   uuid references public.customers (id) on delete cascade,
  device_type   text not null default 'smartphone'
                  check (device_type in ('smartphone','laptop','tablet','console','wearable','other')),
  brand         text,
  model         text not null,
  color         text,
  serial_number text,
  imei          text,
  storage       text,
  image_url     text,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- repair_jobs
-- ---------------------------------------------------------------------------
create table if not exists public.repair_jobs (
  id                    uuid primary key default gen_random_uuid(),
  job_number            text not null unique,
  public_token          uuid not null default gen_random_uuid(),
  customer_id           uuid references public.customers (id) on delete set null,
  device_id             uuid references public.devices (id) on delete set null,
  assigned_to           uuid references public.profiles (id) on delete set null,
  status                text not null default 'intake'
                          check (status in ('intake','diagnosis','awaiting_approval','parts_ordered',
                                            'in_repair','awaiting_payment','ready_for_pickup',
                                            'completed','delayed','canceled')),
  issue_summary         text,
  diagnosis_notes       text,
  progress_pct          int not null default 0 check (progress_pct between 0 and 100),
  location              text,                     -- e.g. "Bench 2"
  estimated_completion  date,
  total_cost            numeric(10,2) not null default 0,
  cancel_reason         text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index if not exists repair_jobs_status_idx on public.repair_jobs (status);
create index if not exists repair_jobs_token_idx on public.repair_jobs (public_token);

-- ---------------------------------------------------------------------------
-- job_services  (repair line items / charges)
-- ---------------------------------------------------------------------------
create table if not exists public.job_services (
  id           uuid primary key default gen_random_uuid(),
  job_id       uuid not null references public.repair_jobs (id) on delete cascade,
  name         text not null,
  description  text,
  price        numeric(10,2) not null default 0,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- job_parts  (parts on order for a job)
-- ---------------------------------------------------------------------------
create table if not exists public.job_parts (
  id           uuid primary key default gen_random_uuid(),
  job_id       uuid not null references public.repair_jobs (id) on delete cascade,
  part_name    text not null,
  part_number  text,
  status       text not null default 'processing'
                 check (status in ('processing','shipped','received','installed')),
  eta          date,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- job_updates  (status timeline)
-- ---------------------------------------------------------------------------
create table if not exists public.job_updates (
  id           uuid primary key default gen_random_uuid(),
  job_id       uuid not null references public.repair_jobs (id) on delete cascade,
  label        text not null,
  note         text,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- parts_inventory
-- ---------------------------------------------------------------------------
create table if not exists public.parts_inventory (
  id           uuid primary key default gen_random_uuid(),
  category     text not null default 'Other'
                 check (category in ('Screens','Batteries','Charge Ports','Logic Boards','Cameras','Other')),
  name         text not null,
  sku          text,
  quantity     int not null default 0,
  price        numeric(10,2) not null default 0,
  location     text,
  image_url    text,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- reviews
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id            uuid primary key default gen_random_uuid(),
  job_id        uuid references public.repair_jobs (id) on delete set null,
  customer_name text not null,
  service_label text,
  rating        int not null default 5 check (rating between 1 and 5),
  comment       text,
  reply         text,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- warranties
-- ---------------------------------------------------------------------------
create table if not exists public.warranties (
  id            uuid primary key default gen_random_uuid(),
  job_id        uuid references public.repair_jobs (id) on delete set null,
  service_name  text not null,
  device_label  text,
  status        text not null default 'active' check (status in ('active','expiring','expired')),
  expires_on    date,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at trigger for repair_jobs
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

drop trigger if exists repair_jobs_set_updated_at on public.repair_jobs;
create trigger repair_jobs_set_updated_at
  before update on public.repair_jobs
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auto-create a profile when a user signs up
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.customers       enable row level security;
alter table public.devices         enable row level security;
alter table public.repair_jobs     enable row level security;
alter table public.job_services    enable row level security;
alter table public.job_parts       enable row level security;
alter table public.job_updates     enable row level security;
alter table public.parts_inventory enable row level security;
alter table public.reviews         enable row level security;
alter table public.warranties      enable row level security;

-- Staff (any authenticated user) get full access to operational data.
do $$
declare t text;
begin
  foreach t in array array[
    'customers','devices','repair_jobs','job_services','job_parts',
    'job_updates','parts_inventory','warranties'
  ] loop
    execute format('drop policy if exists "staff_all" on public.%I;', t);
    execute format(
      'create policy "staff_all" on public.%I for all to authenticated using (true) with check (true);', t
    );
  end loop;
end $$;

-- Profiles: a user can read all profiles (to show technician names) but only edit their own.
drop policy if exists "profiles_read" on public.profiles;
create policy "profiles_read" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles_self_write" on public.profiles;
create policy "profiles_self_write" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "profiles_self_insert" on public.profiles;
create policy "profiles_self_insert" on public.profiles for insert to authenticated with check (auth.uid() = id);

-- Reviews: public read (ratings wall), staff write.
drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews for select to anon, authenticated using (true);
drop policy if exists "reviews_staff_write" on public.reviews;
create policy "reviews_staff_write" on public.reviews for all to authenticated using (true) with check (true);

-- ---------------------------------------------------------------------------
-- Public customer tracking (no login) via opaque token.
-- Returns a single JSON blob for the job, device, customer first name, and timeline.
-- ---------------------------------------------------------------------------
create or replace function public.track_repair(p_token uuid)
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select jsonb_build_object(
    'job', to_jsonb(j) - 'customer_id' - 'assigned_to',
    'device', to_jsonb(d),
    'customer_first_name', split_part(coalesce(c.full_name, ''), ' ', 1),
    'services', coalesce((
      select jsonb_agg(to_jsonb(s) order by s.created_at)
      from public.job_services s where s.job_id = j.id), '[]'::jsonb),
    'updates', coalesce((
      select jsonb_agg(to_jsonb(u) order by u.created_at)
      from public.job_updates u where u.job_id = j.id), '[]'::jsonb),
    'parts', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.created_at)
      from public.job_parts p where p.job_id = j.id), '[]'::jsonb)
  )
  from public.repair_jobs j
  left join public.devices d on d.id = j.device_id
  left join public.customers c on c.id = j.customer_id
  where j.public_token = p_token;
$$;

grant execute on function public.track_repair(uuid) to anon, authenticated;
