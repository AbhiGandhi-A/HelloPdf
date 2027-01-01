import { report } from "../../server/adsense.js";
import Papa from "papaparse";
import {
  escape,
  html,
  response,
  identity,
  sameSite,
} from "../../server/security.js";
import {
  allowed,
  summary,
  filters,
  records,
  shell,
  quota,
} from "../../server/dashboard.js";
import { columns, editor, mutations } from "../../server/manage.js";
function revenueCharts(rows) {
  if (
    !rows.length ||
    !("provider" in rows[0] || "month" in rows[0]) ||
    !("revenue" in rows[0])
  )
    return "";
  const series = Map.groupBy(rows, (row) => row.currency + " · " + row.status);
  return Array.from(series, ([name, entries]) => {
    const max = entries.reduce((n, row) => Math.max(n, row.revenue), 0) || 1;
    return (
      "<section><h3>" +
      escape(name) +
      "</h3>" +
      entries
        .map(
          (row) =>
            '<div class="bar"><span>' +
            escape(row.month || row.provider) +
            '</span><meter min="0" max="' +
            Number(max) +
            '" value="' +
            Number(row.revenue) +
            '"></meter><strong>' +
            escape(row.revenue) +
            "</strong></div>",
        )
        .join("") +
      "</section>"
    );
  }).join("");
}
function table(rows) {
  if (!rows.length) return "<p>No data available</p>";
  return (
    revenueCharts(rows) +
    '<div class="scroll"><table><tr>' +
    Object.keys(rows[0])
      .map((k) => "<th>" + escape(k) + "</th>")
      .join("") +
    "</tr>" +
    rows
      .map(
        (row) =>
          "<tr>" +
          Object.values(row)
            .map((v) => "<td>" + escape(v) + "</td>")
            .join("") +
          "</tr>",
      )
      .join("") +
    "</table></div>"
  );
}
export function parseCSV(text) {
  const { data, errors } = Papa.parse(text.trim(), { skipEmptyLines: true });
  if (
    errors.length ||
    data.shift()?.join(",") !== columns ||
    !data.length ||
    data.length > 50
  )
    throw Error();
  for (const row of data) {
    const [day, provider, currency, status, ...rest] = row;
    if (
      row.length !== 12 ||
      !/^\d{4}-\d\d-\d\d$/.test(day) ||
      new Date(day).toISOString().slice(0, 10) !== day ||
      !provider ||
      !["USD", "INR", "EUR", "GBP"].includes(currency) ||
      !["estimated", "finalized"].includes(status) ||
      !rest.slice(0, 3).every((x) => /^[a-zA-Z0-9 _-]{0,80}$/.test(x)) ||
      !/^\d{1,10}(\.\d{1,2})?$/.test(row[7]) ||
      !row.slice(8).every((x) => /^\d{0,12}$/.test(x))
    )
      throw Error();
    const [whole, fraction = ""] = row[7].split(".");
    row[7] = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    for (let i = 8; i < 12; i++) if (row[i] === "") row[i] = null;
  }
  return data;
}

export async function onRequest({ request, env }) {
  const db = env.DB,
    url = new URL(request.url);
  const aliases = {
    revenue: "ad-revenue",
    payments: "ad-payments",
    "contact-messages": "contact",
  };
  const key = url.pathname.split("/")[2] || "dashboard";
  const page = Object.hasOwn(aliases, key) ? aliases[key] : key;
  const deny = () => response("Access denied", 403);
  if (env.MFA_ENFORCED !== "true" || !db) return deny();
  const actor = await identity(request, env.ACCESS_ISSUER, env.ACCESS_AUD);
  if (!actor) return deny();
  const { email } = actor;
  const user = await db
    .prepare("SELECT role FROM admin_users WHERE email=? AND active=1")
    .bind(email)
    .first();
  const log = (action) =>
    db
      .prepare("INSERT INTO audit_logs(actor,action) VALUES(?,?)")
      .bind(email, action);
  if (!user || !allowed(user.role, page, request.method !== "GET")) {
    if (user) await log("Denied route").run();
    return deny();
  }
  const role = user.role,
    canWrite = allowed(role, page, true);
  if (request.method === "POST") {
    if (!sameSite(request)) return deny();
    try {
      const data = await request.formData();
      let updates;
      if (
        page === "subscriptions" &&
        role === "super" &&
        data.get("verified") === "absent"
      ) {
        const uid = String(data.get("user")),
          created = Number(data.get("created"));
        const result = await db.batch([
          db
            .prepare(
              "DELETE FROM checkout_locks WHERE user_id=? AND created=? AND created<=unixepoch()-900 AND NOT EXISTS (SELECT 1 FROM subscriptions WHERE user_id=? AND status NOT IN ('expired','cancelled','completed')) RETURNING user_id",
            )
            .bind(uid, created, uid),
          log("Checkout recovery requested for lock " + created),
        ]);
        if (!result[0].results.length)
          return response(
            "Lock changed or subscription exists. Review checkout again.",
            409,
          );
        return Response.redirect(url.origin + "/admin/subscriptions", 303);
      }
      if (page === "ad-revenue") {
        const sync = data.get("sync") === "adsense";
        const rows = sync
          ? [await report(env, data.get("day"), data.get("currency"))]
          : parseCSV(await data.get("csv").text());
        if (
          env.ADSENSE_ACCOUNT &&
          rows.some(
            (row) => row[1] === "Google AdSense" && row[3] === "estimated",
          )
        ) {
          if (!sync) throw Error();
          const existing = await db
            .prepare(
              "SELECT count(*) n FROM ad_revenue_reports WHERE provider='Google AdSense' AND day=? AND status='estimated' AND (country!='' OR device!='' OR tool!='' OR currency!=?)",
            )
            .bind(rows[0][0], rows[0][2])
            .first();
          if (existing.n) throw Error();
        }

        if (
          new Set(rows.map((r) => JSON.stringify(r.slice(0, 7)))).size !==
          rows.length
        )
          throw Error();
        updates = rows.map((row) =>
          db
            .prepare(
              "INSERT OR REPLACE INTO ad_revenue_reports VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
            )
            .bind(...row),
        );
        if (sync)
          updates.push(
            db.prepare(
              "INSERT OR REPLACE INTO website_settings(key,value) VALUES('adsense_last_sync',CURRENT_TIMESTAMP)",
            ),
          );
      } else updates = await mutations(db, page, data, email);
      await db.batch([...updates, log("Updated " + page)]);
      return Response.redirect(url.origin + "/admin/" + page, 303);
    } catch {
      return response(
        "Check the submitted fields, permissions, duplicate records and file size. No changes saved.",
        400,
      );
    }
  }
  if (request.method !== "GET") return deny();
  try {
    const params = url.searchParams;
    await log((params.has("export") ? "Export " : "Read ") + page).run();
    if (page === "settings" && params.has("publication")) {
      const [tools, seo, guides, translations, docsy] = await db.batch(
        [
          "SELECT id,category,description,enabled FROM tools",
          "SELECT path,title,description,canonical,indexed FROM seo_metadata",
          "SELECT slug,title,body FROM blog_posts WHERE published=1",
          "SELECT locale,key,value FROM translations WHERE reviewed=1",
          "SELECT * FROM docsy",
        ].map((sql) => db.prepare(sql)),
      );
      const res = response(
        JSON.stringify({
          tools: tools.results,
          seo: seo.results,
          guides: guides.results,
          translations: translations.results,
          docsy: docsy.results[0],
        }),
        200,
        "application/json",
      );
      res.headers.set(
        "Content-Disposition",
        'attachment; filename="published.json"',
      );
      return res;
    }
    const { rows, pages } = await records(db, page, params);
    if (params.has("export"))
      return response(
        Papa.unparse(rows, { escapeFormulae: true }),
        200,
        "text/csv",
      );
    let body = filters(page, params);
    if (page === "subscriptions" && role === "super") {
      const locks = await db
        .prepare(
          "SELECT user_id,created,email FROM checkout_locks JOIN users ON users.id=checkout_locks.user_id WHERE created<=unixepoch()-900 ORDER BY created LIMIT 50",
        )
        .all();
      if (locks.results.length)
        body +=
          "<h2>Unconfirmed checkouts</h2><p>Check the payment provider before releasing a lock. If a subscription exists, reconcile it first.</p>" +
          locks.results
            .map(
              (lock) =>
                '<form method="post"><strong>' +
                escape(lock.email) +
                " · " +
                new Date(lock.created * 1000).toISOString() +
                '</strong><input type="hidden" name="user" value="' +
                escape(lock.user_id) +
                '"><input type="hidden" name="created" value="' +
                lock.created +
                '"><label><input type="checkbox" name="verified" value="absent" required>I verified no subscription was created</label><button>Allow retry</button></form>',
            )
            .join("");
    }
    if (page === "settings")
      body +=
        '<a href="?publication=1">Download publication snapshot</a><h2>Docsy</h2><p>Changes appear after the reviewed snapshot is built.</p>';
    if (page === "dashboard") {
      body += await summary(db);
      if (allowed(role, "ad-revenue")) {
        body +=
          "<h2>Finalized advertising</h2>" +
          table(
            (
              await db
                .prepare(
                  "SELECT currency,sum(revenue_minor)/100.0 amount FROM ad_revenue_reports WHERE status='finalized' GROUP BY currency",
                )
                .all()
            ).results,
          );
      }
      if (allowed(role, "transactions")) {
        body +=
          "<h2>Captured subscriptions</h2>" +
          table(
            (
              await db
                .prepare(
                  "SELECT currency,sum(amount_minor)/100.0 amount FROM payment_transactions WHERE status='captured' GROUP BY currency",
                )
                .all()
            ).results,
          );
        body +=
          "<h2>Gross business revenue</h2>" +
          table(
            (
              await db
                .prepare(
                  "SELECT currency,sum(value)/100.0 gross FROM (SELECT currency,revenue_minor value FROM ad_revenue_reports WHERE status='finalized' UNION ALL SELECT currency,amount_minor FROM payment_transactions WHERE status='captured') GROUP BY currency",
                )
                .all()
            ).results,
          );
      }
      body += "<h2>Most used tools</h2>";
    }
    if (page === "system-health")
      for (const row of rows) row.warning = quota(row.used, row.quota);
    if (page === "advertisements")
      body +=
        "<p>Global sponsor switch · " +
        escape(
          (
            await db
              .prepare(
                "SELECT value FROM website_settings WHERE key='advertising'",
              )
              .first()
          )?.value,
        ) +
        "</p>";
    if (page === "realtime")
      body +=
        "<p>Events in the last five minutes. Reload for current data.</p>";
    if (page === "languages")
      body +=
        "<p>English and Hindi tool names are available. Reviewed translations require a build and release.</p>";
    if (page === "analytics")
      for (const dimension of ["countries", "devices"])
        body +=
          "<h2>" +
          dimension +
          "</h2>" +
          table(
            (
              await db
                .prepare(
                  "SELECT * FROM analytics_" +
                    dimension +
                    " ORDER BY day DESC LIMIT 25",
                )
                .all()
            ).results,
          );
    body += editor(page, rows, canWrite);
    if (page === "ad-revenue") {
      const synced = await db
        .prepare(
          "SELECT value FROM website_settings WHERE key='adsense_last_sync'",
        )
        .first();
      body += "<p>Last AdSense import · " + escape(synced?.value) + "</p>";
      if (env.ADSENSE_ACCOUNT && env.ADSENSE_ACCESS_TOKEN && canWrite)
        body +=
          '<section>AdSense account totals · estimated · account time zone<form method="post"><label>Report day<input type="date" name="day" required></label><label>Currency<select name="currency"><option>USD</option><option>INR</option><option>GBP</option><option>EUR</option></select></label><button type="submit" name="sync" value="adsense">Import one day</button></form></section>';
      const periods = {
        Lifetime: "1",
        Today: "day=date('now')",
        Yesterday: "day=date('now','-1 day')",
        "Last 7 days": "day>=date('now','-6 days')",
        "Last 30 days": "day>=date('now','-29 days')",
        Month: "substr(day,1,7)=strftime('%Y-%m','now')",
        "Previous month":
          "substr(day,1,7)=strftime('%Y-%m','now','start of month','-1 month')",
        Year: "substr(day,1,4)=strftime('%Y','now')",
        provider: "1",
        country: "1",
        device: "1",
        tool: "1",
        monthly: "1",
      };
      const stmts = Object.entries(periods).map(([name, condition]) => {
        const dim =
          name === "monthly"
            ? "substr(day,1,7) as month,"
            : ["provider", "country", "device", "tool"].includes(name)
              ? name + ","
              : "";
        const dates = ["from", "to"].map((k, i) =>
          /^\d{4}-\d{2}-\d{2}$/.test(params.get(k))
            ? params.get(k)
            : i
              ? "9999-12-31"
              : "0001-01-01",
        );
        return db
          .prepare(
            "SELECT " +
              dim +
              "currency,status,sum(revenue_minor)/100.0 revenue,case when count(impressions)=count(*) then sum(impressions) end impressions,case when count(pageviews)=count(*) then round(10.0*sum(revenue_minor)/sum(pageviews),3) end RPM,case when count(impressions)=count(*) then round(10.0*sum(revenue_minor)/sum(impressions),3) end eCPM,case when count(requests)=count(*) and count(filled)=count(*) then round(100.0*sum(filled)/sum(requests),2) end fill_percent FROM ad_revenue_reports WHERE day BETWEEN ? AND ? AND " +
              condition +
              " GROUP BY " +
              (dim ? "1,2,3" : "1,2"),
          )
          .bind(...dates);
      });
      const totals = await db.batch(stmts);
      body += Object.keys(periods)
        .map(
          (k, i) =>
            "<details " +
            (i === 0 ? "open" : "") +
            "><summary>" +
            k +
            "</summary>" +
            table(totals[i].results) +
            "</details>",
        )
        .join("");
    }
    body += table(rows) + pages;
    return html(page, shell(role, page, body));
  } catch {
    return response(
      "Report unavailable. Check database connectivity and applied migrations.",
      503,
    );
  }
}
