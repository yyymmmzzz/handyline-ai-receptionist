import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client.
 *
 * The session lives in cookies (not localStorage), so middleware, route
 * handlers and server components all read the same identity. The previous
 * implementation used `persistSession: false`, which made a logged-in session
 * impossible to keep across page loads.
 *
 * RLS applies to everything this client does: it carries the signed-in user's
 * JWT, and the policies in 021 scope every row by tenant.
 */
let _client: SupabaseClient | null = null;

export function getBrowserClient(): SupabaseClient {
  if (_client) return _client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase env vars. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local",
    );
  }

  _client = createBrowserClient(url, key);
  return _client;
}
