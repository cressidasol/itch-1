"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BellRing, Boxes, FileBarChart, LayoutDashboard, Lightbulb, Lock, Settings, Sparkles, UserMinus } from "lucide-react";
import { ButtonLink, Logo, Skeleton } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SampleButton } from "@/components/landing/SampleButton";
import { Overview } from "@/components/app/Overview";
import { Inventory } from "@/components/app/Inventory";
import { AlertsTab, OffboardingTab, PlaybookTab, ReportsTab, SettingsTab } from "@/components/app/Tabs";
import { Empty, hasPlan, toast, Toaster } from "@/components/app/shared";
import { hydrateFromDb, setPlan, useOrg } from "@/lib/store";
import { supabaseConfigured } from "@/lib/supabase";
import { daysUntil } from "@/lib/analysis";
import { cn } from "@/lib/format";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "alerts", label: "Alerts", icon: BellRing, need: "starter" },
  { id: "offboarding", label: "Offboarding", icon: UserMinus, need: "starter" },
  { id: "playbook", label: "Playbook", icon: Lightbulb, need: "growth" },
  { id: "reports", label: "Reports", icon: FileBarChart, need: "starter" },
  { id: "billing", label: "Settings", icon: Settings },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <WithTabParam />
    </Suspense>
  );
}

// Remount when ?tab= changes so links like /dashboard?tab=alerts land on that tab.
function WithTabParam() {
  const t = useSearchParams().get("tab");
  return <Dashboard key={t ?? ""} initialTab={t} />;
}

function Dashboard({ initialTab }: { initialTab: string | null }) {
  const org = useOrg();
  const [tab, setTab] = useState<Tab>(() => TABS.find((x) => x.id === initialTab)?.id ?? "overview");

  useEffect(() => {
    if (supabaseConfigured) hydrateFromDb();
  }, []);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const plan = p.get("plan");
    if (p.get("checkout") === "success" && (plan === "starter" || plan === "growth")) {
      // Instant feedback after Stripe redirects back; in database mode the webhook is the source of truth and hydrate reloads it.
      setPlan(plan);
      toast("Trial started — alerts, check-ins and offboarding are unlocked.");
      history.replaceState(null, "", "/dashboard");
    }
  }, []);

  const go = (t: string) => {
    setTab(t as Tab);
    window.scrollTo({ top: 0 });
  };

  if (org === undefined) {
    return (
      <div className="flex min-h-screen">
        <div className="hidden w-64 border-r border-line bg-white p-5 lg:block"><Skeleton className="h-8 w-32" /></div>
        <div className="flex-1 space-y-4 p-8">
          <Skeleton className="h-9 w-48" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div>
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (org === null) {
    return (
      <div className="bg-grid grid min-h-screen place-items-center p-6">
        <div className="w-full max-w-lg">
          <Empty
            icon={Boxes}
            title="No workspace yet"
            text="Run the free CSV audit to build your inventory, or explore a fully loaded sample company."
            action={
              <div className="flex flex-col gap-2">
                <ButtonLink href="/onboarding">Run free audit</ButtonLink>
                <SampleButton size="md" />
              </div>
            }
          />
        </div>
      </div>
    );
  }

  const trialDays = org.trialEndsAt ? daysUntil(org.trialEndsAt) : null;

  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-white px-4 py-5 lg:flex">
        <div className="flex items-center justify-between px-2"><Logo /><ThemeToggle /></div>
        <div className="mt-6 rounded-2xl bg-slate-50 px-3 py-2.5 ring-1 ring-line">
          <p className="truncate text-sm font-medium">{org.name}</p>
          <p className="text-xs text-slate-500">{org.role} · {org.plan === "free" ? "Free audit" : org.plan === "starter" ? "Starter" : "Growth"}</p>
        </div>
        <nav className="mt-6 flex-1 space-y-1" aria-label="Dashboard">
          {TABS.map((t) => {
            const locked = "need" in t && !hasPlan(org, t.need);
            return (
              <button key={t.id} onClick={() => go(t.id)} aria-current={tab === t.id ? "page" : undefined} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition", tab === t.id ? "bg-ink text-white" : "text-slate-600 hover:bg-slate-100 hover:text-ink")}>
                <t.icon className="size-4" />
                <span className="flex-1 text-left">{t.label}</span>
                {locked && <Lock className="size-3 opacity-60" />}
              </button>
            );
          })}
        </nav>
        {org.plan === "free" ? (
          <button onClick={() => go("alerts")} className="light-island rounded-2xl bg-[linear-gradient(135deg,#064e3b,#059669)] p-4 text-left text-white">
            <Sparkles className="size-4" />
            <p className="mt-2 text-sm font-semibold">Turn on renewal alerts</p>
            <p className="mt-0.5 text-xs text-emerald-100">$49/mo · 14-day free trial</p>
          </button>
        ) : (
          trialDays !== null && trialDays >= 0 && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">Trial · {trialDays} days left</p>
        )}
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line bg-white/80 backdrop-blur lg:hidden">
          <div className="flex h-14 items-center justify-between gap-3 px-4"><Logo /><span className="flex-1 truncate text-right text-sm text-slate-500">{org.name}</span><ThemeToggle /></div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Dashboard">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => go(t.id)} className={cn("shrink-0 rounded-lg px-3 py-1.5 text-sm", tab === t.id ? "bg-ink text-white" : "text-slate-600")}>{t.label}</button>
            ))}
          </nav>
        </header>

        {org.isSample && (
          <div className="light-island flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-ink px-4 py-2 text-center text-[13px] text-slate-300">
            <span>You&apos;re exploring <b className="text-white">Northwind Labs</b> sample data — every button works.</span>
            <a href="/onboarding" className="font-medium text-emerald-300 hover:underline">Audit your own CSV →</a>
          </div>
        )}

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
          {tab === "overview" && <Overview org={org} go={go} />}
          {tab === "inventory" && <Inventory org={org} />}
          {tab === "alerts" && <AlertsTab org={org} />}
          {tab === "offboarding" && <OffboardingTab org={org} />}
          {tab === "playbook" && <PlaybookTab org={org} />}
          {tab === "reports" && <ReportsTab org={org} />}
          {tab === "billing" && <SettingsTab org={org} />}
        </main>
      </div>
      <Toaster />
    </div>
  );
}
