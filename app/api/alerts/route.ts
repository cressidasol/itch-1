import { NextResponse } from "next/server";
import { sendEmail, sendSlack } from "@/lib/notify";

/** Manual send from the Alerts tab: delivers messages to a Slack webhook and/or email. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { slackWebhook?: string; email?: string; messages?: string[] } | null;
  const messages = (b?.messages ?? []).filter((m) => typeof m === "string").slice(0, 50).map((m) => m.slice(0, 500));
  if (!messages.length) return NextResponse.json({ error: "Nothing to send." }, { status: 400 });
  const sent: string[] = [];
  const errors: string[] = [];
  if (b?.slackWebhook) {
    const e = await sendSlack(b.slackWebhook, messages.join("\n"));
    if (e) errors.push(e); else sent.push("slack");
  }
  if (b?.email) {
    const e = await sendEmail(b.email, `SubRadar: ${messages.length} alert${messages.length > 1 ? "s" : ""}`, messages.join("\n\n"));
    if (e) errors.push(e); else sent.push("email");
  }
  return NextResponse.json({ sent, errors }, { status: sent.length ? 200 : 422 });
}
