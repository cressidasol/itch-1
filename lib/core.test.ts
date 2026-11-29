import { test } from "node:test";
import assert from "node:assert/strict";
import { detectSubscriptions, extractTransactions, findDuplicates, normalizeMerchant, parseAmount, parseCSV, parseDate, parseReceipt } from "./parser.ts";
import { alertMessage, alertSchedule, offboardingList, shiftDays, todayIso, totalWaste } from "./analysis.ts";
import { sampleCsv, sampleOrg } from "./sample.ts";

test("csv: quotes, escaped quotes, CRLF", () => {
  assert.deepEqual(parseCSV('a,b\r\n"x, y","say ""hi"""\r\n'), [["a", "b"], ["x, y", 'say "hi"']]);
});

test("dates and amounts", () => {
  assert.equal(parseDate("2026-03-05"), "2026-03-05");
  assert.equal(parseDate("03/05/2026"), "2026-03-05");
  assert.equal(parseDate("25/03/2026"), "2026-03-25");
  assert.equal(parseDate("Mar 5, 2026"), "2026-03-05");
  assert.equal(parseDate("2026-02-30"), null);
  assert.equal(parseAmount("$1,234.50"), 1234.5);
  assert.equal(parseAmount("(45.00)"), -45);
});

test("merchant normalization + vendor match", () => {
  assert.equal(normalizeMerchant("SQ *ZOOM.US 888-799-9666 CA"), "ZOOM COM");
  const rows = parseCSV("Date,Description,Amount\n2026-01-02,1PASSWORD 2341,-64\n2026-02-02,1PASSWORD 2399,-64\n2026-02-03,Refund,30");
  const { txns } = extractTransactions(rows);
  assert.equal(txns.length, 2, "bank sign convention: negatives are spend, positive refund skipped");
  assert.equal(detectSubscriptions(txns, "2026-02-10")[0].vendor, "1Password");
});

test("sample CSV: detects SaaS, ignores coffee/uber, flags PM duplicates, annual cadence", () => {
  const { txns, error } = extractTransactions(parseCSV(sampleCsv()));
  assert.equal(error, undefined);
  const subs = detectSubscriptions(txns);
  const names = subs.map((s) => s.vendor);
  for (const v of ["Zoom", "Slack", "Figma", "AWS", "Notion", "HubSpot", "Adobe Creative Cloud", "Docsend Saas"]) assert.ok(names.includes(v), v);
  assert.ok(!names.some((n) => /COFFEE|UBER/i.test(n)));
  assert.equal(subs.find((s) => s.vendor === "HubSpot")!.cycle, "Annual");
  assert.equal(subs.find((s) => s.vendor === "Slack")!.cycle, "Monthly");
  const pm = findDuplicates(subs).find((d) => d.category === "Project Management");
  assert.deepEqual(pm?.vendors.sort(), ["Asana", "ClickUp", "Trello"]);
  assert.ok(subs.every((s) => s.nextRenewal >= todayIso()));
});

test("receipt parsing", () => {
  const r = parseReceipt("Your Figma receipt\nDate: Mar 3, 2026\nTotal charged: $1,440.00 (billed yearly)");
  assert.deepEqual(r, { date: "2026-03-03", descriptor: "FIGMA ANNUAL", amount: 1440 });
  assert.equal(parseReceipt("hello there"), null);
});

test("sample company waste is the advertised $42,800/yr", () => {
  assert.equal(totalWaste(sampleOrg().subs), 42800);
});

test("alert engine: 60/30/7 for annual, 3 days before trial", () => {
  const t = todayIso();
  const base = sampleOrg().subs[0];
  const annualSub = { ...base, id: "a", cycle: "Annual" as const, nextRenewal: shiftDays(t, 90), trialEndsAt: undefined };
  const trialSub = { ...base, id: "t", cycle: "Monthly" as const, nextRenewal: shiftDays(t, 10), trialEndsAt: shiftDays(t, 10) };
  const monthlySub = { ...base, id: "m", cycle: "Monthly" as const, nextRenewal: shiftDays(t, 10), trialEndsAt: undefined };
  const alerts = alertSchedule([annualSub, trialSub, monthlySub], t);
  assert.deepEqual(alerts.filter((a) => a.sub.id === "a").map((a) => a.dueIn), [30, 60, 83]);
  assert.deepEqual(alerts.filter((a) => a.sub.id === "t").map((a) => a.dueIn), [7]);
  assert.equal(alerts.filter((a) => a.sub.id === "m").length, 0);
});

test("offboarding finds every tool a person holds", () => {
  const list = offboardingList(sampleOrg().subs, "LEO@northwind.io");
  assert.ok(list.some((s) => s.vendor === "Figma"));
  assert.ok(list.length >= 3);
});

test("check-in tokens: round trip, tamper, expiry", async () => {
  const { signCheckin, verifyCheckin } = await import("./token.ts");
  const p = { subId: "s1", orgName: "N", vendor: "Zoom", ownerName: "Sam", ownerEmail: "s@x.io", renewal: "2027-01-01", annual: 3600, seatsPaid: 20, seatsActive: 6, exp: Date.now() + 60_000 };
  const t = signCheckin(p);
  assert.deepEqual(verifyCheckin(t), p);
  assert.equal(verifyCheckin(t.replace(/^./, (c) => (c === "a" ? "b" : "a"))), null);
  assert.equal(verifyCheckin(signCheckin({ ...p, exp: Date.now() - 1 })), null);
});

test("usage export: active seats, inactive people, shadow IT", async () => {
  const { parseUsage, applyUsage } = await import("./usage.ts");
  const t = todayIso();
  const csv = ["Email,Application,Last active", `a@x.io,Zoom,${shiftDays(t, -2)}`, `b@x.io,ZOOM.US,${shiftDays(t, -45)}`, `c@x.io,Zoom,${shiftDays(t, -3)}`, `a@x.io,Airtable,${shiftDays(t, -1)}`, "bad,Zoom,never"].join("\n");
  const { rows, error } = parseUsage(csv);
  assert.equal(error, undefined);
  assert.equal(rows.length, 4);
  const base = sampleOrg().subs.find((s) => s.vendor === "Zoom")!;
  const r = applyUsage([{ ...base, seatsPaid: 20, seatsActive: 20, members: [] }], rows, t);
  const z = r.subs[0];
  assert.equal(z.seatsActive, 2);
  assert.deepEqual(z.inactiveMembers?.map((m) => m.email), ["b@x.io"]);
  assert.deepEqual(r.unmatched, [{ app: "Airtable", users: 1 }]);
  assert.equal(parseUsage("a,b\n1,2").error, "Couldn't find user email, app and last-active columns.");
});

test("stripe webhook signature", async () => {
  const { verifyStripeSignature } = await import("./stripe-signature.ts");
  const { createHmac } = await import("node:crypto");
  const body = '{"type":"checkout.session.completed"}';
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", "whsec_test").update(`${t}.${body}`).digest("hex");
  assert.equal(verifyStripeSignature(body, `t=${t},v1=${sig}`, "whsec_test"), true);
  assert.equal(verifyStripeSignature(body + " ", `t=${t},v1=${sig}`, "whsec_test"), false);
  assert.equal(verifyStripeSignature(body, `t=${t - 1000},v1=${sig}`, "whsec_test"), false);
  assert.equal(verifyStripeSignature(body, null, "whsec_test"), false);
});

test("alert message names inactive people", () => {
  const t = todayIso();
  const s = { ...sampleOrg().subs[0], cycle: "Annual" as const, nextRenewal: shiftDays(t, 7), trialEndsAt: undefined, inactiveMembers: [{ email: "z@x.io", lastActive: shiftDays(t, -60) }] };
  const a = alertSchedule([s], t).find((x) => x.checkpoint === 7)!;
  assert.match(alertMessage(a, "Acme"), /renews in 7 days.*Inactive 30d\+: z@x\.io/);
});

test("sample usage export agrees with the sample inventory", async () => {
  const { parseUsage, applyUsage } = await import("./usage.ts");
  const { sampleUsageCsv } = await import("./sample.ts");
  const org = sampleOrg();
  const r = applyUsage(org.subs, parseUsage(sampleUsageCsv()).rows);
  assert.equal(totalWaste(r.subs), 42800);
  for (const s of r.subs) {
    const before = org.subs.find((x) => x.id === s.id)!;
    assert.equal(s.seatsActive, before.seatsActive, s.vendor);
    if (before.seatsPaid) assert.equal(s.inactiveMembers?.length, before.seatsPaid - before.seatsActive, s.vendor);
  }
  assert.deepEqual(r.unmatched.map((u) => u.app), ["Airtable", "Otter.ai"]);
});
