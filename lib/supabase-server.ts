import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Acts as the signed-in user (RLS applies). Null when Supabase isn't configured. */
export async function userClient() {
  if (!URL_ || !ANON) return null;
  const jar = await cookies();
  return createServerClient(URL_, ANON, {
    cookies: { getAll: () => jar.getAll(), setAll: (all) => all.forEach(({ name, value, options }) => jar.set(name, value, options)) },
  });
}

/** Service role: bypasses RLS. Only for webhooks, cron and magic-link answers, which carry their own auth. */
export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!URL_ || !key) return null;
  return createClient(URL_, key, { auth: { persistSession: false } });
}
