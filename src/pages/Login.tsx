import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { useAuth } from '@/hooks/useAuth'
import { clsx } from '@/lib/clsx'

type Mode = 'signin' | 'signup'

export function Login() {
  const { session, signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation() as { state?: { from?: { pathname?: string } } }
  const from = location.state?.from?.pathname ?? '/dashboard'

  const [mode, setMode] = useState<Mode>('signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to={from} replace />

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setBusy(true)
    try {
      if (mode === 'signin') {
        const { error } = await signIn(email, password)
        if (error) return setError(error)
        navigate(from, { replace: true })
      } else {
        const { error } = await signUp(email, password, fullName || email.split('@')[0])
        if (error) return setError(error)
        setInfo('Account created. If email confirmation is enabled, check your inbox, then sign in.')
        setMode('signin')
      }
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
        <h1 className="mb-xs font-display-lg text-display-lg text-on-surface">
          {mode === 'signin' ? 'Welcome Back' : 'Create Account'}
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          {mode === 'signin' ? 'Sign in to manage your operations' : 'Set up your RepairFlow workspace'}
        </p>
      </div>

      {/* Mode toggle */}
      <div className="mb-lg">
        <div className="relative flex h-[48px] items-center rounded-lg bg-surface-container-low p-xs">
          <div
            className="absolute top-xs h-[calc(100%-8px)] w-1/2 rounded border border-surface-variant bg-surface-container-lowest shadow-sm transition-transform duration-300"
            style={{ transform: mode === 'signin' ? 'translateX(0)' : 'translateX(100%)' }}
          />
          {(['signin', 'signup'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => { setMode(m); setError(null); setInfo(null) }}
              className={clsx(
                'z-10 h-full flex-1 rounded font-label-md text-label-md transition-colors',
                mode === m ? 'text-on-surface' : 'text-on-surface-variant',
              )}
            >
              {m === 'signin' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>
      </div>

      <form className="space-y-md" onSubmit={submit}>
        {mode === 'signup' && (
          <Field label="Full Name" icon="badge">
            <input
              className={inputCls}
              type="text"
              placeholder="Alex Technician"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
            />
          </Field>
        )}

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
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          />
        </Field>

        {error && (
          <p className="rounded-lg bg-error-container px-md py-sm font-label-md text-label-md text-on-error-container">
            {error}
          </p>
        )}
        {info && (
          <p className="rounded-lg bg-secondary-container px-md py-sm font-label-md text-label-md text-on-secondary-container">
            {info}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="mt-lg flex min-h-[48px] w-full items-center justify-center rounded-lg bg-primary-container font-headline-sm text-headline-sm text-on-primary shadow-sm transition-all active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-on-primary border-t-transparent" />
          ) : mode === 'signin' ? (
            'Sign In'
          ) : (
            'Create Account'
          )}
        </button>
      </form>

      <p className="mt-xl text-center font-body-md text-body-md text-on-surface-variant">
        {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
        <button
          type="button"
          onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
          className="ml-xs font-headline-sm text-headline-sm text-primary-container"
        >
          {mode === 'signin' ? 'Sign up' : 'Sign in'}
        </button>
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
