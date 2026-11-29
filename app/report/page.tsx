"use client";
import { useEffect } from "react";
import { Printer } from "lucide-react";
import { Button, Logo, Skeleton } from "@/components/ui";
import { annual, burn, departmentBreakdown, duplicateGroups, live, renewalsWithin, savingsRealized, todayIso, totalWaste, wasteLines } from "@/lib/analysis";
import { useOrg } from "@/lib/store";
import { fmtDate, usd } from "@/lib/format";

export default function Report() {
  const org = useOrg();
  useEffect(() => {
    if (org) {
      const t = setTimeout(() => window.print(), 600);
      return () => clearTimeout(t);
    }
  }, [org]);
  if (org === undefined) return <div className="p-10"><Skeleton className="h-96" /></div>;
  if (org === null) return <p className="p-10">No workspace in this browser. <a className="text-save underline" href="/onboarding">Run the audit</a>.</p>;

  const depts = departmentBreakdown(org.subs);
  const top = wasteLines(org.subs).slice(0, 8);
  const kpis = [
    ["Annualized SaaS burn", usd(burn(org.subs))],
    ["Waste identified", usd(totalWaste(org.subs))],
    ["Savings realized", usd(savingsRealized(org))],
    ["Renewals ≤ 30 days", String(renewalsWithin(org.subs, 30).length)],
  ];
  return (
    <div className="mx-auto max-w-4xl bg-white p-10 text-ink print:p-0">
      <div className="no-print mb-6 flex justify-end"><Button onClick={() => window.print()}><Printer className="size-4" /> Save as PDF</Button></div>
      <header className="flex items-end justify-between border-b-2 border-ink pb-4">
        <div>
          <Logo />
          <h1 className="mt-4 font-display text-3xl font-semibold">{org.name} — SaaS spend review</h1>
        </div>
        <p className="text-sm text-slate-500">{fmtDate(todayIso())} · {live(org.subs).length} tools · {org.headcount} people</p>
      </header>
      <section className="mt-6 grid grid-cols-4 gap-3">
        {kpis.map(([l, v]) => (
          <div key={l} className="rounded-xl border border-line p-3"><p className="text-xs text-slate-500">{l}</p><p className="num mt-1 text-xl font-semibold">{v}</p></div>
        ))}
      </section>
      <section className="mt-8 grid grid-cols-2 gap-8">
        <div>
          <h2 className="font-display text-lg font-semibold">Department breakdown</h2>
          <table className="mt-2 w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs text-slate-500"><th className="py-1.5">Department</th><th className="text-right">Tools</th><th className="text-right">Annual</th><th className="text-right">Waste</th></tr></thead>
            <tbody>{depts.map((d) => <tr key={d.department} className="border-b border-line/70"><td className="py-1.5">{d.department}</td><td className="text-right">{d.tools}</td><td className="num text-right">{usd(d.annual)}</td><td className="num text-right text-danger">{usd(d.waste)}</td></tr>)}</tbody>
          </table>
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold">Top savings opportunities</h2>
          <table className="mt-2 w-full text-sm">
            <tbody>{top.map((l) => <tr key={l.sub.id} className="border-b border-line/70"><td className="py-1.5">{l.sub.vendor}</td><td className="text-slate-500">{l.reason.replace("-", " ")}</td><td className="num text-right">{usd(l.annual)}</td></tr>)}</tbody>
          </table>
          {duplicateGroups(org.subs).map((g) => <p key={g.category} className="mt-2 text-xs text-amber-700">{g.redundant.length + 1} {g.category} tools: {[g.keep, ...g.redundant].map((s) => s.vendor).join(", ")}</p>)}
        </div>
      </section>
      <section className="mt-8">
        <h2 className="font-display text-lg font-semibold">Realized savings</h2>
        {org.savings.length ? (
          <table className="mt-2 w-full text-sm">
            <tbody>{org.savings.map((e, i) => <tr key={i} className="border-b border-line/70"><td className="py-1.5">{fmtDate(e.at)}</td><td>{e.vendor}</td><td className="text-slate-500">{e.kind}</td><td className="num text-right text-save">{usd(e.annual)}/yr</td></tr>)}</tbody>
          </table>
        ) : <p className="mt-2 text-sm text-slate-500">No cancellations yet.</p>}
      </section>
      <section className="mt-8">
        <h2 className="font-display text-lg font-semibold">Active spend</h2>
        <table className="mt-2 w-full text-xs">
          <thead><tr className="border-b border-line text-left text-slate-500"><th className="py-1">Vendor</th><th>Owner</th><th>Billing</th><th className="text-right">Annual</th><th className="text-right">Seats</th><th className="text-right">Renews</th></tr></thead>
          <tbody>{live(org.subs).sort((a, b) => b.monthlyCost - a.monthlyCost).map((s) => <tr key={s.id} className="border-b border-line/60"><td className="py-1">{s.vendor}</td><td>{s.ownerName || "—"}</td><td>{s.cycle}</td><td className="num text-right">{usd(annual(s))}</td><td className="num text-right">{s.seatsPaid ? `${s.seatsActive}/${s.seatsPaid}` : "—"}</td><td className="num text-right">{fmtDate(s.nextRenewal)}</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
