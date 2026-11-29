import { createHmac, timingSafeEqual } from "node:crypto";

export interface CheckinPayload {
  subId: string;
  /** Present in database mode: lets the answer be written server-side. */
  orgId?: string;
  orgName: string;
  vendor: string;
  ownerName: string;
  ownerEmail: string;
  renewal: string;
  annual: number;
  seatsPaid: number;
  seatsActive: number;
  exp: number; // epoch ms
}

function secret() {
  const s = process.env.CHECKIN_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new Error("CHECKIN_SECRET must be set in production");
  return "dev-only-checkin-secret";
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const mac = (body: string) => createHmac("sha256", secret()).update(body).digest();

export const signCheckin = (p: CheckinPayload) => {
  const body = b64(JSON.stringify(p));
  return `${body}.${b64(mac(body))}`;
};

export function verifyCheckin(token: string): CheckinPayload | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const given = Buffer.from(sig, "base64url");
  const want = mac(body);
  if (given.length !== want.length || !timingSafeEqual(given, want)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as CheckinPayload;
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}
