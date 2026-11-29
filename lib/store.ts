"use client";
import { useSyncExternalStore } from "react";
import type { Detected } from "./parser.ts";
import { annual, shiftDays, todayIso } from "./analysis.ts";
import { sampleOrg } from "./sample.ts";
import type { Org, Plan, Role, SavingsEvent, Subscription } from "./types.ts";

// shortcut: org state lives in this browser's localStorage, so it is per-device; persist to the
// Supabase tables in supabase/schema.sql once auth is configured and teams need a shared view.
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

export function setOrg(next: Org | null | ((o: Org) => Org)) {
  const cur = read();
  cache = typeof next === "function" ? (cur ? next(cur) : cur) : next;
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

export function createOrgFromAudit(name: string, headcount: number, detected: Detected[]) {
  const dupCats = new Set(
    Object.entries(detected.reduce<Record<string, number>>((m, d) => ((m[d.category] = (m[d.category] ?? 0) + 1), m), {}))
      .filter(([, n]) => n > 1)
      .map(([c]) => c),
  );
  const subs: Subscription[] = detected.map((d, i) => ({
    id: `u${Date.now().toString(36)}${i}`,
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
  setOrg({
    id: `org_${Date.now().toString(36)}`,
    name,
    headcount,
    plan: "free",
    role: "Admin",
    subs,
    savings: [],
    alerts: { email: "", slackWebhook: "" },
    dataAccess: { googleWorkspace: false, slack: false, sso: false },
    isSample: false,
  });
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
