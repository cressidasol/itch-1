"use client";
// Browser data layer: when a user is signed in, the org lives in Supabase (RLS scopes every query to
// their memberships); otherwise it stays in localStorage. lib/store.ts calls these.
import { supabaseBrowser } from "./supabase.ts";
import { rowToOrg, subToRow, type OrgRow, type SubRow } from "./db-map.ts";
import type { Org, Role } from "./types.ts";

export async function loadOrgFromDb(): Promise<Org | null> {
  const sb = supabaseBrowser();
  if (!sb) return null;
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return null;
  const { data: m, error } = await sb.from("memberships").select("org_id, role, department").eq("user_id", auth.user.id).limit(1).maybeSingle();
  if (error || !m) return null;
  const [org, subs, savings] = await Promise.all([
    sb.from("orgs").select("*").eq("id", m.org_id).single(),
    sb.from("subscriptions").select("*").eq("org_id", m.org_id),
    sb.from("savings_events").select("*").eq("org_id", m.org_id).order("created_at", { ascending: false }),
  ]);
  if (org.error || subs.error || savings.error) throw new Error((org.error ?? subs.error ?? savings.error)!.message);
  return rowToOrg(org.data as OrgRow, m.role as Role, m.department, subs.data as SubRow[], savings.data ?? []);
}

/** Creates the org (caller becomes Admin) and returns its id, or null when not signed in. */
export async function createOrgInDb(name: string, headcount: number): Promise<string | null> {
  const sb = supabaseBrowser();
  if (!sb) return null;
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return null;
  const { data, error } = await sb.rpc("create_org", { p_name: name, p_headcount: headcount });
  if (error) throw new Error(error.message);
  return data as string;
}

/** Writes the difference between two org snapshots. */
export async function saveOrgDiff(prev: Org, next: Org) {
  const sb = supabaseBrowser();
  if (!sb) return;
  const before = new Map(prev.subs.map((s) => [s.id, JSON.stringify(s)]));
  const changed = next.subs.filter((s) => before.get(s.id) !== JSON.stringify(s));
  const removed = prev.subs.filter((s) => !next.subs.some((n) => n.id === s.id)).map((s) => s.id);
  const newSavings = next.savings.filter((e) => !prev.savings.includes(e));
  const ops: PromiseLike<{ error: { message: string } | null }>[] = [];
  if (changed.length) ops.push(sb.from("subscriptions").upsert(changed.map((s) => subToRow(s, next.id))));
  if (removed.length) ops.push(sb.from("subscriptions").delete().in("id", removed));
  if (newSavings.length) ops.push(sb.from("savings_events").insert(newSavings.map((e) => ({ org_id: next.id, subscription_id: e.subId || null, vendor: e.vendor, annual: e.annual, kind: e.kind }))));
  const orgFields = (o: Org) => JSON.stringify([o.name, o.headcount, o.alerts, o.dataAccess, o.usage]);
  if (orgFields(prev) !== orgFields(next) && next.role === "Admin") {
    ops.push(sb.from("orgs").update({ name: next.name, headcount: next.headcount, alert_email: next.alerts.email || null, slack_webhook: next.alerts.slackWebhook || null, data_access: next.dataAccess, usage: next.usage ?? null }).eq("id", next.id));
  }
  const results = await Promise.all(ops);
  const err = results.find((r) => r.error)?.error;
  if (err) throw new Error(err.message);
}
