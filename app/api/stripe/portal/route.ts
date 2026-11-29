import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const { customerId } = ((await req.json().catch(() => ({}))) ?? {}) as { customerId?: string };
  if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ demo: true });
  if (!customerId || !/^cus_\w+$/.test(customerId)) return NextResponse.json({ error: "No Stripe customer on this org yet." }, { status: 400 });
  try {
    const s = await stripe("billing_portal/sessions", { customer: customerId, return_url: `${new URL(req.url).origin}/dashboard?tab=billing` });
    return NextResponse.json({ url: s!.url });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
