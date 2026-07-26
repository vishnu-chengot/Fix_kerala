import { useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Dropdown } from '@/components/ui/Dropdown'
import { useAuth } from '@/hooks/useAuth'
import { useUpdateCompany } from '@/hooks/useCompany'

const CURRENCIES = [
  { code: 'INR', label: '₹ Indian Rupee (INR)' },
  { code: 'USD', label: '$ US Dollar (USD)' },
  { code: 'EUR', label: '€ Euro (EUR)' },
  { code: 'GBP', label: '£ British Pound (GBP)' },
  { code: 'AED', label: 'د.إ UAE Dirham (AED)' },
]

export function CompanySettings() {
  const { company } = useAuth()
  const update = useUpdateCompany()
  const [name, setName] = useState(company?.name ?? '')
  const [currency, setCurrency] = useState(company?.currency ?? 'INR')
  const [phone, setPhone] = useState(company?.phone ?? '')
  const [address, setAddress] = useState(company?.address ?? '')
  const [logoUrl, setLogoUrl] = useState(company?.logo_url ?? '')
  const [saved, setSaved] = useState(false)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaved(false)
    await update.mutateAsync({
      name: name.trim(),
      currency,
      phone: phone.trim() || null,
      address: address.trim() || null,
      logo_url: logoUrl.trim() || null,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <AppShell hasTopBar>
      <TopAppBar title="Company Settings" showBack />
      <form className="mt-md max-w-lg space-y-md" onSubmit={save}>
        <Input
          label="Company name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoComplete="organization"
          enterKeyHint="done"
        />
        <Dropdown
          label="Currency"
          name="currency"
          value={currency}
          onChange={setCurrency}
          options={CURRENCIES.map((c) => ({ value: c.code, label: c.label }))}
        />
        <Input
          label="Phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91 ..."
        />
        <Input
          label="Address"
          name="address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Shop address"
        />
        <Input
          label="Logo URL"
          name="logo_url"
          type="url"
          inputMode="url"
          value={logoUrl}
          onChange={(e) => setLogoUrl(e.target.value)}
          placeholder="https://…"
          hint="Link to an image used as your company logo."
        />

        {update.isError && (
          <p className="rounded-lg bg-error-container px-md py-sm font-label-md text-label-md text-on-error-container">
            {(update.error as Error).message}
          </p>
        )}

        <div className="flex items-center gap-md pt-sm">
          <Button type="submit" loading={update.isPending} icon="save">
            Save changes
          </Button>
          {saved && <span className="font-label-md text-label-md text-primary-container">Saved ✓</span>}
        </div>
      </form>
    </AppShell>
  )
}
