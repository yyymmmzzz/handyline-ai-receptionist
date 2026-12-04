# Auth + multi-tenancy (sub-project 1 of "sell it to merchant #2 and #3")

Date: 2026-12-04
Status: approved by Mimatt (autonomous execution authorised, no review gates)

## Why this exists

The product today is a single-tenant app with no door. Verified on 2026-12-04:

- No `middleware.ts`. Every page is public.
- Five tables carry a `Demo: read all <table>` RLS policy (`qual = true`,
  `roles = {public}`). The anon key ships in the browser bundle, so anyone can
  read every work order, customer, notification and call event — names, phone
  numbers, addresses, ZIPs, transcripts.
- Storage bucket `call-recordings` is `public = true`, so every recording URL
  plays for whoever holds it.
- `/api/vapi/webhook` and `/api/vapi/tools` fail **open** (missing header is
  accepted; unset `WEBHOOK_SECRET` means no check at all). `/api/boss/callback`
  has no auth whatsoever and can trigger an SMS to the boss.
- Tenant resolution is `getDefaultBoss()` = `.from("bosses").limit(1).single()`,
  used by six call sites. `getBossByCountry()` falls back to it on any miss or
  error. A second merchant would land in the first merchant's data.

Goal of this sub-project: **two or three merchants can each log in and see only
their own jobs, and nothing is publicly readable.** Payment stays offline.
Self-service signup, Stripe, ToS/Privacy, monitoring and custom domains are
later sub-projects and are explicitly out of scope here.

## Decisions

| Decision | Choice | Why |
|---|---|---|
| Account model | One account per merchant (`role = 'owner'`) | Asked. Table keeps `role` so adding staff later is data, not schema. |
| Admin view | Mimatt gets `role = 'admin'` and sees every tenant through the same RLS policies | No second UI. `?boss=<id>` filters the dashboard for admin. |
| Isolation layer | Postgres RLS, SELECT only | The browser talks to Supabase directly with the anon key, so application-layer filtering cannot be the gate. |
| Writes | All through authenticated route handlers; `anon`/`authenticated` lose INSERT/UPDATE/DELETE/TRUNCATE | Write paths become one auditable place. Fewer policies to get wrong. |
| Login | Supabase Auth, email + password, invite link issued by admin | Provisioning is manual, so invite beats self-signup. |
| Orphan routes | `/test`, `/sea`, `/api/v1/assistants`, `/api/v1/singlish-eval` move behind admin | Asked. Nothing in `src/` references them. |
| `/landing`, `/preview` | Stay public | Marketing page and hard-coded fake data. |
| Webhook secret | Stored in a new `app_secrets` table, not a Vercel env var | Vercel env cannot be verified or pushed from this machine; a DB-backed secret can be set on both sides (our DB and the Vapi assistant) in one step. |

## Data layer

### `users` — identity → tenant

```
id         uuid primary key references auth.users(id) on delete cascade
boss_id    uuid references bosses(id)          -- owner: required; admin: null
role       text not null check (role in ('owner','admin'))
email      text
created_at timestamptz not null default now()
check (role <> 'owner' or boss_id is not null)
```

Two `security definer` helpers keep policies from recursing into `users`:

```sql
current_user_boss_id() -> uuid    -- select boss_id from users where id = auth.uid()
is_admin()             -> boolean -- exists (select 1 from users where id = auth.uid() and role='admin')
```

### Tenant columns

`notifications` and `call_events` have no `boss_id`. Add the column, backfill
from `work_orders`, index it. Backfill result: `notifications` 81/81,
`call_events` 149/151 — the 2 rows with a null `work_order_id` stay null and are
visible to admin only. `llm_usage` gets **no** column and **no** tenant policy:
it is our own cost data and stays admin-only.

### Policies

Drop all five `Demo: read all` policies. Add, for `authenticated` only:

| Table | SELECT policy |
|---|---|
| `bosses` | `id = current_user_boss_id() or is_admin()` |
| `work_orders` | `boss_id = current_user_boss_id() or is_admin()` |
| `customers` | same |
| `notifications` | same |
| `call_events` | same (null `boss_id` ⇒ admin only) |
| `llm_usage` | `is_admin()` |
| `users` | `id = auth.uid() or is_admin()` |

`anon` gets no policy at all, so it reads nothing even if a request slips past
middleware.

### Write revocation

```sql
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;
```

### Storage

`call-recordings` becomes private. `persistRecording()` stops emitting
`/storage/v1/object/public/...` and emits the plain object URL; a new
authenticated route turns that into a short-lived signed URL after checking the
caller's tenant. Existing rows keep working because the signing route extracts
the object path from either URL shape.

## Session layer

- `src/lib/supabase-browser.ts` — `@supabase/ssr` `createBrowserClient`,
  session persisted in cookies (replaces `getBrowserClient()`, which had
  `persistSession: false`).
- `src/lib/supabase-server.ts` — `createServerClient` bound to `cookies()`.
- `src/lib/auth.ts` — `getSessionUser()`, `requireUser()`, `requireAdmin()`,
  each returning the `users` row (so `boss_id` and `role` come from the
  database, never from a client-supplied value).
- `src/middleware.ts` — refreshes the session cookie; unauthenticated requests
  to app pages redirect to `/login`. Public: `/login`, `/auth/*`, `/landing`,
  `/preview`, static assets. `/api/*` is not redirected — machine routes carry
  their own auth.
- `/login`, `/auth/callback`, `/reset-password` pages.
- Header shows the signed-in identity and a sign-out button.

## Write paths

| Route | Change |
|---|---|
| `PATCH /api/boss/config` (new) | Replaces the browser-side write in `/config`, which RLS already blocks — **the merchant config page cannot save today**. Owner writes own boss; admin writes `?boss=<id>`. |
| `/api/boss/callback` POST + PATCH | Require a session; load the work order and reject when it belongs to another tenant. |
| `/api/human-line/status` GET | Require a session. |
| `/api/v1/*` | Admin only. |
| `/api/admin/*` | Unchanged (`x-admin-token`, already fail-closed). |

## Machine paths

Tenant resolution changes from "customer's country" to "which assistant took
the call":

1. `message.call.assistantId` / `message.assistant.id` → `getBossByVapiAssistantId()`
2. else the dialed number → `bosses.twilio_phone_number`
3. else **reject and log**. `getDefaultBoss()` is deleted; `getBossByCountry()`
   stops being a tenant resolver.

`handleVapiEvent()` resolves the boss before writing `call_events` so the row
carries `boss_id`. `/api/cron/emergency-retry` and
`/api/admin/replay-notifications` iterate bosses instead of assuming one.

Webhook auth becomes fail-closed against the `app_secrets` row
`webhook_secret`; when no secret is configured the route answers 503 rather
than accepting the request.

## Sequencing (this is the part that can break production)

Both Vapi assistants currently have `serverUrlSecret = null`, so Vapi sends no
secret header. Turning the webhook into a strict fail-closed check before Vapi
is configured would reject every real call. So the webhook check ships in two
stages: it enforces the moment a secret exists in `app_secrets`, and the
strict variant — refuse everything when no secret is configured — ships in the
same change that sets the secret on both sides. Order:

1. Additive DB work only (users, columns, backfill, `app_secrets`, helper
   functions). Nothing changes for the running app.
2. Create accounts: admin (Mimatt), Alex, H-Master has no email on file so it
   stays admin-only. Generate password-set links; **hand them to Mimatt to
   send** — customer contact is his job.
3. Ship code: login, middleware, auth-aware clients, config route, admin list,
   machine-path tenant resolution. Middleware alone closes the public
   dashboard.
4. Swap RLS policies and revoke writes. Verify with two tenants.
5. Private bucket + signed recording URLs.
6. Write `webhook_secret` into `app_secrets`, `PATCH` every Vapi assistant that
   points at this app with the same value, then ship the strict fail-closed
   webhook check and confirm with a real call.

Vapi never returns a stored secret — only `isServerUrlSecretSet` — so
"did the PATCH take?" is answered by that flag, not by comparing values.

Each step is independently revertible: code by `git revert`, SQL by a
down-migration that restores the five demo policies.

## Verification

- **Policy proof without a browser:** in one transaction, `set local role
  authenticated` plus `request.jwt.claim.sub` for Alex and for H-Master, and
  assert each sees only its own rows and cannot write.
- **Anon proof:** the anon key returns zero rows from every table.
- **Signed-in proof:** log in through the browser as Alex, see only Handy Works
  (106 orders), never H-Master (14).
- **Realtime:** a new order appears for its own tenant only.
- **Build gate:** `npm run typecheck && npm run build` (`next lint` is
  interactive in this repo and is skipped).

## Out of scope

Stripe, self-service signup, ToS/Privacy, monitoring, custom domains,
tenant provisioning pipeline, usage metering, and the Twilio upgrade — the last
of which is a payment decision, not code.
