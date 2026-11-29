import { createHmac, timingSafeEqual } from "node:crypto";

/** Verifies a Stripe-Signature header (t=…,v1=…) against the raw body. Rejects events older than `tolerance` seconds. */
export function verifyStripeSignature(rawBody: string, header: string | null, secret: string, tolerance = 300, now = Date.now()) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = Number(parts.t);
  const sigs = header.split(",").filter((kv) => kv.startsWith("v1=")).map((kv) => kv.slice(3));
  if (!t || !sigs.length || Math.abs(now / 1000 - t) > tolerance) return false;
  const want = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest();
  return sigs.some((s) => {
    const got = Buffer.from(s, "hex");
    return got.length === want.length && timingSafeEqual(got, want);
  });
}
