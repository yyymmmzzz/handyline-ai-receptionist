import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getServiceClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/**
 * GET /api/me
 *
 * Who am I, and (for an admin) which tenants exist.
 *
 * The tenant list is only returned to admin; an owner learns their own
 * company name and nothing about anyone else.
 */
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let bosses: { id: string; companyName: string }[] = [];

  if (user.role === "admin") {
    const { data, error } = await getServiceClient()
      .from("bosses")
      .select("id, company_name")
      .order("company_name");
    if (error) {
      console.error("[me] failed to list tenants:", error.message);
    } else {
      bosses = (data ?? []).map((b) => ({ id: b.id as string, companyName: b.company_name as string }));
    }
  }

  return NextResponse.json({
    id: user.id,
    email: user.email,
    role: user.role,
    bossId: user.bossId,
    companyName: user.companyName,
    bosses,
  });
}
