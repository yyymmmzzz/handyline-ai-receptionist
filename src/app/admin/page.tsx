import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getServiceClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

interface TenantRow {
  id: string;
  companyName: string;
  ownerName: string | null;
  email: string | null;
  country: string | null;
  orders: number;
  lastOrderAt: string | null;
  hasAccount: boolean;
}

/**
 * /admin — the tenant list.
 *
 * Admin only. A non-admin who reaches this URL is bounced to their own
 * dashboard; the RLS policies would return nothing anyway, but failing loudly
 * here is clearer than an empty table.
 */
export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  const service = getServiceClient();

  const [{ data: bosses, error: bossError }, { data: users }, { data: orders }] = await Promise.all([
    service
      .from("bosses")
      .select("id, company_name, owner_name, email, country")
      .order("company_name"),
    service.from("users").select("boss_id"),
    service.from("work_orders").select("boss_id, created_at"),
  ]);

  if (bossError) {
    console.error("[admin] failed to list tenants:", bossError.message);
  }

  const withAccount = new Set((users ?? []).map((u) => u.boss_id as string));
  const stats = new Map<string, { count: number; last: string | null }>();
  for (const row of orders ?? []) {
    const bossId = row.boss_id as string;
    const createdAt = row.created_at as string;
    const current = stats.get(bossId) ?? { count: 0, last: null };
    current.count += 1;
    if (!current.last || createdAt > current.last) current.last = createdAt;
    stats.set(bossId, current);
  }

  const tenants: TenantRow[] = (bosses ?? []).map((b) => {
    const stat = stats.get(b.id as string);
    return {
      id: b.id as string,
      companyName: b.company_name as string,
      ownerName: (b.owner_name as string | null) ?? null,
      email: (b.email as string | null) ?? null,
      country: (b.country as string | null) ?? null,
      orders: stat?.count ?? 0,
      lastOrderAt: stat?.last ?? null,
      hasAccount: withAccount.has(b.id as string),
    };
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-gray-900">Tenants</h1>
      <p className="mt-1 text-sm text-gray-500">
        You are signed in as an admin, so you see every tenant. Pick one to open
        its dashboard or settings.
      </p>

      <div className="mt-6 overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50 text-left text-xs font-medium uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Country</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Last order</th>
              <th className="px-4 py-3">Login</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {tenants.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-medium text-gray-900">{t.companyName}</td>
                <td className="px-4 py-3 text-gray-600">
                  {t.ownerName ?? "—"}
                  {t.email && <div className="text-xs text-gray-400">{t.email}</div>}
                </td>
                <td className="px-4 py-3 text-gray-600">{t.country ?? "—"}</td>
                <td className="px-4 py-3 text-gray-600">{t.orders}</td>
                <td className="px-4 py-3 text-gray-600">
                  {t.lastOrderAt ? new Date(t.lastOrderAt).toLocaleDateString() : "—"}
                </td>
                <td className="px-4 py-3">
                  {t.hasAccount ? (
                    <span className="rounded bg-green-50 px-2 py-0.5 text-xs text-green-700">active</span>
                  ) : (
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">none</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/?boss=${t.id}`}
                    className="text-gray-700 underline hover:text-gray-900"
                  >
                    Dashboard
                  </Link>
                  <span className="mx-2 text-gray-300">|</span>
                  <Link
                    href={`/config?boss=${t.id}`}
                    className="text-gray-700 underline hover:text-gray-900"
                  >
                    Settings
                  </Link>
                </td>
              </tr>
            ))}
            {tenants.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                  No tenants yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
