"use client";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BellRing, Check, ChevronDown, FileSpreadsheet, Layers, Lock, Mail, ScanLine, Scissors, ShieldCheck, UserMinus, Zap } from "lucide-react";
import { ButtonLink, CountUp, Logo } from "@/components/ui";
import { LaptopScene } from "./LaptopScene";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SampleButton } from "./SampleButton";
import { cn } from "@/lib/format";

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.7, ease: [0.2, 0.7, 0.2, 1] as const },
};

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-paper/70 backdrop-blur-xl supports-[backdrop-filter]:bg-paper/60">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
          <a href="#how" className="hover:text-ink">How it works</a>
          <a href="#tour" className="hover:text-ink">Product tour</a>
          <a href="#features" className="hover:text-ink">Features</a>
          <a href="#playbook" className="hover:text-ink">Playbook</a>
          <a href="#pricing" className="hover:text-ink">Pricing</a>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <ButtonLink href="/login" variant="quiet" className="hidden sm:inline-flex">Sign in</ButtonLink>
          <ButtonLink href="/onboarding">Free audit</ButtonLink>
        </div>
      </nav>
    </header>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_60%_40%,black_20%,transparent_70%)]" />
      <div className="absolute right-[-10%] top-[10%] size-[520px] rounded-full bg-emerald-200/40 blur-[120px]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-4 px-4 pb-10 pt-12 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:pt-20">
        <div className="relative z-10">
          <motion.div {...reveal} className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 py-1 pl-1 pr-3 text-[13px] text-slate-600 shadow-sm">
            <span className="rounded-full bg-save-soft px-2 py-0.5 text-xs font-semibold text-emerald-800">Free</span>
            CSV audit · no bank login needed
          </motion.div>
          <motion.h1 {...reveal} transition={{ ...reveal.transition, delay: 0.08 }} className="mt-6 font-display text-[44px] font-semibold leading-[0.98] tracking-[-0.035em] text-ink sm:text-6xl lg:text-[72px]">
            Stop paying for software{" "}
            <span className="font-serif text-[1.08em] font-normal italic tracking-[-0.01em] text-save">nobody opens.</span>
          </motion.h1>
          <motion.p {...reveal} transition={{ ...reveal.transition, delay: 0.16 }} className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
            Drop in a card statement. SubRadar finds every SaaS tool, flags idle seats and duplicate apps, and warns you before renewals and trials charge you — in under a minute.
          </motion.p>
          <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.24 }} className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ButtonLink href="/onboarding" size="lg" variant="primary">
              Run my free audit <ArrowRight className="size-4" />
            </ButtonLink>
            <SampleButton />
          </motion.div>
          <motion.ul {...reveal} transition={{ ...reveal.transition, delay: 0.32 }} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-slate-500">
            {[
              [Lock, "CSV parsed in your browser"],
              [Zap, "Results in ~60 seconds"],
              [ShieldCheck, "No card required"],
            ].map(([Icon, t]) => {
              const I = Icon as typeof Lock;
              return (
                <li key={t as string} className="flex items-center gap-1.5"><I className="size-3.5 text-save" />{t as string}</li>
              );
            })}
          </motion.ul>
        </div>
        <LaptopScene />
      </div>
    </section>
  );
}

const VENDORS = ["Zoom", "Slack", "Figma", "AWS", "Notion", "HubSpot", "Adobe", "Asana", "Jira", "Salesforce", "Loom", "Canva", "Miro", "DocuSign", "1Password", "Datadog", "GitHub", "Calendly", "Monday", "ClickUp"];

export function Marquee() {
  return (
    <section className="border-y border-line bg-white py-6" aria-label="Vendors SubRadar recognizes">
      <div className="mx-auto flex max-w-7xl items-center gap-8 px-4 sm:px-6">
        <p className="hidden shrink-0 text-[13px] text-slate-500 md:block">Recognizes <b className="text-ink">48+</b> tools on sight</p>
        <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
          <div className="flex w-max animate-marquee gap-10 hover:[animation-play-state:paused]">
            {[...VENDORS, ...VENDORS].map((v, i) => (
              <span key={i} className="flex items-center gap-2 font-display text-lg font-semibold text-slate-400">
                <span className="size-1.5 rounded-full bg-save/60" />
                {v}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionHead({ eyebrow, title, accent, sub, center, dark }: { eyebrow: string; title: string; accent?: string; sub?: string; center?: boolean; dark?: boolean }) {
  return (
    <motion.div {...reveal} className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <p className={cn("text-[13px] font-semibold uppercase tracking-[.16em]", dark ? "text-emerald-400" : "text-save")}>{eyebrow}</p>
      <h2 className={cn("mt-3 font-display text-4xl font-semibold tracking-[-0.03em] sm:text-5xl", dark ? "text-white" : "text-ink")}>
        {title} {accent && <span className="font-serif font-normal italic">{accent}</span>}
      </h2>
      {sub && <p className={cn("mt-4 text-lg", dark ? "text-slate-400" : "text-slate-600")}>{sub}</p>}
    </motion.div>
  );
}

const CSV_ROWS = [
  ["03/02", "ZOOM.US 888-799-9666", "149.90", true],
  ["03/02", "SQ *BLUE BOTTLE COFFEE", "18.50", false],
  ["03/03", "SLACK T0123ABC DUBLIN", "562.50", true],
  ["03/04", "ASANA.COM", "329.00", true],
  ["03/05", "UBER *TRIP", "34.20", false],
  ["03/05", "CLICKUP SAN DIEGO", "120.00", true],
  ["03/06", "FIGMA* MONTHLY", "180.00", true],
] as const;

export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(-1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let t: ReturnType<typeof setInterval>;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      t = setInterval(() => setStep((s) => (s >= CSV_ROWS.length ? s : s + 1)), 380);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => (io.disconnect(), clearInterval(t));
  }, []);
  const done = step >= CSV_ROWS.length;

  return (
    <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-24 sm:px-6 lg:py-32">
      <SectionHead eyebrow="The 60-second audit" title="Two steps. Zero" accent="empty dashboards." sub="Skip the bank login and the integrations project. Export a CSV from your corporate card and see your waste immediately." />
      <div ref={ref} className="mt-14 grid gap-5 lg:grid-cols-2">
        <motion.div {...reveal} className="relative overflow-hidden rounded-3xl border border-line bg-white p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-ink text-sm font-semibold text-white">1</span>
            <div>
              <h3 className="font-display text-xl font-semibold">Upload a card or bank CSV</h3>
              <p className="text-sm text-slate-500">…or forward billing receipts to your SubRadar inbox.</p>
            </div>
          </div>
          <div className="relative mt-6 overflow-hidden rounded-2xl border border-line bg-slate-50 font-mono text-[12px]">
            {!done && <div className="pointer-events-none absolute inset-x-0 top-0 h-16 animate-scan bg-gradient-to-b from-transparent via-emerald-400/20 to-transparent" />}
            {CSV_ROWS.map(([d, desc, amt, saas], i) => (
              <div
                key={desc}
                className={cn(
                  "flex items-center gap-3 border-b border-line px-4 py-2.5 transition-all duration-500 last:border-0",
                  step > i && saas && "bg-emerald-50 text-emerald-900",
                  step > i && !saas && "text-slate-300 line-through",
                )}
              >
                <span className="text-slate-400">{d}</span>
                <span className="flex-1 truncate">{desc}</span>
                <span className="num">${amt}</span>
                <span className={cn("grid size-4 place-items-center rounded-full transition-all duration-300", step > i && saas ? "scale-100 bg-save text-white" : "scale-0")}>
                  <Check className="size-2.5" />
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.12 }} className="flex flex-col rounded-3xl border border-line bg-white p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-save text-sm font-semibold text-white">2</span>
            <div>
              <h3 className="font-display text-xl font-semibold">Get your instant waste report</h3>
              <p className="text-sm text-slate-500">Annualized burn, duplicates and upcoming renewals.</p>
            </div>
          </div>
          <div className={cn("mt-6 grid flex-1 gap-3 transition-all duration-700 sm:grid-cols-3", done ? "opacity-100" : "translate-y-3 opacity-30 blur-[2px]")}>
            <ReportStat label="Annualized SaaS burn" value={done ? <CountUp to={154699} format={(n) => "$" + Math.round(n).toLocaleString()} /> : "—"} />
            <ReportStat label="Duplicate alerts" value="3 PM tools" tone="risk" />
            <ReportStat label="Renewals in 30 days" value="9" tone="danger" />
          </div>
          <div className={cn("mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 transition-all delay-300 duration-700", done ? "opacity-100" : "opacity-0")}>
            <b>3 Project Management tools detected</b> — Asana, ClickUp and Trello overlap. Consolidating saves about <b className="num">$2,040/yr</b>.
          </div>
        </motion.div>
      </div>
    </section>
  );
}

const ReportStat = ({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "risk" | "danger" }) => (
  <div className={cn("rounded-2xl border p-4", tone === "risk" ? "border-amber-200 bg-amber-50/60" : tone === "danger" ? "border-rose-200 bg-rose-50/60" : "border-line bg-slate-50")}>
    <p className="text-xs text-slate-500">{label}</p>
    <p className={cn("num mt-2 text-2xl font-semibold", tone === "risk" ? "text-amber-700" : tone === "danger" ? "text-danger" : "text-ink")}>{value}</p>
  </div>
);

/* Bento adapted from 21st.dev "Bento Features" (sarmaasis): in-view chart draw, counter, typing demo. */
export function Bento() {
  const tile = "group relative overflow-hidden rounded-3xl border border-line bg-white p-6 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_20px_40px_-24px_rgba(15,23,42,.25)]";
  const [decision, setDecision] = useState<"keep" | "cut" | null>(null);
  const [typed, setTyped] = useState(0);
  const email = "leo@northwind.io";
  const reduce = useReducedMotion();
  const shown = reduce ? email.length + 10 : typed;
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setTyped((n) => (n >= email.length + 28 ? 0 : n + 1)), 120);
    return () => clearInterval(t);
  }, [reduce]);
  const tools = ["Figma", "Adobe Creative Cloud", "Miro", "Slack", "1Password"];

  return (
    <section id="features" className="scroll-mt-20 bg-white py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHead eyebrow="Starter · $49/mo" title="Turn the audit into" accent="a habit." sub="The free audit shows the leak. Starter plugs it: alerts before money moves, owners who answer in one click, and seats revoked the day someone leaves." />
        <div className="mt-14 grid auto-rows-[minmax(16rem,auto)] gap-4 md:grid-cols-3">
          <motion.div {...reveal} className={cn(tile, "flex flex-col justify-between md:col-span-2")}>
            <RenewalRadar />
            <TileText icon={BellRing} title="Staggered renewal & trial alerts" text="Email + Slack at 60, 30 and 7 days before annual renewals, and 3 days before a free trial converts." />
          </motion.div>

          <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.08 }} className={cn(tile, "flex flex-col justify-between")}>
            <div className="rounded-2xl border border-line bg-slate-50 p-4">
              <p className="text-xs text-slate-500">To: sam@northwind.io</p>
              <p className="mt-1 text-sm font-medium">Do we still need <b>Zoom</b>? Renews in 7 days.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => setDecision("keep")} className={cn("rounded-xl py-2 text-sm font-medium ring-1 transition", decision === "keep" ? "bg-save text-white ring-save" : "bg-white ring-line hover:ring-slate-300")}>Keep</button>
                <button onClick={() => setDecision("cut")} className={cn("rounded-xl py-2 text-sm font-medium ring-1 transition", decision === "cut" ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:ring-slate-300")}>Cut</button>
              </div>
              <p className={cn("mt-2 h-4 text-xs transition", decision ? "opacity-100" : "opacity-0")}>
                {decision === "cut" ? <span className="text-danger">Marked Cancel Pending · $3,600/yr</span> : <span className="text-save">Kept · finance notified</span>}
              </p>
            </div>
            <TileText icon={Scissors} title="Keep or Cut? in one click" text="Owners get a magic link. No login, no seat, no excuses." />
          </motion.div>

          <motion.div {...reveal} className={cn(tile, "flex flex-col justify-between bg-[radial-gradient(120%_80%_at_0%_0%,var(--color-emerald-50),var(--color-white)_60%)]")}>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-save">Savings realized</p>
              <p className="num mt-2 text-5xl font-semibold tracking-tight text-ink sm:text-6xl">$<CountUp to={6600} /></p>
              <p className="mt-1 text-sm text-slate-500">annualized, from cancelled tools and reclaimed seats</p>
            </div>
            <TileText icon={Zap} title="A counter your CFO will check" text="Every Cut books its annualized savings automatically." />
          </motion.div>

          <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.08 }} className={cn(tile, "flex flex-col justify-between")}>
            <div>
              <div className="flex items-center gap-2 rounded-xl border border-line bg-slate-50 px-3 py-2 font-mono text-[13px]">
                <UserMinus className="size-4 text-slate-400" />
                {email.slice(0, shown)}
                <span className="inline-block h-4 w-[2px] animate-pulse bg-ink" />
              </div>
              <ul className="mt-3 space-y-1.5">
                {tools.map((t, i) => (
                  <li key={t} className={cn("flex items-center gap-2 text-sm transition-all duration-300", shown > email.length + i * 2 ? "opacity-100" : "translate-x-2 opacity-0")}>
                    <span className="grid size-4 place-items-center rounded border border-line"><Check className="size-3 text-save" /></span>
                    Revoke {t}
                  </li>
                ))}
              </ul>
            </div>
            <TileText icon={UserMinus} title="Offboarding checklists" text="Type an email, get every seat that person holds." />
          </motion.div>

          <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.16 }} className={cn(tile, "flex flex-col justify-between")}>
            <div className="relative h-32">
              {["Asana", "ClickUp", "Trello"].map((t, i) => (
                <div key={t} className="absolute left-0 right-0 flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 shadow-sm transition-transform duration-500 group-hover:translate-y-0" style={{ top: i * 36, transform: `scale(${1 - (2 - i) * 0.04})`, zIndex: i }}>
                  <span className="font-medium">{t}</span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">Project Mgmt</span>
                </div>
              ))}
            </div>
            <TileText icon={Layers} title="Duplicate & shadow-IT detection" text="Three tools doing one job? You'll know on day one." />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function RenewalRadar() {
  const ref = useRef<SVGSVGElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const pins = [
    { x: 70, label: "60d", c: "#64748b" },
    { x: 250, label: "30d", c: "#d97706" },
    { x: 390, label: "7d", c: "#e11d48" },
    { x: 520, label: "Renews", c: "#0b1220" },
  ];
  return (
    <svg ref={ref} viewBox="0 0 560 150" className="h-40 w-full" fill="none" aria-hidden>
      <defs>
        <linearGradient id="rr" x1="0" x2="1"><stop stopColor="#059669" stopOpacity=".1" /><stop offset="1" stopColor="#e11d48" stopOpacity=".18" /></linearGradient>
      </defs>
      <rect x="20" y="62" width="520" height="26" rx="13" fill="url(#rr)" />
      <line x1="30" x2="530" y1="75" y2="75" stroke="#0b1220" strokeOpacity=".15" strokeDasharray="4 6" />
      <path d="M30 75 H530" stroke="#059669" strokeWidth="3" strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: seen ? 0 : 1, transition: "stroke-dashoffset 2s cubic-bezier(.2,.7,.2,1)" }} />
      {pins.map((p, i) => (
        <g key={p.label} style={{ opacity: seen ? 1 : 0, transform: seen ? "none" : "translateY(8px)", transition: `all .5s ${0.4 + i * 0.35}s` }}>
          <circle cx={p.x} cy="75" r="8" fill="white" stroke={p.c} strokeWidth="3" />
          <rect x={p.x - 34} y="22" width="68" height="26" rx="8" fill={p.c} />
          <text x={p.x} y="39" textAnchor="middle" fill="white" fontSize="12" fontFamily="var(--font-jetbrains)">{p.label}</text>
          <line x1={p.x} x2={p.x} y1="48" y2="66" stroke={p.c} strokeWidth="1.5" />
        </g>
      ))}
      <text x="30" y="122" fill="#64748b" fontSize="12" fontFamily="var(--font-hanken)">Salesforce · annual · $19,800</text>
      <text x="530" y="122" textAnchor="end" fill="#e11d48" fontSize="12" fontFamily="var(--font-hanken)">2 of 12 seats idle</text>
    </svg>
  );
}

const TileText = ({ icon: Icon, title, text }: { icon: typeof Mail; title: string; text: string }) => (
  <div className="mt-5">
    <h3 className="flex items-center gap-2 font-display text-[17px] font-semibold tracking-tight"><Icon className="size-4 text-save" />{title}</h3>
    <p className="mt-1 text-sm text-slate-500">{text}</p>
  </div>
);

export function Playbook() {
  const steps = [
    ["Day −12", "Invite the 6 people who'd use it daily. Set one success metric."],
    ["Day −7", "Active users under 50% of invited? Pause the rollout."],
    ["Day −3", "Owner gets the Keep/Cut link. Slack alert fires."],
    ["Day −1", "Last day to cancel without being billed."],
  ];
  return (
    <section id="playbook" className="light-island relative scroll-mt-20 overflow-hidden bg-ink py-24 text-white lg:py-32">
      <div className="absolute inset-0 opacity-[.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
      <div className="absolute -left-40 top-20 size-[480px] rounded-full bg-emerald-500/20 blur-[140px]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2">
        <div>
          <SectionHead dark eyebrow="Growth · $99/mo · Pro" title="A playbook built from" accent="how your team actually works." />
          <motion.p {...reveal} className="mt-5 max-w-xl text-lg text-slate-400">
            Grant read-only access to Google Workspace, Slack or your SSO. SubRadar maps who really uses what, then writes a plan for every tool: exact trial checkpoints, which seats to reclaim, when annual billing pays off, and how to get more from the tools you keep.
          </motion.p>
          <motion.ul {...reveal} className="mt-8 grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
            {["Trial checkpoints on exact dates", "Seat-level reclaim lists", "Monthly → annual timing", "Per-category usage tips"].map((t) => (
              <li key={t} className="flex items-center gap-2"><Check className="size-4 text-emerald-400" />{t}</li>
            ))}
          </motion.ul>
          <motion.p {...reveal} className="mt-6 flex items-center gap-2 text-[13px] text-slate-500"><Lock className="size-3.5" /> Unlocked only after an Admin grants access. Revoke any time.</motion.p>
        </div>
        <motion.div {...reveal} className="rounded-3xl border border-white/10 bg-white/[.04] p-6 backdrop-blur sm:p-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Trial playbook</p>
              <p className="mt-1 font-display text-2xl font-semibold">ChatGPT Team</p>
            </div>
            <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs font-medium text-rose-300">Converts in 4 days</span>
          </div>
          <ol className="relative mt-8 space-y-6 border-l border-white/10 pl-6">
            {steps.map(([d, t], i) => (
              <motion.li key={d} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.15 }} className="relative">
                <span className={cn("absolute -left-[31px] top-1 size-3 rounded-full ring-4 ring-ink", i === 2 ? "bg-amber-400" : i === 3 ? "bg-rose-400" : "bg-emerald-400")} />
                <p className="num text-xs text-slate-500">{d}</p>
                <p className="mt-0.5 text-[15px] text-slate-200">{t}</p>
              </motion.li>
            ))}
          </ol>
          <div className="mt-8 flex items-center justify-between rounded-2xl bg-emerald-500/10 px-4 py-3 text-sm">
            <span className="text-emerald-300">Reclaim 4 idle seats</span>
            <span className="num font-semibold text-emerald-300">+$1,200/yr</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

const PLANS = [
  { name: "CSV Audit", price: "$0", note: "free forever", cta: "Run free audit", href: "/onboarding", features: ["Card/bank CSV + receipt import", "Smart vendor detection (48+ tools)", "Annualized burn & waste report", "Duplicate category alerts", "Renewals in the next 30 days"] },
  { name: "Starter", price: "$49", note: "/month · 14-day trial", cta: "Start free trial", href: "/login?plan=starter", featured: true, features: ["Everything in CSV Audit", "60/30/7-day renewal alerts", "3-day trial conversion alerts", "Email + Slack webhooks", "Owner Keep/Cut magic links", "Offboarding checklists", "CSV & board-ready PDF export"] },
  { name: "Growth", price: "$99", note: "/month · 14-day trial", cta: "Start free trial", href: "/login?plan=growth", features: ["Everything in Starter", "Pro Usage Playbook", "Google Workspace, Slack & SSO usage data", "Department Owner & Viewer roles", "Savings realized reporting"] },
];

export function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-24 sm:px-6 lg:py-32">
      <SectionHead center eyebrow="Pricing" title="Free to find it." accent="$49 to fix it." sub="Most teams recover the annual cost of SubRadar from the first cancelled seat." />
      <div className="mt-14 grid gap-5 lg:grid-cols-3">
        {PLANS.map((p, i) => (
          <motion.div
            key={p.name}
            {...reveal}
            transition={{ ...reveal.transition, delay: i * 0.08 }}
            className={cn("relative flex flex-col rounded-3xl border p-7", p.featured ? "border-ink bg-ink text-white shadow-[0_30px_60px_-30px_rgba(11,18,32,.6)] lg:-translate-y-3" : "border-line bg-white")}
          >
            {p.featured && <span className="absolute -top-3 left-7 rounded-full bg-save px-3 py-1 text-xs font-semibold text-white">Most teams start here</span>}
            <h3 className="font-display text-lg font-semibold">{p.name}</h3>
            <p className="mt-4 flex items-baseline gap-1.5">
              <span className="num text-5xl font-semibold tracking-tight">{p.price}</span>
              <span className={cn("text-sm", p.featured ? "text-slate-400" : "text-slate-500")}>{p.note}</span>
            </p>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5"><Check className={cn("mt-0.5 size-4 shrink-0", p.featured ? "text-emerald-400" : "text-save")} />{f}</li>
              ))}
            </ul>
            <ButtonLink href={p.href} variant={p.featured ? "save" : "ghost"} className="mt-8 w-full">{p.cta}</ButtonLink>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

const FAQS = [
  ["Do I need to connect my bank?", "No. Export a CSV from your card or bank (Brex, Ramp, Amex, Chase, Mercury and most others work) or forward billing receipts. The free audit parses the CSV in your browser."],
  ["How does Keep/Cut work without a login?", "Each link is signed and tied to one tool and one owner, and it expires 7 days after the renewal date. The owner clicks Keep or Cut and the tool's status updates for your finance team."],
  ["What does the Usage Playbook need access to?", "Read-only sign-in activity from Google Workspace, Slack or your SSO provider. An Admin grants it, and can revoke it at any time. Without it, the rest of SubRadar still works."],
  ["Who is SubRadar for?", "Startups and SMBs with 15–150 people, where SaaS is bought on corporate cards and nobody owns the full list."],
  ["Can I cancel?", "Yes, any time from the billing portal. Your audit and inventory stay available on the free plan."],
];

export function Faq() {
  return (
    <section className="border-t border-line bg-white py-24">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
        <SectionHead eyebrow="FAQ" title="Questions finance" accent="always asks." />
        <div className="divide-y divide-line border-y border-line">
          {FAQS.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown className="size-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 max-w-2xl text-slate-600">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="px-4 py-20 sm:px-6">
      <motion.div {...reveal} className="light-island relative mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-[linear-gradient(135deg,#064e3b,#059669)] px-6 py-16 text-center text-white sm:px-12">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:18px_18px] [mask-image:radial-gradient(circle_at_center,black,transparent_70%)]" />
        <ScanLine className="relative mx-auto size-10 text-emerald-200" />
        <h2 className="relative mx-auto mt-5 max-w-2xl font-display text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
          Your card statement already knows. <span className="font-serif font-normal italic">Ask it.</span>
        </h2>
        <p className="relative mx-auto mt-4 max-w-lg text-emerald-100">Upload one CSV and see your annualized SaaS burn, duplicates and next 30 days of renewals.</p>
        <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/onboarding" size="lg" variant="ghost" className="bg-white">
            <FileSpreadsheet className="size-4 text-save" /> Upload a CSV — free
          </ButtonLink>
          <SampleButton dark />
        </div>
      </motion.div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 text-sm text-slate-500 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-4">
          <Logo />
          <span>© {new Date().getFullYear()} SubRadar</span>
        </div>
        <nav className="flex flex-wrap gap-6">
          <Link href="/legal/privacy" className="hover:text-ink">Privacy</Link>
          <Link href="/legal/terms" className="hover:text-ink">Terms</Link>
          <Link href="/legal/dpa" className="hover:text-ink">DPA</Link>
          <Link href="/legal/security" className="hover:text-ink">Security</Link>
        </nav>
      </div>
    </footer>
  );
}
