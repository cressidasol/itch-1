import { OVERLAP_CATEGORIES } from "./vendors.ts";
import type { Org, Subscription } from "./types.ts";
import { fmtDate } from "./format.ts";

const DAY = 86_400_000;
export const todayIso = () => new Date().toISOString().slice(0, 10);
export const daysUntil = (iso: string, from = todayIso()) => Math.round((Date.parse(iso) - Date.parse(from)) / DAY);
export const shiftDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);

export const annual = (s: Pick<Subscription, "monthlyCost">) => Math.round(s.monthlyCost * 12);
export const live = (subs: Subscription[]) => subs.filter((s) => s.status !== "Cancelled");
export const burn = (subs: Subscription[]) => live(subs).reduce((t, s) => t + annual(s), 0);

export function idleSeatCost(s: Subscription) {
  if (s.seatsPaid <= 0 || s.seatsActive >= s.seatsPaid) return 0;
  return Math.round(((s.seatsPaid - s.seatsActive) / s.seatsPaid) * annual(s));
}

export function duplicateGroups(subs: Subscription[]) {
  const by = new Map<string, Subscription[]>();
  for (const s of live(subs)) if (OVERLAP_CATEGORIES.has(s.category)) by.set(s.category, [...(by.get(s.category) ?? []), s]);
  return [...by.entries()]
    .filter(([, v]) => v.length > 1)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([category, tools]) => {
      const sorted = [...tools].sort((a, b) => b.seatsActive - a.seatsActive || b.monthlyCost - a.monthlyCost);
      return { category, keep: sorted[0], redundant: sorted.slice(1) };
    });
}

export interface WasteLine {
  sub: Subscription;
  reason: "idle-seats" | "redundant" | "zero-usage";
  annual: number;
}

/** Waste = idle seats everywhere + full cost of redundant tools (the most-used tool in a category is kept). */
export function wasteLines(subs: Subscription[]): WasteLine[] {
  const redundant = new Set(duplicateGroups(subs).flatMap((g) => g.redundant.map((s) => s.id)));
  const out: WasteLine[] = [];
  for (const s of live(subs)) {
    if (redundant.has(s.id)) out.push({ sub: s, reason: "redundant", annual: annual(s) });
    else if (s.seatsPaid > 0 && s.seatsActive === 0) out.push({ sub: s, reason: "zero-usage", annual: annual(s) });
    else if (idleSeatCost(s) > 0) out.push({ sub: s, reason: "idle-seats", annual: idleSeatCost(s) });
  }
  return out.sort((a, b) => b.annual - a.annual);
}

export const totalWaste = (subs: Subscription[]) => wasteLines(subs).reduce((t, l) => t + l.annual, 0);

export const renewalsWithin = (subs: Subscription[], n: number, from = todayIso()) =>
  live(subs)
    .filter((s) => {
      const d = daysUntil(s.trialEndsAt ?? s.nextRenewal, from);
      return d >= 0 && d <= n;
    })
    .sort((a, b) => (a.trialEndsAt ?? a.nextRenewal).localeCompare(b.trialEndsAt ?? b.nextRenewal));

export interface Alert {
  id: string;
  sub: Subscription;
  kind: "renewal" | "trial";
  checkpoint: number; // days before the event
  eventDate: string;
  sendOn: string;
  dueIn: number; // days from today until sendOn (negative = already sent)
}

export const RENEWAL_CHECKPOINTS = [60, 30, 7];
export const TRIAL_CHECKPOINT = 3;

/** Staggered schedule: 60/30/7 days before annual renewals, 3 days before trial conversions. */
export function alertSchedule(subs: Subscription[], from = todayIso()): Alert[] {
  const out: Alert[] = [];
  for (const s of live(subs)) {
    if (s.trialEndsAt) {
      const sendOn = shiftDays(s.trialEndsAt, -TRIAL_CHECKPOINT);
      out.push({ id: `${s.id}:trial`, sub: s, kind: "trial", checkpoint: TRIAL_CHECKPOINT, eventDate: s.trialEndsAt, sendOn, dueIn: daysUntil(sendOn, from) });
    } else if (s.cycle === "Annual") {
      for (const c of RENEWAL_CHECKPOINTS) {
        const sendOn = shiftDays(s.nextRenewal, -c);
        out.push({ id: `${s.id}:${c}`, sub: s, kind: "renewal", checkpoint: c, eventDate: s.nextRenewal, sendOn, dueIn: daysUntil(sendOn, from) });
      }
    }
  }
  // Keep alerts whose event hasn't passed; drop checkpoints that went by more than a week ago.
  return out.filter((a) => daysUntil(a.eventDate, from) >= 0 && a.dueIn >= -7).sort((a, b) => a.sendOn.localeCompare(b.sendOn));
}

export const savingsRealized = (org: Org) => org.savings.reduce((t, e) => t + e.annual, 0);

export function departmentBreakdown(subs: Subscription[]) {
  const by = new Map<string, { annual: number; tools: number; waste: number }>();
  const waste = new Map(wasteLines(subs).map((l) => [l.sub.id, l.annual]));
  for (const s of live(subs)) {
    const d = by.get(s.department) ?? { annual: 0, tools: 0, waste: 0 };
    d.annual += annual(s);
    d.tools += 1;
    d.waste += waste.get(s.id) ?? 0;
    by.set(s.department, d);
  }
  return [...by.entries()].map(([department, v]) => ({ department, ...v })).sort((a, b) => b.annual - a.annual);
}

export function offboardingList(subs: Subscription[], email: string) {
  const e = email.trim().toLowerCase();
  return live(subs).filter((s) => s.members.some((m) => m.toLowerCase() === e) || s.ownerEmail.toLowerCase() === e);
}

/* ---------- Pro: usage playbook (needs company data access) ---------- */

export interface Play {
  title: string;
  detail: string;
  impact: number; // annual $
  checkpoints?: { day: string; action: string }[];
}

const CATEGORY_TIPS: Record<string, string> = {
  "Video Conferencing": "Route all external calls through one tool; set recordings to auto-expire after 30 days.",
  "Team Chat": "Archive channels idle >60 days and move guests to single-channel seats.",
  Design: "Move view-only stakeholders to free viewer seats; only editors need paid seats.",
  "Docs & Wiki": "Pick one source of truth and set a read-only freeze date for the other.",
  "Project Management": "Consolidate boards onto the tool with the most weekly active users.",
  CRM: "Downgrade non-sales users to read-only or reporting seats.",
  "Cloud Infrastructure": "Tag resources by team, then set budget alerts at 80% of last month.",
  "AI Assistants": "Share a team workspace instead of individual Pro plans.",
};

export function playbook(sub: Subscription, org: Org): Play[] {
  const plays: Play[] = [];
  const perSeat = sub.seatsPaid ? annual(sub) / sub.seatsPaid : 0;
  const util = sub.seatsPaid ? sub.seatsActive / sub.seatsPaid : 1;
  const idle = sub.seatsPaid - sub.seatsActive;

  if (sub.trialEndsAt) {
    const end = sub.trialEndsAt;
    plays.push({
      title: "Trial checkpoints before it converts",
      detail: `Converts on ${fmtDate(end)}. Prove value on these exact dates or cancel.`,
      impact: annual(sub),
      checkpoints: [
        { day: shiftDays(end, -12), action: `Invite the ${Math.max(3, Math.round(org.headcount * 0.1))} people who'd use it daily; set one success metric.` },
        { day: shiftDays(end, -7), action: "Check active users. Under 50% of invited? Pause the rollout." },
        { day: shiftDays(end, -3), action: `Owner decides Keep/Cut. Alert fires today to ${sub.ownerEmail}.` },
        { day: shiftDays(end, -1), action: "Last day to cancel without being billed." },
      ],
    });
  }
  if (idle > 0 && util < 0.85) {
    plays.push({
      title: `Reclaim ${idle} idle seat${idle > 1 ? "s" : ""}`,
      detail:
        `${sub.seatsActive}/${sub.seatsPaid} seats active (${Math.round(util * 100)}%). Remove seats with no login in 30 days before ${fmtDate(sub.nextRenewal)}.` +
        (sub.inactiveMembers?.length ? ` Inactive: ${sub.inactiveMembers.slice(0, 4).map((m) => m.email).join(", ")}${sub.inactiveMembers.length > 4 ? ` +${sub.inactiveMembers.length - 4} more` : ""}.` : ""),
      impact: Math.round(idle * perSeat),
    });
  }
  if (sub.cycle === "Monthly" && util >= 0.85 && annual(sub) >= 1200) {
    plays.push({
      title: "Switch to annual billing",
      detail: "Usage is steady above 85%. Annual plans typically run ~16% cheaper.",
      impact: Math.round(annual(sub) * 0.16),
    });
  }
  if (sub.cycle === "Annual" && util < 0.6) {
    plays.push({
      title: "Renew on a smaller tier or go monthly",
      detail: "Low utilization on an annual contract. Negotiate seat count down at the 60-day checkpoint.",
      impact: Math.round(annual(sub) * (1 - util) * 0.5),
    });
  }
  const tip = CATEGORY_TIPS[sub.category];
  if (tip) plays.push({ title: `Get more from ${sub.vendor}`, detail: tip, impact: 0 });
  return plays.sort((a, b) => b.impact - a.impact);
}

export const hasDataAccess = (org: Org) => Object.values(org.dataAccess).some(Boolean);

/** Tools with idle seats, with the named inactive people when a usage export is loaded. */
export const inactiveSeatReport = (subs: Subscription[]) =>
  live(subs)
    .filter((s) => idleSeatCost(s) > 0 || s.inactiveMembers?.length)
    .map((s) => ({ sub: s, idle: Math.max(s.seatsPaid - s.seatsActive, s.inactiveMembers?.length ?? 0), annual: idleSeatCost(s) }))
    .sort((a, b) => b.annual - a.annual);

/** Alert text used by the Alerts tab and the daily cron. */
export function alertMessage(a: Alert, orgName: string, from = todayIso()) {
  const d = daysUntil(a.eventDate, from);
  const idle = a.sub.inactiveMembers?.length ? ` Inactive 30d+: ${a.sub.inactiveMembers.slice(0, 5).map((m) => m.email).join(", ")}.` : "";
  return a.kind === "trial"
    ? `⏳ ${a.sub.vendor} free trial converts in ${d} days (${fmtDate(a.eventDate)}). Owner: ${a.sub.ownerEmail || "unassigned"}. Keep or cut? — ${orgName}`
    : `🔔 ${a.sub.vendor} renews in ${d} days (${fmtDate(a.eventDate)}) for ${annual(a.sub).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}/yr · ${a.sub.seatsActive}/${a.sub.seatsPaid} seats active.${idle} Owner: ${a.sub.ownerEmail || "unassigned"} — ${orgName}`;
}
