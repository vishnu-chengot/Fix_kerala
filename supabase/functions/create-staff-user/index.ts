// Supabase Edge Function: create-staff-user
//
// Lets a company owner/manager provision a staff account with a TEMPORARY password.
// The browser app uses only the anon key and CANNOT create other users' credentials,
// so this runs server-side with the service-role key (function secret only — never
// shipped to the client).
//
// Deploy:   supabase functions deploy create-staff-user
// Secrets:  SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY are injected
//           automatically by the platform. Keep `verify_jwt = true` (the default).
//
// Security model:
//   - The caller is identified from their JWT (anon client), never trusted blindly.
//   - Authorization is checked by reading the caller's profile with the ADMIN client
//     (role must be owner/manager and have a company).
//   - company_id is ALWAYS derived from the caller — never read from the request body.
//   - The requested role is whitelisted; super_admin can never be created here, and
//     only an owner may create owner/manager.

// Pull in the Supabase Edge Runtime type definitions so `Deno.serve`,
// `Deno.env`, and modern lib methods (Array.prototype.includes) type-check.
// Resolved by the Deno language server (see .vscode/settings.json).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts'

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
  const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  const authHeader = req.headers.get('Authorization') ?? ''
  if (!authHeader) return json({ error: 'Missing Authorization header' }, 401)

  // Caller-scoped client — identifies who is making the request.
  const caller = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  })
  // Admin client — privileged operations.
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const {
    data: { user: callerUser },
    error: callerErr,
  } = await caller.auth.getUser()
  if (callerErr || !callerUser) return json({ error: 'Invalid session' }, 401)

  // Authorize via the caller's profile (read with admin client to bypass RLS).
  const { data: me, error: meErr } = await admin
    .from('profiles')
    .select('role, company_id')
    .eq('id', callerUser.id)
    .single()
  if (meErr || !me) return json({ error: 'Profile not found' }, 403)

  const isSuper = me.role === 'super_admin'
  if (!isSuper && (!['owner', 'manager'].includes(me.role) || !me.company_id)) {
    return json({ error: 'Not authorized to create staff' }, 403)
  }

  let body: {
    full_name?: string
    email?: string
    temp_password?: string
    role?: string
    company_id?: string
  }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  const full_name = (body.full_name ?? '').trim()
  const email = (body.email ?? '').trim().toLowerCase()
  const temp_password = body.temp_password ?? ''
  const role = body.role ?? 'technician'

  if (!full_name || !email || temp_password.length < 8) {
    return json({ error: 'full_name, email and a temp_password (8+ chars) are required' }, 400)
  }

  // Resolve the target company + allowed roles.
  // - super_admin: provisions a company OWNER, so it MUST pass a target company_id.
  // - owner: any company role; manager: only non-privileged staff.
  // super_admin is never creatable through this function.
  let companyId: string
  let allowed: string[]
  if (isSuper) {
    if (!body.company_id) return json({ error: 'company_id is required' }, 400)
    const { data: comp } = await admin.from('companies').select('id').eq('id', body.company_id).single()
    if (!comp) return json({ error: 'Unknown company_id' }, 400)
    companyId = comp.id
    allowed = ['owner', 'manager', 'technician', 'front_desk']
  } else {
    companyId = me.company_id // derived from caller — never from the request body
    allowed = me.role === 'owner' ? ['owner', 'manager', 'technician', 'front_desk'] : ['technician', 'front_desk']
  }
  if (!allowed.includes(role)) {
    return json({ error: `You may not create a '${role}' account` }, 400)
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password: temp_password,
    email_confirm: true,
    user_metadata: {
      full_name,
      role,
      company_id: companyId,
      must_change_password: true,
    },
  })
  if (createErr) return json({ error: createErr.message }, 400)

  return json({ user_id: created.user?.id, email, role })
})
