import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getServiceClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/boss/config
 *
 * The merchant settings write. It used to run in the browser against the anon
 * key, where RLS silently rejected it — the settings page could not save
 * anything. Writes now go through here, where the tenant comes from the
 * session rather than from the request.
 *
 * Body: the editable boss fields. Admin may target a tenant with ?boss=<id>.
 */

const EDITABLE = [
  "company_name",
  "owner_name",
  "phone",
  "email",
  "service_base_address",
  "service_base_zip",
  "service_radius_miles",
  "service_trades",
  "diagnostic_fee",
  "business_hours",
  "timezone",
  "price_list",
  "faq",
  "whitelist_numbers",
  "out_of_area_fee",
  "free_distance_miles",
  "distance_surcharge_per_mile",
  "service_zip_prefixes",
  "accepts_commercial",
  "commercial_note",
  "payment_methods",
  "card_surcharge_pct",
  "preferred_payment",
  "routing_mode",
  "routing_ring_seconds",
  "ai_line_enabled",
  "human_line_enabled",
  "human_line_ring_seconds",
  "human_line_fallback",
  "human_line_priority_in_hours",
  "human_answer_phone",
  "emergency_retry_backoff_minutes",
  "emergency_sms_fallback",
  "emergency_voicemail_instruction",
] as const;

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const requested = req.nextUrl.searchParams.get("boss");
  const bossId = user.role === "owner" ? user.bossId : requested;

  if (!bossId) {
    return NextResponse.json({ error: "boss_id_required" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const update: Record<string, unknown> = {};
  for (const key of EDITABLE) {
    if (key in body) update[key] = body[key];
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "nothing_to_update" }, { status: 400 });
  }

  update.updated_at = new Date().toISOString();

  const { data, error } = await getServiceClient()
    .from("bosses")
    .update(update)
    .eq("id", bossId)
    .select("id, company_name, updated_at")
    .maybeSingle();

  if (error) {
    console.error("[boss/config] update failed:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "boss_not_found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, boss: data });
}
