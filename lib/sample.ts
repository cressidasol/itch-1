import { shiftDays, todayIso } from "./analysis.ts";
import type { Org, Subscription } from "./types.ts";

const people = {
  maya: ["Maya Chen", "maya@northwind.io", "Engineering"],
  leo: ["Leo Park", "leo@northwind.io", "Design"],
  priya: ["Priya Shah", "priya@northwind.io", "Sales"],
  sam: ["Sam Rivera", "sam@northwind.io", "Operations"],
  jo: ["Jo Okafor", "jo@northwind.io", "Marketing"],
  dan: ["Dan Weiss", "dan@northwind.io", "Finance"],
} as const;

const team = (n: number, seed: string[]) => {
  const extra = ["alex", "jordan", "taylor", "casey", "riley", "morgan", "quinn", "avery", "devon", "reese", "kai", "rowan"];
  return [...new Set([...seed, ...extra.map((x) => `${x}@northwind.io`)])].slice(0, n);
};

type Row = [vendor: string, category: string, owner: keyof typeof people, cycle: "Monthly" | "Annual", monthly: number, paid: number, active: number, renewIn: number, trial?: true];

// Tuned so the waste report lands on ~$42,800/yr (see sample.test.ts).
const ROWS: Row[] = [
  ["Salesforce", "CRM", "priya", "Annual", 1650, 12, 10, 41],
  ["HubSpot", "CRM", "jo", "Annual", 418.1, 6, 2, 118],
  ["AWS", "Cloud Infrastructure", "maya", "Monthly", 3120, 0, 0, 9],
  ["Slack", "Team Chat", "sam", "Annual", 562.5, 75, 58, 23],
  ["Microsoft Teams", "Team Chat", "sam", "Monthly", 240, 20, 3, 14],
  ["Zoom", "Video Conferencing", "sam", "Annual", 300, 20, 6, 52],
  ["Loom", "Video Conferencing", "jo", "Monthly", 150, 10, 4, 6],
  ["Figma", "Design", "leo", "Annual", 540, 12, 9, 33],
  ["Adobe Creative Cloud", "Design", "leo", "Annual", 420, 6, 2, 71],
  ["Canva", "Design", "jo", "Monthly", 120, 10, 3, 17],
  ["Notion", "Docs & Wiki", "maya", "Annual", 400, 50, 46, 140],
  ["Confluence", "Docs & Wiki", "maya", "Monthly", 288, 50, 11, 12],
  ["Jira", "Project Management", "maya", "Annual", 427, 35, 31, 96],
  ["Asana", "Project Management", "sam", "Monthly", 329, 25, 6, 19],
  ["Monday.com", "Project Management", "priya", "Monthly", 190, 10, 2, 8, true],
  ["GitHub", "Developer Tools", "maya", "Monthly", 336, 16, 15, 11],
  ["Datadog", "Developer Tools", "maya", "Monthly", 610, 0, 0, 11],
  ["Google Workspace", "Productivity Suite", "dan", "Annual", 1008, 64, 61, 201],
  ["DocuSign", "E-signature", "dan", "Annual", 125, 5, 2, 27],
  ["PandaDoc", "E-signature", "priya", "Monthly", 98, 2, 0, 15],
  ["1Password", "Password Management", "sam", "Annual", 512, 64, 60, 165],
  ["ChatGPT", "AI Assistants", "jo", "Monthly", 300, 12, 8, 4, true],
  ["Calendly", "Scheduling", "priya", "Monthly", 96, 8, 3, 21],
  ["Miro", "Whiteboard", "leo", "Annual", 200, 20, 5, 58],
  ["Gusto", "HR & Payroll", "dan", "Monthly", 452, 0, 0, 2],
];

export function sampleOrg(): Org {
  const today = todayIso();
  const subs: Subscription[] = ROWS.map(([vendor, category, owner, cycle, monthly, paid, active, renewIn, trial], i) => {
    const [ownerName, ownerEmail, department] = people[owner];
    const sub: Subscription = {
      id: `s${i + 1}`,
      vendor,
      category,
      ownerName,
      ownerEmail,
      department,
      cycle,
      monthlyCost: monthly,
      seatsPaid: paid,
      seatsActive: active,
      nextRenewal: shiftDays(today, renewIn),
      status: active / Math.max(paid, 1) < 0.4 && paid > 0 ? "Review Needed" : "Active",
      members: team(Math.min(paid || 3, 14), [ownerEmail, "alex@northwind.io"]),
    };
    if (trial) sub.trialEndsAt = shiftDays(today, renewIn);
    // Seat holders beyond the active count haven't logged in for 30+ days.
    const idle = Math.max(0, Math.min(paid - active, sub.members.length - 1));
    if (idle) sub.inactiveMembers = sub.members.slice(-idle).map((email, k) => ({ email, lastActive: shiftDays(today, -(34 + k * 11)) }));
    return sub;
  });
  return {
    id: "org_sample_northwind",
    name: "Northwind Labs",
    headcount: 64,
    plan: "growth",
    trialEndsAt: shiftDays(today, 14),
    role: "Admin",
    subs,
    savings: [
      { subId: "x1", vendor: "Webex", annual: 3240, kind: "cancelled", at: shiftDays(today, -48) },
      { subId: "x2", vendor: "Trello", annual: 1200, kind: "cancelled", at: shiftDays(today, -21) },
      { subId: "s4", vendor: "Slack", annual: 2160, kind: "seats-reclaimed", at: shiftDays(today, -9) },
    ],
    alerts: { email: "finance@northwind.io", slackWebhook: "" },
    dataAccess: { googleWorkspace: true, slack: true, sso: false },
    usage: { syncedAt: shiftDays(today, -1), source: "Google Workspace", rows: 212, unmatched: [{ app: "Airtable", users: 6 }, { app: "Otter.ai", users: 4 }, { app: "Grammarly", users: 3 }] },
    isSample: true,
  };
}

/** Sample card export used by the "try with a sample CSV" link in onboarding. */
export function sampleCsv(): string {
  const today = todayIso();
  const lines = ["Date,Description,Amount,Card"];
  const monthly: [string, number][] = [
    ["ZOOM.US 888-799-9666 CA", 149.9],
    ["SLACK T0123ABC DUBLIN IE", 562.5],
    ["FIGMA* MONTHLY SF", 180],
    ["NOTION LABS INC", 96],
    ["ASANA.COM", 329],
    ["TRELLO.COM* ATLASSIAN", 50],
    ["CLICKUP SAN DIEGO", 120],
    ["AWS EMEA aws.amazon.co", 2843.17],
    ["GOOGLE *GSUITE_northwind", 1008],
    ["LOOM SUBSCRIPTION", 150],
    ["SQ *BLUE BOTTLE COFFEE", 18.5],
    ["DOCSEND SAAS PLAN", 65],
  ];
  for (let m = 5; m >= 0; m--) {
    const d = shiftDays(today, -m * 30 - 3);
    for (const [desc, amt] of monthly) {
      const jitter = desc.startsWith("AWS") ? Math.round((Math.random() * 400 - 200) * 100) / 100 : 0;
      lines.push(`${d},"${desc}",${(amt + jitter).toFixed(2)},**** 4411`);
    }
  }
  lines.push(`${shiftDays(today, -340)},"ADOBE *CREATIVE CLD ANNUAL",5040.00,**** 4411`);
  lines.push(`${shiftDays(today, -350)},"HUBSPOT INC ANNUAL",10680.00,**** 4411`);
  lines.push(`${shiftDays(today, -12)},"UBER *TRIP",34.20,**** 4411`);
  return lines.join("\n");
}

/** Sample per-user activity export (Google Workspace style) for trying the usage upload. */
export function sampleUsageCsv(): string {
  const today = todayIso();
  const org = sampleOrg();
  const lines = ["User email,Application,Last active"];
  for (const s of org.subs) {
    if (!s.seatsPaid) continue;
    // One row per paid seat so the export agrees with the inventory: active holders log in recently, idle ones 40+ days ago.
    const known = s.inactiveMembers?.map((m) => m.email) ?? [];
    const pool = [...s.members, ...Array.from({ length: 120 }, (_, k) => `user${k + 1}@northwind.io`)].filter((m, i, a) => a.indexOf(m) === i && !known.includes(m));
    const active = pool.slice(0, s.seatsActive);
    const idle = [...known, ...pool.slice(s.seatsActive)].slice(0, s.seatsPaid - s.seatsActive);
    active.forEach((m, i) => lines.push(`${m},${s.vendor},${shiftDays(today, -(i % 9))}`));
    idle.forEach((m, i) => lines.push(`${m},${s.vendor},${shiftDays(today, -(40 + (i % 50)))}`));
  }
  ["alex", "jordan", "taylor", "casey", "riley", "morgan"].forEach((u, i) => lines.push(`${u}@northwind.io,Airtable,${shiftDays(today, -i)}`));
  ["kai", "rowan", "quinn", "avery"].forEach((u, i) => lines.push(`${u}@northwind.io,Otter.ai,${shiftDays(today, -i * 2)}`));
  return lines.join("\n");
}
