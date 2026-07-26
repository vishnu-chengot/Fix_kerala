-- RepairFlow — inventory accountability.
--   * parts_inventory.created_by  → who added the part to the catalog.
--   * part_reports                → defective-stock reports filed by technicians.
--
-- "Who used" a part is already captured by job_parts (part_id + the job's
-- assignee), so no extra column is needed for that.
--
-- Additive migration. Migrations are append-only — do NOT edit 0001–0006.

-- Who created each inventory item.
alter table public.parts_inventory
  add column if not exists created_by uuid references public.profiles (id) on delete set null;

-- Defective / damaged stock reports.
create table if not exists public.part_reports (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  part_id     uuid references public.parts_inventory (id) on delete set null,
  part_name   text not null,
  reported_by uuid references public.profiles (id) on delete set null,
  quantity    int  not null default 1 check (quantity > 0),
  reason      text,
  created_at  timestamptz not null default now()
);
create index if not exists part_reports_company_idx on public.part_reports (company_id);
create index if not exists part_reports_part_idx    on public.part_reports (part_id);

alter table public.part_reports enable row level security;

-- Auto-stamp company_id from the caller (reuses the 0003 helper).
drop trigger if exists part_reports_stamp_company on public.part_reports;
create trigger part_reports_stamp_company before insert on public.part_reports
  for each row execute function public.stamp_company_id();

-- Tenant-scoped access (+ super_admin sees all).
drop policy if exists "part_reports_select" on public.part_reports;
create policy "part_reports_select" on public.part_reports for select to authenticated
  using (public.auth_is_super_admin() or company_id = public.auth_company_id());

drop policy if exists "part_reports_modify" on public.part_reports;
create policy "part_reports_modify" on public.part_reports for all to authenticated
  using      (public.auth_is_super_admin() or company_id = public.auth_company_id())
  with check (public.auth_is_super_admin() or company_id = public.auth_company_id());