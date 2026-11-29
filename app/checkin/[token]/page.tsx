"use client";
import { use, useEffect, useState } from "react";
import { CheckCircle2, Scissors, ShieldCheck, XCircle } from "lucide-react";
import { Button, Logo, Skeleton } from "@/components/ui";
import { applyCheckin } from "@/lib/store";
import { fmtDate, usd } from "@/lib/format";
import type { CheckinPayload } from "@/lib/token";

export default function Checkin({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<CheckinPayload | null | undefined>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"keep" | "cut" | null>(null);
  const [answer, setAnswer] = useState<"keep" | "cut" | null>(null);

  useEffect(() => {
    fetch(`/api/checkin?t=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const j = await r.json();
        if (r.ok) return setData(j);
        setData(null);
        setError(j.error);
      })
      .catch(() => (setData(null), setError("Couldn't reach SubRadar. Try again.")));
  }, [token]);

  async function decide(decision: "keep" | "cut") {
    setBusy(decision);
    const r = await fetch("/api/checkin", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: token, decision }) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) return setError(j.error ?? "Something went wrong.");
    applyCheckin(j.subId, token, decision);
    setAnswer(decision);
  }

  return (
    <div className="bg-grid grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="rounded-3xl border border-line bg-white p-7 shadow-[0_30px_60px_-40px_rgba(15,23,42,.4)]">
          {data === undefined ? (
            <div className="space-y-3"><Skeleton className="h-6 w-40" /><Skeleton className="h-20" /><Skeleton className="h-12" /></div>
          ) : data === null ? (
            <div className="text-center">
              <XCircle className="mx-auto size-10 text-danger" />
              <p className="mt-3 font-display text-xl font-semibold">Link unavailable</p>
              <p className="mt-1 text-sm text-slate-600">{error} Ask your finance team for a new one.</p>
            </div>
          ) : answer ? (
            <div className="text-center">
              {answer === "keep" ? <CheckCircle2 className="mx-auto size-12 text-save" /> : <Scissors className="mx-auto size-12 text-ink" />}
              <p className="mt-3 font-display text-2xl font-semibold">{answer === "keep" ? "Kept. Thanks!" : "Marked for cancellation"}</p>
              <p className="mt-1 text-sm text-slate-600">{data.orgName} finance has been updated{answer === "cut" ? ` — that's ${usd(data.annual)}/yr back` : ""}. You can close this tab.</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-slate-500">Hi {data.ownerName || data.ownerEmail}, {data.orgName} asks:</p>
              <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Do we still need <span className="font-serif font-normal italic text-save">{data.vendor}</span>?</h1>
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-4 text-center text-sm">
                <div><p className="text-xs text-slate-500">Renews</p><p className="num mt-1 font-medium">{fmtDate(data.renewal)}</p></div>
                <div><p className="text-xs text-slate-500">Cost</p><p className="num mt-1 font-medium">{usd(data.annual)}/yr</p></div>
                <div><p className="text-xs text-slate-500">Seats used</p><p className="num mt-1 font-medium">{data.seatsPaid ? `${data.seatsActive}/${data.seatsPaid}` : "—"}</p></div>
              </div>
              {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
              <div className="mt-6 grid gap-2">
                <Button variant="save" size="lg" loading={busy === "keep"} disabled={!!busy} onClick={() => decide("keep")}><CheckCircle2 className="size-4" /> Keep — still essential</Button>
                <Button variant="primary" size="lg" loading={busy === "cut"} disabled={!!busy} onClick={() => decide("cut")}><Scissors className="size-4" /> Cut — reclaim seat / cancel</Button>
              </div>
              <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500"><ShieldCheck className="size-3.5" /> No login needed. This link only works for this one tool.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
