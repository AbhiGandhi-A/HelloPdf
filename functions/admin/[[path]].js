import { createRemoteJWKSet, jwtVerify } from "jose";
import Papa from "papaparse";
const columns =
  "day,provider,currency,status,country,device,tool,revenue,impressions,pageviews,requests,filled";
const views = {
  analytics: "SELECT * FROM tool_usage_daily ORDER BY day DESC LIMIT 100",
  advertisements: "SELECT * FROM ad_units",
  "ad-networks": "SELECT * FROM ad_providers ORDER BY candidate DESC,name",
  "ad-placements": "SELECT * FROM ad_placements",
  payments: "SELECT * FROM ad_payments ORDER BY day DESC LIMIT 100",
  tools: "SELECT * FROM tools",
  users: "SELECT id FROM users LIMIT 100",
  blog: "SELECT slug,title,published FROM blog_posts",
  seo: "SELECT * FROM seo_metadata",
  languages: "SELECT 'English' AS published",
  subscriptions: "SELECT * FROM subscriptions LIMIT 100",
  "contact-messages":
    "SELECT * FROM contact_messages ORDER BY created DESC LIMIT 100",
  settings: "SELECT key FROM website_settings",
  security: "SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100",
  "system-health": "SELECT 1 AS database_connected",
};
const escape = (s) =>
  String(s ?? "No data available")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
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
    "<div><table><tr>" +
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
      !["USD", "INR"].includes(currency) ||
      !["estimated", "finalized"].includes(status) ||
      !rest.slice(0, 3).every((x) => /^[a-zA-Z0-9 _-]{0,80}$/.test(x)) ||
      !/^\d{1,10}(\.\d{1,8})?$/.test(row[7]) ||
      !row.slice(8).every((x) => /^\d{0,12}$/.test(x))
    )
      throw Error();
    for (let i = 8; i < 12; i++) if (row[i] === "") row[i] = null;
  }
  return data;
}
let keys;
export async function onRequest({ request, env }) {
  const url = new URL(request.url),
    page = url.pathname.split("/")[2] || "revenue",
    db = env.DB;
  const respond = (body, status = 200, type = "text/plain") =>
    new Response(body, {
      status,
      headers: {
        "Content-Type": type + "; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      },
    });
  const deny = () => respond("Access denied", 403);
  if (
    !env.ACCESS_AUD ||
    !env.ACCESS_ISSUER ||
    env.MFA_ENFORCED !== "true" ||
    !db
  )
    return deny();
  let email;
  try {
    keys ??= createRemoteJWKSet(
      new URL("/cdn-cgi/access/certs", env.ACCESS_ISSUER),
    );
    const { payload } = await jwtVerify(
      request.headers.get("cf-access-jwt-assertion") || "",
      keys,
      {
        issuer: env.ACCESS_ISSUER,
        audience: env.ACCESS_AUD,
        algorithms: ["RS256"],
        requiredClaims: ["exp", "email"],
      },
    );
    email = payload.email.toLowerCase();
  } catch {
    return deny();
  }
  const user = await db
    .prepare("SELECT role FROM admin_users WHERE email=?")
    .bind(email)
    .first();
  if (
    !user ||
    (user.role !== "admin" &&
      !["revenue", "analytics", "ad-networks"].includes(page))
  )
    return deny();
  const log = (action) =>
    db
      .prepare("INSERT INTO audit_logs(actor,action) VALUES(?,?)")
      .bind(email, action);
  if (request.method === "POST") {
    if (
      page !== "revenue" ||
      user.role !== "admin" ||
      request.headers.get("origin") !== url.origin ||
      Number(request.headers.get("content-length") || Infinity) > 64000
    )
      return deny();
    try {
      const text = (await request.formData()).get("csv");
      const rows = parseCSV(await text.text());
      await db.batch([
        ...rows.map((r) =>
          db
            .prepare(
              "INSERT OR REPLACE INTO ad_revenue_reports (" +
                columns +
                ") VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
            )
            .bind(...r),
        ),
        log("Imported " + rows.length + " revenue records"),
      ]);
      return Response.redirect(url.origin + "/admin/revenue", 303);
    } catch {
      return respond("Check CSV fields, provider names and 50 row limit.", 400);
    }
  }
  if (request.method !== "GET") return deny();
  await log("Read " + page).run();
  const query = async (sql) => (await db.prepare(sql).all()).results;
  let content = "";
  if (page === "revenue") {
    if (url.searchParams.has("export"))
      return respond(
        Papa.unparse(
          await query("SELECT * FROM ad_revenue_reports ORDER BY day DESC"),
          { escapeFormulae: true },
        ),
        200,
        "text/csv",
      );
    content = '<a href="?export">Export CSV</a>';
    if (user.role === "admin")
      content +=
        '<form method="post" enctype="multipart/form-data"><p>Import up to 50 rows. Use this column order</p><code>' +
        columns +
        '</code><p><input type="file" name="csv" required><button>Import CSV</button></p></form>';
    for (const [name, filter] of Object.entries({
      Total: "1",
      Today: "day=date('now')",
      Yesterday: "day=date('now','-1 day')",
      Month: "substr(day,1,7)=strftime('%Y-%m','now')",
      Year: "substr(day,1,4)=strftime('%Y','now')",
      provider: "1",
      country: "1",
      device: "1",
      tool: "1",
      monthly: "1",
    })) {
      const dim =
        name === "monthly"
          ? "substr(day,1,7) as month,"
          : ["provider", "country", "device", "tool"].includes(name)
            ? name + ","
            : "";
      content +=
        "<h2>" +
        name +
        "</h2>" +
        table(
          await query(
            "SELECT " +
              dim +
              "currency,status,round(sum(revenue),6) revenue,case when count(impressions)=count(*) then sum(impressions) end impressions, case when count(pageviews)=count(*) then round(1000*sum(revenue)/sum(pageviews),3) end RPM, case when count(impressions)=count(*) then round(1000*sum(revenue)/sum(impressions),3) end eCPM, case when count(requests)=count(*) and count(filled)=count(*) then round(100.0*sum(filled)/sum(requests),2) end fill_percent FROM ad_revenue_reports WHERE " +
              filter +
              " GROUP BY " +
              (dim ? "1,2,3" : "1,2"),
          ),
        );
    }
  } else if (Object.hasOwn(views, page))
    content = table(await query(views[page]));
  else return respond("Not found", 404);
  return respond(
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><title>HelloPDF Admin</title><style>body{font:16px system-ui;color:#0f172a;max-width:1100px;margin:5% auto;padding:16px}section{padding:16px;border:1px solid #e0e5eb;border-radius:12px;margin:18px 0}.bar{display:grid;grid-template-columns:minmax(95px,1fr) 3fr 1fr;align-items:center;gap:16px;margin:8px 0}meter{width:100%;height:24px}table{width:100%}nav{display:flex;gap:14px;flex-wrap:wrap}a{color:#bc2630}div,form{overflow:auto}td,th{padding:10px;border-bottom:1px solid #ddd;text-align:left}th,form{background:#f8fafc}form{padding:14px}h2,a{text-transform:capitalize}</style><strong>HelloPDF / Admin</strong><h1>' +
      escape(page) +
      "</h1><nav>" +
      ["revenue", ...Object.keys(views)]
        .filter(
          (k) =>
            user.role === "admin" ||
            ["analytics", "ad-networks", "revenue"].includes(k),
        )
        .map(
          (k) =>
            '<a href="/admin/' + k + '">' + k.replaceAll("-", " ") + "</a>",
        )
        .join("") +
      "</nav><hr>" +
      content +
      "</html>",
    200,
    "text/html",
  );
}
