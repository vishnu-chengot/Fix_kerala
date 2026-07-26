import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { useAuth } from '@/hooks/useAuth'
import { homePath } from '@/components/layout/ProtectedRoute'
import { clsx } from '@/lib/clsx'

export function Login() {
  const { session, role, signIn } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to={homePath(role)} replace />

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const { error } = await signIn(email, password)
      if (error) return setError(error)
      // Role/profile resolve via onAuthStateChange; the redirect above (and
      // ProtectedRoute) routes the user to the right home.
      navigate('/', { replace: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center bg-surface-container-lowest px-lg py-xl">
      {/* Brand */}
      <div className="mb-lg flex flex-col items-center text-center">
        <div className="mb-md inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary-container text-on-primary shadow-sm">
          <MaterialSymbol name="build_circle" filled size={32} />
        </div>
        <h1 className="mb-xs font-display-lg text-display-lg text-on-surface">Welcome Back</h1>
        <p className="font-body-md text-body-md text-on-surface-variant">Sign in to manage your operations</p>
      </div>

      <form className="space-y-md" onSubmit={submit}>
        <Field label="Email" icon="person">
          <input
            className={inputCls}
            type="email"
            placeholder="name@shop.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </Field>

        <Field
          label="Password"
          icon="lock"
          trailing={
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-md top-1/2 -translate-y-1/2 text-on-surface-variant"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              <MaterialSymbol name={showPw ? 'visibility' : 'visibility_off'} />
            </button>
          }
        >
          <input
            className={clsx(inputCls, 'pr-[48px]')}
            type={showPw ? 'text' : 'password'}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="current-password"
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
          {busy ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-on-primary border-t-transparent" />
          ) : (
            'Sign In'
          )}
        </button>
      </form>

      <p className="mt-xl text-center font-body-md text-body-md text-on-surface-variant">
        New staff accounts are created by your shop owner or manager.
      </p>
    </main>
  )
}

const inputCls =
  'form-input block min-h-[48px] w-full rounded-lg border border-surface-variant bg-surface pl-[48px] pr-md font-body-md text-body-md text-on-surface placeholder:text-surface-dim transition-colors focus:border-primary-container focus:outline-none focus:ring-0'

function Field({
  label,
  icon,
  trailing,
  children,
}: {
  label: string
  icon: string
  trailing?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="space-y-xs">
      <label className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-md top-1/2 z-10 -translate-y-1/2 text-on-surface-variant">
          <MaterialSymbol name={icon} />
        </span>
        {children}
        {trailing}
      </div>
    </div>
  )
}
