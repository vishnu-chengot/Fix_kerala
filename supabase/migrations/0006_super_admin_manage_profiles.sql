-- RepairFlow — let a super_admin manage every user's profile (e.g. change roles
-- from the platform Users page).
--
-- Until now the only profiles UPDATE policies were:
--   * profiles_self_update   — a user edits their own row
--   * profiles_admin_manage  — an owner/manager edits their OWN company's staff
-- A super_admin (company_id = null) matched neither, so role changes from the
-- admin Users page were silently blocked by RLS. This adds an explicit policy.
--
-- The profiles_company_role_chk constraint still applies, so a super_admin can
-- only set role/company combinations that are valid (it can't, for instance,
-- mark a company user as super_admin without also clearing their company).
--
-- Additive migration. Migrations are append-only — do NOT edit 0001–0005.

drop policy if exists "profiles_super_manage" on public.profiles;
create policy "profiles_super_manage" on public.profiles for update to authenticated
  using (public.auth_is_super_admin())
  with check (public.auth_is_super_admin());