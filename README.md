# SubRadar

SaaS spend tracker, shadow-IT detector and renewal alert system for teams of 15–150.
Free CSV audit up front; Starter ($49/mo) adds alerts, Keep/Cut check-ins, offboarding and exports;
Growth ($99/mo) adds the Pro Usage Playbook once a company grants usage-data access.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # parser, waste math, alert schedule, magic-link tokens
```

Click **Load sample company data** on the landing, login or onboarding page to explore
the full dashboard (Northwind Labs, $42,800/yr waste).

## What's where

| Path | What |
|---|---|
| `app/page.tsx`, `components/landing/` | Marketing site. `LaptopScene.tsx` is the pure-CSS 3D laptop hero. |
| `app/onboarding` | 2-step audit: CSV / receipt ingestion → instant waste report. |
| `app/dashboard`, `components/app/` | Overview, Inventory, Alerts, Offboarding, Playbook, Reports, Settings. |
| `app/checkin/[token]` + `app/api/checkin` | No-login Keep/Cut page; HMAC-signed links that expire 7 days after renewal. |
| `app/api/alerts` | Sends alert text to a Slack incoming webhook and/or email (Resend). |
| `app/api/stripe/*` | Checkout (14-day trial) and Customer Portal via Stripe REST. |
| `app/report` | Board-ready one-pager, opens the print dialog (Save as PDF). |
| `app/legal/[doc]` | Privacy, Terms, DPA, Security templates. Have counsel review. |
| `lib/parser.ts` | CSV parsing, merchant normalization, vendor detection, cadence, duplicates, receipts. |
| `lib/analysis.ts` | Burn, waste, 60/30/7 + trial-3d alert schedule, offboarding, playbook rules. |
| `supabase/schema.sql` | Multi-tenant schema with `org_id` RLS and Admin / Department Owner / Viewer roles. |
| `lib/db.ts`, `lib/db-map.ts` | Browser data layer: loads/saves the org in Supabase when signed in. |
| `lib/usage.ts` | Pro analysis: usage export → active seats, inactive people, shadow IT. |
| `app/api/cron/alerts` | Daily 60/30/7 + trial-3d dispatcher (Slack + email), idempotent via `alert_log`. |
| `app/api/stripe/webhook` | Signature-verified Stripe events → org plan. |
| `app/api/inbound/receipt` | Forwarded billing emails → tool added/updated. |

## Configuration

Copy `.env.example` to `.env.local`. With no keys the app runs fully in demo mode (data in the
browser, trials activate locally). Production setup:

1. **Supabase**: run `supabase/schema.sql`, enable Google + email (magic link) auth, set the URL,
   anon key and service-role key. Signed-in users get their org created via `create_org()` and every
   change syncs to Postgres; RLS isolates orgs and enforces Admin / Department Owner / Viewer.
2. **Stripe**: two recurring prices, `STRIPE_SECRET_KEY`, and a webhook to `/api/stripe/webhook`
   (`checkout.session.completed`, `customer.subscription.*`) with `STRIPE_WEBHOOK_SECRET`.
3. **Alerts**: `CRON_SECRET` (Vercel Cron runs `/api/cron/alerts` daily, see `vercel.json`) and
   `RESEND_API_KEY` for email. Each checkpoint is sent once per channel (`alert_log`).
4. **Receipts**: point an inbound-mail provider (Postmark/SendGrid/Mailgun) at
   `/api/inbound/receipt?key=INBOUND_SECRET`. Each org's address is shown in Settings.
5. `CHECKIN_SECRET` signs Keep/Cut links; answers are written server-side so the whole team sees them.

## Tests

`npm test` runs the parser, waste math, alert schedule, usage-export analysis, magic-link and Stripe
signature checks, and `supabase/rls.test.ts`, which loads the real schema into Postgres (PGlite)
and proves tenant isolation and role rules.

## Known limits

- Usage connectors are an upload of the admin's export (Google Admin, Okta, Slack). Live OAuth
  sync with those providers is not built.
- The Board PDF uses the browser's print-to-PDF.
- Legal pages are templates; have counsel review them.
