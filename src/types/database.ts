// Hand-authored to match supabase/migrations/0001_init.sql.
// To regenerate from a live project: `npm run types:gen` (requires Supabase CLI).

export type DeviceType = 'smartphone' | 'laptop' | 'tablet' | 'console' | 'wearable' | 'other'
export type JobStatus =
  | 'intake'
  | 'diagnosis'
  | 'awaiting_approval'
  | 'parts_ordered'
  | 'in_repair'
  | 'awaiting_payment'
  | 'ready_for_pickup'
  | 'completed'
  | 'delayed'
  | 'canceled'
export type PartStatus = 'processing' | 'shipped' | 'received' | 'installed'
export type WarrantyStatus = 'active' | 'expiring' | 'expired'
export type InventoryCategory =
  | 'Screens'
  | 'Batteries'
  | 'Charge Ports'
  | 'Logic Boards'
  | 'Cameras'
  | 'Other'

export type Role = 'super_admin' | 'owner' | 'manager' | 'technician' | 'front_desk'
export type CompanyPlan = 'free' | 'pro' | 'enterprise'

export interface Company {
  id: string
  name: string
  slug: string
  logo_url: string | null
  currency: string
  address: string | null
  phone: string | null
  plan: CompanyPlan
  created_at: string
}
export interface Profile {
  id: string
  full_name: string
  role: Role
  /** null only for super_admin (no company). */
  company_id: string | null
  avatar_url: string | null
  must_change_password: boolean
  created_at: string
}
export interface Customer {
  id: string
  company_id: string
  full_name: string
  email: string | null
  phone: string | null
  created_at: string
}
export interface Device {
  id: string
  company_id: string
  customer_id: string | null
  device_type: DeviceType
  brand: string | null
  model: string
  color: string | null
  serial_number: string | null
  imei: string | null
  storage: string | null
  image_url: string | null
  created_at: string
}
export interface RepairJob {
  id: string
  company_id: string
  job_number: string
  public_token: string
  customer_id: string | null
  device_id: string | null
  assigned_to: string | null
  status: JobStatus
  issue_summary: string | null
  diagnosis_notes: string | null
  progress_pct: number
  location: string | null
  estimated_completion: string | null
  total_cost: number
  /** Owner-set override; null = use computed total_cost. */
  price_override: number | null
  cancel_reason: string | null
  created_at: string
  updated_at: string
}
export interface JobService {
  id: string
  company_id: string
  job_id: string
  name: string
  description: string | null
  price: number
  created_at: string
}
export interface JobPart {
  id: string
  company_id: string
  job_id: string
  part_name: string
  part_number: string | null
  /** Linked inventory part, or null for an off-catalog part. */
  part_id: string | null
  quantity: number
  unit_price: number
  status: PartStatus
  eta: string | null
  created_at: string
}
export interface JobUpdate {
  id: string
  company_id: string
  job_id: string
  label: string
  note: string | null
  created_at: string
}
export interface PartInventory {
  id: string
  company_id: string
  category: InventoryCategory
  name: string
  sku: string | null
  quantity: number
  price: number
  location: string | null
  image_url: string | null
  created_at: string
}
export interface Review {
  id: string
  company_id: string
  job_id: string | null
  customer_name: string
  service_label: string | null
  rating: number
  comment: string | null
  reply: string | null
  created_at: string
}
export interface Warranty {
  id: string
  company_id: string
  job_id: string | null
  service_name: string
  device_label: string | null
  status: WarrantyStatus
  expires_on: string | null
  created_at: string
}

type Row<T> = T
type Insert<T> = Partial<T>
type Update<T> = Partial<T>
interface TableShape<T> {
  Row: Row<T>
  Insert: Insert<T>
  Update: Update<T>
  Relationships: []
}

export interface Database {
  public: {
    Tables: {
      companies: TableShape<Company>
      profiles: TableShape<Profile>
      customers: TableShape<Customer>
      devices: TableShape<Device>
      repair_jobs: TableShape<RepairJob>
      job_services: TableShape<JobService>
      job_parts: TableShape<JobPart>
      job_updates: TableShape<JobUpdate>
      parts_inventory: TableShape<PartInventory>
      reviews: TableShape<Review>
      warranties: TableShape<Warranty>
    }
    Views: Record<string, never>
    Functions: {
      track_repair: {
        Args: { p_token: string }
        Returns: TrackingPayload
      }
      submit_feedback: {
        Args: { p_token: string; p_rating: number; p_comment: string; p_customer_name: string }
        Returns: void
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

// Shape returned by the public.track_repair() RPC. company_id and other internal
// fields are stripped server-side; effective_total reflects any owner override.
export interface TrackingPayload {
  job: Omit<RepairJob, 'customer_id' | 'assigned_to' | 'company_id'> & { effective_total: number }
  device: Omit<Device, 'company_id' | 'customer_id'> | null
  customer_first_name: string
  currency: string
  services: Omit<JobService, 'company_id'>[]
  updates: Omit<JobUpdate, 'company_id'>[]
  parts: Omit<JobPart, 'company_id'>[]
}
