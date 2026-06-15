# RepairFlow — Electronics Repair PWA

A mobile-first **Progressive Web App** for running an electronics repair shop, built with
**React + TypeScript + Vite + Tailwind CSS** and a **Supabase** backend (Postgres, Auth, RLS).
Ported 1:1 from the Stitch "Kinetic Service System" design export — all 19 screens.

## Stack

| Layer       | Choice                                              |
| ----------- | --------------------------------------------------- |
| UI          | React 18, Vite, TypeScript                          |
| Styling     | Tailwind CSS (design tokens replicated from Stitch) |
| Data        | TanStack Query + `@supabase/supabase-js`            |
| Backend     | Supabase (Postgres + Auth + Row Level Security)     |
| Routing     | React Router v6                                     |
| PWA         | `vite-plugin-pwa` (installable, offline shell)      |

## Prerequisites

- Node 18+ and npm
- A free [Supabase](https://supabase.com) project
- (Optional) [Supabase CLI](https://supabase.com/docs/guides/cli) for local dev / type gen

## 1. Install

```bash
npm install
```

## 2. Set up the backend

Create a Supabase project, then run the two migrations in `supabase/migrations/` against it.

**Option A — Supabase dashboard (no CLI):** open **SQL Editor** and paste/run, in order:
1. `supabase/migrations/0001_init.sql` — schema, RLS policies, signup trigger, public tracking RPC
2. `supabase/migrations/0002_seed.sql` — demo data (devices, jobs, parts, reviews, warranties)

**Option B — Supabase CLI:**
```bash
supabase link --project-ref <your-ref>
supabase db push          # applies migrations/*.sql
```

## 3. Configure env

```bash
cp .env.example .env
```
Fill from **Project Settings → API**:
```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>
```

## 4. Run

```bash
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build (also generates the service worker)
npm run preview  # preview the production build
```

## 5. First login

The app uses **Supabase email/password auth**. On the login screen choose **Sign Up**
to create a staff account. A `profiles` row is created automatically by a DB trigger.

> If "Confirm email" is enabled in Supabase Auth settings, confirm via the emailed link
> (or disable confirmation for local testing) before signing in.

## Screen → route map (all 19)

| Original screen(s)                                              | Route / behavior                                  |
| --------------------------------------------------------------- | ------------------------------------------------- |
| login_sign_up                                                   | `/login` (sign in / sign up toggle)               |
| home_dashboard, …_empty, …_search, …_selection                 | `/dashboard` (states: search, empty, multi-select)|
| new_repair_intake                                               | `/intake`                                         |
| new_repair_intake_scanning_state                                | `/intake/scan`                                    |
| new_repair_intake_summary_authorization                         | `/intake/summary`                                 |
| repair_job_details, …_diagnosis, …_parts_ordered, …_awaiting_payment | `/jobs/:id` (renders by job `status`)        |
| customer_tracking, …_delayed, …_canceled, …_ready_for_pickup    | `/track/:token` (public, by job status)           |
| inventory_management                                            | `/inventory`                                      |
| service_history_warranty                                        | `/history`                                        |
| ratings_reviews                                                 | `/reviews`                                        |

The job-detail and customer-tracking variants aren't separate screens — they render the
matching layout based on the live job `status`, so the data drives the UI.

## Customer tracking (no login)

Customers track a repair via an opaque token, with **no account**. The route
`/track/:token` calls the `track_repair(uuid)` Postgres function (a `SECURITY DEFINER`
RPC granted to `anon`) which returns only that job's public data — tables themselves stay
locked down by RLS. Seeded demo links (after running the seed):

- In progress / awaiting approval: `/track/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1`
- Delayed: `/track/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2`
- Ready for pickup: `/track/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3`
- Canceled: `/track/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4`

Open a job in the staff app and use **Copy** to grab its live tracking link.

## Data model

`profiles` (staff) · `customers` · `devices` · `repair_jobs` · `job_services` ·
`job_parts` · `job_updates` (timeline) · `parts_inventory` · `reviews` · `warranties`.

**RLS:** authenticated staff have full access to operational tables; `reviews` are
publicly readable; customer tracking goes only through the `track_repair` RPC.

## Project layout

```
src/
  components/
    layout/    AppShell, TopAppBar, BottomNav, SideNav, ProtectedRoute
    ui/        MaterialSymbol, Button, Card, Chip, Spinner, ProgressStepper
  hooks/       useAuth, useJobs, useJob, useInventory, useReviews,
               useServiceHistory, useTracking, useDashboardStats, useJobMutations
  pages/       Login, Dashboard, Intake, IntakeScanning, IntakeSummary,
               JobDetails, Inventory, ServiceHistory, Reviews, CustomerTracking, NotFound
  types/       database.ts (table shapes), domain.ts (helpers, status maps)
  lib/         supabase.ts, queryClient.ts, clsx.ts
supabase/migrations/   0001_init.sql, 0002_seed.sql
```

## Notes / next steps

- Device "photos" and avatars from the original Stitch export are omitted (they were
  hosted demo images); add Supabase Storage uploads to bring those back.
- Generate typed DB types from your live project with `npm run types:gen` (needs the CLI),
  then re-bind the client to the `Database` generic for end-to-end type safety on writes.
- The "Scan serial/IMEI" screen uses a manual-entry + simulated-scan fallback; wire a real
  camera/barcode library (e.g. `@zxing/browser`) to `/intake/scan` for production.
