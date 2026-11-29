import { NextResponse } from "next/server";
import { signCheckin, verifyCheckin, type CheckinPayload } from "@/lib/token";

const DAY = 86_400_000;

/** Admin creates a no-login Keep/Cut link. Valid until 7 days after renewal. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Partial<CheckinPayload> | null;
  const str = (v: unknown, max = 200) => typeof v === "string" && v.length > 0 && v.length <= max;
  if (!b || !str(b.subId, 64) || !str(b.vendor) || !str(b.ownerEmail) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.ownerEmail!) || !str(b.renewal, 10) || isNaN(Date.parse(b.renewal!))) {
    return NextResponse.json({ error: "Assign an owner with a valid email and renewal date first." }, { status: 400 });
  }
  const token = signCheckin({
    subId: b.subId!,
    orgName: String(b.orgName ?? "").slice(0, 120),
    vendor: b.vendor!,
    ownerName: String(b.ownerName ?? "").slice(0, 120),
    ownerEmail: b.ownerEmail!,
    renewal: b.renewal!,
    annual: Number(b.annual) || 0,
    seatsPaid: Number(b.seatsPaid) || 0,
    seatsActive: Number(b.seatsActive) || 0,
    exp: Date.parse(b.renewal!) + 7 * DAY,
  });
  return NextResponse.json({ token, url: `${new URL(req.url).origin}/checkin/${token}` });
}

/** Owner opens the link: verify signature + expiry, return what to show. */
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  const p = verifyCheckin(t);
  return p ? NextResponse.json(p) : NextResponse.json({ error: "This link is invalid or has expired." }, { status: 410 });
}

/** Owner answers Keep or Cut. */
export async function PUT(req: Request) {
  const b = (await req.json().catch(() => null)) as { t?: string; decision?: string } | null;
  const p = b?.t ? verifyCheckin(b.t) : null;
  if (!p) return NextResponse.json({ error: "This link is invalid or has expired." }, { status: 410 });
  if (b!.decision !== "keep" && b!.decision !== "cut") return NextResponse.json({ error: "Choose Keep or Cut." }, { status: 400 });
  // shortcut: decision is applied client-side to the admin's local store; write to supabase `checkins` when the DB is wired.
  return NextResponse.json({ ok: true, subId: p.subId, decision: b!.decision });
}
