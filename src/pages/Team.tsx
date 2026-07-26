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
import { useStaff, useCreateStaff, useUpdateStaffRole } from '@/hooks/useStaff'
import type { Role } from '@/types/database'

const ROLE_LABEL: Record<Role, string> = {
  super_admin: 'Super Admin',
  owner: 'Owner',
  manager: 'Manager',
  technician: 'Technician',
  front_desk: 'Front Desk',
}

// Which roles the current user may assign. Owners can create/elevate to any company
// role; managers may only manage non-privileged staff.
function assignableRoles(myRole: Role | null): Role[] {
  if (myRole === 'owner') return ['owner', 'manager', 'technician', 'front_desk']
  if (myRole === 'manager') return ['technician', 'front_desk']
  return []
}

function suggestPassword(): string {
  // Runtime-only convenience; the user is forced to change it on first login.
  return 'Temp-' + Math.random().toString(36).slice(2, 8) + Math.floor(10 + Math.random() * 89)
}

export function Team() {
  const { role: myRole, user } = useAuth()
  const staff = useStaff()
  const create = useCreateStaff()
  const updateRole = useUpdateStaffRole()
  const roles = assignableRoles(myRole)

  const [showForm, setShowForm] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [tempPw, setTempPw] = useState(suggestPassword())
  const [role, setRole] = useState<Role>('technician')
  const [created, setCreated] = useState<{ email: string; pw: string } | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setCreated(null)
    await create.mutateAsync({ full_name: fullName.trim(), email: email.trim(), temp_password: tempPw, role })
    setCreated({ email: email.trim(), pw: tempPw })
    setFullName('')
    setEmail('')
    setTempPw(suggestPassword())
    setRole('technician')
    setShowForm(false)
  }

  return (
    <AppShell hasTopBar>
      <TopAppBar
        title="Team"
        showBack
        actions={
          <button
            aria-label="Add staff"
            onClick={() => { setShowForm((v) => !v); setCreated(null) }}
            className="flex h-10 w-10 items-center justify-center rounded-full text-primary active:scale-95"
          >
            <MaterialSymbol name={showForm ? 'close' : 'person_add'} />
          </button>
        }
      />

      {created && (
        <Card className="mt-md border-primary-container bg-primary-container/10">
          <h3 className="font-label-md text-label-md font-bold text-on-surface">Account created</h3>
          <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
            Share these with <b>{created.email}</b>. They'll be asked to set a new password on first sign-in.
          </p>
          <p className="mt-sm select-all rounded-lg bg-surface-container p-sm font-label-md text-label-md text-on-surface">
            Temp password: <b>{created.pw}</b>
          </p>
        </Card>
      )}

      {showForm && (
        <Card className="mt-md max-w-lg">
          <form className="space-y-md" onSubmit={submit}>
            <Input label="Full name" name="full_name" value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="off" />
            <Input label="Email" name="email" type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Input
              label="Temporary password"
              name="temp_password"
              value={tempPw}
              onChange={(e) => setTempPw(e.target.value)}
              required
              minLength={8}
              hint="At least 8 characters. The user changes it on first login."
            />
            <Dropdown
              label="Role"
              name="role"
              value={role}
              onChange={(v) => setRole(v as Role)}
              options={roles.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
            />
            {create.isError && (
              <p className="rounded-lg bg-error-container px-md py-sm font-label-md text-label-md text-on-error-container">
                {(create.error as Error).message}
              </p>
            )}
            <Button type="submit" loading={create.isPending} icon="person_add">Create account</Button>
          </form>
        </Card>
      )}

      <section className="mt-lg">
        <h3 className="mb-md font-headline-sm text-headline-sm text-on-surface">Staff</h3>
        {staff.isLoading ? (
          <PageLoader />
        ) : staff.isError ? (
          <ErrorState message="Couldn't load staff." />
        ) : (
          <div className="space-y-sm">
            {(staff.data ?? []).map((p) => {
              const editable = roles.includes(p.role) && p.id !== user?.id
              return (
                <div key={p.id} className="flex items-center gap-md rounded-xl border border-outline-variant bg-surface-container-lowest p-md">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label-md font-bold text-on-secondary-container">
                    {p.full_name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="truncate font-label-md text-label-md font-bold text-on-surface">
                      {p.full_name}
                      {p.id === user?.id && <span className="ml-xs text-on-surface-variant">(you)</span>}
                    </h4>
                    <p className="font-label-sm text-label-sm text-on-surface-variant">{ROLE_LABEL[p.role]}</p>
                  </div>
                  {editable ? (
                    <select
                      aria-label={`Role for ${p.full_name}`}
                      value={p.role}
                      onChange={(e) => updateRole.mutate({ id: p.id, role: e.target.value as Role })}
                      className="min-h-[40px] rounded-lg border border-outline-variant bg-surface-container-lowest px-sm font-label-sm text-label-sm focus:border-primary-container focus:outline-none"
                    >
                      {roles.map((r) => (
                        <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                      ))}
                    </select>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </AppShell>
  )
}
