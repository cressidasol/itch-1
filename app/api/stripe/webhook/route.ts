import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase-server";
import { verifyStripeSignature } from "@/lib/stripe-signature";
import { PRICES } from "@/lib/stripe";

type StripeEvent = { type: string; data: { object: Record<string, any> } }; // eslint-disable-line @typescript-eslint/no-explicit-any

const planForPrice = (price?: string) => (price && price === PRICES.growth ? "growth" : price && price === PRICES.starter ? "starter" : null);
const day = (unix?: number | null) => (unix ? new Date(unix * 1000).toISOString().slice(0, 10) : null);

/** Source of truth for plan state: checkout completion and subscription changes update the org. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const raw = await req.text();
  if (!secret || !verifyStripeSignature(raw, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }
  const db = adminClient();
  if (!db) return NextResponse.json({ error: "Supabase service role not configured." }, { status: 500 });
  const event = JSON.parse(raw) as StripeEvent;
  const o = event.data.object;

  if (event.type === "checkout.session.completed" && o.metadata?.org_id) {
    const plan = o.metadata.plan === "growth" ? "growth" : "starter";
    await db.from("orgs").update({ plan, stripe_customer_id: o.customer, stripe_subscription_id: o.subscription }).eq("id", o.metadata.org_id);
  }
  if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const active = ["trialing", "active", "past_due"].includes(o.status) && event.type !== "customer.subscription.deleted";
    const plan = active ? planForPrice(o.items?.data?.[0]?.price?.id) ?? "starter" : "free";
    await db.from("orgs").update({ plan, trial_ends_at: day(o.trial_end), stripe_subscription_id: o.id }).eq("stripe_customer_id", o.customer);
  }
  return NextResponse.json({ received: true });
}
