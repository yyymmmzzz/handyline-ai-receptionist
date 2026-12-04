#!/usr/bin/env node
/**
 * configure-vapi-webhook-secret.js — put one shared secret on both sides.
 *
 * The webhook routes verify `x-vapi-secret` against the `webhook_secret` row in
 * `app_secrets`. Vapi only sends that header once the assistant's
 * `serverUrlSecret` is set, so the two have to be configured together or real
 * calls get rejected.
 *
 * This script generates a fresh secret, writes it to `app_secrets`, and sets it
 * on every Vapi assistant whose serverUrl points at this app. Assistants
 * pointing somewhere else are left alone and reported.
 *
 * The secret value is never printed.
 *
 * Usage:
 *   node scripts/configure-vapi-webhook-secret.js            # rotate + apply
 *   node scripts/configure-vapi-webhook-secret.js --reuse    # keep the stored secret, re-apply to Vapi
 *   node scripts/configure-vapi-webhook-secret.js --inspect  # report only
 *
 * Vapi never returns the secret it stores — only `isServerUrlSecretSet` — so
 * "did it take?" is answered by that flag, not by comparing values.
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");

const ENV_TEXT = fs.readFileSync(path.join(__dirname, "..", ".env.local"), "utf-8");

function env(name) {
  const match = ENV_TEXT.match(new RegExp(`^${name}=(.+)$`, "m"));
  return match ? match[1].trim() : null;
}

const INSPECT_ONLY = process.argv.includes("--inspect");
const REUSE = process.argv.includes("--reuse");

const supabaseUrl = env("NEXT_PUBLIC_SUPABASE_URL");
const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
const vapiKey = env("VAPI_API_KEY");

if (!supabaseUrl || !serviceKey || !vapiKey) {
  console.error("✗ missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / VAPI_API_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function vapi(method, apiPath, body) {
  const res = await fetch(`https://api.vapi.ai${apiPath}`, {
    method,
    headers: { Authorization: `Bearer ${vapiKey}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* keep null */
  }
  return { status: res.status, json };
}

(async () => {
  // Every assistant we know about: the ones bound to a tenant, plus the env ones.
  const { data: bosses, error: bossError } = await supabase
    .from("bosses")
    .select("company_name, vapi_assistant_id")
    .not("vapi_assistant_id", "is", null);

  if (bossError) {
    console.error(`✗ failed to read bosses: ${bossError.message}`);
    process.exit(1);
  }

  const ids = new Set();
  for (const b of bosses ?? []) ids.add(b.vapi_assistant_id);
  for (const name of ["VAPI_ASSISTANT_ID", "VAPI_EMERGENCY_ASSISTANT_ID"]) {
    const value = env(name);
    if (value) ids.add(value);
  }

  const appHost = (() => {
    try {
      return new URL(env("NEXT_PUBLIC_APP_URL") || "https://demo-navy-chi-47.vercel.app").host;
    } catch {
      return "demo-navy-chi-47.vercel.app";
    }
  })();

  console.log(`App host: ${appHost}\n`);
  console.log("Assistants:");

  const targets = [];

  for (const id of ids) {
    const { status, json } = await vapi("GET", `/assistant/${id}`);
    if (status !== 200 || !json) {
      console.log(`  ✗ ${id}: could not read (HTTP ${status})`);
      continue;
    }
    const serverUrl = json.serverUrl ?? null;
    const pointsHere = typeof serverUrl === "string" && serverUrl.includes(appHost);
    // Vapi never returns the secret value — only whether one is set.
    const secretSet = json.isServerUrlSecretSet === true;

    console.log(
      `  ${pointsHere ? "•" : "○"} ${id}  ${json.name}\n      serverUrl=${serverUrl ?? "(none)"}\n      secret=${secretSet ? "set" : "none"}`,
    );

    if (pointsHere) targets.push(id);
  }

  if (INSPECT_ONLY) {
    console.log(`\n${targets.length} assistant(s) point at this app.`);
    return;
  }

  if (targets.length === 0) {
    console.error("\n✗ no assistant points at this app — refusing to set a secret");
    process.exit(1);
  }

  let secret = null;

  if (REUSE) {
    const { data: existing, error: readError } = await supabase
      .from("app_secrets")
      .select("value")
      .eq("name", "webhook_secret")
      .maybeSingle();

    if (readError) {
      console.error(`\n✗ failed to read app_secrets: ${readError.message}`);
      process.exit(1);
    }
    if (!existing?.value) {
      console.error("\n✗ --reuse given but no webhook_secret exists yet");
      process.exit(1);
    }
    secret = existing.value;
    console.log("\n• reusing the webhook_secret already in app_secrets");
  } else {
    secret = crypto.randomBytes(32).toString("base64url");
    const { error: secretError } = await supabase
      .from("app_secrets")
      .upsert({ name: "webhook_secret", value: secret }, { onConflict: "name" });

    if (secretError) {
      console.error(`\n✗ failed to write app_secrets: ${secretError.message}`);
      process.exit(1);
    }
    console.log("\n✓ new webhook_secret written to app_secrets");
  }

  for (const id of targets) {
    const { status } = await vapi("PATCH", `/assistant/${id}`, { serverUrlSecret: secret });
    if (status >= 300) {
      console.error(`✗ ${id}: PATCH failed (HTTP ${status})`);
      process.exit(1);
    }
    const { json } = await vapi("GET", `/assistant/${id}`);
    const ok = json?.isServerUrlSecretSet === true;
    console.log(`${ok ? "✓" : "✗"} ${id}: serverUrlSecret ${ok ? "set" : "NOT set"}`);
    if (!ok) process.exit(1);
  }

  console.log("\nBoth sides are configured. The routes now enforce the header.");
})().catch((err) => {
  console.error("✗ unexpected failure:", err);
  process.exit(1);
});
