import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-side Supabase client (uses service role key, bypasses RLS).
// Use this in API routes only. Never import this in a Client Component.
let _serviceClient: SupabaseClient | null = null;

export function getServiceClient(): SupabaseClient {
  if (_serviceClient) return _serviceClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase env vars. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local",
    );
  }

  _serviceClient = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  return _serviceClient;
}

// Browser-side Supabase client (uses anon key, RLS applies).
// Safe to import in Client Components.
//
// Re-exported from ./supabase-browser so existing call sites keep working.
// The implementation moved because the session now has to live in cookies for
// middleware and route handlers to see the same identity.
export { getBrowserClient } from "./supabase-browser";
