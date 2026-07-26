import type {
  Customer,
  Device,
  DeviceType,
  InventoryCategory,
  JobPart,
  JobService,
  JobStatus,
  JobUpdate,
  PartStatus,
  RepairJob,
  WarrantyStatus,
} from './database'

/** Minimal staff identity embedded on a job (the assigned repair person). */
export interface Assignee {
  id: string
  full_name: string
  avatar_url: string | null
}

// A repair job joined with its related rows (as fetched by useJob).
export interface JobWithRelations extends RepairJob {
  device: Device | null
  customer: Customer | null
  assignee: Assignee | null
  services: JobService[]
  parts: JobPart[]
  updates: JobUpdate[]
}

export interface JobListItem extends RepairJob {
  device: Pick<Device, 'model' | 'device_type' | 'brand'> | null
  customer: Pick<Customer, 'full_name'> | null
  assignee: Assignee | null
}

// Human-facing label + chip styling per job status.
export const STATUS_META: Record<
  JobStatus,
  { label: string; chip: string; dot: string }
> = {
  intake: { label: 'Intake', chip: 'bg-secondary-container text-on-secondary-container', dot: 'bg-secondary' },
  diagnosis: { label: 'Diagnosis', chip: 'bg-primary-container/10 text-primary-container', dot: 'bg-primary-container' },
  awaiting_approval: { label: 'Awaiting Approval', chip: 'bg-primary-fixed text-on-primary-fixed', dot: 'bg-primary-container' },
  parts_ordered: { label: 'Parts Ordered', chip: 'bg-tertiary-container text-on-tertiary-container', dot: 'bg-tertiary' },
  in_repair: { label: 'In Repair', chip: 'bg-primary-container/10 text-primary-container', dot: 'bg-primary-container' },
  awaiting_payment: { label: 'Awaiting Payment', chip: 'bg-primary-fixed text-on-primary-fixed', dot: 'bg-primary-container' },
  ready_for_pickup: { label: 'Ready for Pickup', chip: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  completed: { label: 'Completed', chip: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  delayed: { label: 'Delayed', chip: 'bg-error-container text-on-error-container', dot: 'bg-error' },
  canceled: { label: 'Canceled', chip: 'bg-surface-variant text-on-surface-variant', dot: 'bg-on-surface-variant' },
}

export const PART_STATUS_META: Record<PartStatus, { label: string; chip: string }> = {
  processing: { label: 'Processing', chip: 'bg-surface-variant text-on-surface-variant' },
  shipped: { label: 'Shipped', chip: 'bg-tertiary-container text-on-tertiary-container' },
  received: { label: 'Received', chip: 'bg-emerald-100 text-emerald-700' },
  installed: { label: 'Installed', chip: 'bg-emerald-100 text-emerald-700' },
}

export const WARRANTY_STATUS_META: Record<WarrantyStatus, { label: string; chip: string }> = {
  active: { label: 'Active', chip: 'bg-primary-container/10 text-primary-container' },
  expiring: { label: 'Expiring Soon', chip: 'bg-error/10 text-error' },
  expired: { label: 'Warranty Expired', chip: 'bg-surface-container text-on-surface-variant' },
}

// Material Symbols icon name per device type.
export function deviceIcon(type: DeviceType | null | undefined): string {
  switch (type) {
    case 'laptop':
      return 'laptop_mac'
    case 'tablet':
      return 'tablet_mac'
    case 'console':
      return 'sports_esports'
    case 'wearable':
      return 'watch'
    case 'smartphone':
      return 'smartphone'
    default:
      return 'devices'
  }
}

export function inventoryIcon(category: InventoryCategory): string {
  switch (category) {
    case 'Screens':
      return 'smartphone'
    case 'Batteries':
      return 'battery_charging_full'
    case 'Charge Ports':
      return 'usb'
    case 'Logic Boards':
      return 'memory'
    case 'Cameras':
      return 'photo_camera'
    default:
      return 'category'
  }
}

// Ordered repair pipeline used by the progress steppers.
export const PIPELINE: { key: string; label: string; statuses: JobStatus[] }[] = [
  { key: 'intake', label: 'Intake', statuses: ['intake'] },
  { key: 'diagnosis', label: 'Diagnosis', statuses: ['diagnosis', 'awaiting_approval'] },
  { key: 'parts', label: 'Parts', statuses: ['parts_ordered'] },
  { key: 'repair', label: 'Repair', statuses: ['in_repair', 'awaiting_payment'] },
  { key: 'ready', label: 'Ready', statuses: ['ready_for_pickup', 'completed'] },
]

export function pipelineIndex(status: JobStatus): number {
  const i = PIPELINE.findIndex((p) => p.statuses.includes(status))
  return i === -1 ? 0 : i
}

// The active currency is set from the signed-in user's company (see useAuth /
// setActiveCurrency). Defaults to INR. This module-level value keeps the many
// existing `currency(n)` call sites working without threading company through props.
let activeCurrency = 'INR'
export function setActiveCurrency(code: string | null | undefined) {
  if (code) activeCurrency = code
}

export const formatCurrency = (n: number, code: string = activeCurrency) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: code, maximumFractionDigits: 2 }).format(n)

export const currency = (n: number) => formatCurrency(n)

export const shortDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'

export const fullDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const day = 86_400_000
  if (diff < day) return 'Today'
  if (diff < 2 * day) return 'Yesterday'
  if (diff < 7 * day) return `${Math.floor(diff / day)} days ago`
  if (diff < 30 * day) return `${Math.floor(diff / (7 * day))} week${diff < 14 * day ? '' : 's'} ago`
  return `${Math.floor(diff / (30 * day))} month${diff < 60 * day ? '' : 's'} ago`
}

export function deviceLabel(device: Pick<Device, 'brand' | 'model'> | null | undefined): string {
  if (!device) return 'Unknown device'
  return device.model
}
