import { NextResponse } from "next/server";
import { PRICES, stripe } from "@/lib/stripe";
import { userClient } from "@/lib/supabase-server";

export async function POST(req: Request) {
  const { plan, orgId } = ((await req.json().catch(() => ({}))) ?? {}) as { plan?: string; orgId?: string };
  if (plan !== "starter" && plan !== "growth") return NextResponse.json({ error: "Unknown plan." }, { status: 400 });
  const price = PRICES[plan];
  if (!process.env.STRIPE_SECRET_KEY || !price) return NextResponse.json({ demo: true });

  // Tie the subscription to an org the caller administers (RLS hides orgs they don't belong to).
  const sb = await userClient();
  const { data: auth } = sb ? await sb.auth.getUser() : { data: { user: null } };
  if (!sb || !auth.user || !orgId) return NextResponse.json({ error: "Sign in to start a trial." }, { status: 401 });
  const { data: m } = await sb.from("memberships").select("role").eq("org_id", orgId).eq("user_id", auth.user.id).maybeSingle();
  if (m?.role !== "Admin") return NextResponse.json({ error: "Only an Admin can change the plan." }, { status: 403 });
  const { data: org } = await sb.from("orgs").select("stripe_customer_id").eq("id", orgId).single();

  const origin = new URL(req.url).origin;
  try {
    const s = await stripe("checkout/sessions", {
      mode: "subscription",
      "line_items[0][price]": price,
      "line_items[0][quantity]": "1",
      "subscription_data[trial_period_days]": "14",
      "subscription_data[metadata][org_id]": orgId,
      "metadata[org_id]": orgId,
      "metadata[plan]": plan,
      client_reference_id: orgId,
      success_url: `${origin}/dashboard?checkout=success&plan=${plan}`,
      cancel_url: `${origin}/dashboard?tab=billing`,
      allow_promotion_codes: "true",
      ...(org?.stripe_customer_id ? { customer: org.stripe_customer_id } : { customer_email: auth.user.email ?? "" }),
    });
    return NextResponse.json({ url: s!.url });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
