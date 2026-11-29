export const usd = (n: number, compact = false) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: compact || Math.abs(n) >= 1000 ? 0 : 2, notation: compact ? "compact" : "standard" }).format(n);

export const fmtDate = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
