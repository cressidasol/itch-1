"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/format";
import type { Status } from "@/lib/types";

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-display text-[19px] font-semibold tracking-tight", dark ? "text-white" : "text-ink")}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="9" fill="currentColor" className={dark ? "text-white" : "text-ink"} />
        <circle cx="16" cy="16" r="9" fill="none" stroke="#34d399" strokeOpacity=".35" strokeWidth="1.5" className={dark ? "" : ""} />
        <circle cx="16" cy="16" r="4.5" fill="none" stroke="#34d399" strokeOpacity=".6" strokeWidth="1.5" />
        <path d="M16 16 L23 9" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
        <circle cx="21.5" cy="19.5" r="1.8" fill="#fbbf24" />
      </svg>
      SubRadar
    </Link>
  );
}

const variants = {
  primary: "bg-ink text-white hover:bg-slate-800 shadow-[0_1px_0_rgba(255,255,255,.15)_inset,0_8px_24px_-8px_rgba(11,18,32,.5)]",
  save: "bg-save text-white hover:bg-emerald-700 shadow-[0_8px_24px_-10px_rgba(5,150,105,.7)]",
  ghost: "bg-white text-ink ring-1 ring-line hover:ring-slate-300 hover:bg-slate-50",
  danger: "bg-white text-danger ring-1 ring-rose-200 hover:bg-danger-soft",
  quiet: "text-slate-600 hover:text-ink hover:bg-slate-100",
};

type BtnProps = { variant?: keyof typeof variants; size?: "sm" | "md" | "lg"; loading?: boolean } & ComponentProps<"button">;

export function Button({ variant = "primary", size = "md", loading, className, children, disabled, ...p }: BtnProps) {
  return (
    <button
      {...p}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none",
        size === "sm" ? "h-8 px-3 text-[13px]" : size === "lg" ? "h-12 px-6 text-[15px]" : "h-10 px-4 text-sm",
        variants[variant],
        className,
      )}
    >
      {loading && <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant = "primary", size = "md", className, ...p }: { variant?: keyof typeof variants; size?: "md" | "lg" } & ComponentProps<typeof Link>) {
  return (
    <Link
      {...p}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 active:scale-[.98]",
        size === "lg" ? "h-12 px-6 text-[15px]" : "h-10 px-4 text-sm",
        variants[variant],
        className,
      )}
    />
  );
}

const statusStyle: Record<Status, string> = {
  Active: "bg-save-soft text-emerald-800",
  "Review Needed": "bg-risk-soft text-amber-800",
  "Cancel Pending": "bg-danger-soft text-rose-700",
  Cancelled: "bg-slate-100 text-slate-500 line-through",
};

export const StatusPill = ({ status }: { status: Status }) => (
  <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", statusStyle[status])}>
    <span className="size-1.5 rounded-full bg-current opacity-70" />
    {status}
  </span>
);

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-slate-700">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-danger" role="alert">{error}</span> : hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "h-10 w-full rounded-xl border border-line bg-white px-3 text-sm text-ink placeholder:text-slate-400 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-rose-500/10";

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={cn(
        "m-auto w-[calc(100%-2rem)] rounded-2xl border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-slate-950/40 backdrop:backdrop-blur-sm open:animate-[pop_.2s_ease-out]",
        wide ? "max-w-2xl" : "max-w-lg",
      )}
    >
      {open && (
        <div className="p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
            <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-ink" aria-label="Close">
              <X className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

/** Eased count-up that starts when scrolled into view. */
export function CountUp({ to, format = (n) => Math.round(n).toLocaleString("en-US"), duration = 1400 }: { to: number; format?: (n: number) => string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(to);
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / duration);
        setN(to * (1 - (1 - p) ** 4));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => (io.disconnect(), cancelAnimationFrame(raf));
  }, [to, duration]);
  return <span ref={ref}>{format(n)}</span>;
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cn("animate-pulse rounded-xl bg-slate-200/70", className)} />;
