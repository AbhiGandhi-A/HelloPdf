import { test, expect } from "@playwright/test";
import { onRequest, parseCSV } from "../functions/admin/[[path]].js";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
test("admin disabled without access configuration", async () => {
  expect(
    (
      await onRequest({
        request: new Request("https://example.org/admin"),
        env: {},
      })
    ).status,
  ).toBe(403);
});
test("validate registry and imports", () => {
  const db = new DatabaseSync(":memory:");
  for (const name of readdirSync("migrations").sort())
    db.exec(readFileSync("migrations/" + name, "utf8"));
  expect(
    db.prepare("SELECT COUNT(*) n FROM ad_providers WHERE enabled=0").get()?.n,
  ).toBe(55);
  expect(() => db.exec("UPDATE ad_providers SET enabled=1")).toThrow();
  expect(() => parseCSV("bad")).toThrow();
  const fields =
    "day,provider,currency,status,country,device,tool,revenue,impressions,pageviews,requests,filled";
  const rows = parseCSV(
    fields +
      "\n2026-01-01,Media.net,USD,estimated,US,mobile,merge-pdf,1.25,2,3,4,2",
  );
  db.prepare(
    "INSERT INTO ad_revenue_reports VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
  ).run(...rows[0]);
  expect(
    db.prepare("SELECT revenue_minor FROM ad_revenue_reports").get()
      ?.revenue_minor,
  ).toBe(125);
  db.close();
});
