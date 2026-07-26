import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  // Surfaced early so a misconfigured .env fails loudly instead of at first query.
  // eslint-disable-next-line no-console
  console.error(
    'Missing Supabase env vars. Copy .env.example to .env and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
  )
}

// Query results are explicitly typed/cast at each call site (see hooks/*), so the
// client is left untyped rather than bound to a generated Database generic.
// Persist the session in localStorage under a stable key so an installed PWA
// stays logged in across cold starts. We pass storage explicitly (some embedded
// webviews don't expose it as the default) and guard access so a privacy mode
// that throws on localStorage can't crash boot.
const safeStorage = ((): Storage | undefined => {
  try {
    const t = '__rf_test__'
    window.localStorage.setItem(t, t)
    window.localStorage.removeItem(t)
    return window.localStorage
  } catch {
    return undefined
  }
})()

export const supabase = createClient(url ?? 'http://localhost', anonKey ?? 'public-anon-key', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storage: safeStorage,
    storageKey: 'repairflow-auth',
  },
})
