"use client";
import { useState } from "react";
import { CheckCircle2, Mail } from "lucide-react";
import { Button, Field, Logo, inputCls } from "@/components/ui";
import { SampleButton } from "@/components/landing/SampleButton";
import { supabaseBrowser, supabaseConfigured } from "@/lib/supabase";
import { EMAIL_RE } from "@/lib/format";

export default function Login() {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<"google" | "magic" | null>(null);
  const [sent, setSent] = useState(false);
  const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined;

  async function google() {
    const sb = supabaseBrowser();
    if (!sb) return setErr("Sign-in isn't configured on this deployment yet. Use the sample data or run the free audit.");
    setBusy("google");
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (error) {
      setErr(error.message);
      setBusy(null);
    }
  }

  async function magic(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setErr("Enter a valid work email.");
    const sb = supabaseBrowser();
    if (!sb) return setErr("Sign-in isn't configured on this deployment yet. Use the sample data or run the free audit.");
    setErr("");
    setBusy("magic");
    const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo } });
    setBusy(null);
    if (error) setErr(error.message);
    else setSent(true);
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">Welcome to <span className="font-serif font-normal italic text-save">SubRadar</span></h1>
          <p className="mt-2 text-slate-600">Sign in to save your inventory and turn on alerts.</p>

          {sent ? (
            <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900" role="status">
              <CheckCircle2 className="size-5" />
              <p className="mt-2 font-medium">Check {email} for your sign-in link.</p>
              <p className="mt-1 text-sm">It expires in 1 hour.</p>
            </div>
          ) : (
            <>
              <Button variant="ghost" size="lg" className="mt-8 w-full" onClick={google} loading={busy === "google"}>
                <svg viewBox="0 0 24 24" className="size-4" aria-hidden><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12s4.3 9.7 9.6 9.7c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" /></svg>
                Continue with Google
              </Button>
              <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-slate-400"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
              <form onSubmit={magic} noValidate className="space-y-3">
                <Field label="Work email" error={err}>
                  <input className={inputCls} type="email" autoComplete="email" value={email} onChange={(e) => (setEmail(e.target.value), setErr(""))} placeholder="you@company.com" aria-invalid={!!err} />
                </Field>
                <Button type="submit" size="lg" className="w-full" loading={busy === "magic"}>
                  <Mail className="size-4" /> Email me a magic link
                </Button>
              </form>
              {!supabaseConfigured && <p className="mt-3 text-xs text-slate-500">Demo deployment: auth activates when Supabase keys are set.</p>}
            </>
          )}

          <div className="mt-10 rounded-2xl border border-dashed border-line p-4 text-center">
            <p className="mb-3 text-sm text-slate-500">Evaluating? Explore a full workspace in one click.</p>
            <SampleButton size="md" className="w-full" />
          </div>
        </div>
      </div>

      <div className="light-island relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <div className="absolute inset-0 opacity-[.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="absolute -right-20 top-10 size-96 rounded-full bg-emerald-500/25 blur-[120px]" />
        <div className="relative">
          <p className="num text-7xl font-semibold tracking-tight text-emerald-300">$42,800</p>
          <p className="mt-3 max-w-md text-xl text-slate-300">of yearly waste in the sample 64-person company: idle seats, three project-management tools and an unused CRM.</p>
          <ul className="mt-8 space-y-2 text-slate-400">
            <li>· 60/30/7-day renewal alerts</li>
            <li>· No-login Keep/Cut links for owners</li>
            <li>· Offboarding checklists in one step</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
