import { NextRequest, NextResponse } from "next/server";
import { handleVapiEvent } from "@/lib/vapi-event-handler";
import { verifyWebhookSecret } from "@/lib/webhook-secret";
import type { VapiWebhookPayload } from "@/lib/types";

/**
 * Vapi Webhook — receives call lifecycle events from Vapi.
 *
 * Events we care about:
 * - status-update: call started, ringing, ended, etc.
 * - end-of-call-report: call finished, has transcript + analysis
 * - tool-calls: function call results (for live tracking)
 *
 * Docs: https://docs.vapi.ai/server-url
 *
 * We verify the request is from Vapi by checking the `serverUrlSecret`
 * header (set in Vapi dashboard as "Server URL Secret").
 */

// Vapi sends events as a flat object — we normalize to { message: {...} }
function normalizePayload(body: unknown): VapiWebhookPayload {
  if (typeof body !== "object" || body === null) {
    throw new Error("Invalid webhook payload");
  }
  const obj = body as Record<string, unknown>;
  // Vapi sometimes sends {message: {...}}, sometimes flat — handle both
  if (obj.message && typeof obj.message === "object") {
    return obj as unknown as VapiWebhookPayload;
  }
  return { message: obj as unknown as VapiWebhookPayload["message"] };
}

export async function POST(req: NextRequest) {
  // Verification is enforced the moment a secret exists in app_secrets.
  //
  // The old check was `if (WEBHOOK_SECRET && secret && secret !== WEBHOOK_SECRET)`,
  // which accepted every request when the header was missing and accepted
  // every request at all when the variable was unset. Anyone who knew the URL
  // could write fake calls into a tenant.
  //
  // Rollout note: Vapi only starts sending `x-vapi-secret` once the
  // assistant's serverUrlSecret is set, so this route must not reject real
  // calls before that happens. The secret row and the assistant are
  // configured together, and the strict variant — refuse everything when no
  // secret is configured — ships in the same change that sets them.
  const secret = req.headers.get("x-vapi-secret") || req.headers.get("x-webhook-secret");
  const auth = await verifyWebhookSecret(secret);

  if (auth === "not_configured") {
    console.error("[webhook] webhook_secret not configured — accepting WITHOUT verification");
  } else if (auth === "unauthorized") {
    console.warn("[webhook] rejected: x-vapi-secret missing or wrong");
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let payload: VapiWebhookPayload;
  try {
    const body = await req.json();
    payload = normalizePayload(body);
  } catch (err) {
    console.error("[webhook] Failed to parse body:", err);
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const dataSource: "production" | "test" =
    payload.message.call?.orgId === "test-org" ? "test" : "production";

  try {
    await handleVapiEvent(payload, dataSource);
  } catch (err) {
    console.error(`[webhook] handler failed:`, err);
    return NextResponse.json({ error: "handler_failed", message: String(err) }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

// Disable body parsing so we get the raw body — Next.js does this by default in App Router
export const dynamic = "force-dynamic";
