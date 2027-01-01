import { form, input, select, controls, change, adPages } from "./ads.js";
import { escape as e } from "./security.js";
export const columns =
  "day,provider,currency,status,country,device,tool,revenue,impressions,pageviews,requests,filled";
const specs = {
  settings: ["id", "name", "description", "android", "ios", "visible"],
  contact: ["id", "status"],
  security: ["email", "role", "active"],
  seo: ["path", "title", "description", "canonical", "indexed"],
  blog: ["slug", "title", "body", "category", "published"],
  languages: ["locale", "key", "value", "reviewed"],
  tools: ["id", "category", "description", "enabled"],
  "system-health": ["metric", "quota", "used", "as_of"],
  "ad-payments": [
    "id",
    "provider",
    "amount_minor",
    "currency",
    "status",
    "day",
    "fee_minor",
    "due",
    "rate_source",
    "rate_date",
  ],
};
const tables = {
  settings: "docsy",
  contact: "contact_messages",
  security: "admin_users",
  seo: "seo_metadata",
  blog: "blog_posts",
  languages: "translations",
  tools: "tools",
  "system-health": "usage_limits",
  "ad-payments": "ad_payments",
};
const options = {
  visible: ["0", "1"],
  active: ["1", "0"],
  indexed: ["1", "0"],
  enabled: ["1", "0"],
  reviewed: ["0", "1"],
  published: ["0", "1"],
  currency: ["USD", "INR", "GBP", "EUR"],
  role: ["editor", "analyst", "admin", "ads", "super"],
};
function choices(page, key) {
  return key === "status"
    ? page === "contact"
      ? ["open", "resolved"]
      : ["pending", "received"]
    : options[key];
}
export function editor(page, rows, canWrite) {
  if (!canWrite) return "";
  if (adPages.includes(page)) return controls(page, rows, true);
  if (page === "ad-revenue")
    return (
      '<details><summary>Import reports</summary><form method="post" enctype="multipart/form-data"><p>Up to 50 rows, two decimal places. Matching dimensions replace prior totals.</p><code>' +
      columns +
      '</code><input type="file" name="csv" required><button type="submit">Import CSV</button></form></details>'
    );
  if (!specs[page]) return "";
  const fields = specs[page];
  const items = ["security", "blog", "seo", "ad-payments"].includes(page)
    ? [{}, ...rows]
    : page === "languages"
      ? [{}]
      : rows;
  return items
    .map(
      (row) =>
        "<details><summary>" +
        e(row[fields[0]] ?? "Add record") +
        "</summary>" +
        form(
          fields
            .map((k) =>
              choices(page, k)
                ? select(k, choices(page, k), String(row[k]))
                : ["body", "description", "value"].includes(k)
                  ? "<label>" +
                    k +
                    '<textarea name="' +
                    k +
                    '">' +
                    e(row[k] ?? "") +
                    "</textarea></label>"
                  : input(k, row[k]),
            )
            .join(""),
        ) +
        "</details>",
    )
    .join("");
}
export async function mutations(db, page, data, email) {
  if (adPages.includes(page)) return change(db, page, data, email);
  const keys = specs[page];
  if (!keys) throw Error();
  const values = keys.map((k) => {
    let v = String(data.get(k) ?? "").trim();
    if (choices(page, k) && !choices(page, k).includes(v)) throw Error();
    if (
      ["quota", "used", "amount_minor", "fee_minor", "category"].includes(k) &&
      v &&
      !/^\d{1,14}$/.test(v)
    )
      throw Error();
    if (
      ["as_of", "day", "due", "rate_date"].includes(k) &&
      v &&
      !/^\d{4}-\d\d-\d\d$/.test(v)
    )
      throw Error();
    if (["android", "ios"].includes(k) && v) {
      const link = new URL(v);
      if (
        link.protocol !== "https:" ||
        link.hostname !==
          (k === "ios" ? "apps.apple.com" : "play.google.com") ||
        link.username ||
        link.password
      )
        throw Error();
    }
    if (k === "canonical" && v && !/^\/[a-z0-9/-]*$/.test(v)) throw Error();
    if (k === "email") {
      v = v.toLowerCase();
      if (v === email || !/^\S+@\S+\.\S+$/.test(v)) throw Error();
    }
    return v || null;
  });
  if (!values[0]) throw Error();
  const table = tables[page],
    skip = page === "languages" ? 2 : 1;
  if (["tools", "system-health", "contact"].includes(page))
    return [
      db
        .prepare(
          "UPDATE " +
            table +
            " SET " +
            keys
              .slice(1)
              .map((k) => k + "=?")
              .join(",") +
            " WHERE " +
            keys[0] +
            "=?",
        )
        .bind(...values.slice(1), values[0]),
    ];
  return [
    db
      .prepare(
        "INSERT INTO " +
          table +
          "(" +
          keys.join(",") +
          ") VALUES(" +
          keys.map(() => "?").join(",") +
          ") ON CONFLICT(" +
          keys.slice(0, skip).join(",") +
          ") DO UPDATE SET " +
          keys
            .slice(skip)
            .map((k) => k + "=excluded." + k)
            .join(","),
      )
      .bind(...values),
  ];
}
