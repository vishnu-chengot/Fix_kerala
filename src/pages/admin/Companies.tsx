import { useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Dropdown } from '@/components/ui/Dropdown'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { PageLoader, ErrorState } from '@/components/ui/Spinner'
import { useAuth } from '@/hooks/useAuth'
import { useCompanies, useCreateCompany } from '@/hooks/useAdmin'
import { useCreateStaff } from '@/hooks/useStaff'

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED']

function suggestPassword(): string {
  return 'Temp-' + Math.random().toString(36).slice(2, 8) + Math.floor(10 + Math.random() * 89)
}

export function Companies() {
  const { signOut, user } = useAuth()
  const companies = useCompanies()
  const createCompany = useCreateCompany()
  const createStaff = useCreateStaff()

  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [ownerName, setOwnerName] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [tempPw, setTempPw] = useState(suggestPassword())
  const [result, setResult] = useState<{ company: string; email: string; pw: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const busy = createCompany.isPending || createStaff.isPending

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setResult(null)
    try {
      const company = await createCompany.mutateAsync({ name, currency })
      await createStaff.mutateAsync({
        full_name: ownerName.trim(),
        email: ownerEmail.trim(),
        temp_password: tempPw,
        role: 'owner',
        company_id: company.id,
      })
      setResult({ company: company.name, email: ownerEmail.trim(), pw: tempPw })
      setName('')
      setOwnerName('')
      setOwnerEmail('')
      setTempPw(suggestPassword())
      setOpen(false)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <AppShell hasTopBar>
      <TopAppBar
        title="Platform — Companies"
        actions={
          <>
            <button
              aria-label="New company"
              onClick={() => { setOpen((v) => !v); setResult(null); setError(null) }}
              className="flex h-10 w-10 items-center justify-center rounded-full text-primary active:scale-95"
            >
              <MaterialSymbol name={open ? 'close' : 'add_business'} />
            </button>
            <button aria-label="Sign out" onClick={() => void signOut()} className="flex h-10 w-10 items-center justify-center rounded-full active:scale-95">
              <MaterialSymbol name="logout" />
            </button>
          </>
        }
      />

      <p className="mt-md font-body-md text-body-md text-on-surface-variant">
        Signed in as platform admin ({user?.email}). Onboard a company and create its first owner.
      </p>

      {result && (
        <Card className="mt-md border-primary-container bg-primary-container/10">
          <h3 className="font-label-md text-label-md font-bold text-on-surface">Company “{result.company}” created</h3>
          <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
            Owner login for <b>{result.email}</b> (they set a new password on first sign-in):
          </p>
          <p className="mt-sm select-all rounded-lg bg-surface-container p-sm font-label-md text-label-md text-on-surface">
            Temp password: <b>{result.pw}</b>
          </p>
        </Card>
      )}

      {open && (
        <Card className="mt-md max-w-lg">
          <form className="space-y-md" onSubmit={submit}>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">New company</h3>
            <Input label="Company name" name="name" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="organization" />
            <Dropdown
              label="Currency"
              name="currency"
              value={currency}
              onChange={setCurrency}
              options={CURRENCIES.map((c) => ({ value: c, label: c }))}
            />
            <hr className="border-outline-variant" />
            <h3 className="font-headline-sm text-headline-sm text-on-surface">First owner</h3>
            <Input label="Owner name" name="owner_name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} required autoComplete="off" />
            <Input label="Owner email" name="owner_email" type="email" inputMode="email" autoComplete="off" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} required />
            <Input label="Temporary password" name="temp_password" value={tempPw} onChange={(e) => setTempPw(e.target.value)} required minLength={8} />
            {error && (
              <p className="rounded-lg bg-error-container px-md py-sm font-label-md text-label-md text-on-error-container">{error}</p>
            )}
            <Button type="submit" loading={busy} icon="add_business">Create company & owner</Button>
          </form>
        </Card>
      )}

      <section className="mt-lg">
        <h3 className="mb-md font-headline-sm text-headline-sm text-on-surface">All companies</h3>
        {companies.isLoading ? (
          <PageLoader />
        ) : companies.isError ? (
          <ErrorState message="Couldn't load companies." />
        ) : (
          <div className="space-y-sm">
            {(companies.data ?? []).map((c) => (
              <div key={c.id} className="flex items-center gap-md rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
                  <MaterialSymbol name="apartment" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="truncate font-label-md text-label-md font-bold text-on-surface">{c.name}</h4>
                  <p className="font-label-sm text-label-sm text-on-surface-variant">
                    {c.slug} • {c.currency} • {c.plan}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  )
}
