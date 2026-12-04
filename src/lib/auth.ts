import { getServiceClient } from "./supabase";
import { getServerSupabase } from "./supabase-server";

export type UserRole = "owner" | "admin";

export interface SessionUser {
  id: string;
  email: string | null;
  role: UserRole;
  /** Null for admin — an admin is not bound to a tenant. */
  bossId: string | null;
  companyName: string | null;
}

/**
 * The signed-in user plus their tenant.
 *
 * `bossId` and `role` are read from the `users` table with the service role,
 * never from a cookie, a header or a request body — a client cannot claim a
 * tenant it does not belong to.
 *
 * Returns null when there is no session, or when the auth identity has no
 * `users` row (which should not happen: accounts are created together with
 * their row).
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const service = getServiceClient();
  const { data: row, error } = await service
    .from("users")
    .select("id, email, role, boss_id, bosses(company_name)")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("[auth] failed to load users row:", error.message);
    return null;
  }
  if (!row) {
    console.warn(`[auth] auth user ${user.id} has no users row — treating as signed out`);
    return null;
  }

  const boss = row.bosses as { company_name?: string } | { company_name?: string }[] | null;
  const companyName = Array.isArray(boss) ? (boss[0]?.company_name ?? null) : (boss?.company_name ?? null);

  return {
    id: row.id as string,
    email: (row.email as string | null) ?? user.email ?? null,
    role: row.role as UserRole,
    bossId: (row.boss_id as string | null) ?? null,
    companyName,
  };
}

/**
 * Which tenant a request is allowed to act on.
 *
 * An owner always gets their own boss, whatever the request asks for. An admin
 * may name any tenant; without one they get null, which callers must treat as
 * "all tenants" only where that is intended.
 */
export function resolveTargetBossId(user: SessionUser, requested?: string | null): string | null {
  if (user.role === "owner") return user.bossId;
  return requested ?? null;
}
