"use client";
import { AlertTriangle, CalendarClock, Flame, PiggyBank, Scissors, TrendingUp, UserX } from "lucide-react";
import { Button, CountUp } from "@/components/ui";
import { burn, daysUntil, departmentBreakdown, duplicateGroups, renewalsWithin, savingsRealized, totalWaste, wasteLines } from "@/lib/analysis";
import { cancelSub, reclaimSeats } from "@/lib/store";
import { cn, fmtDate, usd } from "@/lib/format";
import type { Org } from "@/lib/types";
import { canEditSub, PageHead, toast } from "./shared";

const REASON = { "idle-seats": ["Idle seats", "bg-amber-100 text-amber-800"], redundant: ["Duplicate tool", "bg-rose-100 text-rose-700"], "zero-usage": ["No active users", "bg-rose-100 text-rose-700"] } as const;

export function Overview({ org, go }: { org: Org; go: (tab: string) => void }) {
  const subs = org.subs;
  const waste = wasteLines(subs);
  const dups = duplicateGroups(subs);
  const renewals = renewalsWithin(subs, 30);
  const depts = departmentBreakdown(subs);
  const maxDept = Math.max(1, ...depts.map((d) => d.annual));

  return (
    <div>
      <PageHead title="Overview" sub={`${org.name} · ${subs.filter((s) => s.status !== "Cancelled").length} active tools · ${org.headcount} people`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={TrendingUp} label="Annualized SaaS burn" value={<CountUp to={burn(subs)} format={(n) => usd(Math.round(n))} />} sub={`${usd(burn(subs) / Math.max(org.headcount, 1))} per person / yr`} />
        <Kpi icon={Flame} tone="danger" label="Waste identified" value={<CountUp to={totalWaste(subs)} format={(n) => usd(Math.round(n))} />} sub={`${waste.length} tools with idle or duplicate spend`} />
        <Kpi icon={PiggyBank} tone="save" label="Savings realized" value={<CountUp to={savingsRealized(org)} format={(n) => usd(Math.round(n))} />} sub={`${org.savings.length} cancellations & downgrades, annualized`} />
        <Kpi icon={CalendarClock} tone="risk" label="Renewals in 30 days" value={renewals.length} sub={`${usd(renewals.reduce((t, s) => t + (s.cycle === "Annual" ? s.monthlyCost * 12 : s.monthlyCost), 0))} about to charge`} />
      </div>

      {dups.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900">
          <AlertTriangle className="size-4 shrink-0" />
          {dups.map((g) => (
            <span key={g.category}><b>{g.redundant.length + 1} {g.category}</b> tools detected ({[g.keep, ...g.redundant].map((s) => s.vendor).join(", ")})</span>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl border border-line bg-white">
          <header className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-display text-lg font-semibold">Biggest waste</h2>
            <button onClick={() => go("inventory")} className="text-sm text-save hover:underline">Open inventory</button>
          </header>
          {waste.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">No waste found yet. Add seat counts in the inventory to spot idle seats.</p>
          ) : (
            <ul className="divide-y divide-line">
              {waste.slice(0, 7).map(({ sub, reason, annual }) => (
                <li key={sub.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <span className="grid size-9 place-items-center rounded-xl bg-slate-100 font-display font-semibold text-slate-600">{sub.vendor[0]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{sub.vendor}</p>
                    <p className="text-xs text-slate-500">
                      <span className={cn("mr-2 rounded-full px-2 py-0.5", REASON[reason][1])}>{REASON[reason][0]}</span>
                      {sub.seatsPaid > 0 && `${sub.seatsActive}/${sub.seatsPaid} seats active`}
                    </p>
                  </div>
                  <span className="num w-24 text-right font-semibold text-danger">{usd(annual)}<span className="text-xs font-normal text-slate-400">/yr</span></span>
                  {canEditSub(org, sub) && (
                    reason === "idle-seats" ? (
                      <Button size="sm" variant="ghost" onClick={() => (reclaimSeats(sub.id, sub.seatsPaid - sub.seatsActive), toast(`Reclaimed ${sub.seatsPaid - sub.seatsActive} ${sub.vendor} seats · ${usd(annual)}/yr saved`))}>
                        <UserX className="size-3.5" /> Reclaim
                      </Button>
                    ) : (
                      <Button size="sm" variant="danger" onClick={() => confirm(`Mark ${sub.vendor} as cancelled? This books ${usd(annual)}/yr as realized savings.`) && (cancelSub(sub.id), toast(`${sub.vendor} cancelled · ${usd(annual)}/yr saved`))}>
                        <Scissors className="size-3.5" /> Cut
                      </Button>
                    )
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-line bg-white">
          <header className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-display text-lg font-semibold">Next 30 days</h2>
            <button onClick={() => go("alerts")} className="text-sm text-save hover:underline">Alert schedule</button>
          </header>
          {renewals.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">Nothing renews in the next 30 days.</p>
          ) : (
            <ol className="relative space-y-1 p-5">
              {renewals.map((s) => {
                const date = s.trialEndsAt ?? s.nextRenewal;
                const d = daysUntil(date);
                return (
                  <li key={s.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-50">
                    <span className={cn("num grid w-12 shrink-0 place-items-center rounded-lg py-1 text-sm font-semibold", d <= 7 ? "bg-danger-soft text-danger" : d <= 14 ? "bg-risk-soft text-amber-700" : "bg-slate-100 text-slate-600")}>{d}d</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{s.vendor} {s.trialEndsAt && <span className="ml-1 rounded-full bg-rose-100 px-1.5 py-px text-[10px] font-semibold uppercase text-rose-700">Trial</span>}</p>
                      <p className="text-xs text-slate-500">{fmtDate(date)} · {s.cycle} · {s.ownerName || "No owner"}</p>
                    </div>
                    <span className="num text-sm">{usd(s.cycle === "Annual" ? s.monthlyCost * 12 : s.monthlyCost)}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>

      <section className="mt-5 rounded-3xl border border-line bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Spend by department</h2>
          <span className="flex items-center gap-3 text-xs text-slate-500"><i className="size-2.5 rounded-sm bg-slate-800" />Spend <i className="size-2.5 rounded-sm bg-rose-400" />Waste</span>
        </div>
        <ul className="space-y-3">
          {depts.map((d) => (
            <li key={d.department} className="grid grid-cols-[110px_1fr_90px] items-center gap-3 text-sm sm:grid-cols-[150px_1fr_110px]">
              <span className="truncate text-slate-600">{d.department}</span>
              <span className="relative h-3 overflow-hidden rounded-full bg-slate-100">
                <span className="absolute inset-y-0 left-0 rounded-full bg-slate-800 transition-[width] duration-700" style={{ width: `${(d.annual / maxDept) * 100}%` }} />
                <span className="absolute inset-y-0 left-0 rounded-full bg-rose-400/90" style={{ width: `${(d.waste / maxDept) * 100}%` }} />
              </span>
              <span className="num text-right">{usd(d.annual, true)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

const TONES = {
  default: "text-slate-500 bg-slate-100",
  danger: "text-danger bg-danger-soft",
  save: "text-save bg-save-soft",
  risk: "text-amber-700 bg-risk-soft",
};

function Kpi({ icon: Icon, label, value, sub, tone = "default" }: { icon: typeof Flame; label: string; value: React.ReactNode; sub: string; tone?: keyof typeof TONES }) {
  return (
    <div className={cn("rounded-3xl border bg-white p-5", tone === "save" ? "border-emerald-200 bg-[radial-gradient(120%_90%_at_0%_0%,var(--color-emerald-50),var(--color-white)_60%)]" : "border-line")}>
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span className={cn("grid size-7 place-items-center rounded-lg", TONES[tone])}><Icon className="size-3.5" /></span>
        {label}
      </div>
      <p className={cn("num mt-3 text-3xl font-semibold", tone === "danger" ? "text-danger" : tone === "save" ? "text-save" : "text-ink")}>{value}</p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </div>
  );
}
