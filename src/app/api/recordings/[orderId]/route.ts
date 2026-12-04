import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getServiceClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const BUCKET = "call-recordings";
const SIGNED_URL_SECONDS = 300;

/**
 * Pull the object key out of one of our own storage URLs.
 *
 * Both shapes are accepted: the old `/object/public/<bucket>/<key>` written
 * before the bucket was private, and the `/object/<bucket>/<key>` written
 * since. Anything else (a Vapi or Twilio URL) returns null.
 */
function objectKeyFromUrl(url: string): string | null {
  const marker = `/${BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;

  const rawKey = url.slice(index + marker.length).split("?")[0];
  if (!rawKey || rawKey.includes("..") || rawKey.startsWith("/")) return null;

  try {
    return decodeURIComponent(rawKey);
  } catch {
    return null;
  }
}

/**
 * GET /api/recordings/[orderId]
 *
 * Hands out a short-lived signed URL for one call recording.
 *
 * The bucket is private, so the browser cannot play a stored URL directly.
 * This route is the only way in: it checks the session, checks that the order
 * belongs to the caller's tenant, and only then signs.
 *
 * A wrong-tenant order answers 404 rather than 403 — a tenant should not be
 * able to learn that someone else's order exists.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderId: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { orderId } = await context.params;

  const service = getServiceClient();
  const { data: order, error } = await service
    .from("work_orders")
    .select("id, boss_id, recording_url")
    .eq("id", orderId)
    .maybeSingle();

  if (error) {
    console.error("[recordings] lookup failed:", error.message);
    return NextResponse.json({ error: "lookup_failed" }, { status: 500 });
  }
  if (!order) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (user.role !== "admin" && order.boss_id !== user.bossId) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const stored = order.recording_url as string | null;
  if (!stored) {
    return NextResponse.json({ url: null, expiresIn: 0 });
  }

  const key = objectKeyFromUrl(stored);
  if (!key) {
    // Not our storage — a Vapi or Twilio URL that has probably expired by now.
    // Hand it back as-is; the player will simply fail if it is dead.
    return NextResponse.json({ url: stored, expiresIn: 0, external: true });
  }

  const { data: signed, error: signError } = await service.storage
    .from(BUCKET)
    .createSignedUrl(key, SIGNED_URL_SECONDS);

  if (signError || !signed?.signedUrl) {
    console.error("[recordings] signing failed:", signError?.message);
    return NextResponse.json({ error: "sign_failed" }, { status: 500 });
  }

  return NextResponse.json({ url: signed.signedUrl, expiresIn: SIGNED_URL_SECONDS });
}
