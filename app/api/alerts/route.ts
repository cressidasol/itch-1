import { NextResponse } from "next/server";

interface Body {
  slackWebhook?: string;
  email?: string;
  messages?: string[];
}

/** Delivers alert messages to a Slack incoming webhook and/or email (Resend). */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Body | null;
  const messages = (b?.messages ?? []).filter((m) => typeof m === "string").slice(0, 50).map((m) => m.slice(0, 500));
  if (!messages.length) return NextResponse.json({ error: "Nothing to send." }, { status: 400 });

  const sent: string[] = [];
  const errors: string[] = [];

  if (b?.slackWebhook) {
    // Only Slack's webhook host: keeps this endpoint from being used to hit arbitrary URLs.
    if (!/^https:\/\/hooks\.slack\.com\/services\/[\w/]+$/.test(b.slackWebhook)) errors.push("Slack webhook must start with https://hooks.slack.com/services/");
    else {
      const r = await fetch(b.slackWebhook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: messages.join("\n") }) }).catch(() => null);
      if (r?.ok) sent.push("slack");
      else errors.push(`Slack rejected the message (${r?.status ?? "network error"}).`);
    }
  }

  if (b?.email) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)) errors.push("Alert email is not valid.");
    else if (!process.env.RESEND_API_KEY) errors.push("Email delivery not configured (set RESEND_API_KEY).");
    else {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({ from: process.env.ALERTS_FROM ?? "SubRadar <alerts@subradar.app>", to: [b.email], subject: `SubRadar: ${messages.length} renewal alert${messages.length > 1 ? "s" : ""}`, text: messages.join("\n\n") }),
      }).catch(() => null);
      if (r?.ok) sent.push("email");
      else errors.push(`Email provider rejected the message (${r?.status ?? "network error"}).`);
    }
  }

  return NextResponse.json({ sent, errors }, { status: sent.length ? 200 : 422 });
}
