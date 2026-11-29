export type Status = "Active" | "Review Needed" | "Cancel Pending" | "Cancelled";
export type Cycle = "Monthly" | "Annual";
export type Plan = "free" | "starter" | "growth";
export type Role = "Admin" | "Department Owner" | "Viewer";

export interface Subscription {
  id: string;
  vendor: string;
  category: string;
  domain?: string;
  ownerName: string;
  ownerEmail: string;
  department: string;
  cycle: Cycle;
  /** Cost normalized to one month, USD. */
  monthlyCost: number;
  seatsPaid: number;
  seatsActive: number;
  /** ISO date (yyyy-mm-dd). */
  nextRenewal: string;
  /** ISO date; set while the tool is still on a free trial. */
  trialEndsAt?: string;
  status: Status;
  /** Emails of people holding a seat; drives offboarding. */
  members: string[];
  /** From the company's usage export: seat holders with no login in 30+ days. */
  inactiveMembers?: { email: string; lastActive: string }[];
  checkin?: { token: string; sentAt: string; decision?: "keep" | "cut"; decidedAt?: string };
}

export interface SavingsEvent {
  /** Set once persisted (uuid). */
  id?: string;
  subId: string;
  vendor: string;
  annual: number;
  kind: "cancelled" | "downgraded" | "seats-reclaimed";
  at: string;
}

export interface Org {
  id: string;
  name: string;
  headcount: number;
  plan: Plan;
  trialEndsAt?: string;
  role: Role;
  subs: Subscription[];
  savings: SavingsEvent[];
  alerts: { email: string; slackWebhook: string };
  /** Pro (Growth) playbook requires the company to grant usage-data access. */
  dataAccess: { googleWorkspace: boolean; slack: boolean; sso: boolean };
  /** Last usage export analysed (Growth). `unmatched` = apps people use that aren't in the inventory (shadow IT). */
  usage?: { syncedAt: string; source: string; rows: number; unmatched: { app: string; users: number }[] };
  /** Department a Department Owner may edit. */
  myDepartment?: string;
  /** Token in the receipts+<token>@ forwarding address (database mode). */
  inboundToken?: string;
  stripeCustomerId?: string;
  isSample: boolean;
  /** True when the org lives in Supabase and changes sync there. */
  dbBacked?: boolean;
}
