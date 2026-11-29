import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { adminClient } from "@/lib/supabase-server";
import { addCycle, parseReceipt } from "@/lib/parser";
import { VENDORS } from "@/lib/vendors";
import { todayIso } from "@/lib/analysis";

/**
 * Inbound-email webhook (Postmark / SendGrid / Mailgun JSON). Point receipts+<token>@<your inbound domain>
 * at /api/inbound/receipt?key=INBOUND_SECRET. Adds or updates the tool in the matching org.
 */
export async function POST(req: Request) {
  const key = new URL(req.url).searchParams.get("key") ?? "";
  const secret = process.env.INBOUND_SECRET ?? "";
  if (!secret || key.length !== secret.length || !timingSafeEqual(Buffer.from(key), Buffer.from(secret))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return NextResponse.json({ error: "Supabase service role not configured." }, { status: 500 });

  const b = (await req.json().catch(() => ({}))) as Record<string, string | undefined>;
  const to = (b.To ?? b.to ?? b.recipient ?? "").toLowerCase();
  const token = to.match(/receipts\+([a-f0-9]{16,64})@/)?.[1];
  if (!token) return NextResponse.json({ error: "Unknown recipient." }, { status: 404 });
  const { data: org } = await db.from("orgs").select("id").eq("inbound_token", token).maybeSingle();
  if (!org) return NextResponse.json({ error: "Unknown recipient." }, { status: 404 });

  const text = `${b.Subject ?? b.subject ?? ""}\n${b.TextBody ?? b.text ?? b["body-plain"] ?? ""}`.slice(0, 20000);
  const r = parseReceipt(text);
  if (!r) return NextResponse.json({ ok: true, ignored: "No known vendor or amount found." });

  const name = r.descriptor.replace(/ ANNUAL$/, "");
  const def = VENDORS.find((v) => v.name.toUpperCase() === name)!;
  const cycle = /ANNUAL$/.test(r.descriptor) ? "Annual" : "Monthly";
  let next = addCycle(r.date, cycle);
  while (next < todayIso()) next = addCycle(next, cycle);
  const fields = { monthly_cost: cycle === "Annual" ? Math.round((r.amount / 12) * 100) / 100 : r.amount, cycle, next_renewal: next };

  const { data: existing } = await db.from("subscriptions").select("id").eq("org_id", org.id).ilike("vendor", def.name).maybeSingle();
  const res = existing
    ? await db.from("subscriptions").update(fields).eq("id", existing.id)
    : await db.from("subscriptions").insert({ org_id: org.id, vendor: def.name, category: def.category, domain: def.domain, status: "Review Needed", ...fields });
  if (res.error) return NextResponse.json({ error: res.error.message }, { status: 500 });
  return NextResponse.json({ ok: true, vendor: def.name, action: existing ? "updated" : "created" });
}
