import { OVERLAP_CATEGORIES, SAAS_HINTS, VENDORS, type VendorDef } from "./vendors.ts";
import type { Cycle } from "./types.ts";

export interface Txn {
  date: string; // yyyy-mm-dd
  descriptor: string;
  amount: number; // positive = money out
}

export interface Detected {
  vendor: string;
  category: string;
  domain?: string;
  known: boolean;
  charges: Txn[];
  cycle: Cycle;
  lastAmount: number;
  monthlyCost: number;
  lastCharge: string;
  nextRenewal: string;
}

/** RFC 4180-ish: quoted fields, escaped quotes, CRLF, embedded newlines. */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === "," || c === ";" || c === "\t") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");

export function parseDate(raw: string): string | null {
  const s = raw.trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (m) {
    // US card exports dominate; treat as DD/MM only when the first part can't be a month.
    let [a, b] = [+m[1], +m[2]];
    if (a > 12) [a, b] = [b, a];
    const y = +m[3] < 100 ? 2000 + +m[3] : +m[3];
    return iso(y, a, b);
  }
  m = s.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (m && MONTHS.includes(m[1].toLowerCase())) return iso(+m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2]);
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4})/);
  if (m && MONTHS.includes(m[2].toLowerCase())) return iso(+m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]);
  return null;
}

function iso(y: number, mo: number, d: number): string | null {
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1) return null;
  return dt.toISOString().slice(0, 10);
}

/** "$1,234.50" | "(45.00)" | "-45" | "45.00 USD" → signed number. */
export function parseAmount(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  const neg = /^\(.*\)$/.test(s) || /^-/.test(s) || /-$/.test(s);
  const n = parseFloat(s.replace(/[^\d.]/g, ""));
  if (!isFinite(n)) return null;
  return neg ? -n : n;
}

export interface ExtractResult {
  txns: Txn[];
  skipped: number;
  error?: string;
}

export function extractTransactions(rows: string[][]): ExtractResult {
  if (rows.length < 2) return { txns: [], skipped: 0, error: "The file needs a header row and at least one transaction." };
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const find = (re: RegExp) => header.findIndex((h) => re.test(h));
  const dateCol = find(/date|posted|time/);
  const descCol = find(/desc|merchant|payee|vendor|name|memo|details|narrative/);
  const debitCol = find(/debit|withdrawal|charge|money out/);
  const amountCol = find(/amount|value|total/);
  if (dateCol < 0 || descCol < 0 || (amountCol < 0 && debitCol < 0)) {
    return { txns: [], skipped: 0, error: "Couldn't find Date, Description and Amount columns. Rename your headers or use the template." };
  }
  // With a single signed column, spend is whichever sign dominates (cards: +, banks: −).
  const signed = rows.slice(1).map((r) => parseAmount(r[amountCol] ?? "") ?? 0);
  const spendIsNegative = debitCol < 0 && signed.filter((n) => n < 0).length > signed.filter((n) => n > 0).length;

  const txns: Txn[] = [];
  let skipped = 0;
  for (const r of rows.slice(1)) {
    const date = parseDate(r[dateCol] ?? "");
    const descriptor = (r[descCol] ?? "").trim();
    let amt = debitCol >= 0 ? parseAmount(r[debitCol] ?? "") : parseAmount(r[amountCol] ?? "");
    if (amt !== null && debitCol >= 0) amt = Math.abs(amt);
    else if (amt !== null && spendIsNegative) amt = -amt;
    if (!date || !descriptor || amt === null || amt <= 0) { skipped++; continue; }
    txns.push({ date, descriptor, amount: Math.round(amt * 100) / 100 });
  }
  return { txns, skipped };
}

export function normalizeMerchant(desc: string): string {
  return desc
    .toUpperCase()
    .replace(/^(SQ|TST|PAYPAL|PP|SP|DD|POS|ACH|CKCD|DEBIT|PURCHASE)\s*\*?\s*/g, "")
    .replace(/HTTPS?:\/\/|WWW\./g, "")
    .replace(/\.(COM|IO|SO|APP|US|CO|NET|ORG)\b/g, " COM")
    .replace(/[*#]/g, " ")
    .replace(/\b[A-Z0-9]*\d[A-Z0-9]*\b/g, " ") // reference numbers, phone numbers
    .replace(/\b(INC|LLC|LTD|CORP|CO|GMBH|BV|PTE|USA?|CA|NY|SF|SAN FRANCISCO|DUBLIN|IE|IRL|GB)\b/g, " ")
    .replace(/[^A-Z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Tests the normalized descriptor, then the raw one (normalizing strips digits, e.g. "1PASSWORD"). */
export function matchVendor(descriptor: string): VendorDef | undefined {
  const norm = normalizeMerchant(descriptor);
  const raw = descriptor.toUpperCase();
  return VENDORS.find((v) => v.match.test(norm)) ?? VENDORS.find((v) => v.match.test(raw));
}

const DAY = 86_400_000;
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export function addCycle(dateIso: string, cycle: Cycle, times = 1): string {
  const d = new Date(dateIso + "T00:00:00Z");
  if (cycle === "Annual") d.setUTCFullYear(d.getUTCFullYear() + times);
  else d.setUTCMonth(d.getUTCMonth() + times);
  return d.toISOString().slice(0, 10);
}

export function detectSubscriptions(txns: Txn[], today = new Date().toISOString().slice(0, 10)): Detected[] {
  const groups = new Map<string, { def?: VendorDef; label: string; charges: Txn[] }>();
  for (const t of txns) {
    const norm = normalizeMerchant(t.descriptor);
    const def = matchVendor(t.descriptor);
    if (!norm && !def) continue;
    const key = def?.name ?? norm.split(" ").slice(0, 2).join(" ");
    const g = groups.get(key) ?? { def, label: def?.name ?? titleCase(key), charges: [] };
    g.charges.push(t);
    groups.set(key, g);
  }

  const out: Detected[] = [];
  for (const g of groups.values()) {
    const charges = g.charges.sort((a, b) => a.date.localeCompare(b.date));
    const gaps = charges.slice(1).map((c, i) => days(charges[i].date, c.date));
    const medianGap = gaps.length ? gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)] : 0;
    const last = charges[charges.length - 1];

    if (!g.def) {
      // Unknown merchant: keep only if it behaves like a subscription (steady amount, steady cadence).
      const steady = charges.length >= 2 && charges.every((c) => Math.abs(c.amount - last.amount) / last.amount < 0.15);
      const cadence = (medianGap >= 26 && medianGap <= 35) || (medianGap >= 350 && medianGap <= 380);
      const hinted = SAAS_HINTS.test(normalizeMerchant(last.descriptor));
      if (!(steady && cadence && (hinted || charges.length >= 3))) continue;
    }

    const annualHint = /ANNUAL|YEARLY|\bYR\b|12\s*MO/i.test(last.descriptor);
    const cycle: Cycle =
      medianGap > 300 || (charges.length === 1 && (annualHint || (last.amount >= 1000 && g.def?.category !== "Cloud Infrastructure")))
        ? "Annual"
        : "Monthly";

    let next = addCycle(last.date, cycle);
    while (next < today) next = addCycle(next, cycle);

    out.push({
      vendor: g.label,
      category: g.def?.category ?? "Other Software",
      domain: g.def?.domain,
      known: !!g.def,
      charges,
      cycle,
      lastAmount: last.amount,
      monthlyCost: Math.round((cycle === "Annual" ? last.amount / 12 : last.amount) * 100) / 100,
      lastCharge: last.date,
      nextRenewal: next,
    });
  }
  return out.sort((a, b) => b.monthlyCost - a.monthlyCost);
}

export function findDuplicates<T extends { vendor: string; category: string }>(items: T[]) {
  const by = new Map<string, string[]>();
  for (const i of items) {
    if (!OVERLAP_CATEGORIES.has(i.category)) continue;
    by.set(i.category, [...(by.get(i.category) ?? []), i.vendor]);
  }
  return [...by.entries()].filter(([, v]) => v.length > 1)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([category, vendors]) => ({ category, vendors }));
}

/** Pulls vendor, amount and date out of a pasted/forwarded billing email. */
export function parseReceipt(text: string, today = new Date().toISOString().slice(0, 10)): Txn | null {
  const def = matchVendor(text.slice(0, 4000));
  const amt =
    text.match(/(?:total|amount (?:paid|due|charged)|charged|you paid)[^$€£\d]{0,30}[$€£]?\s?([\d,]+\.\d{2})/i) ??
    text.match(/[$€£]\s?([\d,]+\.\d{2})/);
  if (!def || !amt) return null;
  const dateMatch = text.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4}|[A-Z][a-z]{2,8}\.? \d{1,2},? \d{4})\b/);
  const annual = /annual|yearly|per year|\/yr|12 months/i.test(text);
  return {
    date: (dateMatch && parseDate(dateMatch[1])) || today,
    descriptor: `${def.name.toUpperCase()}${annual ? " ANNUAL" : ""}`,
    amount: parseFloat(amt[1].replace(/,/g, "")),
  };
}

function titleCase(s: string) {
  return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}
