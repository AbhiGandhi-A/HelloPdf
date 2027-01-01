import { escape as e } from "./security.js";
export const views = {
  dashboard:
    "SELECT name AS tool, sum(completed) AS completions FROM tool_usage_daily JOIN (SELECT id AS name FROM tools) ON name=tool GROUP BY name ORDER BY completions DESC",
  analytics: "SELECT * FROM analytics_daily ORDER BY day DESC",
  realtime:
    "SELECT created,kind,value FROM system_events WHERE created>=datetime('now','-5 minutes') ORDER BY created DESC",
  tools: "SELECT * FROM tools",
  users: "SELECT id,email FROM users",
  advertisements: "SELECT * FROM ad_units",
  "ad-networks":
    "SELECT a.name,a.kind,a.status,a.enabled,s.priority,s.settings FROM ad_providers a JOIN ad_provider_settings s ON a.name=s.provider ORDER BY a.candidate DESC,a.name",
  "ad-placements":
    "SELECT p.*,r.provider,r.device,r.included,r.excluded,r.priority,r.allocation FROM ad_placements p JOIN ad_placement_rules r ON r.placement=p.id",
  "ad-revenue": "SELECT * FROM ad_revenue_reports ORDER BY day DESC",
  "ad-payments":
    "SELECT *,amount_minor-fee_minor AS net_minor FROM ad_payments ORDER BY day DESC",
  sponsors: "SELECT * FROM sponsorship_campaigns",
  "ads-txt": "SELECT * FROM ads_txt_records ORDER BY id DESC",
  subscriptions: "SELECT * FROM subscriptions",
  transactions:
    "SELECT t.*,r.status refund,i.id invoice FROM payment_transactions t LEFT JOIN refund_requests r ON r.transaction_id=t.event_id LEFT JOIN invoices i ON i.transaction_id=t.event_id",
  blog: "SELECT * FROM blog_posts",
  seo: "SELECT * FROM seo_metadata",
  languages:
    "SELECT l.code,l.name,l.rtl,count(t.key) AS drafted,coalesce(sum(t.reviewed),0) AS reviewed FROM locales l LEFT JOIN translations t ON t.locale=l.code GROUP BY l.code",
  contact: "SELECT * FROM contact_messages ORDER BY created DESC",
  notifications: "SELECT * FROM system_events ORDER BY created DESC",
  security: "SELECT * FROM admin_users",
  "system-health":
    "SELECT *,round(100.0*used/quota,2) AS usage_percent FROM usage_limits",
  settings: "SELECT * FROM docsy",
  "audit-logs": "SELECT * FROM audit_logs ORDER BY id DESC",
};
const access = {
  editor: ["dashboard", "blog", "seo", "languages"],
  analyst: [
    "dashboard",
    "analytics",
    "realtime",
    "ad-revenue",
    "ad-networks",
    "system-health",
  ],
  ads: [
    "dashboard",
    "advertisements",
    "ad-networks",
    "ad-placements",
    "ad-revenue",
    "ad-payments",
    "sponsors",
    "ads-txt",
  ],
};
export function allowed(role, page, write = false) {
  if (!Object.hasOwn(views, page)) return false;
  if (role === "super") return true;
  if (role === "admin") return page !== "security";
  return (
    (!write || role !== "analyst") &&
    Object.hasOwn(access, role) &&
    access[role].includes(page)
  );
}
export function nav(role, page) {
  return (
    '<aside><a class="logo" href="/"><img src="/logo.svg" width="26" alt="">Hello<b>PDF</b></a><nav>' +
    Object.keys(views)
      .filter((k) => allowed(role, k))
      .map(
        (k) =>
          "<a " +
          (k === page ? 'aria-current="page"' : "") +
          ' href="/admin/' +
          k +
          '">' +
          k.replaceAll("-", " ") +
          "</a>",
      )
      .join("") +
    "</nav></aside>"
  );
}
export function shell(role, page, body) {
  return (
    nav(role, page) +
    '<main><header><button id="menu" aria-label="Toggle navigation">☰</button><span>' +
    e(role) +
    '</span><button id="theme">Theme</button><a href="/cdn-cgi/access/logout">Sign out</a></header><h1>' +
    page.replaceAll("-", " ") +
    "</h1>" +
    body +
    '<p role="status"></p></main>'
  );
}
export function filters(page, params) {
  return (
    '<form class="controls"><label>Search<input type="search" name="q" value="' +
    e(params.get("q") || "") +
    '"></label>' +
    ([
      "ad-revenue",
      "analytics",
      "ad-payments",
      "audit-logs",
      "contact",
      "notifications",
    ].includes(page)
      ? ["from", "to"]
          .map(
            (k) =>
              "<label>" +
              k +
              '<input type="date" name="' +
              k +
              '" value="' +
              e(params.get(k) || "") +
              '"></label>',
          )
          .join("")
      : "") +
    '<button>Apply</button><button name="export" value="1">Export CSV</button></form>'
  );
}
export async function records(db, page, params) {
  const sql = views[page],
    values = [],
    where = [];
  const search = params.get("q")?.trim().slice(0, 100);
  if (search) {
    const {
      results: [sample],
    } = await db.prepare("SELECT * FROM (" + sql + ") LIMIT 1").all();
    if (!sample) return { rows: [], pages: "" };
    where.push(
      "(" +
        Object.keys(sample)
          .map((k) => 'instr(lower(CAST("' + k + '" AS TEXT)),lower(?))>0')
          .join(" OR ") +
        ")",
    );
    values.push(...Object.keys(sample).map(() => search));
  }
  const date = ["analytics", "ad-revenue", "ad-payments"].includes(page)
    ? "day"
    : ["audit-logs", "notifications", "contact"].includes(page)
      ? "date(created)"
      : null;
  for (const [key, op] of [
    ["from", ">="],
    ["to", "<="],
  ])
    if (date && /^\d{4}-\d\d-\d\d$/.test(params.get(key))) {
      where.push(date + op + "?");
      values.push(params.get(key));
    }
  const offset = Math.max(
    0,
    Math.min(100000, Number.parseInt(params.get("offset")) || 0),
  );
  const limit = params.has("export") ? 5000 : 20;
  const { results: rows } = await db
    .prepare(
      "SELECT * FROM (" +
        sql +
        ")" +
        (where.length ? " WHERE " + where.join(" AND ") : "") +
        " LIMIT ? OFFSET ?",
    )
    .bind(...values, limit + 1, params.has("export") ? 0 : offset)
    .all();
  const link = (n, label) => {
    const p = new URLSearchParams(params);
    p.set("offset", n);
    return '<a href="?' + e(p) + '">' + label + "</a>";
  };
  const pages =
    '<div class="controls">' +
    (offset ? link(Math.max(0, offset - limit), "Previous") : "") +
    (rows.length > limit ? link(offset + limit, "Next") : "") +
    "</div>";
  return { rows: rows.slice(0, limit), pages };
}
export async function summary(db) {
  const metrics = {
    "Pageviews today":
      "SELECT pageviews n FROM analytics_daily WHERE day=date('now')",
    "Visitors today":
      "SELECT visitors n FROM analytics_daily WHERE day=date('now')",
    "Tools completed today":
      "SELECT sum(completed) n FROM tool_usage_daily WHERE day=date('now')",
    "Failures today":
      "SELECT failures n FROM analytics_daily WHERE day=date('now')",
    "Pending ad payments": "SELECT sum(status='pending') n FROM ad_payments",
    "Active subscriptions":
      "SELECT sum(status='active' AND end_at>unixepoch()) n FROM subscriptions",
  };
  const results = await db.batch(
    Object.values(metrics).map((sql) => db.prepare(sql)),
  );
  return (
    '<div class="stats">' +
    Object.keys(metrics)
      .map(
        (k, i) =>
          "<section>" +
          k +
          "<strong>" +
          e(results[i].results[0]?.n) +
          "</strong></section>",
      )
      .join("") +
    "</div>"
  );
}
export function quota(used, limit) {
  if (used == null) return "No data available";
  const level = [100, 90, 75, 50].find((x) => used * 100 >= limit * x);
  return level ? "Reached " + level + "%" : "Below 50%";
}
