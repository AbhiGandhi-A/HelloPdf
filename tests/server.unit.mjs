import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { createHmac } from "node:crypto";
import { onRequest as admin, parseCSV } from "../functions/admin/[[path]].js";
import { onRequest as account } from "../functions/account/[[path]].js";
import { onRequestPost as metrics } from "../functions/api/metrics.js";
import { onRequest as contact } from "../functions/api/contact.js";
import { onRequestGet as sponsor } from "../functions/api/sponsor.js";
import { sellers, change } from "../server/ads.js";
import { views, quota, allowed } from "../server/dashboard.js";
import { webhook, enabled } from "../server/billing.js";
import { onRequestGet as adsTxt } from "../functions/ads.txt.js";
import { optimize } from "svgo";
function database() {
  const db = new DatabaseSync(":memory:");
  for (const name of readdirSync("migrations").sort())
    db.exec(readFileSync("migrations/" + name, "utf8"));
  const prepare = (sql) => {
    const s = db.prepare(sql);
    function bound(...args) {
      return {
        bind: bound,
        first: () => s.get(...args),
        all: () => ({ results: s.all(...args) }),
        run: () => ({ meta: s.run(...args) }),
      };
    }
    return bound();
  };
  return {
    db,
    prepare,
    batch(stmts) {
      db.exec("BEGIN");
      try {
        const rows = stmts.map((s) => s.all());
        db.exec("COMMIT");
        return rows;
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    },
  };
}
const origin = "https://test.invalid";
function post(path, data, headers = {}) {
  const body = new URLSearchParams(data);
  return new Request(origin + path, {
    method: "POST",
    body,
    headers: {
      origin,
      "content-length": String(body.toString().length),
      ...headers,
    },
  });
}
test("SVGO retains style application after selector updates", () => {
  assert.match(
    optimize(
      '<svg xmlns="http://www.w3.org/2000/svg"><style>.red{fill:red}</style><path class="red" d="M0 0h10v10z"/></svg>',
    ).data,
    /fill:red/,
  );
});
test("full admin navigation, signed sessions, role restrictions, malicious content and CSRF", async (t) => {
  const DB = database(),
    env = {
      DB,
      MFA_ENFORCED: "true",
      ACCESS_AUD: "admin-audience",
      ACCESS_ISSUER: "https://example.cloudflareaccess.com",
    };
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const token = async (exp, aud = env.ACCESS_AUD) =>
    new SignJWT({ email: "owner@example.org" })
      .setProtectedHeader({ alg: "RS256", kid: "test" })
      .setIssuer(env.ACCESS_ISSUER)
      .setSubject("fixture")
      .setAudience(aud)
      .setExpirationTime(exp)
      .sign(privateKey);
  const key = { ...(await exportJWK(publicKey)), kid: "test" };
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ keys: [key] }),
  );
  const headers = { "cf-access-jwt-assertion": await token("1h") };
  DB.db.exec(
    "INSERT INTO admin_users VALUES('owner@example.org','super',1);INSERT INTO contact_messages(email,message) VALUES('test@example.org','<script>evil()</script>')",
  );
  const get = (page, h = headers) =>
    admin({
      env,
      request: new Request(origin + "/admin/" + page, { headers: h }),
    });
  assert.equal((await get("security", {})).status, 403);
  assert.equal(
    (await get("security", { "cf-access-jwt-assertion": await token(1) }))
      .status,
    403,
  );
  for (const page of Object.keys(views)) {
    const res = await get(page);
    assert.equal(res.status, 200, page);
    assert.doesNotMatch(await res.text(), /<script>evil/);
  }
  const save = (page, data, originHeader = origin) =>
    admin({
      env,
      request: post("/admin/" + page, data, {
        ...headers,
        origin: originHeader,
      }),
    });
  assert.equal(
    (
      await save(
        "ads-txt",
        { verified: "on", body: "example.org, test, DIRECT" },
        "https://foreign.invalid",
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await save("ads-txt", {
        verified: "on",
        body: "example.org, test, DIRECT",
      })
    ).status,
    303,
  );
  assert.equal(
    await (await adsTxt({ env })).text(),
    "example.org, test, DIRECT\n",
  );
  assert.equal(
    (await save("contact", { id: 1, status: "resolved" })).status,
    303,
  );
  assert.equal(
    DB.prepare("SELECT status FROM contact_messages").first().status,
    "resolved",
  );
  assert.equal((await get("tools?q=merge&export=1")).status, 200);
  DB.db.exec("UPDATE admin_users SET role='analyst'");
  assert.equal((await get("security")).status, 403);
  assert.equal((await save("ad-revenue", {})).status, 403);
  assert.equal((await get("analytics")).status, 200);
  assert.equal(allowed("editor", "ad-networks"), false);
  assert.equal(allowed("ads", "users"), false);
  assert.equal(allowed("admin", "security"), false);
  const customer = {
    ...env,
    ACCOUNT_AUD: "customer-audience",
    ACCOUNT_ISSUER: env.ACCESS_ISSUER,
  };
  assert.equal(
    (
      await account({
        env: customer,
        request: new Request(origin + "/account/", { headers }),
      })
    ).status,
    403,
  );
  const customerToken = await token("1h", customer.ACCOUNT_AUD);
  assert.equal(
    (
      await account({
        env: customer,
        request: new Request(origin + "/account/", {
          headers: { "cf-access-jwt-assertion": customerToken },
        }),
      })
    ).status,
    200,
  );
});
test("sellers, revenue minor units and quota thresholds", () => {
  assert.throws(() =>
    sellers("example.org, a, DIRECT\nEXAMPLE.ORG, a, RESELLER"),
  );
  assert.throws(() => sellers("https://example.org, a, DIRECT"));
  const header =
    "day,provider,currency,status,country,device,tool,revenue,impressions,pageviews,requests,filled";
  const csv =
    header +
    "\n2026-12-01,Media.net,EUR,estimated,IN,tablet,merge-pdf,12.03,1,1,1,1";
  assert.equal(parseCSV(csv)[0][7], 1203);
  assert.throws(() => parseCSV(csv.replace("12.03", "12.033")));
  assert.deepEqual(
    [50, 75, 90, 100].map((x) => quota(x, 100)),
    [50, 75, 90, 100].map((x) => "Reached " + x + "%"),
  );
});
test("direct campaigns require explicit provider approval, placement and global switch", async () => {
  const DB = database(),
    env = { DB, SPONSORS_APPROVED: "true" },
    ctx = { env, request: new Request(origin + "/api/sponsor") };
  assert.equal((await (await sponsor(ctx)).json()).length, 0);
  const set = async (page, data) =>
    DB.batch(await change(DB, page, new URLSearchParams(data), "test"));
  await set("sponsors", {
    title: "Test",
    href: "https://example.org",
    start: "2001-01-01",
    end: "2090-01-01",
    approved: "on",
  });
  await set("ad-networks", {
    provider: "Custom direct sponsorship provider",
    approval: "approved",
  });
  await set("ad-placements", {
    dimensions: "responsive",
    device: "all",
    enabled: "on",
    id: "home-grid",
    allocation: 100,
  });
  await set("advertisements", { advertising: "on" });
  assert.equal((await (await sponsor(ctx)).json()).length, 1);
  await set("advertisements", { advertising: "off" });
  assert.equal((await (await sponsor(ctx)).json()).length, 0);
});
test("signed mock subscriptions, replay and closed live mode", async (t) => {
  const DB = database(),
    env = {
      DB,
      STAGE: "staging",
      PAYMENTS_MODE: "test",
      RAZORPAY_KEY_ID: "rzp_test_fixture",
      RAZORPAY_KEY_SECRET: "fixture",
      RAZORPAY_WEBHOOK_SECRET: "fixture",
      RAZORPAY_MONTHLY_PLAN: "plan_m",
      RAZORPAY_YEARLY_PLAN: "plan_y",
    };
  assert.equal(enabled({ ...env, STAGE: "production" }), false);
  DB.db.exec(
    "INSERT INTO users VALUES('id','example@example.org');INSERT INTO subscriptions(id,user_id,plan,status) VALUES('sub_test','id','monthly','created')",
  );
  const sub = {
    id: "sub_test",
    plan_id: "plan_m",
    current_end: 2000000000,
    status: "active",
  };
  t.mock.method(globalThis, "fetch", async () => Response.json(sub));
  const body = JSON.stringify({
    event: "subscription.charged",
    created_at: 100,
    payload: {
      subscription: { entity: sub },
      payment: {
        entity: {
          id: "pay_test",
          amount: 9900,
          currency: "INR",
          status: "captured",
          invoice_id: "inv_test",
        },
      },
    },
  });
  const sig = createHmac("sha256", "fixture").update(body).digest("hex");
  const send = (signature) =>
    webhook({
      env,
      request: new Request(origin + "/api/razorpay", {
        method: "POST",
        body,
        headers: {
          "content-length": String(body.length),
          "x-razorpay-signature": signature,
          "x-razorpay-event-id": "evt",
        },
      }),
    });
  assert.equal((await send("bad")).status, 401);
  assert.equal((await send(sig)).status, 200);
  assert.equal((await send(sig)).status, 200);
  assert.equal(
    DB.prepare("SELECT count(*) n FROM payment_transactions").first().n,
    1,
  );
  assert.equal(
    DB.prepare("SELECT status FROM subscriptions").first().status,
    "active",
  );
});
test("Turnstile rejection, submission and rate limit", async (t) => {
  const env = {
    DB: database(),
    RATE_SECRET: "test",
    TURNSTILE_SITE_KEY: "test",
    TURNSTILE_SECRET: "test",
  };
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      success: true,
      action: "contact",
      hostname: "test.invalid",
    }),
  );
  const send = (token) =>
    contact({
      env,
      request: post("/api/contact", {
        email: "x@example.org",
        message: "Example question",
        topic: "Support",
        "cf-turnstile-response": token,
      }),
    });
  assert.equal((await send("")).status, 400);
  for (let i = 0; i < 5; i++) assert.equal((await send("test")).status, 200);
  assert.equal((await send("test")).status, 429);
});
test("metrics store only allowed dimensions", async () => {
  const DB = database();
  for (const event of ["view", "success", "failure"]) {
    const body = JSON.stringify({
      event,
      tool: "merge-pdf",
      name: "secret.pdf",
    });
    const res = await metrics({
      env: { DB, METRICS_ENABLED: "true" },
      request: new Request(origin + "/api/metrics", {
        method: "POST",
        headers: { origin, "content-length": String(body.length) },
        body,
      }),
    });
    assert.equal(res.status, 204);
  }
  assert.equal(
    DB.prepare(
      "SELECT completed FROM tool_usage_daily WHERE tool='merge-pdf'",
    ).first().completed,
    1,
  );
  assert.doesNotMatch(
    JSON.stringify(DB.prepare("SELECT * FROM analytics_daily").all()),
    /secret/,
  );
});
test("legacy reports survive integer migration and locale drafts stay private", () => {
  const db = new DatabaseSync(":memory:");
  for (const file of readdirSync("migrations").sort()) {
    if (file.startsWith("0004"))
      db.exec(
        "INSERT INTO ad_revenue_reports VALUES('2026-01-01','Media.net','USD','estimated','US','mobile','merge-pdf',2.54,4,2,3,2)",
      );
    db.exec(readFileSync("migrations/" + file, "utf8"));
  }
  assert.equal(
    db.prepare("SELECT revenue_minor FROM ad_revenue_reports").get()
      .revenue_minor,
    254,
  );
  assert.equal(db.prepare("SELECT count(*) n FROM locales").get().n, 15);
  assert.equal(
    db.prepare("SELECT count(*) n FROM translations WHERE reviewed=1").get().n,
    0,
  );
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
});
import { report } from "../server/adsense.js";
test("AdSense importer accepts ordered reports with a single currency and no warnings", async (t) => {
  const env = {
    ADSENSE_ACCOUNT: "pub-" + "0".repeat(16),
    ADSENSE_ACCESS_TOKEN: "fixture",
  };
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url.origin, "https://adsense.googleapis.com");
    assert.equal(url.searchParams.get("startDate.month"), "2");
    return Response.json({
      totalMatchedRows: "1",
      headers: url.searchParams
        .getAll("metrics")
        .map((name) => ({ name, currencyCode: "EUR" })),
      rows: [
        {
          cells: ["3.665", "900", "800", "1600", "950"].map((value) => ({
            value,
          })),
        },
      ],
    });
  });
  assert.equal((await report(env, "2026-02-01", "EUR"))[7], 367);
  await assert.rejects(() => report(env, "2026-02-01", "USD"));
});
import { direction, languages, fallback } from "../server/languages.js";
test("Arabic direction, locale inventory and missing translation fallback", () => {
  assert.equal(Object.keys(languages).length, 15);
  assert.equal(direction("ar"), "rtl");
  assert.equal(fallback({}, "fr", "hello", "Hello"), "Hello");
});
