"use client";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { BellRing, CalendarClock, Check, Scissors } from "lucide-react";
import { CountUp } from "@/components/ui";

const W = 560; // lid + base width
const H = 352; // lid height
const D = 360; // base depth

/**
 * Pure CSS 3D laptop (no WebGL): lid opens on load, scene tilts toward the cursor,
 * and four floating objects sit at different depths so the tilt reads as parallax.
 * Scrolling past the hero swings the camera and pushes the objects further apart.
 */
export function LaptopScene() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const ry = useSpring(mx, { stiffness: 60, damping: 18 });
  const rx = useSpring(my, { stiffness: 60, damping: 18 });
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const progress = useSpring(scrollYProgress, { stiffness: 80, damping: 20 });
  const camY = useTransform(progress, [0, 1], [0, reduce ? 0 : 22]);
  const camX = useTransform(progress, [0, 1], [0, reduce ? 0 : -14]);
  const spread = useTransform(progress, [0, 1], [0, reduce ? 0 : 1.2]);

  return (
    <div
      ref={ref}
      className="relative h-[380px] w-full select-none sm:h-[500px] lg:h-[600px]"
      onPointerMove={(e) => {
        if (reduce) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width - 0.5) * 14);
        my.set(-((e.clientY - r.top) / r.height - 0.5) * 9);
      }}
      onPointerLeave={() => (mx.set(0), my.set(0))}
      aria-hidden
    >
      <div className="absolute inset-0 grid place-items-center [perspective:2000px]">
        <motion.div style={{ rotateY: ry, rotateX: rx }} className="preserve-3d">
          <motion.div style={{ rotateY: camY, rotateX: camX }} className="preserve-3d">
          <div
            className="preserve-3d relative origin-center -translate-x-[70px] scale-[.52] sm:translate-x-0 sm:scale-[.7] lg:scale-[.82] xl:scale-[.9]"
            style={{ width: W, height: H, transform: "translateY(-70px) rotateX(26deg) rotateY(-22deg) rotateZ(1deg)" }}
          >
            {/* ---------- base ---------- */}
            <div className="preserve-3d absolute left-0 origin-top" style={{ top: H, width: W, height: D, transform: "rotateX(-88deg)" }}>
              <RadarFloor />
              <div className="absolute -inset-8 rounded-[60px] bg-black/30 blur-3xl" style={{ transform: "translateZ(-20px)" }} />
              <div className="absolute inset-0 rounded-b-[28px] rounded-t-[6px] bg-[linear-gradient(180deg,var(--lap-hi),var(--lap-lo))] shadow-[inset_0_1px_0_var(--lap-shine),inset_0_-2px_0_var(--lap-edge)]">
                <div className="mx-auto h-3 w-[86%] rounded-b-lg bg-[linear-gradient(#9aa4b2,#c7ced7)]" />
                <div className="mx-auto mt-5 grid w-[88%] grid-cols-14 gap-[5px] rounded-xl bg-black/20 p-2.5 shadow-[inset_0_1px_3px_rgba(15,23,42,.25)]" style={{ gridTemplateColumns: "repeat(14,1fr)" }}>
                  {Array.from({ length: 70 }, (_, i) => (
                    <span key={i} className={`h-[22px] rounded-[5px] bg-[linear-gradient(#1f2937,#111827)] shadow-[0_1px_0_#475569_inset] ${i === 63 ? "col-span-6" : ""}`} />
                  ))}
                </div>
                <div className="mx-auto mt-5 h-[96px] w-[38%] rounded-xl bg-[linear-gradient(180deg,var(--lap-hi),var(--lap-lo))] shadow-[inset_0_1px_2px_rgba(0,0,0,.25),0_1px_0_var(--lap-shine)]" />
              </div>
              {/* front lip gives the slab thickness */}
              <div className="absolute bottom-0 left-[3%] h-[14px] w-[94%] origin-bottom rounded-b-xl bg-[linear-gradient(var(--lap-edge),var(--lap-lip))]" style={{ transform: "rotateX(-90deg)" }} />
            </div>

            {/* ---------- lid ---------- */}
            <motion.div
              className="preserve-3d absolute inset-0 origin-bottom"
              initial={{ rotateX: reduce ? -4 : 86 }}
              animate={{ rotateX: -4 }}
              transition={{ delay: 0.35, duration: 1.6, ease: [0.2, 0.75, 0.2, 1] }}
            >
              {/* back (visible while closed) */}
              <div className="backface-hidden absolute inset-0 grid place-items-center rounded-[22px] bg-[linear-gradient(135deg,var(--lap-hi),var(--lap-lo))]" style={{ transform: "rotateY(180deg)" }}>
                <div className="size-14 rounded-2xl bg-white/60 shadow-inner" />
              </div>
              {/* screen */}
              <div className="backface-hidden absolute inset-0 rounded-[22px] bg-[#0b1220] p-[11px] pb-[18px] shadow-[0_0_0_1px_#334155_inset]">
                <div className="relative h-full overflow-hidden rounded-[10px] bg-paper">
                  <MiniDashboard />
                  <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,var(--glare))_0%,transparent_32%,transparent_70%,rgba(255,255,255,.12)_100%)]" />
                </div>
              </div>
            </motion.div>

            {/* ---------- floating objects at different depths ---------- */}
            <Floater z={200} x={-70} y={420} rot="rotateY(18deg) rotateZ(-8deg)" delay={0} spread={spread}>
              <CorporateCard />
            </Floater>
            <Floater z={-180} x={520} y={-40} rot="rotateY(20deg) rotateZ(6deg)" delay={1.4} slow spread={spread}>
              <Receipt />
            </Floater>
            <Floater z={240} x={500} y={440} rot="rotateY(22deg)" delay={0.7} spread={spread}>
              <AlertToast />
            </Floater>
            <Floater z={90} x={-130} y={-40} rot="rotateY(18deg) rotateZ(-4deg)" delay={2.1} slow spread={spread}>
              <CalendarChip />
            </Floater>
          </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

function Floater({ z, x, y, rot, delay, slow, spread, children }: { z: number; x: number; y: number; rot: string; delay: number; slow?: boolean; spread: MotionValue<number>; children: React.ReactNode }) {
  // Push each object outward from the laptop's centre as the page scrolls.
  const dx = useTransform(spread, (s) => (x - W / 2) * s * 0.35);
  const dy = useTransform(spread, (s) => (y - H / 2) * s * 0.25);
  const dz = useTransform(spread, (s) => Math.sign(z || 1) * 140 * s);
  return (
    <motion.div
      className="preserve-3d absolute left-0 top-0"
      style={{ transform: `translate3d(${x}px, ${y}px, ${z}px) ${rot}` }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.2 + delay * 0.25, duration: 0.8 }}
    >
      <motion.div style={{ x: dx, y: dy, z: dz }} className="preserve-3d">
      <div className={slow ? "animate-float-slow" : "animate-float"} style={{ animationDelay: `${delay}s` }}>
        {children}
      </div>
      </motion.div>
    </motion.div>
  );
}

/** Radar dial the laptop sits on: range rings, a rotating sweep, and blips for flagged subscriptions. */
function RadarFloor() {
  const blips = [
    { x: 74, y: 24, c: "#fb7185", d: 0 },
    { x: 86, y: 46, c: "#f59e0b", d: 1.1 },
    { x: 80, y: 74, c: "#fb7185", d: 2.3 },
    { x: 58, y: 88, c: "#34d399", d: 1.7 },
  ];
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 size-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ transform: "translate(-50%,-50%) translateZ(-34px)" }}>
      <div className="absolute inset-0 rounded-full [background:repeating-radial-gradient(circle,transparent_0_88px,rgb(16_185_129/.22)_88px_90px)] [mask-image:radial-gradient(circle,black_45%,transparent_70%)]" />
      <div className="absolute inset-0 rounded-full [background:linear-gradient(rgb(16_185_129/.15),rgb(16_185_129/.15))_center/2px_100%_no-repeat,linear-gradient(rgb(16_185_129/.15),rgb(16_185_129/.15))_center/100%_2px_no-repeat] [mask-image:radial-gradient(circle,black_40%,transparent_68%)]" />
      <div className="absolute inset-0 animate-[sweep_6s_linear_infinite] rounded-full [background:conic-gradient(from_0deg,rgb(16_185_129/.38),rgb(16_185_129/.08)_40deg,transparent_70deg)] [mask-image:radial-gradient(circle,black_30%,transparent_66%)]" />
      {blips.map((b, i) => (
        <span key={i} className="absolute size-4 -translate-x-1/2 -translate-y-1/2" style={{ left: `${b.x}%`, top: `${b.y}%` }}>
          <span className="absolute inset-0 rounded-full" style={{ background: b.c, boxShadow: `0 0 24px ${b.c}` }} />
          <span className="absolute -inset-3 animate-[ping-ring_2.4s_ease-out_infinite] rounded-full border-2" style={{ borderColor: b.c, animationDelay: `${b.d}s` }} />
        </span>
      ))}
    </div>
  );
}

function CorporateCard() {
  return (
    <div className="light-island relative h-[150px] w-[240px] overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#064e3b_0%,#059669_55%,#34d399_120%)] p-4 text-white shadow-[0_30px_60px_-20px_rgba(6,78,59,.7)]">
      <div className="absolute -right-10 -top-12 size-40 rounded-full bg-white/10" />
      <div className="absolute -bottom-16 -left-6 size-44 rounded-full bg-black/10" />
      <div className="relative flex items-center justify-between">
        <span className="font-display text-sm font-semibold">Corporate</span>
        <span className="text-[10px] uppercase tracking-[.2em] text-white/70">Visa</span>
      </div>
      <div className="relative mt-5 h-7 w-10 rounded-md bg-[linear-gradient(135deg,#fde68a,#d97706)] opacity-90" />
      <div className="num relative mt-4 text-[15px] tracking-[.18em]">•••• •••• •••• 4411</div>
    </div>
  );
}

function Receipt() {
  return (
    <div className="w-[190px] bg-white px-4 pb-6 pt-4 font-mono text-[11px] text-slate-600 shadow-[0_24px_50px_-18px_rgba(15,23,42,.45)] [clip-path:polygon(0_0,100%_0,100%_calc(100%-8px),92%_100%,84%_calc(100%-8px),76%_100%,68%_calc(100%-8px),60%_100%,52%_calc(100%-8px),44%_100%,36%_calc(100%-8px),28%_100%,20%_calc(100%-8px),12%_100%,4%_calc(100%-8px),0_100%)]">
      <div className="mb-2 text-center font-display text-[13px] font-semibold text-ink">RECEIPT</div>
      <div className="flex justify-between"><span>ASANA.COM</span><span>$329.00</span></div>
      <div className="flex justify-between"><span>CLICKUP</span><span>$120.00</span></div>
      <div className="flex justify-between"><span>TRELLO*</span><span>$50.00</span></div>
      <div className="my-2 border-t border-dashed border-slate-300" />
      <div className="inline-block -rotate-6 rounded border-2 border-amber-500 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-600">3× project mgmt</div>
    </div>
  );
}

function AlertToast() {
  return (
    <div className="w-[250px] rounded-2xl border border-white/60 bg-white/85 p-3.5 shadow-[0_30px_60px_-20px_rgba(15,23,42,.45)] backdrop-blur-xl">
      <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
        <span className="grid size-5 place-items-center rounded-md bg-amber-100 text-amber-600"><BellRing className="size-3" /></span>
        #finance-alerts · now
      </div>
      <p className="mt-2 text-[13px] leading-snug text-ink">
        <b>Zoom</b> renews in <b className="text-risk">7 days</b> · 6 of 20 seats used
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] font-medium">
        <span className="flex items-center justify-center gap-1 rounded-lg bg-slate-100 py-1.5 text-slate-700"><Check className="size-3" /> Keep</span>
        <span className="flex items-center justify-center gap-1 rounded-lg bg-ink py-1.5 text-white"><Scissors className="size-3" /> Cut</span>
      </div>
    </div>
  );
}

function CalendarChip() {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 pr-4 shadow-[0_24px_50px_-18px_rgba(15,23,42,.4)]">
      <div className="overflow-hidden rounded-xl text-center ring-1 ring-line">
        <div className="bg-danger px-3 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">Trial</div>
        <div className="num px-3 py-1 text-xl font-semibold text-ink">3d</div>
      </div>
      <div className="text-[12px] leading-tight">
        <div className="font-semibold text-ink">ChatGPT Team</div>
        <div className="flex items-center gap-1 text-slate-500"><CalendarClock className="size-3" /> converts Friday</div>
      </div>
    </div>
  );
}

function MiniDashboard() {
  const rows = [
    ["Salesforce", "$19,800", "Review", "amber"],
    ["HubSpot", "$5,017", "Duplicate", "rose"],
    ["Slack", "$6,750", "Active", "emerald"],
    ["Asana", "$3,948", "Duplicate", "rose"],
    ["Figma", "$6,480", "Active", "emerald"],
  ] as const;
  const tone = { amber: "bg-amber-100 text-amber-700", rose: "bg-rose-100 text-rose-700", emerald: "bg-emerald-100 text-emerald-700" };
  return (
    <div className="flex h-full text-[10px]">
      <aside className="w-[92px] shrink-0 border-r border-line bg-white p-2.5">
        <div className="mb-3 flex items-center gap-1.5 font-display text-[11px] font-semibold"><span className="size-3 rounded bg-ink" /> SubRadar</div>
        {["Overview", "Inventory", "Alerts", "Offboarding", "Playbook"].map((t, i) => (
          <div key={t} className={`mb-1 rounded-md px-2 py-1 ${i === 0 ? "bg-slate-100 font-medium text-ink" : "text-slate-500"}`}>{t}</div>
        ))}
      </aside>
      <div className="flex-1 p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="font-display text-[12px] font-semibold">Northwind Labs</span>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-medium text-emerald-700">Saved $6,600</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Kpi label="Annual burn" value={<CountUp to={154699} format={(n) => "$" + Math.round(n).toLocaleString()} duration={2200} />} />
          <Kpi label="Waste found" value={<span className="text-danger"><CountUp to={42800} format={(n) => "$" + Math.round(n).toLocaleString()} duration={2400} /></span>} />
          <Kpi label="Renew ≤30d" value="9 tools" accent />
        </div>
        <svg viewBox="0 0 300 50" className="mt-2.5 h-10 w-full" preserveAspectRatio="none">
          <path d="M0 40 C30 38 50 30 80 32 S130 18 160 22 S220 8 250 12 S290 6 300 4" fill="none" stroke="#059669" strokeWidth="2" pathLength={1} className="[stroke-dasharray:1] [stroke-dashoffset:1] animate-[draw_2.4s_1.6s_ease-out_forwards]" />
        </svg>
        <div className="mt-1.5 overflow-hidden rounded-lg border border-line bg-white">
          {rows.map(([v, c, s, t], i) => (
            <div key={v} className={`flex items-center justify-between px-2.5 py-[5px] ${i ? "border-t border-line" : ""} ${i === 1 ? "bg-rose-50/60" : ""}`}>
              <span className="flex items-center gap-1.5 font-medium text-ink"><span className="grid size-4 place-items-center rounded bg-slate-100 text-[8px]">{v[0]}</span>{v}</span>
              <span className="num text-slate-500">{c}</span>
              <span className={`rounded-full px-1.5 py-px text-[8px] font-medium ${tone[t]}`}>{s}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const Kpi = ({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) => (
  <div className={`rounded-lg border p-2 ${accent ? "border-amber-200 bg-amber-50" : "border-line bg-white"}`}>
    <div className="text-[8px] uppercase tracking-wider text-slate-500">{label}</div>
    <div className="num mt-0.5 text-[13px] font-semibold text-ink">{value}</div>
  </div>
);
