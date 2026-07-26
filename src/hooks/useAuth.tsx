import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { setActiveCurrency } from '@/types/domain'
import type { Company, Profile, Role } from '@/types/database'

interface AuthState {
  session: Session | null
  user: User | null
  /** The signed-in user's staff profile (role, company, etc.). */
  profile: Profile | null
  /** The user's company (null for a super_admin). */
  company: Company | null
  role: Role | null
  isSuperAdmin: boolean
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  /** Re-fetch the profile + company (after a role change, password reset, etc.). */
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [company, setCompany] = useState<Company | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  // True while a profile fetch is in flight — prevents routing on a half-loaded
  // auth state (e.g. right after sign-in, before role/company resolve).
  const [profileLoading, setProfileLoading] = useState(false)

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null)
      setCompany(null)
      setProfileLoading(false)
      return
    }
    setProfileLoading(true)
    try {
      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
      setProfile((prof as Profile) ?? null)

      if (prof?.company_id) {
        const { data: comp } = await supabase
          .from('companies')
          .select('*')
          .eq('id', prof.company_id)
          .single()
        setCompany((comp as Company) ?? null)
        setActiveCurrency((comp as Company | null)?.currency)
      } else {
        setCompany(null)
      }
    } finally {
      setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return
      setSession(data.session)
      await loadProfile(data.session?.user.id)
      if (active) setAuthLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      void loadProfile(s?.user.id)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [loadProfile])

  const refreshProfile = useCallback(
    () => loadProfile(session?.user.id),
    [loadProfile, session],
  )

  const value = useMemo<AuthState>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      company,
      role: profile?.role ?? null,
      isSuperAdmin: profile?.role === 'super_admin',
      // Treat "session present but profile still loading" as loading, so routes
      // wait for the role to resolve instead of bouncing.
      loading: authLoading || (!!session && profileLoading),
      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        return { error: error?.message ?? null }
      },
      async signOut() {
        await supabase.auth.signOut()
        setProfile(null)
        setCompany(null)
      },
      refreshProfile,
    }),
    [session, profile, company, authLoading, profileLoading, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>')
  return ctx
}
