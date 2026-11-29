"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { ArrowRight, BellRing, Boxes, Check, FileBarChart, FileSpreadsheet, Lightbulb, Lock, Scissors, UserMinus } from "lucide-react";
import { Button } from "@/components/ui";
import { loadSample } from "@/lib/store";
import { cn } from "@/lib/format";

type Feature = {
  id: string;
  tab: string; // dashboard tab it opens
  icon: typeof Boxes;
  name: string;
  plan: "Free" | "Starter" | "Growth";
  title: string;
  text: string;
  points: string[];
  chip: [string, string];
  preview: ReactNode;
};

const Row = ({ a, b, c, tone }: { a: string; b: string; c: string; tone?: "risk" | "danger" | "save" }) => (
  <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 text-[13px] last:border-0">
    <span className="flex items-center gap-2 font-medium"><span className="grid size-6 place-items-center rounded-md bg-slate-100 text-[11px]">{a[0]}</span>{a}</span>
    <span className="num text-slate-500">{b}</span>
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", tone === "danger" ? "bg-rose-100 text-rose-700" : tone === "risk" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800")}>{c}</span>
  </div>
);

const FEATURES: Feature[] = [
  {
    id: "audit", tab: "overview", icon: FileSpreadsheet, name: "CSV audit", plan: "Free",
    title: "Upload one statement, see the leak",
    text: "Card or bank CSV, or forwarded receipts. SubRadar spots recurring SaaS, cleans up merchant names and works out billing cycles.",
    points: ["48+ vendors recognized on sight", "Duplicate categories flagged", "Renewals in the next 30 days"],
    chip: ["Annual burn", "$154,699"],
    preview: (
      <div className="p-4">
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-ink p-4 text-white">
          {[["Burn", "$154,699"], ["Duplicates", "7"], ["Renew ≤30d", "15"]].map(([l, v]) => (
            <div key={l}><p className="text-[10px] uppercase tracking-wider text-slate-400">{l}</p><p className="num text-lg font-semibold">{v}</p></div>
          ))}
        </div>
        <div className="mt-3 overflow-hidden rounded-xl border border-line font-mono text-[12px]">
          {["ZOOM.US 888-799-9666", "SLACK T0123ABC", "ASANA.COM", "CLICKUP SAN DIEGO", "SQ *BLUE BOTTLE"].map((d, i) => (
            <div key={d} className={cn("flex justify-between border-b border-line px-3 py-2 last:border-0", i === 4 ? "text-slate-400 line-through" : "bg-emerald-50 text-emerald-900")}>
              <span>{d}</span>{i < 4 && <Check className="size-3.5" />}
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "inventory", tab: "inventory", icon: Boxes, name: "Inventory", plan: "Free",
    title: "Every tool, owner and seat in one table",
    text: "Search and filter by status, category or billing. Paid vs. active seats show idle spend at a glance.",
    points: ["Owner + department on every tool", "Paid vs. active seat bars", "Active · Review Needed · Cancel Pending · Cancelled"],
    chip: ["Idle seats", "57"],
    preview: (
      <div className="p-2">
        <Row a="Salesforce" b="$19,800" c="10/12 seats" tone="risk" />
        <Row a="HubSpot" b="$5,017" c="Duplicate" tone="danger" />
        <Row a="Slack" b="$6,750" c="58/75 seats" tone="save" />
        <Row a="Asana" b="$3,948" c="6/25 seats" tone="danger" />
        <Row a="Figma" b="$6,480" c="9/12 seats" tone="save" />
        <Row a="Zoom" b="$3,600" c="6/20 seats" tone="risk" />
      </div>
    ),
  },
  {
    id: "keepcut", tab: "inventory", icon: Scissors, name: "Keep or Cut", plan: "Starter",
    title: "Owners answer in one click, no login",
    text: "Verify Usage sends each owner a signed link for one tool. Keep or Cut updates finance instantly.",
    points: ["Signed, single-tool magic links", "Expire 7 days after renewal", "Cut books savings automatically"],
    chip: ["Owner replied", "2 min"],
    preview: (
      <div className="p-5">
        <p className="text-xs text-slate-500">Hi Sam, Northwind Labs asks:</p>
        <p className="mt-1 font-display text-2xl font-semibold">Do we still need <span className="font-serif font-normal italic text-save">Zoom</span>?</p>
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-[12px]">
          <div><p className="text-slate-500">Renews</p><p className="num font-medium">Jan 20</p></div>
          <div><p className="text-slate-500">Cost</p><p className="num font-medium">$3,600/yr</p></div>
          <div><p className="text-slate-500">Seats</p><p className="num font-medium">6/20</p></div>
        </div>
        <div className="mt-4 grid gap-2 text-sm font-medium">
          <span className="rounded-xl bg-save py-2.5 text-center text-white">Keep — still essential</span>
          <span className="rounded-xl bg-ink py-2.5 text-center text-paper">Cut — reclaim seat / cancel</span>
        </div>
      </div>
    ),
  },
  {
    id: "alerts", tab: "alerts", icon: BellRing, name: "Alerts", plan: "Starter",
    title: "Warned at 60, 30 and 7 days — and 3 before trials convert",
    text: "Email and Slack alerts on a staggered schedule, so nothing renews or converts by surprise.",
    points: ["Annual renewals: 60 / 30 / 7 days", "Free trials: 3 days before conversion", "Email + Slack incoming webhooks"],
    chip: ["Next alert", "today"],
    preview: (
      <div className="space-y-2 p-4">
        {[["−60d", "Miro", "Renews Jan 26 · $2,400/yr", "bg-slate-100 text-slate-600"], ["−30d", "Slack", "Renews Dec 22 · $6,750/yr", "bg-amber-100 text-amber-800"], ["−7d", "DocuSign", "Renews Dec 26 · $1,500/yr", "bg-rose-100 text-rose-700"], ["Trial −3d", "ChatGPT", "Converts Dec 3 · $3,600/yr", "bg-rose-100 text-rose-700"]].map(([k, v, d, c]) => (
          <div key={v} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
            <span className={cn("num w-20 rounded-lg py-1 text-center text-[11px] font-semibold", c)}>{k}</span>
            <div className="text-[13px]"><p className="font-medium">{v}</p><p className="text-slate-500">{d}</p></div>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "offboarding", tab: "offboarding", icon: UserMinus, name: "Offboarding", plan: "Starter",
    title: "Someone leaves? Every seat they hold, instantly",
    text: "Type an email and get a checklist of their tools, with ownership to reassign and seats to revoke.",
    points: ["Matches members and owners", "Revoking books seat savings", "Printable checklist for IT"],
    chip: ["Seats to revoke", "9"],
    preview: (
      <div className="p-4">
        <div className="rounded-xl border border-line px-3 py-2 font-mono text-[13px]">leo@northwind.io</div>
        <ul className="mt-3 space-y-2 text-[13px]">
          {["Figma", "Adobe Creative Cloud", "Miro", "Slack", "1Password"].map((t, i) => (
            <li key={t} className="flex items-center gap-2">
              <span className={cn("grid size-5 place-items-center rounded-md border", i < 2 ? "border-save bg-save text-white" : "border-line")}>{i < 2 && <Check className="size-3" />}</span>
              <span className={cn(i < 2 && "text-slate-400 line-through")}>Revoke {t}</span>
              {i === 0 && <span className="ml-auto rounded-full bg-amber-100 px-2 text-[11px] text-amber-800">owner — reassign</span>}
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    id: "playbook", tab: "playbook", icon: Lightbulb, name: "Playbook", plan: "Growth",
    title: "A plan for each tool, built from real usage",
    text: "Once an Admin grants read-only access to Google Workspace, Slack or SSO, SubRadar writes exact checkpoints and reclaim plans.",
    points: ["Trial checkpoints on exact dates", "Seat reclaim lists", "Monthly → annual timing, per-category tips"],
    chip: ["Potential", "+$42k/yr"],
    preview: (
      <div className="p-5">
        <div className="flex items-center justify-between"><p className="font-display text-lg font-semibold">ChatGPT Team</p><span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] text-rose-700">trial · 4 days</span></div>
        <ol className="mt-4 space-y-3 border-l-2 border-emerald-200 pl-4 text-[13px]">
          {[["Day −12", "Invite the 6 daily users, set one success metric"], ["Day −7", "Under 50% active? Pause the rollout"], ["Day −3", "Owner decides Keep/Cut"], ["Day −1", "Last day to cancel free"]].map(([d, t]) => (
            <li key={d}><span className="num font-semibold">{d}</span> <span className="text-slate-600">— {t}</span></li>
          ))}
        </ol>
        <p className="mt-4 flex items-center gap-1.5 text-[12px] text-slate-500"><Lock className="size-3" /> Unlocks after data access is granted</p>
      </div>
    ),
  },
  {
    id: "reports", tab: "reports", icon: FileBarChart, name: "Reports", plan: "Starter",
    title: "Board-ready in one click",
    text: "Export active spend, the department breakdown and realized savings as CSV, or a print-ready one-pager.",
    points: ["CSV export for finance", "One-page PDF for the board", "Savings Realized counter"],
    chip: ["Savings realized", "$6,600"],
    preview: (
      <div className="space-y-3 p-5">
        {[["Engineering", 100, 8], ["Sales", 40, 13], ["Operations", 37, 23], ["Finance", 31, 3], ["Design", 23, 18], ["Marketing", 19, 15]].map(([d, w, x]) => (
          <div key={d as string} className="grid grid-cols-[90px_1fr] items-center gap-3 text-[12px]">
            <span className="text-slate-500">{d}</span>
            <span className="relative h-2.5 rounded-full bg-slate-100">
              <span className="absolute inset-y-0 left-0 rounded-full bg-slate-700" style={{ width: `${w}%` }} />
              <span className="absolute inset-y-0 left-0 rounded-full bg-rose-400" style={{ width: `${x}%` }} />
            </span>
          </div>
        ))}
      </div>
    ),
  },
];

export function Tour() {
  const [active, setActive] = useState(FEATURES[0].id);
  const f = FEATURES.find((x) => x.id === active)!;
  const router = useRouter();
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const ry = useSpring(mx, { stiffness: 70, damping: 16 });
  const rx = useSpring(my, { stiffness: 70, damping: 16 });

  return (
    <section id="tour" className="relative scroll-mt-20 overflow-hidden py-24 lg:py-32">
      <div className="absolute left-1/2 top-24 size-[600px] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[140px]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-[13px] font-semibold uppercase tracking-[.16em] text-save">Product tour</p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">Everything SubRadar does, <span className="font-serif font-normal italic">live.</span></h2>
          <p className="mt-4 text-lg text-slate-600">Pick a feature, then open it in the sample workspace. Every button there works.</p>
        </div>

        <div role="tablist" aria-label="Features" className="mt-10 flex gap-2 overflow-x-auto pb-2">
          {FEATURES.map((x) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={active === x.id}
              onClick={() => setActive(x.id)}
              className={cn("flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ring-1 transition", active === x.id ? "bg-ink text-paper ring-ink" : "text-slate-600 ring-line hover:text-ink hover:ring-slate-300")}
            >
              <x.icon className="size-4" /> {x.name}
            </button>
          ))}
        </div>

        <div className="mt-8 grid items-center gap-10 lg:grid-cols-[1fr_1.25fr]">
          <AnimatePresence mode="wait">
            <motion.div key={f.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
              <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", f.plan === "Free" ? "bg-emerald-100 text-emerald-800" : f.plan === "Starter" ? "bg-slate-100 text-slate-700" : "bg-amber-100 text-amber-800")}>
                {f.plan === "Free" ? "Free" : f.plan === "Starter" ? "Starter · $49/mo" : "Growth · $99/mo · Pro"}
              </span>
              <h3 className="mt-4 font-display text-3xl font-semibold tracking-tight">{f.title}</h3>
              <p className="mt-3 text-slate-600">{f.text}</p>
              <ul className="mt-5 space-y-2 text-sm">
                {f.points.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-save" />{p}</li>)}
              </ul>
              <Button className="mt-7" variant="save" onClick={() => (loadSample(), router.push(`/dashboard?tab=${f.tab}`))}>
                Open {f.name} in the live demo <ArrowRight className="size-4" />
              </Button>
            </motion.div>
          </AnimatePresence>

          <div
            className="relative h-[420px] [perspective:1600px]"
            onPointerMove={(e) => {
              if (reduce) return;
              const r = e.currentTarget.getBoundingClientRect();
              mx.set(((e.clientX - r.left) / r.width - 0.5) * 16);
              my.set(-((e.clientY - r.top) / r.height - 0.5) * 12);
            }}
            onPointerLeave={() => (mx.set(0), my.set(0))}
          >
            <motion.div style={{ rotateY: ry, rotateX: rx }} className="preserve-3d absolute inset-0">
              <div className="preserve-3d absolute inset-0" style={{ transform: "rotateX(8deg) rotateY(-14deg)" }}>
                {/* back plates give the window physical depth */}
                <div className="absolute inset-x-10 inset-y-6 rounded-3xl border border-line bg-white/40" style={{ transform: "translateZ(-110px)" }} />
                <div className="absolute inset-x-5 inset-y-3 rounded-3xl border border-line bg-white/60" style={{ transform: "translateZ(-55px)" }} />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={f.id}
                    initial={{ rotateY: reduce ? 0 : -35, opacity: 0, z: -80 }}
                    animate={{ rotateY: 0, opacity: 1, z: 0 }}
                    exit={{ rotateY: reduce ? 0 : 30, opacity: 0, z: -80 }}
                    transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
                    className="absolute inset-0 overflow-hidden rounded-3xl border border-line bg-white shadow-[0_40px_80px_-30px_rgba(0,0,0,.55)]"
                  >
                    <div className="flex items-center gap-1.5 border-b border-line px-4 py-3">
                      <span className="size-2.5 rounded-full bg-rose-400" /><span className="size-2.5 rounded-full bg-amber-400" /><span className="size-2.5 rounded-full bg-emerald-400" />
                      <span className="ml-3 text-xs text-slate-500">subradar.app / {f.name.toLowerCase()}</span>
                    </div>
                    {f.preview}
                  </motion.div>
                </AnimatePresence>
                {/* floating stat in front of the window */}
                <motion.div key={f.id + "chip"} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="absolute -right-2 bottom-8 sm:-right-6" style={{ z: 90 }}>
                  <div className="animate-float rounded-2xl border border-line bg-white/90 px-4 py-3 shadow-2xl backdrop-blur">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500">{f.chip[0]}</p>
                    <p className="num text-xl font-semibold text-save">{f.chip[1]}</p>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
