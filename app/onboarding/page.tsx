"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertTriangle, ArrowLeft, ArrowRight, CalendarClock, Check, Copy, Download, FileSpreadsheet, Inbox, Layers, Mail, TrendingUp, Upload } from "lucide-react";
import { Button, Field, Logo, inputCls } from "@/components/ui";
import { SampleButton } from "@/components/landing/SampleButton";
import { detectSubscriptions, extractTransactions, findDuplicates, parseCSV, parseReceipt, type Detected, type Txn } from "@/lib/parser";
import { daysUntil } from "@/lib/analysis";
import { createOrgFromAudit } from "@/lib/store";
import { sampleCsv } from "@/lib/sample";
import { cn, fmtDate, usd } from "@/lib/format";

const MAX_BYTES = 5 * 1024 * 1024;
const TEMPLATE = "Date,Description,Amount\n2026-01-03,ZOOM.US 888-799-9666,149.90\n2026-02-03,ZOOM.US 888-799-9666,149.90\n";

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [mode, setMode] = useState<"csv" | "receipts">("csv");
  const [company, setCompany] = useState("");
  const [headcount, setHeadcount] = useState("40");
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [receipts, setReceipts] = useState<Txn[]>([]);
  const [receiptText, setReceiptText] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [detected, setDetected] = useState<Detected[]>([]);
  const [skipped, setSkipped] = useState(0);
  const [include, setInclude] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  const slug = (company || "yourco").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "yourco";

  async function readFile(f: File) {
    if (!/\.(csv|txt)$/i.test(f.name) && f.type !== "text/csv") return setErrors({ file: "Upload a .csv file exported from your card or bank." });
    if (f.size > MAX_BYTES) return setErrors({ file: "That file is over 5 MB. Export a shorter date range (12 months is plenty)." });
    setErrors({});
    setFile({ name: f.name, text: await f.text() });
  }

  function addReceipt() {
    const r = parseReceipt(receiptText);
    if (!r) return setErrors({ receipt: "Couldn't find a known vendor and an amount in that text. Paste the full receipt email." });
    setReceipts((x) => [...x, r]);
    setReceiptText("");
    setErrors({});
  }

  async function runAudit() {
    const e: Record<string, string> = {};
    if (company.trim().length < 2) e.company = "Enter your company name.";
    const hc = Number(headcount);
    if (!Number.isInteger(hc) || hc < 1 || hc > 10000) e.headcount = "Headcount must be a whole number between 1 and 10,000.";
    if (mode === "csv" && !file) e.file = "Choose a CSV file, or try the sample CSV.";
    if (mode === "receipts" && !receipts.length) e.receipt = "Add at least one receipt.";
    setErrors(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    await new Promise((r) => setTimeout(r, 1100)); // let the scan animation read as work, not a flicker
    let txns: Txn[] = receipts;
    if (mode === "csv") {
      const res = extractTransactions(parseCSV(file!.text));
      if (res.error) {
        setBusy(false);
        return setErrors({ file: res.error });
      }
      txns = res.txns;
      setSkipped(res.skipped);
    }
    const found = detectSubscriptions(txns);
    setDetected(found);
    setInclude(new Set(found.map((d) => d.vendor)));
    setBusy(false);
    setStep(2);
  }

  return (
    <div className="bg-grid min-h-screen">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <ol className="flex items-center gap-2 text-sm" aria-label="Audit progress">
          {["Upload", "Waste report"].map((t, i) => (
            <li key={t} className="flex items-center gap-2">
              {i > 0 && <span className="h-px w-6 bg-line sm:w-10" />}
              <span className={cn("grid size-6 place-items-center rounded-full text-xs font-semibold", step > i ? "bg-ink text-white" : "bg-white text-slate-400 ring-1 ring-line")} aria-current={step === i + 1 ? "step" : undefined}>
                {step > i + 1 ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={cn("hidden sm:inline", step === i + 1 ? "font-medium text-ink" : "text-slate-500")}>{t}</span>
            </li>
          ))}
        </ol>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6">
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div key="s1" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="mx-auto max-w-2xl">
              <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
                Your free SaaS audit, <span className="font-serif font-normal italic text-save">in 60 seconds.</span>
              </h1>
              <p className="mt-3 text-slate-600">No bank login. Your CSV is parsed right here in the browser.</p>

              <div className="mt-8 rounded-3xl border border-line bg-white p-6 shadow-[0_30px_60px_-40px_rgba(15,23,42,.35)] sm:p-8">
                <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
                  <Field label="Company name" error={errors.company}>
                    <input className={inputCls} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Inc." aria-invalid={!!errors.company} maxLength={80} />
                  </Field>
                  <Field label="Headcount" error={errors.headcount}>
                    <input className={inputCls} value={headcount} onChange={(e) => setHeadcount(e.target.value)} inputMode="numeric" aria-invalid={!!errors.headcount} />
                  </Field>
                </div>

                <div role="tablist" className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-sm">
                  {([["csv", "Upload CSV", FileSpreadsheet], ["receipts", "Forward receipts", Mail]] as const).map(([k, t, I]) => (
                    <button key={k} role="tab" aria-selected={mode === k} onClick={() => (setMode(k), setErrors({}))} className={cn("flex items-center justify-center gap-2 rounded-lg py-2 font-medium transition", mode === k ? "bg-white text-ink shadow-sm" : "text-slate-500 hover:text-ink")}>
                      <I className="size-4" /> {t}
                    </button>
                  ))}
                </div>

                {mode === "csv" ? (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      onDragOver={(e) => (e.preventDefault(), setDrag(true))}
                      onDragLeave={() => setDrag(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDrag(false);
                        const f = e.dataTransfer.files[0];
                        if (f) readFile(f);
                      }}
                      className={cn(
                        "relative flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-10 text-center transition",
                        drag ? "border-save bg-emerald-50" : errors.file ? "border-rose-300 bg-rose-50/40" : "border-line bg-slate-50 hover:border-slate-300",
                      )}
                    >
                      {busy && <span className="absolute inset-x-0 top-0 h-16 animate-scan bg-gradient-to-b from-transparent via-emerald-400/25 to-transparent" />}
                      <span className="grid size-12 place-items-center rounded-2xl bg-white shadow-sm ring-1 ring-line">
                        {file ? <FileSpreadsheet className="size-5 text-save" /> : <Upload className="size-5 text-slate-500" />}
                      </span>
                      {file ? (
                        <>
                          <span className="mt-3 font-medium">{file.name}</span>
                          <span className="text-sm text-slate-500">{file.text.split("\n").length - 1} rows · click to replace</span>
                        </>
                      ) : (
                        <>
                          <span className="mt-3 font-medium">Drop your card or bank CSV here</span>
                          <span className="text-sm text-slate-500">Brex, Ramp, Amex, Chase, Mercury… up to 5 MB</span>
                        </>
                      )}
                    </button>
                    <input ref={inputRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
                    {errors.file && <p className="mt-2 text-sm text-danger" role="alert">{errors.file}</p>}
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                      <button className="text-save hover:underline" onClick={() => (setFile({ name: "sample-card-export.csv", text: sampleCsv() }), setErrors({}), company || setCompany("Sample Co"))}>
                        Try a sample CSV
                      </button>
                      <a className="flex items-center gap-1 text-slate-500 hover:text-ink" href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`} download="subradar-template.csv">
                        <Download className="size-3.5" /> CSV template
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-line">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500">Forward billing emails to</p>
                        <p className="num truncate text-sm font-medium">receipts+{slug}@in.subradar.app</p>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => navigator.clipboard?.writeText(`receipts+${slug}@in.subradar.app`)}>
                        <Copy className="size-3.5" /> Copy
                      </Button>
                    </div>
                    <Field label="…or paste a receipt email now" error={errors.receipt} hint="We pull out the vendor, amount, date and billing period.">
                      <textarea value={receiptText} onChange={(e) => setReceiptText(e.target.value)} rows={4} maxLength={20000} className={cn(inputCls, "h-auto py-2")} placeholder={"Your Figma receipt\nDate: Mar 3, 2026\nTotal charged: $1,440.00 (billed yearly)"} aria-invalid={!!errors.receipt} />
                    </Field>
                    <Button variant="ghost" size="sm" onClick={addReceipt} disabled={!receiptText.trim()}>
                      <Inbox className="size-3.5" /> Add receipt
                    </Button>
                    {receipts.length > 0 && (
                      <ul className="divide-y divide-line rounded-xl border border-line text-sm">
                        {receipts.map((r, i) => (
                          <li key={i} className="flex justify-between px-3 py-2">
                            <span>{r.descriptor}</span>
                            <span className="num text-slate-500">{usd(r.amount)} · {fmtDate(r.date)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <Button size="lg" className="mt-6 w-full" onClick={runAudit} loading={busy}>
                  {busy ? "Scanning transactions…" : <>Run my audit <ArrowRight className="size-4" /></>}
                </Button>
              </div>

              <div className="mt-6 flex flex-col items-center gap-2 text-sm text-slate-500">
                <span>Just looking?</span>
                <SampleButton size="md" />
              </div>
            </motion.div>
          ) : (
            <motion.div key="s2" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <Report
                company={company}
                detected={detected}
                skipped={skipped}
                include={include}
                setInclude={setInclude}
                onBack={() => setStep(1)}
                onSave={async () => {
                  await createOrgFromAudit(company.trim(), Number(headcount), detected.filter((d) => include.has(d.vendor)));
                  router.push("/dashboard");
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function Report({ company, detected, skipped, include, setInclude, onBack, onSave }: { company: string; detected: Detected[]; skipped: number; include: Set<string>; setInclude: (s: Set<string>) => void; onBack: () => void; onSave: () => Promise<void> }) {
  const [saving, setSaving] = useState(false);
  const chosen = detected.filter((d) => include.has(d.vendor));
  const burn = chosen.reduce((t, d) => t + d.monthlyCost * 12, 0);
  const dups = findDuplicates(chosen);
  const renewals = chosen.filter((d) => daysUntil(d.nextRenewal) <= 30).sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal));

  if (!detected.length) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-white p-10 text-center">
        <Layers className="mx-auto size-10 text-slate-300" />
        <h2 className="mt-4 font-display text-2xl font-semibold">No recurring SaaS found</h2>
        <p className="mt-2 text-slate-600">We read the file but didn&apos;t see repeat software charges. Try a longer date range (3–12 months) or the card your team uses for software.</p>
        <Button className="mt-6" variant="ghost" onClick={onBack}><ArrowLeft className="size-4" /> Upload another file</Button>
      </div>
    );
  }

  return (
    <div>
      <button onClick={onBack} className="mb-4 flex items-center gap-1 text-sm text-slate-500 hover:text-ink"><ArrowLeft className="size-4" /> Back</button>
      <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
        {company}&apos;s waste report <span className="font-serif font-normal italic text-slate-500">is ready.</span>
      </h1>

      {/* Summary banner */}
      <div className="light-island relative mt-6 overflow-hidden rounded-3xl bg-ink p-6 text-white sm:p-8">
        <div className="absolute -right-20 -top-20 size-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="relative grid gap-6 sm:grid-cols-3 sm:divide-x sm:divide-white/10">
          <div>
            <p className="flex items-center gap-2 text-sm text-slate-400"><TrendingUp className="size-4 text-emerald-400" /> Total annualized SaaS burn</p>
            <p className="num mt-2 text-4xl font-semibold">{usd(burn)}</p>
            <p className="mt-1 text-sm text-slate-400">{chosen.length} tools detected</p>
          </div>
          <div className="sm:pl-6">
            <p className="flex items-center gap-2 text-sm text-slate-400"><AlertTriangle className="size-4 text-amber-400" /> Duplicate category alerts</p>
            <p className="num mt-2 text-4xl font-semibold text-amber-300">{dups.length}</p>
            <p className="mt-1 text-sm text-slate-400">{dups[0] ? `${dups[0].vendors.length} ${dups[0].category} tools detected` : "No overlaps found"}</p>
          </div>
          <div className="sm:pl-6">
            <p className="flex items-center gap-2 text-sm text-slate-400"><CalendarClock className="size-4 text-rose-400" /> Renewals in next 30 days</p>
            <p className="num mt-2 text-4xl font-semibold text-rose-300">{renewals.length}</p>
            <p className="mt-1 text-sm text-slate-400">{usd(renewals.reduce((t, d) => t + d.lastAmount, 0))} about to charge</p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="overflow-hidden rounded-3xl border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-display text-lg font-semibold">Detected subscriptions</h2>
            {skipped > 0 && <span className="text-xs text-slate-500">{skipped} rows skipped (refunds/unreadable)</span>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-10 px-5 py-2.5"><span className="sr-only">Include</span></th>
                  <th className="py-2.5">Vendor</th>
                  <th className="py-2.5">Category</th>
                  <th className="py-2.5">Billing</th>
                  <th className="py-2.5 text-right">Annualized</th>
                  <th className="px-5 py-2.5 text-right">Next charge</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {detected.map((d) => {
                  const on = include.has(d.vendor);
                  const dup = dups.some((g) => g.category === d.category);
                  return (
                    <tr key={d.vendor} className={cn("transition", !on && "opacity-40")}>
                      <td className="px-5 py-3">
                        <input type="checkbox" className="size-4 accent-emerald-600" checked={on} aria-label={`Include ${d.vendor}`} onChange={() => {
                          const n = new Set(include);
                          if (on) n.delete(d.vendor);
                          else n.add(d.vendor);
                          setInclude(n);
                        }} />
                      </td>
                      <td className="py-3 font-medium">
                        {d.vendor}
                        {!d.known && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-normal text-slate-500">recurring · unverified</span>}
                      </td>
                      <td className="py-3">
                        <span className={cn(dup && "rounded-full bg-amber-100 px-2 py-0.5 text-amber-800")}>{d.category}</span>
                      </td>
                      <td className="whitespace-nowrap py-3 text-slate-600">{d.cycle} · <span className="num">{usd(d.lastAmount)}</span></td>
                      <td className="num py-3 text-right font-medium">{usd(d.monthlyCost * 12)}</td>
                      <td className={cn("num whitespace-nowrap px-5 py-3 text-right", daysUntil(d.nextRenewal) <= 30 ? "text-danger" : "text-slate-600")}>{fmtDate(d.nextRenewal)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="space-y-4">
          {dups.map((g) => (
            <div key={g.category} className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <p className="font-medium text-amber-900">{g.vendors.length} {g.category} tools detected</p>
              <p className="mt-1 text-sm text-amber-800">{g.vendors.join(", ")} overlap. Pick one and cut the rest.</p>
            </div>
          ))}
          <div className="rounded-2xl border border-line bg-white p-5">
            <p className="font-display text-lg font-semibold">Save this as your inventory</p>
            <p className="mt-1 text-sm text-slate-600">Free forever. Turn on renewal alerts, Keep/Cut check-ins and offboarding later for $49/mo.</p>
            <Button variant="save" className="mt-4 w-full" loading={saving} onClick={async () => (setSaving(true), await onSave())} disabled={!chosen.length}>
              Save {chosen.length} tools <ArrowRight className="size-4" />
            </Button>
            <Link href="/" className="mt-3 block text-center text-xs text-slate-500 hover:text-ink">Not now</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
