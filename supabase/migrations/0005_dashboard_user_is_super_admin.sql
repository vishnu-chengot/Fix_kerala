-- RepairFlow — make Dashboard-created users platform super_admins.
--
-- Model:
--   * A user created directly in the Supabase Dashboard carries NO role/company
--     metadata. Only platform operators have Dashboard access, so such a signup
--     is treated as the platform super_admin (company_id = null).
--   * The create-staff-user edge function ALWAYS sends an explicit role +
--     company_id, so owners/managers/technicians/front_desk are unaffected.
--
-- This removes the previous failure where a Dashboard signup defaulted to
-- 'technician' with no company and violated profiles_company_role_chk
-- ("Database error creating new user").
--
-- Additive migration. Migrations are append-only — do NOT edit 0001–0004.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_company uuid    := nullif(new.raw_user_meta_data->>'company_id','')::uuid;
  v_role    text    := nullif(new.raw_user_meta_data->>'role','');
  v_name    text    := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
  v_mcp     boolean := coalesce((new.raw_user_meta_data->>'must_change_password')::boolean, false);
begin
  -- No role + no company  → Dashboard signup → platform super_admin.
  if v_role is null and v_company is null then
    v_role := 'super_admin';
  elsif v_role is null then
    -- Has a company but role omitted → safe non-privileged default.
    v_role := 'technician';
  end if;

  insert into public.profiles (id, full_name, role, company_id, must_change_password)
  values (new.id, v_name, v_role, v_company, v_mcp)
  on conflict (id) do nothing;
  return new;
end $$;

-- (Trigger on_auth_user_created from 0001 already calls this function.)