import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";

/**
 * GET /auth/callback
 *
 * Landing point for the links Supabase sends for invites and password resets.
 * Exchanges the one-time code for a real session cookie, then forwards to
 * `next` (defaults to the dashboard, or /reset-password for recovery links).
 */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const requested = req.nextUrl.searchParams.get("next") ?? "/";

  // Only same-origin relative paths, so a crafted link cannot bounce a
  // freshly signed-in user to another site.
  const next = requested.startsWith("/") && !requested.startsWith("//") ? requested : "/";

  if (code) {
    const supabase = await getServerSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("[auth] code exchange failed:", error.message);
      const login = new URL("/login", req.url);
      login.searchParams.set("error", "link_expired");
      return NextResponse.redirect(login);
    }
  }

  return NextResponse.redirect(new URL(next, req.url));
}
