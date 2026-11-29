import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/** OAuth + magic-link landing: exchange the code for a session cookie, then start onboarding. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  if (code && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const jar = await cookies();
    const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      cookies: { getAll: () => jar.getAll(), setAll: (all) => all.forEach(({ name, value, options }) => jar.set(name, value, options)) },
    });
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(`${url.origin}/login?error=${encodeURIComponent(error.message)}`);
  }
  return NextResponse.redirect(`${url.origin}/onboarding`);
}
