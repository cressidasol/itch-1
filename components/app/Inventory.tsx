"use client";
import { useMemo, useState } from "react";
import { Copy, ExternalLink, Mail, Pencil, Plus, Search, Send, SearchX, Scissors } from "lucide-react";
import { Button, Field, Modal, StatusPill, inputCls } from "@/components/ui";
import { annual, daysUntil, todayIso } from "@/lib/analysis";
import { addSub, cancelSub, updateSub } from "@/lib/store";
import { cn, EMAIL_RE, fmtDate, usd } from "@/lib/format";
import type { Cycle, Org, Status, Subscription } from "@/lib/types";
import { canEdit, canEditSub, Empty, Gate, PageHead, toast } from "./shared";

const STATUSES: Status[] = ["Active", "Review Needed", "Cancel Pending", "Cancelled"];

export function Inventory({ org }: { org: Org }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [cycle, setCycle] = useState("");
  const [sort, setSort] = useState<"cost" | "renewal" | "vendor">("cost");
  const [editing, setEditing] = useState<Subscription | "new" | null>(null);
  const [verify, setVerify] = useState<Subscription | null>(null);
  const editable = canEdit(org);

  const categories = useMemo(() => [...new Set(org.subs.map((s) => s.category))].sort(), [org.subs]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return org.subs
      .filter((s) => (!needle || [s.vendor, s.ownerName, s.ownerEmail, s.category, s.department].some((f) => f.toLowerCase().includes(needle))) && (!status || s.status === status) && (!category || s.category === category) && (!cycle || s.cycle === cycle))
      .sort((a, b) => (sort === "cost" ? b.monthlyCost - a.monthlyCost : sort === "renewal" ? a.nextRenewal.localeCompare(b.nextRenewal) : a.vendor.localeCompare(b.vendor)));
  }, [org.subs, q, status, category, cycle, sort]);

  const filtered = q || status || category || cycle;

  return (
    <div>
      <PageHead
        title="SaaS inventory"
        sub={`${org.role === "Department Owner" ? `You edit ${org.myDepartment || "no department yet"} · ` : ""}${rows.length} of ${org.subs.length} tools · ${usd(rows.filter((s) => s.status !== "Cancelled").reduce((t, s) => t + annual(s), 0))}/yr`}
        actions={editable && <Button onClick={() => setEditing("new")}><Plus className="size-4" /> Add tool</Button>}
      />

      <div className="mb-4 flex flex-col gap-2 lg:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input className={cn(inputCls, "pl-9")} placeholder="Search vendor, owner, department…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Select label="Status" value={status} onChange={setStatus} options={STATUSES} />
          <Select label="Category" value={category} onChange={setCategory} options={categories} />
          <Select label="Billing" value={cycle} onChange={setCycle} options={["Monthly", "Annual"]} />
          <select aria-label="Sort" className={inputCls} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="cost">Sort: cost</option>
            <option value="renewal">Sort: renewal</option>
            <option value="vendor">Sort: A–Z</option>
          </select>
        </div>
      </div>

      {rows.length === 0 ? (
        filtered ? (
          <Empty icon={SearchX} title="No tools match" text="Try a different search or clear the filters." action={<Button variant="ghost" onClick={() => (setQ(""), setStatus(""), setCategory(""), setCycle(""))}>Clear filters</Button>} />
        ) : (
          <Empty icon={Plus} title="Your inventory is empty" text="Run the CSV audit or add tools by hand." action={<Button onClick={() => setEditing("new")}>Add your first tool</Button>} />
        )
      ) : (
        <div className="overflow-hidden rounded-3xl border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Vendor</th>
                  <th className="py-3">Owner</th>
                  <th className="py-3">Billing</th>
                  <th className="py-3 text-right">Monthly</th>
                  <th className="py-3 text-right">Annualized</th>
                  <th className="py-3 pl-6">Seats paid / active</th>
                  <th className="py-3">Next renewal</th>
                  <th className="py-3">Status</th>
                  <th className="px-5 py-3 text-right"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((s) => {
                  const d = daysUntil(s.trialEndsAt ?? s.nextRenewal);
                  const util = s.seatsPaid ? s.seatsActive / s.seatsPaid : 1;
                  return (
                    <tr key={s.id} className={cn("group transition hover:bg-slate-50/70", s.status === "Cancelled" && "opacity-55")}>
                      <td className="px-5 py-3">
                        <p className="font-medium">{s.vendor}</p>
                        <p className="text-xs text-slate-500">{s.category}</p>
                      </td>
                      <td className="py-3">
                        {s.ownerEmail ? (
                          <>
                            <p>{s.ownerName || s.ownerEmail}</p>
                            <p className="text-xs text-slate-500">{s.department}</p>
                          </>
                        ) : (
                          <button disabled={!canEditSub(org, s)} onClick={() => setEditing(s)} className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700 ring-1 ring-amber-200 hover:bg-amber-100">Assign owner</button>
                        )}
                      </td>
                      <td className="py-3 text-slate-600">{s.cycle}</td>
                      <td className="num py-3 text-right">{usd(s.monthlyCost)}</td>
                      <td className="num py-3 text-right font-medium">{usd(annual(s))}</td>
                      <td className="py-3 pl-6">
                        {s.seatsPaid ? (
                          <>
                          <div className="flex items-center gap-2">
                            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                              <span className={cn("block h-full rounded-full", util < 0.5 ? "bg-danger" : util < 0.8 ? "bg-risk" : "bg-save")} style={{ width: `${util * 100}%` }} />
                            </span>
                            <span className="num text-xs text-slate-600">{s.seatsPaid} / {s.seatsActive}</span>
                          </div>
                          {!!s.inactiveMembers?.length && <p className="mt-1 text-[11px] text-amber-700" title={s.inactiveMembers.map((m) => m.email).join(", ")}>{s.inactiveMembers.length} inactive 30d+</p>}
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">usage-based</span>
                        )}
                      </td>
                      <td className="py-3">
                        <p className={cn("num", d <= 7 ? "text-danger" : d <= 30 ? "text-amber-700" : "text-slate-600")}>{fmtDate(s.trialEndsAt ?? s.nextRenewal)}</p>
                        <p className="text-xs text-slate-400">{s.trialEndsAt ? "trial converts" : `in ${d} days`}</p>
                      </td>
                      <td className="py-3">
                        <StatusPill status={s.status} />
                        {s.checkin?.decision && <p className="mt-1 text-[11px] text-slate-500">Owner said {s.checkin.decision === "keep" ? "Keep" : "Cut"}</p>}
                        {s.checkin && !s.checkin.decision && <p className="mt-1 text-[11px] text-slate-500">Check-in sent</p>}
                      </td>
                      <td className="px-5 py-3">
                        {canEditSub(org, s) && s.status !== "Cancelled" && (
                          <div className="flex justify-end gap-1 opacity-70 transition group-hover:opacity-100">
                            <Button size="sm" variant="ghost" onClick={() => setVerify(s)} title="Send Keep/Cut check-in"><Send className="size-3.5" /> Verify usage</Button>
                            <Button size="sm" variant="quiet" onClick={() => setEditing(s)} aria-label={`Edit ${s.vendor}`}><Pencil className="size-3.5" /></Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "Add a tool" : `Edit ${editing?.vendor ?? ""}`} wide>
        {editing && <SubForm org={org} sub={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
      <Modal open={!!verify} onClose={() => setVerify(null)} title={`Verify usage: ${verify?.vendor ?? ""}`}>
        {verify && (
          <Gate org={org} need="starter" feature="Owner Keep/Cut check-ins">
            <VerifyPanel org={org} sub={verify} onAssign={() => (setEditing(verify), setVerify(null))} />
          </Gate>
        )}
      </Modal>
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <select aria-label={label} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}: all</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function VerifyPanel({ org, sub, onAssign }: { org: Org; sub: Subscription; onAssign: () => void }) {
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  if (!sub.ownerEmail) {
    return (
      <div className="text-sm">
        <p className="text-slate-600">Assign an owner first. They&apos;ll get a no-login link to answer Keep or Cut before {fmtDate(sub.nextRenewal)}.</p>
        <Button className="mt-4" onClick={onAssign}>Assign owner</Button>
      </div>
    );
  }
  async function create() {
    setBusy(true);
    const r = await fetch("/api/checkin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subId: sub.id, orgId: org.dbBacked ? org.id : undefined, orgName: org.name, vendor: sub.vendor, ownerName: sub.ownerName, ownerEmail: sub.ownerEmail, renewal: sub.trialEndsAt ?? sub.nextRenewal, annual: annual(sub), seatsPaid: sub.seatsPaid, seatsActive: sub.seatsActive }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return toast(j.error ?? "Couldn't create the link.", "err");
    setUrl(j.url);
    updateSub(sub.id, { status: sub.status === "Active" ? "Review Needed" : sub.status, checkin: { token: j.token, sentAt: todayIso() } });
  }
  const mail = url && `mailto:${sub.ownerEmail}?subject=${encodeURIComponent(`Keep or cut ${sub.vendor}? Renews ${fmtDate(sub.nextRenewal)}`)}&body=${encodeURIComponent(`Hi ${sub.ownerName || ""},\n\n${sub.vendor} renews on ${fmtDate(sub.nextRenewal)} (${usd(annual(sub))}/yr, ${sub.seatsActive}/${sub.seatsPaid} seats active).\n\nOne click, no login:\n${url}\n\nThanks!`)}`;

  return (
    <div className="text-sm">
      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-4 text-center">
        <div><p className="text-xs text-slate-500">Owner</p><p className="mt-1 truncate font-medium">{sub.ownerName || sub.ownerEmail}</p></div>
        <div><p className="text-xs text-slate-500">Annual</p><p className="num mt-1 font-medium">{usd(annual(sub))}</p></div>
        <div><p className="text-xs text-slate-500">Seats used</p><p className="num mt-1 font-medium">{sub.seatsPaid ? `${sub.seatsActive}/${sub.seatsPaid}` : "—"}</p></div>
      </div>
      {!url ? (
        <>
          <p className="mt-4 text-slate-600">Creates a signed, single-tool link for <b>{sub.ownerEmail}</b>. It expires 7 days after renewal.</p>
          <Button className="mt-4 w-full" loading={busy} onClick={create}><Send className="size-4" /> Generate Keep/Cut link</Button>
        </>
      ) : (
        <>
          <div className="mt-4 flex gap-2">
            <input readOnly value={url} className={cn(inputCls, "num text-xs")} onFocus={(e) => e.target.select()} aria-label="Magic link" />
            <Button variant="ghost" onClick={() => (navigator.clipboard?.writeText(url), toast("Link copied"))}><Copy className="size-4" /></Button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a href={mail!} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-ink text-sm font-medium text-white hover:bg-slate-800"><Mail className="size-4" /> Email owner</a>
            <a href={url} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-medium ring-1 ring-line hover:bg-slate-50"><ExternalLink className="size-4" /> Preview as owner</a>
          </div>
        </>
      )}
    </div>
  );
}

function SubForm({ org, sub, onDone }: { org: Org; sub?: Subscription; onDone: () => void }) {
  const [f, setF] = useState({
    vendor: sub?.vendor ?? "",
    category: sub?.category ?? "",
    ownerName: sub?.ownerName ?? "",
    ownerEmail: sub?.ownerEmail ?? "",
    department: sub?.department ?? "",
    cycle: (sub?.cycle ?? "Monthly") as Cycle,
    monthlyCost: String(sub?.monthlyCost ?? ""),
    seatsPaid: String(sub?.seatsPaid ?? 0),
    seatsActive: String(sub?.seatsActive ?? 0),
    nextRenewal: sub?.nextRenewal ?? todayIso(),
    trialEndsAt: sub?.trialEndsAt ?? "",
    status: (sub?.status ?? "Active") as Status,
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const departments = [...new Set(org.subs.map((s) => s.department))];

  function save(e: React.FormEvent) {
    e.preventDefault();
    const x: Record<string, string> = {};
    const cost = Number(f.monthlyCost);
    const paid = Number(f.seatsPaid);
    const active = Number(f.seatsActive);
    if (!f.vendor.trim()) x.vendor = "Vendor is required.";
    if (!f.category.trim()) x.category = "Category is required.";
    if (f.ownerEmail && !EMAIL_RE.test(f.ownerEmail.trim())) x.ownerEmail = "Enter a valid email.";
    if (!(cost >= 0) || f.monthlyCost === "") x.monthlyCost = "Enter a monthly cost (0 or more).";
    if (!Number.isInteger(paid) || paid < 0) x.seatsPaid = "Whole number, 0 or more.";
    if (!Number.isInteger(active) || active < 0) x.seatsActive = "Whole number, 0 or more.";
    else if (paid > 0 && active > paid) x.seatsActive = "Active seats can't exceed paid seats.";
    if (!f.nextRenewal) x.nextRenewal = "Pick a renewal date.";
    setErr(x);
    if (Object.keys(x).length) return;

    const patch: Partial<Subscription> = {
      vendor: f.vendor.trim(),
      category: f.category.trim(),
      ownerName: f.ownerName.trim(),
      ownerEmail: f.ownerEmail.trim().toLowerCase(),
      department: f.department.trim() || "Unassigned",
      cycle: f.cycle,
      monthlyCost: Math.round(cost * 100) / 100,
      seatsPaid: paid,
      seatsActive: active,
      nextRenewal: f.nextRenewal,
      trialEndsAt: f.trialEndsAt || undefined,
      status: f.status,
    };
    if (sub) {
      if (f.status === "Cancelled" && sub.status !== "Cancelled") {
        updateSub(sub.id, { ...patch, status: sub.status });
        cancelSub(sub.id); // books realized savings
      } else updateSub(sub.id, patch);
      toast(`${patch.vendor} saved`);
    } else {
      addSub({ id: crypto.randomUUID(), members: patch.ownerEmail ? [patch.ownerEmail] : [], ...(patch as Omit<Subscription, "id" | "members">) });
      toast(`${patch.vendor} added`);
    }
    onDone();
  }

  const e = (k: string) => ({ "aria-invalid": !!err[k] });
  return (
    <form onSubmit={save} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Vendor" error={err.vendor}><input className={inputCls} value={f.vendor} onChange={set("vendor")} {...e("vendor")} maxLength={80} /></Field>
        <Field label="Category" error={err.category}><input className={inputCls} value={f.category} onChange={set("category")} {...e("category")} list="cats" maxLength={60} /></Field>
        <datalist id="cats">{[...new Set(org.subs.map((s) => s.category))].map((c) => <option key={c} value={c} />)}</datalist>
        <Field label="Owner name"><input className={inputCls} value={f.ownerName} onChange={set("ownerName")} maxLength={80} /></Field>
        <Field label="Owner email" error={err.ownerEmail}><input className={inputCls} type="email" value={f.ownerEmail} onChange={set("ownerEmail")} {...e("ownerEmail")} /></Field>
        <Field label="Department"><input className={inputCls} value={f.department} onChange={set("department")} list="depts" maxLength={60} /></Field>
        <datalist id="depts">{departments.map((c) => <option key={c} value={c} />)}</datalist>
        <Field label="Billing cycle">
          <select className={inputCls} value={f.cycle} onChange={set("cycle")}><option>Monthly</option><option>Annual</option></select>
        </Field>
        <Field label="Monthly cost (USD)" error={err.monthlyCost} hint="Annual plans: enter yearly price ÷ 12.">
          <input className={inputCls} inputMode="decimal" value={f.monthlyCost} onChange={set("monthlyCost")} {...e("monthlyCost")} />
        </Field>
        <Field label="Status">
          <select className={inputCls} value={f.status} onChange={set("status")}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        </Field>
        <Field label="Seats paid" error={err.seatsPaid}><input className={inputCls} inputMode="numeric" value={f.seatsPaid} onChange={set("seatsPaid")} {...e("seatsPaid")} /></Field>
        <Field label="Seats active" error={err.seatsActive}><input className={inputCls} inputMode="numeric" value={f.seatsActive} onChange={set("seatsActive")} {...e("seatsActive")} /></Field>
        <Field label="Next renewal" error={err.nextRenewal}><input className={inputCls} type="date" value={f.nextRenewal} onChange={set("nextRenewal")} {...e("nextRenewal")} /></Field>
        <Field label="Free trial ends (optional)"><input className={inputCls} type="date" value={f.trialEndsAt} onChange={set("trialEndsAt")} /></Field>
      </div>
      <div className="flex justify-between gap-2 pt-2">
        {sub && sub.status !== "Cancelled" ? (
          <Button type="button" variant="danger" onClick={() => confirm(`Cancel ${sub.vendor}? Books ${usd(annual(sub))}/yr as realized savings.`) && (cancelSub(sub.id), toast(`${sub.vendor} cancelled`), onDone())}>
            <Scissors className="size-4" /> Mark cancelled
          </Button>
        ) : <span />}
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
          <Button type="submit">{sub ? "Save changes" : "Add tool"}</Button>
        </div>
      </div>
    </form>
  );
}

