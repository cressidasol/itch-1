"use client";
import { useSyncExternalStore } from "react";
import type { Detected } from "./parser.ts";
import { annual, shiftDays, todayIso } from "./analysis.ts";
import { sampleOrg } from "./sample.ts";
import { applyUsage, type UsageRow } from "./usage.ts";
import { createOrgInDb, loadOrgFromDb, saveOrgDiff } from "./db.ts";
import type { Org, Plan, Role, SavingsEvent, Subscription } from "./types.ts";

// Org state is cached in localStorage. When the user is signed in (Supabase configured), the org is
// loaded from and every change is written back to the database, so the whole team shares one view.
const KEY = "subradar:org:v1";
const listeners = new Set<() => void>();
let cache: Org | null | undefined;

function read(): Org | null {
  if (cache === undefined) {
    try {
      cache = JSON.parse(localStorage.getItem(KEY) ?? "null");
    } catch {
      cache = null;
    }
  }
  return cache ?? null;
}

const notifyError = (msg: string) => window.dispatchEvent(new CustomEvent("sr-toast", { detail: { msg, tone: "err" } }));

export function setOrg(next: Org | null | ((o: Org) => Org)) {
  const cur = read();
  cache = typeof next === "function" ? (cur ? next(cur) : cur) : next;
  if (cur && cache && cache.dbBacked && cur.id === cache.id && cur !== cache) {
    saveOrgDiff(cur, cache).catch((e: Error) => notifyError(`Couldn't save to the database: ${e.message}`));
  }
  try {
    if (cache) localStorage.setItem(KEY, JSON.stringify(cache));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage blocked (private mode): state still lives for this tab */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = undefined;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

/** undefined while hydrating (render a skeleton), null when no org yet. */
export function useOrg(): Org | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}

export const loadSample = () => setOrg(sampleOrg());

/** Signed-in users: replace the local copy with the org from the database (no write-back). */
export async function hydrateFromDb() {
  try {
    const org = await loadOrgFromDb();
    if (!org) return false;
    cache = null; // don't diff the local copy against the database version
    setOrg(org);
    return true;
  } catch (e) {
    notifyError(`Couldn't load your workspace: ${(e as Error).message}`);
    return false;
  }
}

export async function createOrgFromAudit(name: string, headcount: number, detected: Detected[]) {
  const dupCats = new Set(
    Object.entries(detected.reduce<Record<string, number>>((m, d) => ((m[d.category] = (m[d.category] ?? 0) + 1), m), {}))
      .filter(([, n]) => n > 1)
      .map(([c]) => c),
  );
  const subs: Subscription[] = detected.map((d) => ({
    id: crypto.randomUUID(),
    vendor: d.vendor,
    category: d.category,
    domain: d.domain,
    ownerName: "",
    ownerEmail: "",
    department: "Unassigned",
    cycle: d.cycle,
    monthlyCost: d.monthlyCost,
    seatsPaid: 0,
    seatsActive: 0,
    nextRenewal: d.nextRenewal,
    status: dupCats.has(d.category) ? "Review Needed" : "Active",
    members: [],
  }));
  let dbId: string | null = null;
  try {
    dbId = await createOrgInDb(name, headcount);
  } catch (e) {
    notifyError(`Saved in this browser only: ${(e as Error).message}`);
  }
  const org: Org = {
    id: dbId ?? `org_${Date.now().toString(36)}`,
    name,
    headcount,
    plan: "free",
    role: "Admin",
    subs,
    savings: [],
    alerts: { email: "", slackWebhook: "" },
    dataAccess: { googleWorkspace: false, slack: false, sso: false },
    isSample: false,
    dbBacked: !!dbId,
  };
  if (dbId) {
    cache = { ...org, subs: [] };
    setOrg(org); // diff against the empty org inserts every detected tool
    await hydrateFromDb(); // pick up server defaults such as the receipt forwarding token
  } else setOrg(org);
}

export const updateSub = (id: string, patch: Partial<Subscription>) =>
  setOrg((o) => ({ ...o, subs: o.subs.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));

export const addSub = (sub: Subscription) => setOrg((o) => ({ ...o, subs: [sub, ...o.subs] }));

const logSaving = (o: Org, e: Omit<SavingsEvent, "at">): Org => ({ ...o, savings: [{ ...e, at: todayIso() }, ...o.savings] });

/** Cancelling books the full annualized cost as realized savings. */
export function cancelSub(id: string) {
  setOrg((o) => {
    const s = o.subs.find((x) => x.id === id);
    if (!s || s.status === "Cancelled") return o;
    const next = { ...o, subs: o.subs.map((x) => (x.id === id ? { ...x, status: "Cancelled" as const } : x)) };
    return logSaving(next, { subId: id, vendor: s.vendor, annual: annual(s), kind: "cancelled" });
  });
}

/** Removing seats books the per-seat annual cost of the removed seats. */
export function reclaimSeats(id: string, seats: number, member?: string) {
  setOrg((o) => {
    const s = o.subs.find((x) => x.id === id);
    if (!s || seats <= 0) return o;
    const perSeatMonthly = s.seatsPaid ? s.monthlyCost / s.seatsPaid : 0;
    const removed = Math.min(seats, s.seatsPaid || seats);
    const updated: Subscription = {
      ...s,
      seatsPaid: Math.max(0, s.seatsPaid - removed),
      seatsActive: Math.min(s.seatsActive, Math.max(0, s.seatsPaid - removed)),
      monthlyCost: Math.round((s.monthlyCost - perSeatMonthly * removed) * 100) / 100,
      members: member ? s.members.filter((m) => m.toLowerCase() !== member.toLowerCase()) : s.members,
    };
    const next = { ...o, subs: o.subs.map((x) => (x.id === id ? updated : x)) };
    const saved = Math.round(perSeatMonthly * removed * 12);
    return saved > 0 ? logSaving(next, { subId: id, vendor: s.vendor, annual: saved, kind: "seats-reclaimed" }) : next;
  });
}

export function applyCheckin(subId: string, token: string, decision: "keep" | "cut") {
  setOrg((o) => ({
    ...o,
    subs: o.subs.map((s) =>
      s.id === subId && s.checkin?.token === token
        ? { ...s, status: decision === "keep" ? "Active" : "Cancel Pending", checkin: { ...s.checkin, decision, decidedAt: todayIso() } }
        : s,
    ),
  }));
}

export const setPlan = (plan: Plan) =>
  setOrg((o) => ({ ...o, plan, trialEndsAt: plan === "free" ? undefined : o.trialEndsAt ?? shiftDays(todayIso(), 14) }));
export const setRole = (role: Role) => setOrg((o) => ({ ...o, role }));
export const resetOrg = () => setOrg(null);

export function syncUsage(rows: UsageRow[], source: string) {
  let summary = { matched: 0, unmatched: 0 };
  setOrg((o) => {
    const r = applyUsage(o.subs, rows);
    summary = { matched: r.matched, unmatched: r.unmatched.length };
    return { ...o, subs: r.subs, usage: { syncedAt: todayIso(), source, rows: rows.length, unmatched: r.unmatched } };
  });
  return summary;
}

/** Turns a shadow-IT app from the usage export into a tracked tool for review. */
export function adoptShadowTool(app: string, users: number) {
  setOrg((o) => ({
    ...o,
    usage: o.usage && { ...o.usage, unmatched: o.usage.unmatched.filter((u) => u.app !== app) },
    subs: [
      { id: crypto.randomUUID(), vendor: app, category: "Shadow IT", ownerName: "", ownerEmail: "", department: "Unassigned", cycle: "Monthly", monthlyCost: 0, seatsPaid: users, seatsActive: users, nextRenewal: todayIso(), status: "Review Needed", members: [] },
      ...o.subs,
    ],
  }));
}
export const setMyDepartment = (d: string) => setOrg((o) => ({ ...o, myDepartment: d }));
