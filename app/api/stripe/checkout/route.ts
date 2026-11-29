import { NextResponse } from "next/server";
import { PRICES, stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const { plan, email } = ((await req.json().catch(() => ({}))) ?? {}) as { plan?: string; email?: string };
  if (plan !== "starter" && plan !== "growth") return NextResponse.json({ error: "Unknown plan." }, { status: 400 });
  const price = PRICES[plan];
  if (!process.env.STRIPE_SECRET_KEY || !price) return NextResponse.json({ demo: true });
  const origin = new URL(req.url).origin;
  try {
    const s = await stripe("checkout/sessions", {
      mode: "subscription",
      "line_items[0][price]": price,
      "line_items[0][quantity]": "1",
      "subscription_data[trial_period_days]": "14",
      success_url: `${origin}/dashboard?checkout=success&plan=${plan}`,
      cancel_url: `${origin}/dashboard?tab=billing`,
      allow_promotion_codes: "true",
      ...(email ? { customer_email: email } : {}),
    });
    return NextResponse.json({ url: s!.url });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
