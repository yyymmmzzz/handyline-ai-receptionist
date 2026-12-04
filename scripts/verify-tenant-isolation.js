#!/usr/bin/env node
/**
 * verify-tenant-isolation.js — prove the RLS policies actually isolate tenants.
 *
 * It runs as the `authenticated` and `anon` Postgres roles with a simulated
 * JWT, exactly as PostgREST would, and asserts what each identity can see.
 * A policy that looks right but does not filter is the failure mode this
 * catches, so it is worth re-running after any policy change.
 *
 * Usage:
 *   node scripts/verify-tenant-isolation.js
 *
 * Exits non-zero on the first failed expectation.
 */

const fs = require("fs");
const path = require("path");
const https = require("https");

const ENV_TEXT = fs.readFileSync(path.join(__dirname, "..", ".env.local"), "utf-8");

function env(name) {
  const match = ENV_TEXT.match(new RegExp(`^${name}=(.+)$`, "m"));
  return match ? match[1].trim() : null;
}

const TOKEN = env("SUPABASE_ACCESS_TOKEN");
const PROJECT_REF = env("SUPABASE_PROJECT_REF") || "cggqxaxunqxsgurgmiqh";

if (!TOKEN) {
  console.error("✗ SUPABASE_ACCESS_TOKEN missing from .env.local");
  process.exit(1);
}

function query(sql) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({ query: sql });
    const req = https.request(
      `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${TOKEN}`,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          if (res.statusCode >= 300) {
            reject(new Error(`HTTP ${res.statusCode}: ${body.slice(0, 400)}`));
            return;
          }
          try {
            resolve(JSON.parse(body));
          } catch {
            reject(new Error(`bad JSON: ${body.slice(0, 400)}`));
          }
        });
      },
    );
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

/** What can this identity see? Runs inside one transaction as `role`. */
function countsAs(role, sub) {
  const claims = sub
    ? `select set_config('request.jwt.claims', '{"sub":"${sub}","role":"authenticated"}', true);`
    : "";
  return `
begin;
set local role ${role};
${claims}
select
  (select count(*) from work_orders)  as work_orders,
  (select count(*) from customers)    as customers,
  (select count(*) from notifications) as notifications,
  (select count(*) from call_events)  as call_events,
  (select count(*) from llm_usage)    as llm_usage,
  (select count(*) from bosses)       as bosses,
  (select count(*) from users)        as users;
commit;`;
}

let failures = 0;

function check(label, actual, expected) {
  const ok = actual === expected;
  if (!ok) failures += 1;
  console.log(`  ${ok ? "✓" : "✗"} ${label}: ${actual}${ok ? "" : ` (expected ${expected})`}`);
}

(async () => {
  const users = await query(
    `select u.id, u.role, u.boss_id, b.company_name
       from public.users u left join public.bosses b on b.id = u.boss_id
      order by u.role, b.company_name`,
  );
  console.log("Accounts:");
  for (const u of users) {
    console.log(`  ${u.role.padEnd(5)} ${u.id}  ${u.company_name ?? "(all tenants)"}`);
  }

  const admin = users.find((u) => u.role === "admin");
  const owners = users.filter((u) => u.role === "owner");

  const truth = await query(
    `select
       (select count(*) from work_orders) as work_orders,
       (select count(*) from customers) as customers,
       (select count(*) from notifications) as notifications,
       (select count(*) from call_events) as call_events,
       (select count(*) from llm_usage) as llm_usage,
       (select count(*) from bosses) as bosses,
       (select count(*) from users) as users`,
  );
  const total = truth[0];

  console.log("\nTotal rows (service role):");
  for (const [key, value] of Object.entries(total)) {
    console.log(`  ${key.padEnd(14)} ${value}`);
  }

  // --- anon -----------------------------------------------------------------
  // Tables the anon role has no SELECT grant on fail with "permission denied"
  // rather than returning zero rows. That is a stronger result than an empty
  // read, so both count as a pass.
  console.log("\nAnonymous (anon key, no session):");
  for (const key of Object.keys(total)) {
    try {
      const rows = await query(
        `begin; set local role anon; select count(*) as n from public.${key}; commit;`,
      );
      check(key, rows[0].n, 0);
    } catch (err) {
      if (/permission denied/i.test(err.message)) {
        console.log(`  ✓ ${key}: refused (permission denied)`);
      } else {
        failures += 1;
        console.log(`  ✗ ${key}: unexpected error — ${err.message.slice(0, 120)}`);
      }
    }
  }

  // --- each owner -----------------------------------------------------------
  for (const owner of owners) {
    console.log(`\nOwner — ${owner.company_name}:`);
    const seen = (await query(countsAs("authenticated", owner.id)))[0];

    const own = await query(
      `select
         (select count(*) from work_orders where boss_id = '${owner.boss_id}') as work_orders,
         (select count(*) from customers where boss_id = '${owner.boss_id}') as customers,
         (select count(*) from notifications where boss_id = '${owner.boss_id}') as notifications,
         (select count(*) from call_events where boss_id = '${owner.boss_id}') as call_events,
         (select count(*) from bosses where id = '${owner.boss_id}') as bosses`,
    );
    const expected = own[0];

    check("work_orders", seen.work_orders, expected.work_orders);
    check("customers", seen.customers, expected.customers);
    check("notifications", seen.notifications, expected.notifications);
    check("call_events", seen.call_events, expected.call_events);
    check("bosses", seen.bosses, expected.bosses);
    check("llm_usage (never exposed)", seen.llm_usage, 0);
    check("users (only self)", seen.users, 1);
  }

  // --- admin ----------------------------------------------------------------
  if (admin) {
    console.log("\nAdmin:");
    const seen = (await query(countsAs("authenticated", admin.id)))[0];
    for (const key of Object.keys(total)) {
      check(key, seen[key], total[key]);
    }
  }

  // --- writes ---------------------------------------------------------------
  console.log("\nWrite attempts (must all be refused):");
  const target = owners[0];
  if (target) {
    const attempts = [
      [
        "owner updates their own work order",
        `begin; set local role authenticated;
         select set_config('request.jwt.claims', '{"sub":"${target.id}","role":"authenticated"}', true);
         update public.work_orders set status = 'confirmed' where boss_id = '${target.boss_id}';
         commit;`,
      ],
      [
        "owner inserts a work order",
        `begin; set local role authenticated;
         select set_config('request.jwt.claims', '{"sub":"${target.id}","role":"authenticated"}', true);
         insert into public.work_orders (boss_id, status) values ('${target.boss_id}', 'pending');
         commit;`,
      ],
      [
        "anon reads app_secrets",
        `begin; set local role anon; select count(*) from public.app_secrets; commit;`,
      ],
    ];

    for (const [label, sql] of attempts) {
      try {
        await query(sql);
        failures += 1;
        console.log(`  ✗ ${label}: ALLOWED`);
      } catch (err) {
        const refused = /permission denied|policy|row-level security/i.test(err.message);
        if (!refused) failures += 1;
        console.log(
          `  ${refused ? "✓" : "✗"} ${label}: ${refused ? "refused" : `unexpected error — ${err.message.slice(0, 120)}`}`,
        );
      }
    }
  }

  console.log(failures === 0 ? "\nAll isolation checks passed." : `\n${failures} check(s) FAILED.`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((err) => {
  console.error("✗ verification failed to run:", err.message);
  process.exit(1);
});
