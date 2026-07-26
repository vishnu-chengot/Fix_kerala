import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { useAuth } from '@/hooks/useAuth'
import { homePath } from '@/components/layout/ProtectedRoute'
import { supabase } from '@/lib/supabase'

const inputCls =
  'form-input block min-h-[48px] w-full rounded-lg border border-surface-variant bg-surface pl-[48px] pr-md font-body-md text-body-md text-on-surface placeholder:text-surface-dim transition-colors focus:border-primary-container focus:outline-none focus:ring-0'

// Forced password reset for staff created with a temporary password. Also reachable
// voluntarily; if the flag isn't set we still let the user change it.
export function ChangePassword() {
  const { session, profile, role, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!session) return <Navigate to="/login" replace />

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) return setError('Use at least 8 characters.')
    if (password !== confirm) return setError('Passwords do not match.')
    setBusy(true)
    try {
      const { error: pwErr } = await supabase.auth.updateUser({ password })
      if (pwErr) return setError(pwErr.message)
      if (profile?.must_change_password) {
        await supabase.from('profiles').update({ must_change_password: false }).eq('id', profile.id)
      }
      await refreshProfile()
      navigate(homePath(role), { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center bg-surface-container-lowest px-lg py-xl">
      <div className="mb-lg flex flex-col items-center text-center">
        <div className="mb-md inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary-container text-on-primary shadow-sm">
          <MaterialSymbol name="lock_reset" filled size={32} />
        </div>
        <h1 className="mb-xs font-display-lg text-display-lg text-on-surface">Set a new password</h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          {profile?.must_change_password
            ? 'Choose a new password to finish setting up your account.'
            : 'Update the password for your account.'}
        </p>
      </div>

      <form className="space-y-md" onSubmit={submit}>
        <Field label="New password" icon="lock">
          <input
            className={inputCls}
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            autoFocus
          />
        </Field>
        <Field label="Confirm password" icon="lock">
          <input
            className={inputCls}
            type="password"
            placeholder="••••••••"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
        </Field>

        {error && (
          <p className="rounded-lg bg-error-container px-md py-sm font-label-md text-label-md text-on-error-container">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="mt-lg flex min-h-[48px] w-full items-center justify-center rounded-lg bg-primary-container font-headline-sm text-headline-sm text-on-primary shadow-sm transition-all active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-on-primary border-t-transparent" /> : 'Save password'}
        </button>
      </form>
    </main>
  )
}

function Field({ label, icon, children }: { label: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="space-y-xs">
      <label className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">{label}</label>
      <div className="relative">
        <span className="pointer-events-none absolute left-md top-1/2 z-10 -translate-y-1/2 text-on-surface-variant">
          <MaterialSymbol name={icon} />
        </span>
        {children}
      </div>
    </div>
  )
}
