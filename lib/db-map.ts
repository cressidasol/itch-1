// Row <-> app-model mapping shared by the browser data layer and server routes.
import type { Org, Role, SavingsEvent, Subscription } from "./types.ts";

export type SubRow = {
  id: string; org_id: string; vendor: string; category: string; domain: string | null;
  owner_name: string | null; owner_email: string | null; department: string; cycle: Subscription["cycle"];
  monthly_cost: number | string; seats_paid: number; seats_active: number; next_renewal: string; trial_ends_at: string | null;
  status: Subscription["status"]; members: string[]; inactive_members: Subscription["inactiveMembers"]; checkin: Subscription["checkin"] | null;
};

export type OrgRow = {
  id: string; name: string; headcount: number | null; plan: Org["plan"]; trial_ends_at: string | null; stripe_customer_id: string | null;
  alert_email: string | null; slack_webhook: string | null; data_access: Partial<Org["dataAccess"]> | null; usage: Org["usage"] | null; inbound_token: string;
};

export const rowToSub = (r: SubRow): Subscription => ({
  id: r.id,
  vendor: r.vendor,
  category: r.category,
  domain: r.domain ?? undefined,
  ownerName: r.owner_name ?? "",
  ownerEmail: r.owner_email ?? "",
  department: r.department,
  cycle: r.cycle,
  monthlyCost: Number(r.monthly_cost),
  seatsPaid: r.seats_paid,
  seatsActive: r.seats_active,
  nextRenewal: r.next_renewal,
  trialEndsAt: r.trial_ends_at ?? undefined,
  status: r.status,
  members: r.members ?? [],
  inactiveMembers: r.inactive_members ?? [],
  checkin: r.checkin ?? undefined,
});

export const subToRow = (s: Subscription, orgId: string): SubRow => ({
  id: s.id,
  org_id: orgId,
  vendor: s.vendor,
  category: s.category,
  domain: s.domain ?? null,
  owner_name: s.ownerName || null,
  owner_email: s.ownerEmail || null,
  department: s.department,
  cycle: s.cycle,
  monthly_cost: s.monthlyCost,
  seats_paid: s.seatsPaid,
  seats_active: s.seatsActive,
  next_renewal: s.nextRenewal,
  trial_ends_at: s.trialEndsAt ?? null,
  status: s.status,
  members: s.members,
  inactive_members: s.inactiveMembers ?? [],
  checkin: s.checkin ?? null,
});

export const rowToOrg = (o: OrgRow, role: Role, department: string | null, subs: SubRow[], savings: { id: string; subscription_id: string | null; vendor: string; annual: number | string; kind: SavingsEvent["kind"]; created_at: string }[]): Org => ({
  id: o.id,
  name: o.name,
  headcount: o.headcount ?? 1,
  plan: o.plan,
  trialEndsAt: o.trial_ends_at ?? undefined,
  role,
  myDepartment: department ?? undefined,
  subs: subs.map(rowToSub),
  savings: savings.map((e) => ({ id: e.id, subId: e.subscription_id ?? "", vendor: e.vendor, annual: Number(e.annual), kind: e.kind, at: e.created_at.slice(0, 10) })),
  alerts: { email: o.alert_email ?? "", slackWebhook: o.slack_webhook ?? "" },
  dataAccess: { googleWorkspace: false, slack: false, sso: false, ...o.data_access },
  usage: o.usage ?? undefined,
  inboundToken: o.inbound_token,
  stripeCustomerId: o.stripe_customer_id ?? undefined,
  isSample: false,
  dbBacked: true,
});
