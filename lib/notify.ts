const SLACK_RE = /^https:\/\/hooks\.slack\.com\/services\/[\w/]+$/;

export const validSlackWebhook = (u: string) => SLACK_RE.test(u);

export async function sendSlack(webhook: string, text: string) {
  // Only Slack's webhook host: stops this from being used to hit arbitrary URLs.
  if (!validSlackWebhook(webhook)) return "Slack webhook must start with https://hooks.slack.com/services/";
  const r = await fetch(webhook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) }).catch(() => null);
  return r?.ok ? null : `Slack rejected the message (${r?.status ?? "network error"}).`;
}

export async function sendEmail(to: string, subject: string, text: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return "Alert email is not valid.";
  if (!process.env.RESEND_API_KEY) return "Email delivery not configured (set RESEND_API_KEY).";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.ALERTS_FROM ?? "SubRadar <alerts@subradar.app>", to: [to], subject, text }),
  }).catch(() => null);
  return r?.ok ? null : `Email provider rejected the message (${r?.status ?? "network error"}).`;
}
