import { useMemo, useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { TopAppBar } from '@/components/layout/TopAppBar'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { Dropdown } from '@/components/ui/Dropdown'
import { PageLoader, ErrorState } from '@/components/ui/Spinner'
import { useAllUsers, useUpdateUserRole, type AdminUser } from '@/hooks/useAdmin'
import type { Role } from '@/types/database'

// Roles a super_admin can assign here. super_admin is intentionally excluded:
// it requires company_id = null (a platform operator), so it's created only via
// the Supabase Dashboard, not by demoting/promoting a company user.
const COMPANY_ROLES: Role[] = ['owner', 'manager', 'technician', 'front_desk']

const roleLabel = (r: Role) =>
  r.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

export function Users() {
  const users = useAllUsers()
  const updateRole = useUpdateUserRole()
  const [search, setSearch] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const all = users.data ?? []
    if (!q) return all
    return all.filter(
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        (u.company?.name?.toLowerCase().includes(q) ?? false) ||
        u.role.toLowerCase().includes(q),
    )
  }, [users.data, search])

  async function changeRole(u: AdminUser, role: Role) {
    if (role === u.role) return
    setSavingId(u.id)
    try {
      await updateRole.mutateAsync({ id: u.id, role })
    } finally {
      setSavingId(null)
    }
  }

  return (
    <AppShell hasTopBar>
      <TopAppBar title="Platform — Users" />

      <section className="mb-lg mt-md">
        <h2 className="font-display-lg text-display-lg text-on-surface">All users</h2>
        <p className="mt-xs font-body-md text-body-md text-on-surface-variant">
          Every user across all companies. Change a role inline.
        </p>
      </section>

      {/* Search */}
      <div className="relative mb-lg">
        <span className="pointer-events-none absolute left-md top-1/2 -translate-y-1/2 text-on-surface-variant">
          <MaterialSymbol name="search" />
        </span>
        <input
          type="search"
          inputMode="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, company, or role"
          className="form-input min-h-[48px] w-full rounded-full border border-surface-variant bg-surface-container-lowest pl-[48px] pr-md font-body-md text-body-md focus:border-primary-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container"
        />
      </div>

      {users.isLoading ? (
        <PageLoader />
      ) : users.isError ? (
        <ErrorState message="Couldn't load users." />
      ) : filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-md font-body-md text-body-md text-on-surface-variant">
          No matching users.
        </p>
      ) : (
        <div className="space-y-sm">
          {filtered.map((u) => {
            const isSuper = u.role === 'super_admin'
            const saving = savingId === u.id
            return (
              <div
                key={u.id}
                className="flex items-center gap-md rounded-xl border border-outline-variant bg-surface-container-lowest p-md"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label-md font-bold text-on-secondary-container">
                  {u.full_name.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-label-md text-label-md font-bold text-on-surface">{u.full_name}</h3>
                  <p className="truncate font-label-sm text-label-sm text-on-surface-variant">
                    {isSuper ? 'Platform (no company)' : u.company?.name ?? 'No company'}
                  </p>
                </div>

                {isSuper ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-container px-3 py-1 font-label-sm text-label-sm font-bold capitalize text-on-primary">
                    <MaterialSymbol name="shield_person" size={16} />
                    super admin
                  </span>
                ) : (
                  <div className="flex shrink-0 items-center gap-sm">
                    {saving && <MaterialSymbol name="progress_activity" className="animate-spin text-primary" size={18} />}
                    <Dropdown
                      name={`role-${u.id}`}
                      value={u.role}
                      disabled={saving}
                      onChange={(v) => changeRole(u, v as Role)}
                      className="w-[160px]"
                      buttonClassName="min-h-[44px]"
                      options={COMPANY_ROLES.map((r) => ({ value: r, label: roleLabel(r) }))}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {updateRole.isError && (
        <p className="mt-md rounded-lg bg-error-container px-md py-sm font-label-md text-label-md text-on-error-container">
          {(updateRole.error as Error).message}
        </p>
      )}
    </AppShell>
  )
}