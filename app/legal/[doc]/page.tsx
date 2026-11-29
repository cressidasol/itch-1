import { notFound } from "next/navigation";
import { Logo } from "@/components/ui";

// Template policies matching how this codebase handles data. Have counsel review before launch.
const UPDATED = "November 29, 2026";

const DOCS: Record<string, { title: string; sections: [string, string[]][] }> = {
  privacy: {
    title: "Privacy Policy",
    sections: [
      ["Who we are", ["SubRadar (“we”) provides SaaS spend tracking for businesses. For data your company uploads, your company is the controller and we act as its processor under our Data Processing Addendum. For account and website data, we are the controller."]],
      ["What we collect", [
        "Account data: name, work email and authentication identifiers from Google OAuth or magic-link sign-in.",
        "Spend data you provide: card or bank CSV rows, forwarded billing receipts, and the inventory you build (vendors, costs, renewal dates, owners, seat counts, member emails).",
        "Usage data you authorize (Growth plan only): read-only sign-in and seat-assignment metadata from Google Workspace, Slack or your SSO provider. We never read message, file or document contents.",
        "Billing data: handled by Stripe. We receive your plan, status and a customer ID — never full card numbers.",
        "Technical data: IP address, browser type and basic request logs for security and abuse prevention.",
      ]],
      ["How the free CSV audit works", ["The CSV audit is parsed in your browser. Transaction rows are not sent to our servers unless you save the resulting inventory to a signed-in workspace. Rows we can’t match to software (e.g. coffee, travel) are discarded and never stored."]],
      ["How we use data", ["To run the service (detection, waste reports, alerts, check-ins, offboarding checklists, exports), to secure accounts, to bill, and to send service emails. We do not sell personal data and do not use your company’s spend data to train models or for advertising."]],
      ["Sharing & subprocessors", ["Supabase (database & authentication), Stripe (payments), Resend (alert email), Vercel (hosting). Slack receives alert text only when your Admin adds a webhook. A current subprocessor list is available on request and we give 30 days’ notice of changes."]],
      ["Retention", ["Workspace data is kept while your account is active and deleted within 30 days of workspace deletion, except billing records we must keep by law. Magic-link check-in tokens expire 7 days after the related renewal date."]],
      ["Security", ["Tenant isolation through row-level security keyed on organization, role-based access (Admin, Department Owner, Viewer), TLS in transit, encryption at rest, signed and expiring check-in links."]],
      ["Your rights", ["Depending on where you live (including the EEA/UK under GDPR and California under CCPA/CPRA) you can access, correct, export or delete your data and object to certain processing. Employees whose data was uploaded by their employer should contact that employer first; we will assist them. Email privacy@subradar.app. You may also complain to your local data protection authority."]],
      ["International transfers", ["Where data leaves the EEA/UK we rely on the EU Standard Contractual Clauses and the UK Addendum."]],
      ["Changes", ["We’ll post updates here and email Admins about material changes at least 30 days in advance."]],
    ],
  },
  terms: {
    title: "Terms of Service",
    sections: [
      ["Agreement", ["By creating a workspace you agree to these Terms on behalf of your organization and confirm you are authorized to do so."]],
      ["The service", ["The free CSV Audit is offered at no charge. Starter ($49/month) and Growth ($99/month) are paid subscriptions billed monthly in advance through Stripe after a 14-day free trial. Taxes are extra where applicable."]],
      ["Trials & cancellation", ["Cancel any time in the billing portal; access continues until the end of the paid period. If you don’t cancel before a trial ends, the selected plan starts billing. Fees already paid are non-refundable except where required by law."]],
      ["Your data", ["You own the data you upload. You grant us a limited licence to process it to provide the service. You are responsible for having the right to upload it, including employee names and emails, and for giving any notices your employees are owed."]],
      ["Acceptable use", ["Don’t upload data you have no right to, attempt to access other tenants’ data, reverse-engineer the service, resell it, or use check-in links or alert webhooks to send spam."]],
      ["Recommendations aren’t advice", ["Waste estimates, duplicate flags and playbook suggestions are estimates based on the data you provide. Decisions to cancel or renew tools, and any vendor contract obligations, remain yours."]],
      ["Availability", ["We aim for high availability but the service is provided “as is”. Alerts depend on third parties (email and Slack) and may be delayed."]],
      ["Liability", ["To the extent permitted by law, our total liability is limited to the fees you paid in the 12 months before the claim, and neither party is liable for indirect or consequential losses."]],
      ["Termination", ["We may suspend accounts that breach these Terms. You can export your data before closing your workspace."]],
      ["Governing law", ["These Terms are governed by the laws stated in your order form, or otherwise the State of Delaware, USA."]],
    ],
  },
  dpa: {
    title: "Data Processing Addendum",
    sections: [
      ["Roles", ["Customer is the controller of Customer Personal Data (employee names, work emails, seat assignments and spend records). SubRadar is the processor and processes it only on Customer’s documented instructions — i.e. to provide the service."]],
      ["Categories", ["Data subjects: Customer’s employees and contractors. Data: names, work emails, department, software seat assignments, login timestamps (Growth), and billing transactions related to software vendors. No special-category data is intended to be processed."]],
      ["Processor obligations", ["Confidentiality of personnel; appropriate technical and organizational measures; assistance with data subject requests and DPIAs; notice of a personal data breach without undue delay and in any case within 48 hours of confirmation; deletion or return of data at the end of the service."]],
      ["Subprocessors", ["Customer authorizes Supabase, Stripe, Resend and Vercel. We will give 30 days’ notice of new subprocessors, during which Customer may object."]],
      ["Transfers", ["EU Standard Contractual Clauses (Module 2/3) and the UK Addendum are incorporated by reference where applicable."]],
      ["Audits", ["We provide security documentation on request and support reasonable audits once per year with 30 days’ notice."]],
    ],
  },
  security: {
    title: "Security",
    sections: [
      ["Tenant isolation", ["Every table carries org_id and is protected by Postgres row-level security. Policies check membership and role on every query."]],
      ["Access control", ["Roles: Admin (billing, alerts, data access), Department Owner (edit their department’s tools), Viewer (read-only)."]],
      ["Magic links", ["Keep/Cut links are HMAC-signed, scoped to one tool and one owner, and expire 7 days after the renewal date."]],
      ["Data minimization", ["The CSV audit runs in your browser. Usage connectors request read-only metadata scopes only."]],
      ["Reporting issues", ["Email security@subradar.app. We acknowledge reports within 2 business days."]],
    ],
  },
};

export const generateStaticParams = () => Object.keys(DOCS).map((doc) => ({ doc }));

export default async function Legal({ params }: { params: Promise<{ doc: string }> }) {
  const d = DOCS[(await params).doc];
  if (!d) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Logo />
      <h1 className="mt-10 font-display text-4xl font-semibold tracking-tight">{d.title}</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated {UPDATED}</p>
      <nav className="mt-6 flex flex-wrap gap-4 text-sm">
        {Object.entries(DOCS).map(([k, v]) => <a key={k} href={`/legal/${k}`} className="text-save hover:underline">{v.title}</a>)}
      </nav>
      <div className="mt-10 space-y-8">
        {d.sections.map(([h, ps]) => (
          <section key={h}>
            <h2 className="font-display text-xl font-semibold">{h}</h2>
            {ps.length > 1 ? (
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-700">{ps.map((p) => <li key={p}>{p}</li>)}</ul>
            ) : (
              <p className="mt-2 text-slate-700">{ps[0]}</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
