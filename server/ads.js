import { escape as e } from "./security.js";
import registry from "./registry.json" with { type: "json" };
const direct = "Custom direct sponsorship provider";
const partners = Object.keys(registry).filter(
  (name) =>
    !/(legacy|infrastructure)/i.test(registry[name].status) &&
    !["Google AdSense", "Google Ad Manager", "Prebid.js"].includes(name),
);
export function sellers(input) {
  const unique = new Map();
  for (const line of input.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const [host, id, type, cert, ...rest] = line
      .split(",")
      .map((x) => x.trim());
    if (
      rest.length ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(host) ||
      !id ||
      !/^[-.\w:]{1,160}$/.test(id) ||
      !["DIRECT", "RESELLER"].includes(type) ||
      (cert !== undefined && !/^[a-f0-9]{16}$/i.test(cert))
    )
      throw Error("Invalid seller record");
    const key = host.toLowerCase() + ", " + id;
    if (unique.has(key)) throw Error("Duplicate or conflicting seller");
    unique.set(key, [key, type, cert].filter(Boolean).join(", "));
  }
  return [...unique.values()].join("\n");
}
const dimensions = [
  "responsive",
  "970x90",
  "728x90",
  "336x280",
  "300x250",
  "300x600",
  "320x100",
  "320x50",
];
const approvals = ["unverified", "pending", "approved", "rejected"];
const fields = [
  "publisher",
  "website",
  "zone",
  "unit",
  "formats",
  "devices",
  "payout",
  "schedule",
  "methods",
  "india",
  "currency",
  "countries",
  "verifiedOn",
];
export const input = (k, v = "", type = "text") =>
  "<label>" +
  e(k) +
  '<input name="' +
  e(k) +
  '" type="' +
  type +
  '" maxlength="240" value="' +
  e(v ?? "") +
  '"></label>';
export const select = (k, values, v) =>
  "<label>" +
  k +
  '<select name="' +
  k +
  '">' +
  values
    .map(
      (x) =>
        "<option " + (x === v ? "selected" : "") + ">" + e(x) + "</option>",
    )
    .join("") +
  "</select></label>";
export const form = (body, label = "Save changes") =>
  '<form method="post">' +
  body +
  '<button type="submit">' +
  label +
  "</button></form>";
const hidden = (k, v) =>
  '<input type="hidden" name="' + k + '" value="' + e(v) + '">';
export function controls(page, rows, canEdit) {
  if (!canEdit) return "";
  if (page === "ad-networks")
    return rows
      .map((row) => {
        const meta = registry[row.name],
          settings = JSON.parse(row.settings);
        return (
          "<details><summary>" +
          e(row.name) +
          " · " +
          e(row.status) +
          " · " +
          e(meta?.status) +
          "</summary><p>Approval alone does not serve ads. Use only authorized formats. Enter public IDs only.</p>" +
          (meta?.url
            ? '<a target="_blank" rel="noopener noreferrer" href="' +
              e(meta.url) +
              '">Official site</a>'
            : "") +
          form(
            hidden("provider", row.name) +
              select("approval", approvals, row.status) +
              input("priority", row.priority, "number") +
              '<div class="stats">' +
              fields.map((k) => input(k, settings[k])).join("") +
              "</div>",
            "Save provider",
          ) +
          "</details>"
        );
      })
      .join("");
  if (page === "ad-placements")
    return rows
      .map(
        (row) =>
          "<details><summary>" +
          e(row.id) +
          " · " +
          (row.enabled ? "Enabled" : "Off") +
          "</summary>" +
          form(
            hidden("id", row.id) +
              select("provider", partners, row.provider || direct) +
              select("dimensions", dimensions, row.dimensions) +
              "<figure><div></div></figure>" +
              select("device", ["all", "desktop", "mobile"], row.device) +
              input("included", row.included) +
              input("excluded", row.excluded) +
              input("priority", row.priority, "number") +
              input("allocation", row.allocation, "number") +
              select("enabled", ["off", "on"], row.enabled ? "on" : "off"),
          ) +
          "</details>",
      )
      .join("");
  if (page === "ads-txt")
    return (
      "<section>Only publish authorized records. Use one domain, seller ID, relationship and optional certification ID per line." +
      form(
        '<textarea name="body" placeholder="Authorized records">' +
          e(rows[0]?.body ?? "") +
          '</textarea><label><input type="checkbox" required name="verified"> I verified every record with the provider</label>',
        "Validate and publish",
      ) +
      rows
        .map((r) =>
          form(hidden("revision", r.id), "Restore verified revision " + r.id),
        )
        .join("") +
      "</section>"
    );
  if (page === "advertisements")
    return form(
      select("advertising", ["off", "on"], "off"),
      "Set global sponsor switch",
    );
  if (page === "sponsors")
    return (
      "<details><summary>Approved text link campaign</summary><p>Use only when the partner explicitly authorizes a static sponsored link. External link destinations must also be approved in the server configuration.</p>" +
      form(
        select("provider", partners, direct) +
          input("title") +
          input("href", "", "url") +
          input("start", "", "date") +
          input("end", "", "date") +
          '<label><input type="checkbox" name="approved" required> Approved creative, destination and campaign dates</label>',
        "Enable campaign",
      ) +
      "</details>" +
      rows
        .map((row) =>
          form(hidden("disable", row.id), "Disable " + e(row.title)),
        )
        .join("")
    );
  return "";
}
export const adPages = [
  "advertisements",
  "ad-networks",
  "ad-placements",
  "ads-txt",
  "sponsors",
];
export async function change(db, page, data, email) {
  const get = (k) => String(data.get(k) ?? "").trim();
  const number = (k, max) => {
    const n = Number(get(k));
    if (!Number.isInteger(n) || n < 0 || n > max) throw Error();
    return n;
  };
  const option = (k, items) => {
    if (!items.includes(get(k))) throw Error();
    return get(k);
  };
  const stmt = (sql, ...v) => db.prepare(sql).bind(...v);
  switch (page) {
    case "ads-txt": {
      const rev = get("revision");
      if (!rev && !data.has("verified")) throw Error();
      const body = sellers(
        rev
          ? (
              await stmt(
                "SELECT body FROM ads_txt_records WHERE id=?",
                rev,
              ).first()
            ).body
          : get("body"),
      );
      return [
        stmt(
          "INSERT INTO ads_txt_records(body,actor) VALUES(?,?)",
          body,
          email,
        ),
      ];
    }
    case "ad-networks": {
      const provider = get("provider");
      if (!Object.hasOwn(registry, provider)) throw Error();
      const settings = Object.fromEntries(
        fields.map((k) => {
          const v = get(k);
          if (v.length > 240 || /[<>]/.test(v)) throw Error();
          return [k, v];
        }),
      );
      return [
        stmt(
          "UPDATE ad_providers SET status=? WHERE name=?",
          option("approval", approvals),
          provider,
        ),
        stmt(
          "UPDATE ad_provider_settings SET settings=?,priority=? WHERE provider=?",
          JSON.stringify(settings),
          number("priority", 999),
          provider,
        ),
      ];
    }
    case "ad-placements":
      return [
        stmt(
          "UPDATE ad_placements SET dimensions=?,enabled=? WHERE id=?",
          option("dimensions", dimensions),
          Number(get("enabled") === "on"),
          get("id"),
        ),
        stmt(
          "UPDATE ad_placement_rules SET provider=?,device=?,included=?,excluded=?,priority=?,allocation=? WHERE placement=?",
          get("provider") ? option("provider", partners) : direct,
          option("device", ["all", "mobile", "desktop"]),
          get("included"),
          get("excluded"),
          number("priority", 999),
          number("allocation", 100),
          get("id"),
        ),
      ];
    case "advertisements":
      return [
        stmt(
          "UPDATE website_settings SET value=? WHERE key='advertising'",
          option("advertising", ["off", "on"]),
        ),
      ];
    case "sponsors": {
      if (get("disable"))
        return [
          stmt(
            "UPDATE sponsorship_campaigns SET enabled=0 WHERE id=?",
            get("disable"),
          ),
        ];
      const link = new URL(get("href"));
      if (
        link.protocol !== "https:" ||
        link.username ||
        link.password ||
        !get("title") ||
        !data.has("approved") ||
        !get("start") ||
        !get("end")
      )
        throw Error();
      return [
        stmt(
          "INSERT INTO sponsorship_campaigns(title,href,start,end,enabled,provider) VALUES(?,?,?,?,1,?)",
          get("title").slice(0, 90),
          link.href,
          get("start"),
          get("end"),
          get("provider") ? option("provider", partners) : direct,
        ),
      ];
    }
    default:
      throw Error();
  }
}
