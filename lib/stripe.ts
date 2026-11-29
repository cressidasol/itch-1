// Minimal Stripe REST client: two calls don't justify the SDK.
export const PRICES = { starter: process.env.STRIPE_PRICE_STARTER, growth: process.env.STRIPE_PRICE_GROWTH } as const;

export async function stripe(path: string, params: Record<string, string>) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  const json = await r.json();
  if (!r.ok) throw new Error(json?.error?.message ?? "Stripe error");
  return json as { url: string };
}
