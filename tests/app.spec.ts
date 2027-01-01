import { verifyDownload } from "./verify";
import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import fs from "node:fs";
async function fixture() {
  const d = await PDFDocument.create();
  for (let i = 0; i < 2; i++)
    d.addPage().drawText("Test " + i, { x: 100, y: 100 });
  return {
    name: "private.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await d.save()),
  };
}
test("mobile search and favorites", async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 800 });
  await p.goto("/");
  await p.waitForSelector("astro-island:not([ssr]) input");
  await p.getByLabel("Search tools").fill("merge pdf");
  await expect(p.locator("article")).toHaveCount(1);
  await p.getByLabel("Favorite Merge PDF").click();
  await p.reload();
  await p.getByRole("button", { name: "Favorites", exact: true }).click();
  await expect(p.locator("article")).toHaveCount(1);
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
});
for (const id of [
  "merge-pdf",
  "compress-pdf",
  "rotate-pdf",
  "split-pdf",
  "pdf-to-jpg",
  "pdf-to-text",
  "edit-pdf",
  "image-resizer",
  "extract-images-from-pdf",
]) {
  test(id, async ({ page: p }) => {
    const leaks: string[] = [];
    p.on("request", (r) => {
      if (r.method() !== "GET" || r.url().includes("private.pdf"))
        leaks.push(r.url());
    });
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto("/" + id + "/");
    await p.waitForSelector("astro-island:not([ssr]) .drop");
    const f = await fixture();
    if (id === "extract-images-from-pdf") {
      let d = await PDFDocument.create();
      d.addPage().drawImage(
        await d.embedPng(fs.readFileSync("public/192.png")),
      );
      f.buffer = Buffer.from(await d.save());
    }
    await p
      .locator("input[type=file]")
      .first()
      .setInputFiles(
        id === "merge-pdf"
          ? [f, f]
          : id === "image-resizer"
            ? "public/192.png"
            : f,
      );
    if (id === "edit-pdf") await p.locator("input[name=text]").fill("Mark");
    if (id === "compress-pdf")
      await expect(p.locator(".preview")).toBeVisible();
    await p.locator("fieldset button.primary").click();
    await p
      .locator("[download],[role=alert]")
      .first()
      .waitFor({ timeout: 10000 });
    expect(await p.locator("[role=alert]").allTextContents()).toEqual([]);
    const wait = p.waitForEvent("download");
    await p.locator("[download]").click();
    await expect(p.locator(".download-ad")).toBeVisible();
    await p.locator(".download-ad .primary").click();
    const bytes = fs.readFileSync(await (await wait).path());
    await verifyDownload((await wait).suggestedFilename(), bytes);
    expect(bytes.length).toBeGreaterThan(20 - (id === "pdf-to-text" ? 15 : 0));
    if (["merge-pdf", "rotate-pdf", "edit-pdf"].includes(id)) {
      const d = await PDFDocument.load(bytes);
      expect(d.getPageCount()).toBe(id === "merge-pdf" ? 4 : 2);
      if (id === "rotate-pdf")
        expect(d.getPage(0).getRotation().angle).toBe(90);
    }
    expect(leaks).toEqual([]);
  });
}
test("invalid file", async ({ page: p }) => {
  await p.goto("/split-pdf/");
  await p.waitForSelector("astro-island:not([ssr]) .drop");
  await p.locator("input[type=file]").setInputFiles({
    name: "bad.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("bad"),
  });
  await p.locator("fieldset button.primary").click();
  await expect(p.getByRole("alert")).toContainText("valid PDF");
});
test("metadata and no external scripts", async ({ page: p }) => {
  await p.goto("/merge-pdf/");
  await expect(p).toHaveTitle(/Merge PDF/);
  await expect(p.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    /merge-pdf\/?$/,
  );
  await expect(p.locator('script[src^="http"]')).toHaveCount(0);
});
