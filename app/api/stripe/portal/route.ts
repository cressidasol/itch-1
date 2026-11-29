import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { userClient } from "@/lib/supabase-server";

export async function POST(req: Request) {
  const { orgId } = ((await req.json().catch(() => ({}))) ?? {}) as { orgId?: string };
  if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ demo: true });
  const sb = await userClient();
  // RLS: the select only returns the org if the signed-in user is a member.
  const { data: org } = sb && orgId ? await sb.from("orgs").select("stripe_customer_id").eq("id", orgId).maybeSingle() : { data: null };
  if (!org?.stripe_customer_id) return NextResponse.json({ error: "No Stripe customer on this workspace yet. Start a trial first." }, { status: 400 });
  try {
    const s = await stripe("billing_portal/sessions", { customer: org.stripe_customer_id, return_url: `${new URL(req.url).origin}/dashboard?tab=billing` });
    return NextResponse.json({ url: s!.url });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
