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
  checkin?: { token: string; sentAt: string; decision?: "keep" | "cut"; decidedAt?: string };
}

export interface SavingsEvent {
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
  isSample: boolean;
}
