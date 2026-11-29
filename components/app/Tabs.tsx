"use client";
import { useMemo, useState } from "react";
import { BellRing, CalendarCheck, EyeOff, Upload, UserX, Check, ClipboardList, Download, FileText, KeyRound, Lightbulb, Printer, MessageSquare, RotateCcw, Send, ShieldCheck, UserMinus } from "lucide-react";
import { Button, Field, StatusPill, inputCls } from "@/components/ui";
import { alertMessage, alertSchedule, annual, burn, inactiveSeatReport, todayIso, daysUntil, departmentBreakdown, hasDataAccess, offboardingList, playbook, savingsRealized, totalWaste, type Alert } from "@/lib/analysis";
import { adoptShadowTool, reclaimSeats, resetOrg, setMyDepartment, setOrg, setPlan, setRole, syncUsage } from "@/lib/store";
import { cn, EMAIL_RE, fmtDate, usd } from "@/lib/format";
import type { Org, Role } from "@/lib/types";
import { parseUsage } from "@/lib/usage";
import { sampleUsageCsv } from "@/lib/sample";
import { canEditSub, downloadCsv, Empty, Gate, isAdmin, PageHead, startCheckout, toast } from "./shared";

const alertText = (a: Alert, org: Org) => alertMessage(a, org.name);

/* ---------------- Alerts ---------------- */
export function AlertsTab({ org }: { org: Org }) {
  const [email, setEmail] = useState(org.alerts.email);
  const [hook, setHook] = useState(org.alerts.slackWebhook);
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const schedule = useMemo(() => alertSchedule(org.subs), [org.subs]);
  const due = schedule.filter((a) => a.dueIn <= 0);
  const upcoming = schedule.filter((a) => a.dueIn > 0);
  const idle = useMemo(() => inactiveSeatReport(org.subs), [org.subs]);

  function validate() {
    const x: Record<string, string> = {};
    if (email && !EMAIL_RE.test(email)) x.email = "Enter a valid email.";
    if (hook && !/^https:\/\/hooks\.slack\.com\/services\/[\w/]+$/.test(hook)) x.hook = "Paste a Slack incoming webhook (https://hooks.slack.com/services/…).";
    if (!email && !hook) x.email = "Add an email or a Slack webhook.";
    setErr(x);
    return !Object.keys(x).length;
  }
  async function send(messages: string[], label: string) {
    if (!validate()) return;
    setBusy(label);
    const r = await fetch("/api/alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, slackWebhook: hook, messages }) });
    const j = await r.json().catch(() => ({ sent: [], errors: ["Network error"] }));
    setBusy(null);
    if (j.sent?.length) toast(`Sent via ${j.sent.join(" + ")}`);
    j.errors?.forEach((e: string) => toast(e, "err"));
  }

  return (
    <Gate org={org} need="starter" feature="Renewal & trial alert engine">
      <PageHead title="Alerts" sub="60, 30 and 7 days before annual renewals · 3 days before free trials convert · inactive-seat reminders" />
      <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
        <section className="h-fit rounded-3xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><BellRing className="size-4 text-save" /> Where alerts go</h2>
          <div className="mt-4 space-y-4">
            <Field label="Email" error={err.email}>
              <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="finance@company.com" aria-invalid={!!err.email} disabled={!isAdmin(org)} />
            </Field>
            <Field label="Slack incoming webhook" error={err.hook} hint="Slack → Apps → Incoming Webhooks → Add to channel.">
              <input className={cn(inputCls, "num text-xs")} value={hook} onChange={(e) => setHook(e.target.value.trim())} placeholder="https://hooks.slack.com/services/…" aria-invalid={!!err.hook} disabled={!isAdmin(org)} />
            </Field>
            <div className="flex gap-2">
              <Button disabled={!isAdmin(org)} onClick={() => validate() && (setOrg((o) => ({ ...o, alerts: { email, slackWebhook: hook } })), toast("Alert channels saved"))}>Save</Button>
              <Button variant="ghost" loading={busy === "test"} onClick={() => send([`✅ SubRadar test alert for ${org.name}. Renewal alerts will arrive here.`], "test")}>
                <Send className="size-3.5" /> Send test
              </Button>
            </div>
          </div>
          <p className="mt-5 border-t border-line pt-4 text-xs text-slate-500">Scheduled daily dispatch runs server-side once the database is connected (see README). You can also send due alerts manually.</p>
        </section>

        <section className="rounded-3xl border border-line bg-white">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="font-display text-lg font-semibold">Schedule</h2>
            <Button size="sm" variant="save" disabled={!due.length} loading={busy === "due"} onClick={() => send(due.map((a) => alertText(a, org)), "due")}>
              Send {due.length} due alert{due.length === 1 ? "" : "s"}
            </Button>
          </header>
          {!schedule.length ? (
            <div className="p-5"><Empty icon={CalendarCheck} title="No checkpoints scheduled" text="Annual plans and free trials will appear here automatically." /></div>
          ) : (
            <div className="divide-y divide-line">
              {[["Due now", due], ["Upcoming", upcoming]].map(([label, list]) =>
                (list as Alert[]).length ? (
                  <div key={label as string}>
                    <p className="bg-slate-50 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{label as string}</p>
                    <ul className="divide-y divide-line">
                      {(list as Alert[]).map((a) => (
                        <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                          <span className={cn("num w-16 rounded-lg py-1 text-center text-xs font-semibold", a.kind === "trial" ? "bg-rose-100 text-rose-700" : a.checkpoint === 7 ? "bg-danger-soft text-danger" : a.checkpoint === 30 ? "bg-risk-soft text-amber-700" : "bg-slate-100 text-slate-600")}>
                            {a.kind === "trial" ? "Trial −3d" : `−${a.checkpoint}d`}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">{a.sub.vendor}</p>
                            <p className="text-xs text-slate-500">{a.kind === "trial" ? "Converts" : "Renews"} {fmtDate(a.eventDate)} · {usd(annual(a.sub))}/yr · {a.sub.ownerEmail || "no owner"}</p>
                          </div>
                          <span className="text-xs text-slate-500">{a.dueIn < 0 ? <span className="text-danger">overdue · send now</span> : a.dueIn === 0 ? "send today" : `sends ${fmtDate(a.sendOn)}`}</span>
                          <span className="flex gap-1 text-slate-400"><BellRing className="size-3.5" /><MessageSquare className="size-3.5" /></span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null,
              )}
            </div>
          )}
        </section>
      </div>

      <section className="mt-5 rounded-3xl border border-line bg-white">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><UserX className="size-4 text-risk" /> Inactive seats</h2>
            <p className="text-sm text-slate-500">Seats with no login in 30+ days. Remind owners to reclaim them before renewal.</p>
          </div>
          <Button size="sm" variant="ghost" disabled={!idle.length} loading={busy === "idle"} onClick={() => send(idle.map(({ sub, idle: n, annual: a }) => `👤 ${sub.vendor}: ${n} seat${n > 1 ? "s" : ""} inactive 30+ days${sub.inactiveMembers?.length ? ` (${sub.inactiveMembers.slice(0, 5).map((m) => m.email).join(", ")})` : ""}. Reclaim before ${fmtDate(sub.nextRenewal)} to save ${usd(a)}/yr. Owner: ${sub.ownerEmail || "unassigned"} — ${org.name}`), "idle")}>
            Send {idle.length} reminder{idle.length === 1 ? "" : "s"}
          </Button>
        </header>
        {idle.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No inactive seats. Upload a usage export in Playbook to check by person.</p>
        ) : (
          <ul className="divide-y divide-line">
            {idle.map(({ sub, idle: n, annual: a }) => (
              <li key={sub.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <span className="num w-16 rounded-lg bg-risk-soft py-1 text-center text-xs font-semibold text-amber-700">{n} idle</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{sub.vendor}</p>
                  <p className="truncate text-xs text-slate-500">{sub.inactiveMembers?.length ? `${sub.inactiveMembers.slice(0, 3).map((m) => m.email).join(", ")}${sub.inactiveMembers.length > 3 ? ` +${sub.inactiveMembers.length - 3} more` : ""}` : `${sub.seatsActive}/${sub.seatsPaid} seats active`}</p>
                </div>
                <span className="num text-danger">{usd(a)}/yr</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Gate>
  );
}

/* ---------------- Offboarding ---------------- */
export function OffboardingTab({ org }: { org: Org }) {
  const [email, setEmail] = useState("");
  const [target, setTarget] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState<Set<string>>(new Set());
  const people = useMemo(() => [...new Set(org.subs.flatMap((s) => [...s.members, s.ownerEmail]).filter(Boolean))].sort(), [org.subs]);
  const list = target ? offboardingList(org.subs, target) : [];
  const owned = list.filter((s) => s.ownerEmail.toLowerCase() === target.toLowerCase());

  return (
    <Gate org={org} need="starter" feature="Offboarding checklist generator">
      <PageHead title="Offboarding" sub="Enter a leaver's email to get every SaaS seat they hold." />
      <form
        className="flex flex-col gap-2 rounded-3xl border border-line bg-white p-5 sm:flex-row sm:items-start"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!EMAIL_RE.test(email.trim())) return setErr("Enter a valid email address.");
          setErr("");
          setDone(new Set());
          setTarget(email.trim().toLowerCase());
        }}
      >
        <div className="flex-1">
          <input className={inputCls} list="people" type="email" value={email} onChange={(e) => (setEmail(e.target.value), setErr(""))} placeholder="leo@company.com" aria-label="Outgoing employee email" aria-invalid={!!err} />
          <datalist id="people">{people.map((p) => <option key={p} value={p} />)}</datalist>
          {err && <p className="mt-1 text-xs text-danger" role="alert">{err}</p>}
        </div>
        <Button type="submit"><ClipboardList className="size-4" /> Generate checklist</Button>
      </form>

      {target && (
        <section className="mt-5 rounded-3xl border border-line bg-white">
          {list.length === 0 ? (
            <div className="p-5"><Empty icon={UserMinus} title={`No tools found for ${target}`} text="Seats are matched from each tool's member list and owner. Add members in the inventory if this looks wrong." /></div>
          ) : (
            <>
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <h2 className="font-display text-lg font-semibold">{target}</h2>
                  <p className="text-sm text-slate-500">{list.length} tools · {done.size} revoked{owned.length ? ` · owns ${owned.length} (reassign before they leave)` : ""}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => window.print()}><Printer className="size-3.5" /> Print</Button>
              </header>
              <ul className="divide-y divide-line">
                {list.map((s) => {
                  const ok = done.has(s.id);
                  return (
                    <li key={s.id} className={cn("flex flex-wrap items-center gap-3 px-5 py-3 text-sm transition", ok && "bg-emerald-50/50")}>
                      <span className={cn("grid size-5 place-items-center rounded-md border", ok ? "border-save bg-save text-white" : "border-line")}>{ok && <Check className="size-3.5" />}</span>
                      <div className="min-w-0 flex-1">
                        <p className={cn("font-medium", ok && "text-slate-400 line-through")}>{s.vendor}</p>
                        <p className="text-xs text-slate-500">
                          {s.category} · {s.seatsPaid ? `${usd(s.monthlyCost / s.seatsPaid)}/seat/mo` : "usage-based"}
                          {s.ownerEmail.toLowerCase() === target && <span className="ml-2 rounded-full bg-amber-100 px-1.5 text-amber-800">owner — reassign</span>}
                        </p>
                      </div>
                      {s.domain && <a href={`https://${s.domain}`} target="_blank" rel="noreferrer" className="text-xs text-slate-500 hover:text-ink">Admin console ↗</a>}
                      <Button
                        size="sm"
                        variant={ok ? "quiet" : "ghost"}
                        disabled={ok || !canEditSub(org, s)}
                        onClick={() => {
                          reclaimSeats(s.id, s.seatsPaid ? 1 : 0, target);
                          setDone(new Set(done).add(s.id));
                          toast(`${s.vendor} seat revoked`);
                        }}
                      >
                        {ok ? "Revoked" : "Mark revoked"}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      )}
      {!target && <p className="mt-4 text-sm text-slate-500">Tip: start typing to pick from {people.length} known people.</p>}
    </Gate>
  );
}

/* ---------------- Playbook (Growth / Pro) ---------------- */
export function PlaybookTab({ org }: { org: Org }) {
  const plays = useMemo(
    () => org.subs.filter((s) => s.status !== "Cancelled").map((s) => ({ sub: s, plays: playbook(s, org) })).filter((x) => x.plays.length).sort((a, b) => Number(!!b.sub.trialEndsAt) - Number(!!a.sub.trialEndsAt) || b.plays[0].impact - a.plays[0].impact),
    [org],
  );
  // Best play per tool: plays on one tool overlap (cancelling a trial already covers its idle seats).
  const potential = plays.reduce((t, x) => t + Math.max(...x.plays.map((p) => p.impact)), 0);
  const sources = [
    ["googleWorkspace", "Google Workspace", "Sign-in activity per app (OAuth tokens)"],
    ["slack", "Slack", "Active members & app installs"],
    ["sso", "SSO (Okta / Entra)", "App assignments & last login"],
  ] as const;

  return (
    <Gate org={org} need="growth" feature="Pro: Usage Playbook">
      <PageHead title="Usage playbook" sub="Checkpoints and plays tailored to how your team actually uses each tool." />
      <section className="mb-5 rounded-3xl border border-line bg-white p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold"><KeyRound className="size-4 text-save" /> Data access</h2>
        <p className="mt-1 text-sm text-slate-500">Read-only. An Admin grants it; revoke any time. The playbook stays locked until at least one source is connected.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {sources.map(([k, name, what]) => {
            const on = org.dataAccess[k];
            return (
              <button
                key={k}
                role="switch"
                aria-checked={on}
                disabled={!isAdmin(org)}
                onClick={() => setOrg((o) => ({ ...o, dataAccess: { ...o.dataAccess, [k]: !on } }))}
                className={cn("flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition", on ? "border-emerald-300 bg-emerald-50" : "border-line hover:border-slate-300")}
              >
                <span>
                  <span className="block font-medium">{name}</span>
                  <span className="block text-xs text-slate-500">{what}</span>
                </span>
                <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition", on ? "bg-save" : "bg-slate-300")}>
                  <span className={cn("absolute top-0.5 size-4 rounded-full bg-white transition-[left]", on ? "left-[1.1rem]" : "left-0.5")} />
                </span>
              </button>
            );
          })}
        </div>
        <UsageUpload org={org} />
      </section>

      {org.usage && org.usage.unmatched.length > 0 && (
        <section className="mb-5 rounded-3xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-amber-900"><EyeOff className="size-4" /> Shadow IT detected</h2>
          <p className="mt-1 text-sm text-amber-800">People are signing into these apps, but they aren&apos;t in your inventory. Someone is probably expensing them.</p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {org.usage.unmatched.map((u) => (
              <li key={u.app} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-amber-200">
                <span><b>{u.app}</b> <span className="text-slate-500">· {u.users} user{u.users > 1 ? "s" : ""}</span></span>
                <Button size="sm" variant="ghost" disabled={!isAdmin(org)} onClick={() => (adoptShadowTool(u.app, u.users), toast(`${u.app} added to inventory for review`))}>Track</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!(hasDataAccess(org) || org.usage) ? (
        <Empty icon={ShieldCheck} title="Grant access to unlock your playbook" text="Connect at least one usage source above. SubRadar never reads message or document content." />
      ) : (
        <>
          <div className="light-island mb-4 rounded-2xl bg-ink px-5 py-4 text-white">
            <p className="text-sm text-slate-400">Potential annual impact across {plays.length} tools</p>
            <p className="num text-3xl font-semibold text-emerald-300">{usd(potential)}</p>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {plays.map(({ sub, plays }) => (
              <article key={sub.id} className="rounded-3xl border border-line bg-white p-5">
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold">{sub.vendor}</h3>
                    <p className="text-xs text-slate-500">{sub.category} · {sub.ownerName || "no owner"} · {sub.seatsPaid ? `${sub.seatsActive}/${sub.seatsPaid} seats` : "usage-based"}</p>
                  </div>
                  <StatusPill status={sub.status} />
                </header>
                <ul className="mt-4 space-y-3">
                  {plays.map((p) => (
                    <li key={p.title} className="rounded-2xl bg-slate-50 p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <p className="flex items-center gap-2 text-sm font-medium"><Lightbulb className="size-3.5 text-amber-500" />{p.title}</p>
                        {p.impact > 0 && <span className="num shrink-0 text-sm font-semibold text-save">+{usd(p.impact)}/yr</span>}
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{p.detail}</p>
                      {p.checkpoints && (
                        <ol className="mt-3 space-y-1.5 border-l-2 border-emerald-200 pl-3">
                          {p.checkpoints.map((c) => (
                            <li key={c.day} className={cn("text-xs", c.day < todayIso() && "opacity-45 line-through")}><span className="num font-semibold text-ink">{fmtDate(c.day)}</span> <span className="text-slate-600">— {c.action}</span></li>
                          ))}
                        </ol>
                      )}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </>
      )}
    </Gate>
  );
}

/* ---------------- Reports ---------------- */
export function ReportsTab({ org }: { org: Org }) {
  const depts = departmentBreakdown(org.subs);
  function exportCsv() {
    downloadCsv(`subradar-${org.name.toLowerCase().replace(/\W+/g, "-")}-spend.csv`, [
      ["Active spend"],
      ["Vendor", "Category", "Owner", "Owner email", "Department", "Billing", "Monthly", "Annualized", "Seats paid", "Seats active", "Next renewal", "Status"],
      ...org.subs.map((s) => [s.vendor, s.category, s.ownerName, s.ownerEmail, s.department, s.cycle, s.monthlyCost, annual(s), s.seatsPaid, s.seatsActive, s.nextRenewal, s.status]),
      [],
      ["Department breakdown"],
      ["Department", "Tools", "Annualized", "Waste"],
      ...depts.map((d) => [d.department, d.tools, d.annual, d.waste]),
      [],
      ["Realized savings"],
      ["Date", "Vendor", "Type", "Annualized"],
      ...org.savings.map((e) => [e.at, e.vendor, e.kind, e.annual]),
    ]);
    toast("CSV downloaded");
  }
  return (
    <Gate org={org} need="starter" feature="CSV & board-ready PDF export">
      <PageHead title="Reports" sub="One-click exports for your CFO or board deck." />
      <div className="grid gap-4 md:grid-cols-2">
        <button onClick={exportCsv} className="group rounded-3xl border border-line bg-white p-6 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
          <span className="grid size-11 place-items-center rounded-2xl bg-save-soft text-save"><Download className="size-5" /></span>
          <p className="mt-4 font-display text-xl font-semibold">Export CSV</p>
          <p className="mt-1 text-sm text-slate-500">Active spend, department breakdown and realized savings in one file.</p>
        </button>
        <a href="/report" target="_blank" className="group rounded-3xl border border-line bg-white p-6 text-left transition hover:-translate-y-0.5 hover:shadow-lg">
          <span className="grid size-11 place-items-center rounded-2xl bg-slate-100 text-ink"><FileText className="size-5" /></span>
          <p className="mt-4 font-display text-xl font-semibold">Board-ready PDF</p>
          <p className="mt-1 text-sm text-slate-500">A one-page summary that opens print-ready. Choose “Save as PDF”.</p>
        </a>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {[["Annualized burn", usd(burn(org.subs))], ["Waste identified", usd(totalWaste(org.subs))], ["Savings realized", usd(savingsRealized(org))]].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-line bg-white p-4"><p className="text-xs text-slate-500">{l}</p><p className="num mt-1 text-xl font-semibold">{v}</p></div>
        ))}
      </div>
    </Gate>
  );
}

/* ---------------- Settings & billing ---------------- */
export function SettingsTab({ org }: { org: Org }) {
  const [name, setName] = useState(org.name);
  const [hc, setHc] = useState(String(org.headcount));
  const [busy, setBusy] = useState<string | null>(null);
  const roles: Role[] = ["Admin", "Department Owner", "Viewer"];
  return (
    <div>
      <PageHead title="Settings & billing" />
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-3xl border border-line bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Plan</h2>
          <p className="mt-1 text-sm text-slate-500">
            Current: <b className="text-ink">{org.plan === "free" ? "CSV Audit (free)" : org.plan === "starter" ? "Starter · $49/mo" : "Growth · $99/mo"}</b>
            {org.plan !== "free" && org.trialEndsAt && daysUntil(org.trialEndsAt) >= 0 && ` · trial ends ${fmtDate(org.trialEndsAt)}`}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {(["starter", "growth"] as const).map((p) => (
              <div key={p} className={cn("rounded-2xl border p-4", org.plan === p ? "border-save bg-emerald-50" : "border-line")}>
                <p className="font-medium">{p === "starter" ? "Starter" : "Growth"}</p>
                <p className="num text-2xl font-semibold">{p === "starter" ? "$49" : "$99"}<span className="text-sm font-normal text-slate-500">/mo</span></p>
                <Button size="sm" className="mt-3 w-full" variant={org.plan === p ? "ghost" : "primary"} disabled={org.plan === p || !isAdmin(org)} loading={busy === p} onClick={async () => (setBusy(p), await startCheckout(p, org.dbBacked ? org.id : undefined), setBusy(null))}>
                  {org.plan === p ? "Current plan" : "Start 14-day trial"}
                </Button>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" disabled={!isAdmin(org)} onClick={async () => {
              const r = await fetch("/api/stripe/portal", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orgId: org.id }) });
              const j = await r.json().catch(() => ({}));
              if (j.url) window.location.href = j.url;
              else toast(j.demo ? "Billing portal opens once Stripe keys are set." : j.error ?? "Couldn't open the portal.", "err");
            }}>Manage billing</Button>
            {org.plan !== "free" && <Button size="sm" variant="quiet" disabled={!isAdmin(org)} onClick={() => (setPlan("free"), toast("Downgraded to the free audit plan"))}>Downgrade to free</Button>}
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-white p-5">
          <h2 className="font-display text-lg font-semibold">Workspace</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_120px]">
            <Field label="Company name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} disabled={!isAdmin(org)} maxLength={80} /></Field>
            <Field label="Headcount"><input className={inputCls} value={hc} onChange={(e) => setHc(e.target.value)} inputMode="numeric" disabled={!isAdmin(org)} /></Field>
          </div>
          <Button size="sm" className="mt-3" disabled={!isAdmin(org)} onClick={() => {
            const n = Number(hc);
            if (name.trim().length < 2 || !Number.isInteger(n) || n < 1) return toast("Enter a name and a whole-number headcount.", "err");
            setOrg((o) => ({ ...o, name: name.trim(), headcount: n }));
            toast("Workspace saved");
          }}>Save</Button>

          <h3 className="mt-6 text-sm font-medium">Receipt forwarding</h3>
          <p className="num mt-1 break-all rounded-xl bg-slate-50 px-3 py-2 text-xs ring-1 ring-line">{org.inboundToken ? `receipts+${org.inboundToken}@${process.env.NEXT_PUBLIC_INBOUND_DOMAIN ?? "in.subradar.app"}` : "Sign in to get your private forwarding address."}</p>
          <p className="mt-1 text-xs text-slate-500">Forward billing emails here; SubRadar adds or updates the tool automatically.</p>

          <h3 className="mt-6 text-sm font-medium">Your role {!org.dbBacked && <span className="font-normal text-slate-500">(preview permissions)</span>}</h3>
          <div className={cn("mt-2 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-sm", org.dbBacked && "pointer-events-none opacity-60")}>
            {roles.map((r) => (
              <button key={r} onClick={() => setRole(r)} className={cn("rounded-lg py-1.5 font-medium transition", org.role === r ? "bg-white shadow-sm" : "text-slate-500 hover:text-ink")}>{r}</button>
            ))}
          </div>
          {org.role === "Department Owner" && (
            <label className="mt-3 block text-sm">
              <span className="mb-1 block text-slate-600">Your department</span>
              <select className={inputCls} value={org.myDepartment ?? ""} onChange={(e) => setMyDepartment(e.target.value)}>
                <option value="">Choose…</option>
                {[...new Set(org.subs.map((s) => s.department))].sort().map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
          )}
          <p className="mt-2 text-xs text-slate-500">Admins manage billing, alerts and data access. Department Owners edit their department&apos;s tools. Viewers are read-only.</p>

          <div className="mt-6 border-t border-line pt-4">
            <Button size="sm" variant="danger" onClick={() => confirm("Delete this workspace from this browser? This can't be undone.") && (resetOrg(), (window.location.href = "/onboarding"))}>
              <RotateCcw className="size-3.5" /> Reset workspace
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

function UsageUpload({ org }: { org: Org }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  function run(text: string, source: string) {
    const { rows, error } = parseUsage(text);
    if (error) return setErr(error);
    setErr("");
    setBusy(true);
    setTimeout(() => {
      const r = syncUsage(rows, source);
      setBusy(false);
      toast(`Analysed ${rows.length} logins · ${r.matched} tools matched · ${r.unmatched} shadow-IT apps`);
    }, 500);
  }
  return (
    <div className="mt-5 rounded-2xl border border-dashed border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-medium"><Upload className="size-4 text-save" /> Upload a usage export</p>
          <p className="text-xs text-slate-500">CSV with user email, app and last-active date (Google Admin → Reports → OAuth apps, Okta → App usage, Slack → Members). Parsed in your browser.</p>
          {org.usage && <p className="mt-1 text-xs text-save">Last analysed {fmtDate(org.usage.syncedAt)} · {org.usage.source} · {org.usage.rows} logins</p>}
        </div>
        <div className="flex gap-2">
          <label className={cn("inline-flex h-8 cursor-pointer items-center gap-2 rounded-xl bg-ink px-3 text-[13px] font-medium text-paper", (!isAdmin(org) || busy) && "pointer-events-none opacity-50")}>
            {busy ? "Analysing…" : "Choose CSV"}
            <input type="file" accept=".csv,text/csv" className="sr-only" disabled={!isAdmin(org)} onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 10 * 1024 * 1024) return setErr("That file is over 10 MB. Export the last 90 days.");
              run(await f.text(), f.name);
              e.target.value = "";
            }} />
          </label>
          <Button size="sm" variant="ghost" disabled={!isAdmin(org) || busy} onClick={() => run(sampleUsageCsv(), "Sample Google Workspace export")}>Try sample export</Button>
        </div>
      </div>
      {err && <p className="mt-2 text-sm text-danger" role="alert">{err}</p>}
    </div>
  );
}
