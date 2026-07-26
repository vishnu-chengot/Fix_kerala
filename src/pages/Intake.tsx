import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button } from '@/components/ui/Button'
import { Combobox } from '@/components/ui/Combobox'
import { ErrorState } from '@/components/ui/Spinner'
import { clsx } from '@/lib/clsx'
import type { DeviceType } from '@/types/database'
import { useCreateIntake, type IntakeInput } from '@/hooks/useJobMutations'
import { BRANDS, COLORS, STORAGE_OPTIONS, modelsForBrand } from '@/lib/deviceOptions'

interface IssueOption {
  key: string
  label: string
  icon: string
}

// Quick tags that build the reported-issue summary. No prices — the technician
// adds parts and service charges after diagnosing the device.
const ISSUES: IssueOption[] = [
  { key: 'battery', label: 'Battery', icon: 'battery_charging_full' },
  { key: 'display', label: 'Display', icon: 'screenshot_frame' },
  { key: 'charging', label: 'Charging', icon: 'electrical_services' },
  { key: 'speaker', label: 'Speaker', icon: 'volume_up' },
  { key: 'camera', label: 'Camera', icon: 'photo_camera' },
  { key: 'software', label: 'Software', icon: 'settings_suggest' },
  { key: 'water', label: 'Water Damage', icon: 'water_drop' },
  { key: 'logic', label: 'Logic Board', icon: 'memory' },
]

const DEVICE_TYPES: { value: DeviceType; label: string }[] = [
  { value: 'smartphone', label: 'Smartphone' },
  { value: 'laptop', label: 'Laptop' },
  { value: 'tablet', label: 'Tablet' },
  { value: 'console', label: 'Console' },
  { value: 'wearable', label: 'Wearable' },
  { value: 'other', label: 'Other' },
]

const field =
  'form-input min-h-[48px] w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-md font-body-md text-body-md text-on-surface placeholder:text-surface-dim focus:border-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container'
const fieldBad = 'border-error focus:border-error focus-visible:ring-error'

// Loose but useful guards. Email/phone are optional; when present they must look
// plausible. Serial/IMEI have light format checks so obvious typos are caught.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[+]?[\d\s()-]{7,15}$/

type FormErrors = Partial<
  Record<'fullName' | 'phone' | 'email' | 'brand' | 'model' | 'imei' | 'issue', string>
>

export function Intake() {
  const navigate = useNavigate()
  const location = useLocation() as { state?: { prefillSerial?: string } }
  const createIntake = useCreateIntake()
  const [error, setError] = useState<string | null>(null)

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [deviceType, setDeviceType] = useState<DeviceType>('smartphone')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [color, setColor] = useState('')
  const [serial, setSerial] = useState(location.state?.prefillSerial ?? '')
  const [imei, setImei] = useState('')
  const [storage, setStorage] = useState('')
  const [issues, setIssues] = useState<Set<string>>(new Set())
  const [notes, setNotes] = useState('')

  // A field's error only shows after the user has touched it (or tried to submit).
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  function validate(): FormErrors {
    const e: FormErrors = {}
    if (!fullName.trim()) e.fullName = 'Customer name is required.'
    if (phone.trim() && !PHONE_RE.test(phone.trim())) e.phone = 'Enter a valid phone number.'
    if (email.trim() && !EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address.'
    if (!brand.trim()) e.brand = 'Brand is required.'
    if (!model.trim()) e.model = 'Model is required.'
    if (imei.trim() && !/^\d{15}$/.test(imei.replace(/\s/g, ''))) e.imei = 'IMEI must be 15 digits.'
    if (issues.size === 0 && !notes.trim()) e.issue = 'Select an issue or describe the problem.'
    return e
  }

  const errors = validate()
  const err = (k: keyof FormErrors) => (touched[k] ? errors[k] : undefined)
  const markTouched = (k: string) => setTouched((t) => ({ ...t, [k]: true }))
  const canContinue = Object.keys(errors).length === 0

  function toggleIssue(key: string) {
    setTouched((t) => ({ ...t, issue: true }))
    setIssues((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  async function createJob() {
    // Reveal every error at once if the user submits an incomplete form.
    if (!canContinue) {
      setTouched({ fullName: true, phone: true, email: true, brand: true, model: true, imei: true, issue: true })
      return
    }
    const tags = ISSUES.filter((i) => issues.has(i.key)).map((i) => i.label).join(', ')
    const payload: IntakeInput = {
      customer: { full_name: fullName.trim(), phone: phone.trim(), email: email.trim() },
      device: {
        device_type: deviceType,
        brand: brand.trim() || undefined,
        model: model.trim(),
        color: color.trim() || undefined,
        serial_number: serial.trim() || undefined,
        imei: imei.trim() || undefined,
        storage: storage.trim() || undefined,
      },
      // Combine the issue tags with any free-text notes into one summary.
      issue_summary: [tags, notes.trim()].filter(Boolean).join(' — ') || undefined,
      services: [], // charges are added after diagnosis on the job page
    }
    setError(null)
    try {
      const job = await createIntake.mutateAsync(payload)
      navigate(`/jobs/${job.id}`, { replace: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create the repair job.')
    }
  }

  return (
    <AppShell hasTopBar>
      <TopAppBar title="New Repair" showBack />

      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-lg mt-md">
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">Log a new repair</h1>
          <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
            Capture the customer, device and reported issue. Parts &amp; charges are added after diagnosis.
          </p>
        </div>

        {/* Customer */}
        <Section title="Customer">
          <Field error={err('fullName')}>
            <input
              className={clsx(field, err('fullName') && fieldBad)}
              placeholder="Full name *"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              onBlur={() => markTouched('fullName')}
            />
          </Field>
          <div className="grid grid-cols-2 gap-sm">
            <Field error={err('phone')}>
              <input
                className={clsx(field, err('phone') && fieldBad)}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() => markTouched('phone')}
              />
            </Field>
            <Field error={err('email')}>
              <input
                className={clsx(field, err('email') && fieldBad)}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => markTouched('email')}
              />
            </Field>
          </div>
        </Section>

        {/* Device */}
        <Section title="Device">
          <div className="no-scrollbar -mx-1 flex gap-sm overflow-x-auto px-1">
            {DEVICE_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => setDeviceType(t.value)}
                className={clsx(
                  'whitespace-nowrap rounded-full border px-4 py-2 font-label-md text-label-md transition-all active:scale-95',
                  deviceType === t.value
                    ? 'border-primary-container bg-primary-container/10 text-primary-container'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-sm">
            <Combobox
              placeholder="Brand (e.g. Apple) *"
              options={BRANDS}
              value={brand}
              onChange={(v) => {
                setBrand(v)
                markTouched('brand')
              }}
              onBlur={() => markTouched('brand')}
              error={err('brand')}
            />
            <Combobox
              placeholder="Model *"
              options={modelsForBrand(brand)}
              value={model}
              onChange={(v) => {
                setModel(v)
                markTouched('model')
              }}
              onBlur={() => markTouched('model')}
              error={err('model')}
            />
          </div>
          <div className="grid grid-cols-2 gap-sm">
            <Combobox placeholder="Color" options={COLORS} value={color} onChange={setColor} />
            <Combobox placeholder="Storage (e.g. 256 GB)" options={STORAGE_OPTIONS} value={storage} onChange={setStorage} />
          </div>
          <div className="grid grid-cols-2 gap-sm">
            <input className={field} placeholder="Serial number" value={serial} onChange={(e) => setSerial(e.target.value)} />
            <Field error={err('imei')}>
              <input
                className={clsx(field, err('imei') && fieldBad)}
                inputMode="numeric"
                placeholder="IMEI (15 digits)"
                value={imei}
                onChange={(e) => setImei(e.target.value)}
                onBlur={() => markTouched('imei')}
              />
            </Field>
          </div>
          <button
            onClick={() => navigate('/intake/scan')}
            className="flex items-center justify-center gap-sm rounded-lg border border-dashed border-outline-variant py-3 font-label-md text-label-md text-primary active:scale-[0.98]"
          >
            <MaterialSymbol name="qr_code_scanner" size={20} />
            Scan serial / IMEI
          </button>
        </Section>

        {/* Issues */}
        <Section title="What's the issue?">
          <div className="grid grid-cols-2 gap-md sm:grid-cols-4">
            {ISSUES.map((issue) => {
              const active = issues.has(issue.key)
              return (
                <button
                  key={issue.key}
                  onClick={() => toggleIssue(issue.key)}
                  className={clsx(
                    'flex flex-col items-center justify-center gap-sm rounded-xl border p-lg text-center transition-all active:scale-95',
                    active
                      ? 'border-primary-container bg-primary-container/10 text-primary-container'
                      : 'border-outline-variant bg-surface text-on-surface-variant hover:bg-surface-container-low',
                  )}
                >
                  <MaterialSymbol name={issue.icon} size={32} filled={active} />
                  <span className={clsx('font-label-md text-label-md', active ? 'text-primary-container' : 'text-on-surface')}>
                    {issue.label}
                  </span>
                </button>
              )
            })}
          </div>
          <textarea
            className={clsx(
              'min-h-[100px] w-full resize-none rounded-lg border bg-surface-container-lowest p-md font-body-md text-body-md focus:outline-none focus:ring-0',
              err('issue') ? 'border-error focus:border-error' : 'border-outline-variant focus:border-primary-container',
            )}
            placeholder="Additional details — describe the behavior of the device…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => markTouched('issue')}
          />
          {err('issue') && <p className="font-label-sm text-label-sm text-error">{err('issue')}</p>}
        </Section>
      </div>

      {/* Footer */}
      <div className="sticky bottom-[88px] z-30 -mx-container-margin border-t border-outline-variant bg-surface px-container-margin pt-md md:bottom-md md:mx-0 md:rounded-xl md:border">
        {error && <div className="mb-sm"><ErrorState message={error} /></div>}
        <Button
          fullWidth
          loading={createIntake.isPending}
          onClick={createJob}
          icon="check"
        >
          Create Repair Job
        </Button>
      </div>
    </AppShell>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-lg">
      <h3 className="mb-sm font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">{title}</h3>
      <div className="flex flex-col gap-sm">{children}</div>
    </section>
  )
}

/** Wraps a plain input so it can show a validation message beneath it. */
function Field({ error, children }: { error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-xs">
      {children}
      {error && <p className="font-label-sm text-label-sm text-error">{error}</p>}
    </div>
  )
}
