import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Session gate.
 *
 * Anything that is not explicitly public requires a signed-in user. The check
 * is `getUser()` (a verified call to the auth server), not `getSession()`,
 * which only decodes a cookie the client could have written.
 *
 * `/api/*` is deliberately not redirected: machine routes carry their own auth
 * (webhook secret, Twilio signature, cron bearer token) and a 307 to a login
 * page would break live calls.
 */
/**
 * Public paths.
 *
 * /reset-password has to be here: the recovery link lands on it BEFORE the
 * browser has turned the one-time token into a session cookie, so gating it
 * would bounce every password reset to /login.
 */
const PUBLIC_PREFIXES = ["/login", "/auth", "/landing", "/preview", "/reset-password"];

/**
 * Signed in is not enough for these: /test can place a web call against an
 * assistant, so a merchant reaching it could pollute another tenant's jobs.
 */
const ADMIN_ONLY_PREFIXES = ["/test", "/sea"];

/**
 * Role lookup with the service role. Fails closed: if the key is missing or
 * the row cannot be read, the caller is not treated as an admin.
 */
async function isAdminUser(userId: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase
      .from("users")
      .select("role")
      .eq("id", userId)
      .maybeSingle();
    if (error || !data) return false;
    return data.role === "admin";
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) return NextResponse.next();

  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isPublic = PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (!user && !isPublic) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  if (user && pathname === "/login") {
    const home = request.nextUrl.clone();
    home.pathname = "/";
    home.search = "";
    return NextResponse.redirect(home);
  }

  if (user && ADMIN_ONLY_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    if (!(await isAdminUser(user.id))) {
      const home = request.nextUrl.clone();
      home.pathname = "/";
      home.search = "";
      return NextResponse.redirect(home);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff2?)$).*)",
  ],
};
