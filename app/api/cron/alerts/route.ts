import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase-server";
import { rowToSub, type SubRow } from "@/lib/db-map";
import { alertMessage, alertSchedule } from "@/lib/analysis";
import { sendEmail, sendSlack } from "@/lib/notify";

/**
 * Daily dispatcher (vercel.json cron). Sends every due 60/30/7-day renewal and 3-day trial alert for
 * paying orgs exactly once per channel: alert_log's unique key is claimed before sending.
 */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = adminClient();
  if (!db) return NextResponse.json({ error: "Supabase service role not configured." }, { status: 500 });

  const { data: orgs, error } = await db.from("orgs").select("id, name, alert_email, slack_webhook").neq("plan", "free");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sent = 0;
  const errors: string[] = [];
  for (const org of orgs ?? []) {
    const { data: rows } = await db.from("subscriptions").select("*").eq("org_id", org.id);
    const due = alertSchedule((rows as SubRow[] ?? []).map(rowToSub)).filter((a) => a.dueIn <= 0);
    const channels = [org.slack_webhook && "slack", org.alert_email && "email"].filter(Boolean) as ("slack" | "email")[];
    for (const a of due) {
      for (const channel of channels) {
        const claim = await db.from("alert_log")
          .upsert({ org_id: org.id, subscription_id: a.sub.id, kind: a.kind, checkpoint: a.checkpoint, channel }, { onConflict: "subscription_id,kind,checkpoint,channel", ignoreDuplicates: true })
          .select("id");
        if (claim.error || !claim.data?.length) continue; // already sent (or claimed by a parallel run)
        const text = alertMessage(a, org.name);
        const err = channel === "slack" ? await sendSlack(org.slack_webhook!, text) : await sendEmail(org.alert_email!, `SubRadar: ${a.sub.vendor} ${a.kind === "trial" ? "trial converts" : "renews"} soon`, text);
        if (err) {
          errors.push(`${org.name}/${a.sub.vendor}/${channel}: ${err}`);
          await db.from("alert_log").delete().eq("id", claim.data[0].id); // release so tomorrow retries
        } else sent++;
      }
    }
  }
  return NextResponse.json({ orgs: orgs?.length ?? 0, sent, errors });
}
