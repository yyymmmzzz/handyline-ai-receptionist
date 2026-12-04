import { getServiceClient } from "./supabase";
import {
  getBossByOutboundCallId,
  getBossByPhoneNumber,
  getBossByVapiAssistantId,
  createOrUpdateWorkOrder,
  detectCountryFromPhone,
} from "./order";
import type { Boss, VapiWebhookPayload } from "./types";

/**
 * Shared Vapi event handlers — used by both /api/vapi/webhook and
 * /api/vapi/tools routes. Vapi sends ALL events to one serverUrl, so
 * each route should be able to handle any event type. This is a
 * belt-and-suspenders setup: phone number + emergency assistant are
 * pointed at /api/vapi/webhook, but the main assistant's serverUrl
 * still points at /api/vapi/tools (legacy config). If Vapi ever
 * changes which URL events go to, the other route will catch them.
 *
 * Tenant resolution: the boss comes from the Vapi assistant that took the
 * call, or failing that from the number that was dialed. The caller's country
 * prefix is NOT a tenant key — two US merchants both answer +1 — and there is
 * no "default boss" fallback any more.
 */

type DataSource = "production" | "test" | "demo";

/**
 * Which tenant does this call belong to? Null when it cannot be attributed,
 * in which case the event is still logged (with a null boss_id, visible to
 * admin only) but no business action runs.
 */
async function resolveBossForCall(message: VapiWebhookPayload["message"]): Promise<Boss | null> {
  const assistantId =
    message.call?.assistantId ?? (message as { assistant?: { id?: string } }).assistant?.id ?? null;

  if (assistantId) {
    const byAssistant = await getBossByVapiAssistantId(assistantId);
    if (byAssistant) return byAssistant;
    console.warn(`[vapi] No boss owns assistant ${assistantId}`);
  }

  const dialed =
    (message as { phoneNumber?: { number?: string } }).phoneNumber?.number ??
    (message.call as { phoneNumber?: { number?: string } } | undefined)?.phoneNumber?.number ??
    null;

  if (dialed) {
    const byNumber = await getBossByPhoneNumber(dialed);
    if (byNumber) return byNumber;
    console.warn(`[vapi] No boss owns dialed number ${dialed}`);
  }

  // Outbound emergency calls: the assistant is shared and the dialed number is
  // the boss's own cell, so the tenant comes from the order the call was
  // placed for.
  const callId = message.call?.id ?? null;
  if (callId) {
    const byOutbound = await getBossByOutboundCallId(callId);
    if (byOutbound) return byOutbound;
  }

  return null;
}

export async function handleVapiEvent(
  payload: VapiWebhookPayload,
  dataSource: DataSource = "production",
): Promise<{ handled: boolean; note?: string }> {
  const { message } = payload;
  const eventType = message.type;
  const callId = message.call?.id;

  const boss = await resolveBossForCall(message);

  // Log every event to call_events for debugging — both routes share this.
  // Unattributable events are kept with a null boss_id so nothing is lost,
  // and the tenant policies keep them out of every merchant's view.
  try {
    const supabase = getServiceClient();
    await supabase.from("call_events").insert({
      vapi_call_id: callId || null,
      event_type: eventType,
      boss_id: boss?.id ?? null,
      payload: payload as unknown,
    });
  } catch (err) {
    console.error(`[vapi] Failed to log ${eventType} event:`, err);
  }

  if (!boss) {
    console.error(`[vapi] Cannot attribute ${eventType} (call ${callId ?? "?"}) to a tenant — no business action`);
    return { handled: false, note: "unattributable_tenant" };
  }

  if (eventType === "end-of-call-report") {
    await handleEndOfCall(boss, message, dataSource);
    return { handled: true };
  }

  if (eventType === "status-update") {
    await handleStatusUpdate(boss, message, dataSource);
    return { handled: true };
  }

  if (eventType === "tool-calls") {
    console.log(`[vapi] tool-calls event (${(message.toolCalls || []).length} calls) — should be handled by /tools route`);
    return { handled: false, note: "tool-calls must be handled by /tools" };
  }

  return { handled: true, note: `event_type=${eventType} logged but no business action` };
}

async function handleEndOfCall(
  boss: Boss,
  message: VapiWebhookPayload["message"],
  dataSource: DataSource,
): Promise<void> {
  const callId = message.call?.id;
  if (!callId) {
    console.warn("[vapi] end-of-call-report without call.id");
    return;
  }

  const customerNumber = message.call?.customer?.number;
  const country = detectCountryFromPhone(customerNumber);
  if (country && boss.country && boss.country !== country) {
    console.warn(`[vapi] Country mismatch: customer phone=${country}, boss country=${boss.country} — using ${boss.country} boss anyway`);
  }

  const supabase = getServiceClient();
  const order = await createOrUpdateWorkOrder(boss, callId, message, undefined, dataSource);

  // Backfill call_events with work_order_id
  await supabase
    .from("call_events")
    .update({ work_order_id: order.id })
    .eq("vapi_call_id", callId);

  console.log(`[vapi] Work order ${order.id} (${order.ai_decision}) created/updated for call ${callId} (boss=${boss.company_name})`);
}

async function handleStatusUpdate(
  boss: Boss,
  message: VapiWebhookPayload["message"],
  dataSource: DataSource,
): Promise<void> {
  const status = message.status;
  const callId = message.call?.id;
  console.log(`[vapi] Call ${callId} status: ${status}`);

  if (status === "in-progress" && callId) {
    const supabase = getServiceClient();
    const { data: existing } = await supabase
      .from("work_orders")
      .select("id")
      .eq("vapi_call_id", callId)
      .single();

    if (!existing) {
      const customerNumber = message.call?.customer?.number || "";
      const country = detectCountryFromPhone(customerNumber) || boss.country || "US";
      const { data, error } = await supabase
        .from("work_orders")
        .insert({
          boss_id: boss.id,
          customer_phone: customerNumber,
          ai_decision: "unsure", // placeholder
          status: "pending",
          vapi_call_id: callId,
          summary: "📞 Call in progress...",
          data_source: dataSource,
          country: country,
        })
        .select()
        .single();

      if (error) {
        console.error("[vapi] Failed to create placeholder order:", error);
      } else {
        console.log(`[vapi] Placeholder work order ${data.id} created for call ${callId} (boss=${boss.company_name})`);
      }
    }
  }
}
