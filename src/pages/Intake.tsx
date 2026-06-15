import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Button } from '@/components/ui/Button'
import { clsx } from '@/lib/clsx'
import type { DeviceType } from '@/types/database'
import type { IntakeInput } from '@/hooks/useJobMutations'

interface IssueOption {
  key: string
  label: string
  icon: string
  service: { name: string; description?: string; price: number }
}

const ISSUES: IssueOption[] = [
  { key: 'battery', label: 'Battery', icon: 'battery_charging_full', service: { name: 'Battery Replacement', description: 'Includes calibration', price: 89.95 } },
  { key: 'display', label: 'Display', icon: 'screenshot_frame', service: { name: 'Screen Replacement', description: 'Parts & Labor', price: 199.0 } },
  { key: 'charging', label: 'Charging', icon: 'electrical_services', service: { name: 'Charging Port Repair', price: 79.0 } },
  { key: 'speaker', label: 'Speaker', icon: 'volume_up', service: { name: 'Speaker / Audio Repair', price: 59.0 } },
  { key: 'camera', label: 'Camera', icon: 'photo_camera', service: { name: 'Camera Module Repair', price: 89.0 } },
  { key: 'software', label: 'Software', icon: 'settings_suggest', service: { name: 'Software Diagnostics', price: 49.0 } },
  { key: 'water', label: 'Water Damage', icon: 'water_drop', service: { name: 'Liquid Damage Cleaning', price: 119.0 } },
  { key: 'logic', label: 'Logic Board', icon: 'memory', service: { name: 'Logic Board Repair', price: 249.0 } },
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
  'form-input min-h-[48px] w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-md font-body-md text-body-md text-on-surface placeholder:text-surface-dim focus:border-primary-container focus:outline-none focus:ring-0'

export function Intake() {
  const navigate = useNavigate()
  const location = useLocation() as { state?: { prefillSerial?: string } }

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

  const canContinue = fullName.trim() && model.trim() && issues.size > 0

  function toggleIssue(key: string) {
    setIssues((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  function proceed() {
    const services = ISSUES.filter((i) => issues.has(i.key)).map((i) => i.service)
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
      issue_summary: notes.trim() || ISSUES.filter((i) => issues.has(i.key)).map((i) => i.label).join(', '),
      services,
    }
    navigate('/intake/summary', { state: { intake: payload } })
  }

  return (
    <AppShell hasTopBar>
      <TopAppBar title="New Repair" showBack />

      <div className="mx-auto w-full max-w-2xl">
        {/* Step indicator */}
        <div className="mb-lg mt-md">
          <div className="mb-xs flex items-center justify-between">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Step 1 of 2</span>
            <span className="font-label-sm text-label-sm font-bold text-primary">Intake Details</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
            <div className="h-full rounded-full bg-primary" style={{ width: '50%' }} />
          </div>
        </div>

        <h1 className="mb-lg font-headline-lg-mobile text-headline-lg-mobile text-on-surface">Log a new repair</h1>

        {/* Customer */}
        <Section title="Customer">
          <input className={field} placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <div className="grid grid-cols-2 gap-sm">
            <input className={field} placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <input className={field} placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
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
            <input className={field} placeholder="Brand (e.g. Apple)" value={brand} onChange={(e) => setBrand(e.target.value)} />
            <input className={field} placeholder="Model *" value={model} onChange={(e) => setModel(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-sm">
            <input className={field} placeholder="Color" value={color} onChange={(e) => setColor(e.target.value)} />
            <input className={field} placeholder="Storage (e.g. 256 GB)" value={storage} onChange={(e) => setStorage(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-sm">
            <input className={field} placeholder="Serial number" value={serial} onChange={(e) => setSerial(e.target.value)} />
            <input className={field} placeholder="IMEI" value={imei} onChange={(e) => setImei(e.target.value)} />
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
            className="min-h-[100px] w-full resize-none rounded-lg border border-outline-variant bg-surface-container-lowest p-md font-body-md text-body-md focus:border-primary-container focus:outline-none focus:ring-0"
            placeholder="Additional details — describe the behavior of the device…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Section>
      </div>

      {/* Footer */}
      <div className="sticky bottom-[88px] z-30 -mx-container-margin border-t border-outline-variant bg-surface px-container-margin pt-md md:bottom-md md:mx-0 md:rounded-xl md:border">
        <Button fullWidth disabled={!canContinue} onClick={proceed} icon="arrow_forward">
          Review &amp; Authorize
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
