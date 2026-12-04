import { timingSafeEqual } from "node:crypto";
import { getServiceClient } from "./supabase";

/**
 * The shared secret Vapi sends as `x-vapi-secret`.
 *
 * It lives in the `app_secrets` table rather than in a Vercel environment
 * variable so that the value can be written to the database and to the Vapi
 * assistant in one step, and so a missing configuration fails closed instead
 * of failing open.
 */
const CACHE_TTL_MS = 60_000;
let cached: { value: string | null; at: number } | null = null;

export async function getWebhookSecret(): Promise<string | null> {
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.value;

  const { data, error } = await getServiceClient()
    .from("app_secrets")
    .select("value")
    .eq("name", "webhook_secret")
    .maybeSingle();

  if (error) {
    console.error("[webhook-secret] lookup failed:", error.message);
  }

  const value = (data?.value as string | undefined) ?? null;
  cached = { value, at: Date.now() };
  return value;
}

export type WebhookAuthResult = "ok" | "unauthorized" | "not_configured";

/**
 * Fail closed: no configured secret means every request is refused, and a
 * missing header is refused even when a secret exists.
 */
export async function verifyWebhookSecret(headerValue: string | null): Promise<WebhookAuthResult> {
  const expected = await getWebhookSecret();
  if (!expected) return "not_configured";
  if (!headerValue) return "unauthorized";

  const a = Buffer.from(headerValue, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return "unauthorized";
  return timingSafeEqual(a, b) ? "ok" : "unauthorized";
}
