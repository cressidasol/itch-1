"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Lock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui";
import { setPlan } from "@/lib/store";
import { cn } from "@/lib/format";
import type { Org, Plan, Subscription } from "@/lib/types";

export const canEdit = (o: Org) => o.role !== "Viewer";
/** Admins edit everything; Department Owners only their own department's tools (mirrors the RLS policy). */
export const canEditSub = (o: Org, s: Subscription) => o.role === "Admin" || (o.role === "Department Owner" && !!o.myDepartment && s.department === o.myDepartment);
export const isAdmin = (o: Org) => o.role === "Admin";
export const hasPlan = (o: Org, need: Exclude<Plan, "free">) => (need === "starter" ? o.plan !== "free" : o.plan === "growth");

/* ---- toasts: fire-and-forget from anywhere ---- */
export const toast = (msg: string, tone: "ok" | "err" = "ok") => window.dispatchEvent(new CustomEvent("sr-toast", { detail: { msg, tone } }));

export function Toaster() {
  const [items, setItems] = useState<{ id: number; msg: string; tone: string }[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const { msg, tone } = (e as CustomEvent).detail;
      const id = Date.now() + Math.random();
      setItems((x) => [...x, { id, msg, tone }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4200);
    };
    window.addEventListener("sr-toast", on);
    return () => window.removeEventListener("sr-toast", on);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={cn("animate-[pop_.2s_ease-out] rounded-xl px-4 py-3 text-sm shadow-lg", t.tone === "err" ? "bg-danger text-white" : "bg-ink text-white")}>{t.msg}</div>
      ))}
    </div>
  );
}

export async function startCheckout(plan: "starter" | "growth", orgId?: string) {
  const r = await fetch("/api/stripe/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan, orgId }) });
  const j = await r.json().catch(() => ({}));
  if (j.demo) {
    // Stripe keys not set: activate the trial locally so the product can be evaluated end-to-end.
    setPlan(plan);
    return toast(`14-day ${plan === "starter" ? "Starter" : "Growth"} trial started (demo mode — no Stripe keys set).`);
  }
  if (j.url) window.location.href = j.url;
  else toast(j.error ?? "Couldn't start checkout.", "err");
}

export function Gate({ org, need, feature, children }: { org: Org; need: "starter" | "growth"; feature: string; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  if (hasPlan(org, need)) return <>{children}</>;
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-white p-8 text-center sm:p-12">
      <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_0%,var(--color-emerald-50),transparent)]" />
      <div className="relative mx-auto max-w-md">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-ink text-white"><Lock className="size-5" /></span>
        <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight">{feature}</h2>
        <p className="mt-2 text-slate-600">
          {need === "starter"
            ? "Your free audit found the leak. Starter ($49/mo) adds renewal & trial alerts, owner Keep/Cut check-ins, offboarding checklists and exports."
            : "The Usage Playbook is part of Growth ($99/mo). Grant read-only usage access and get tailored checkpoints and reclaim plans for every tool."}
        </p>
        <Button variant="save" size="lg" className="mt-6" loading={busy} onClick={async () => (setBusy(true), await startCheckout(need, org.dbBacked ? org.id : undefined), setBusy(false))}>
          <Sparkles className="size-4" /> Start 14-day free trial
        </Button>
        <p className="mt-3 text-xs text-slate-500">Cancel any time. Your audit stays free.</p>
      </div>
    </div>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-[-0.03em]">{title}</h1>
        {sub && <p className="mt-1 text-slate-500">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ icon: Icon, title, text, action }: { icon: typeof Lock; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-line bg-white px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Icon className="size-5" /></span>
      <p className="mt-4 font-display text-lg font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v);
    // Leading =,+,-,@ would run as formulas in Excel/Sheets (CSV injection).
    const safe = typeof v === "string" && /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
