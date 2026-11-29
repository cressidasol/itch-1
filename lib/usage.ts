import { parseCSV, parseDate, matchVendor } from "./parser.ts";
import { daysUntil, todayIso } from "./analysis.ts";
import type { Subscription } from "./types.ts";

export interface UsageRow { email: string; app: string; lastActive: string }

export const INACTIVE_DAYS = 30;

/**
 * Reads a per-user app activity export (Google Workspace OAuth token audit, Okta app
 * assignments, Slack member export…). Needs columns for user email, app name and last activity.
 */
export function parseUsage(text: string): { rows: UsageRow[]; error?: string } {
  const rows = parseCSV(text);
  if (rows.length < 2) return { rows: [], error: "The export needs a header row and at least one user." };
  const h = rows[0].map((x) => x.trim().toLowerCase());
  const col = (re: RegExp) => h.findIndex((x) => re.test(x));
  const email = col(/e-?mail|user|login|principal/);
  const app = col(/app|application|service|tool|product|client/);
  const last = col(/last|active|seen|date|time/);
  if (email < 0 || app < 0 || last < 0) return { rows: [], error: "Couldn't find user email, app and last-active columns." };
  const out: UsageRow[] = [];
  for (const r of rows.slice(1)) {
    const e = (r[email] ?? "").trim().toLowerCase();
    const a = (r[app] ?? "").trim();
    const d = parseDate(r[last] ?? "");
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && a && d) out.push({ email: e, app: a, lastActive: d });
  }
  return out.length ? { rows: out } : { rows: [], error: "No usable rows: check the email and date columns." };
}

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Maps usage rows onto the inventory: real active seats, inactive people, and shadow IT. */
export function applyUsage(subs: Subscription[], rows: UsageRow[], today = todayIso()) {
  const byTool = new Map<string, Map<string, string>>(); // tool -> email -> latest activity
  const unmatched = new Map<string, Set<string>>();
  for (const r of rows) {
    const vendor = matchVendor(r.app)?.name ?? r.app;
    const sub = subs.find((s) => key(s.vendor) === key(vendor) || key(s.vendor) === key(r.app));
    if (!sub) {
      unmatched.set(vendor, (unmatched.get(vendor) ?? new Set()).add(r.email));
      continue;
    }
    const m = byTool.get(sub.id) ?? new Map<string, string>();
    if ((m.get(r.email) ?? "") < r.lastActive) m.set(r.email, r.lastActive);
    byTool.set(sub.id, m);
  }
  const updated = subs.map((s) => {
    const m = byTool.get(s.id);
    if (!m) return s;
    const people = [...m.entries()];
    const inactive = people.filter(([, d]) => -daysUntil(d, today) > INACTIVE_DAYS).map(([email, lastActive]) => ({ email, lastActive })).sort((a, b) => a.lastActive.localeCompare(b.lastActive));
    const active = people.length - inactive.length;
    return {
      ...s,
      members: [...new Set([...s.members, ...m.keys()])],
      seatsPaid: Math.max(s.seatsPaid, people.length),
      seatsActive: active,
      inactiveMembers: inactive,
      status: s.status === "Active" && s.seatsPaid > 0 && active / Math.max(s.seatsPaid, people.length) < 0.5 ? ("Review Needed" as const) : s.status,
    };
  });
  return {
    subs: updated,
    matched: byTool.size,
    unmatched: [...unmatched.entries()].map(([app, u]) => ({ app, users: u.size })).sort((a, b) => b.users - a.users),
  };
}
