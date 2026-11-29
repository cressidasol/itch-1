// Runs supabase/schema.sql on an in-process Postgres with a stubbed Supabase `auth` schema,
// then checks tenant isolation and role rules as the `authenticated` role.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
const OWNER = "00000000-0000-0000-0000-0000000000c1";
const VIEWER = "00000000-0000-0000-0000-0000000000c2";

async function setup() {
  const db = new PGlite();
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role authenticated;
    insert into auth.users values ('${A}'), ('${B}'), ('${OWNER}'), ('${VIEWER}');
  `);
  await db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  await db.exec(`
    grant usage on schema public, auth to authenticated;
    grant all on all tables in schema public to authenticated;
    grant execute on all functions in schema public, auth to authenticated;
  `);
  return db;
}

const as = async (db: PGlite, user: string, sql: string, params: unknown[] = []) => {
  await db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
  return db.query<Record<string, unknown>>(sql, params);
};

test("RLS: orgs are isolated, roles are enforced", async () => {
  const db = await setup();
  const orgA = (await as(db, A, "select create_org('Acme', 40) as id")).rows[0].id as string;
  const orgB = (await as(db, B, "select create_org('Beta', 20) as id")).rows[0].id as string;

  const ins = `insert into subscriptions (org_id, vendor, category, department, cycle, monthly_cost, next_renewal) values ($1, $2, 'Design', $3, 'Monthly', 100, '2027-01-01') returning id`;
  const figma = (await as(db, A, ins, [orgA, "Figma", "Design"])).rows[0].id;
  await as(db, A, ins, [orgA, "Salesforce", "Sales"]);
  await as(db, B, ins, [orgB, "Zoom", "Ops"]);

  // Cross-tenant reads and writes are invisible / no-ops.
  assert.deepEqual((await as(db, B, "select vendor from subscriptions order by vendor")).rows.map((r) => r.vendor), ["Zoom"]);
  assert.equal((await as(db, B, "select count(*)::int as n from orgs where id = $1", [orgA])).rows[0].n, 0);
  assert.equal((await as(db, B, "update subscriptions set monthly_cost = 0 where id = $1", [figma])).affectedRows, 0);
  await assert.rejects(as(db, B, ins, [orgA, "Evil", "Design"]), /row-level security/);

  // Admin adds a Department Owner (Design) and a Viewer.
  await as(db, A, "insert into memberships (org_id, user_id, role, department) values ($1, $2, 'Department Owner', 'Design'), ($1, $3, 'Viewer', null)", [orgA, OWNER, VIEWER]);

  assert.equal((await as(db, OWNER, "update subscriptions set monthly_cost = 90 where vendor = 'Figma'")).affectedRows, 1);
  assert.equal((await as(db, OWNER, "update subscriptions set monthly_cost = 90 where vendor = 'Salesforce'")).affectedRows, 0);
  await assert.rejects(as(db, OWNER, "update subscriptions set department = 'Sales' where vendor = 'Figma'"), /row-level security/);

  assert.equal((await as(db, VIEWER, "select count(*)::int as n from subscriptions")).rows[0].n, 2);
  assert.equal((await as(db, VIEWER, "update subscriptions set monthly_cost = 1")).affectedRows, 0);
  assert.equal((await as(db, VIEWER, "update orgs set plan = 'growth'")).affectedRows, 0);

  await assert.rejects(as(db, "", "select create_org('Anon', 1)"), /not signed in/);
});
