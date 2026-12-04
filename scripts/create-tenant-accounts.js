#!/usr/bin/env node
/**
 * create-tenant-accounts.js — create a login account and bind it to a tenant.
 *
 * Accounts are issued by hand (there is no self-service signup), so this is
 * the provisioning step: it creates the Supabase Auth identity, writes the
 * `users` row that maps that identity to a boss, and prints a one-time link
 * the person uses to set their own password.
 *
 * No email is sent — the link is printed so it can be handed over directly.
 *
 * Usage:
 *   node scripts/create-tenant-accounts.js --email a@b.com --role admin
 *   node scripts/create-tenant-accounts.js --email a@b.com --role owner --boss <boss-uuid>
 *   node scripts/create-tenant-accounts.js --email a@b.com --role owner --boss <uuid> --app-url http://localhost:3000
 *
 * Re-running for an existing address re-issues the link and repairs the users
 * row; it does not create a second account.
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

function arg(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? null : process.argv[index + 1] ?? null;
}

const email = arg("--email");
const role = arg("--role") || "owner";
const bossId = arg("--boss");
const appUrl = arg("--app-url") || "https://demo-navy-chi-47.vercel.app";

if (!email) {
  console.error("✗ --email is required");
  process.exit(1);
}
if (!["owner", "admin"].includes(role)) {
  console.error("✗ --role must be owner or admin");
  process.exit(1);
}
if (role === "owner" && !bossId) {
  console.error("✗ --boss <uuid> is required for an owner");
  process.exit(1);
}
if (role === "admin" && bossId) {
  console.error("✗ an admin is not bound to a tenant — drop --boss");
  process.exit(1);
}

const url = env("NEXT_PUBLIC_SUPABASE_URL");
const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
if (!url || !serviceKey) {
  console.error("✗ NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing from .env.local");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

(async () => {
  const password = crypto.randomBytes(24).toString("base64url");

  let userId = null;

  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
    password,
  });

  if (createError) {
    if (!/already|exists|registered/i.test(createError.message)) {
      console.error(`✗ createUser failed: ${createError.message}`);
      process.exit(1);
    }
    const { data: list, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (listError) {
      console.error(`✗ listUsers failed: ${listError.message}`);
      process.exit(1);
    }
    const existing = list.users.find((u) => (u.email || "").toLowerCase() === email.toLowerCase());
    if (!existing) {
      console.error(`✗ ${email} reported as existing but was not found`);
      process.exit(1);
    }
    userId = existing.id;
    console.log(`• auth user already exists (${userId})`);
  } else {
    userId = created.user.id;
    console.log(`✓ created auth user ${userId}`);
  }

  const { error: rowError } = await supabase
    .from("users")
    .upsert({ id: userId, boss_id: bossId, role, email }, { onConflict: "id" });

  if (rowError) {
    console.error(`✗ users row failed: ${rowError.message}`);
    process.exit(1);
  }
  console.log(`✓ users row: role=${role}${bossId ? ` boss=${bossId}` : ""}`);

  const { data: link, error: linkError } = await supabase.auth.admin.generateLink({
    type: "recovery",
    email,
    options: { redirectTo: `${appUrl}/reset-password` },
  });

  if (linkError) {
    console.error(`✗ generateLink failed: ${linkError.message}`);
    process.exit(1);
  }

  const actionLink = link?.properties?.action_link;
  if (!actionLink) {
    console.error("✗ no action_link returned");
    process.exit(1);
  }

  console.log("");
  console.log("Set-password link (single use, hand this over directly):");
  console.log(actionLink);
})().catch((err) => {
  console.error("✗ unexpected failure:", err);
  process.exit(1);
});
