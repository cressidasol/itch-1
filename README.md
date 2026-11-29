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

## Configuration

Copy `.env.example` to `.env.local`. Everything is optional except `CHECKIN_SECRET` in production.
Without keys the app runs in demo mode: auth buttons explain they're not configured,
"Start trial" activates the plan locally, email alerts report that Resend isn't set.

## Not wired yet (honest list)

- **Workspace data lives in the browser's localStorage.** Auth, schema and RLS are ready, but
  the dashboard doesn't read/write Supabase tables yet. Until it does, data is per-device and
  Keep/Cut answers only update the admin's view when opened in the same browser.
- **Scheduled alert dispatch** needs a daily cron (e.g. Vercel Cron) reading `subscriptions`
  and writing `alert_log`; today alerts are sent from the Alerts tab ("Send due alerts").
- **Stripe webhook** (`checkout.session.completed`, `customer.subscription.*`) to persist plan
  state; the success redirect currently sets the plan client-side.
- **Inbound receipt email** (`receipts+org@in.subradar.app`) needs an inbound-mail provider;
  pasting a receipt works today.
- **Usage connectors** (Google Workspace, Slack, Okta) are toggles; the playbook uses inventory
  seat counts until OAuth connectors are built.
