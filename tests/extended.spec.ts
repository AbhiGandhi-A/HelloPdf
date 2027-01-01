import { test, expect, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
async function input(page: Page, id: string, name: string, buffer: Buffer) {
  await page.goto("/" + id + "/");
  await page
    .locator("astro-island:not([ssr]) form.box .drop input")
    .setInputFiles({
      name,
      buffer,
      mimeType: name.endsWith("pdf")
        ? "application/pdf"
        : "application/octet-stream",
    });
}
async function output(page: Page) {
  await page.locator("fieldset button.primary").click();
  const link = page.locator("a[download]");
  await expect(link).toBeVisible({ timeout: 25000 });
  return Buffer.from(
    await link.evaluate(async (a) =>
      Array.from(
        new Uint8Array(
          await (await fetch((a as HTMLAnchorElement).href)).arrayBuffer(),
        ),
      ),
    ),
  );
}
test("redaction flattens the source and removes original text", async ({
  page,
}) => {
  const doc = await PDFDocument.create();
  doc.addPage([300, 300]).drawText("SECRET", { x: 50, y: 70, size: 14 });
  await input(page, "edit-pdf", "input.pdf", Buffer.from(await doc.save()));
  await page.getByRole("combobox", { name: /Action/ }).selectOption("Redact");
  const result = await output(page);
  expect((await PDFDocument.load(result)).getPageCount()).toBe(1);
  await input(page, "pdf-to-text", "result.pdf", result);
  await page.locator("fieldset button.primary").click();
  await expect(page.getByRole("alert")).toContainText("No text found");
});
test("DOCX body converts to extractable text", async ({ page }) => {
  const zip = new JSZip();
  zip.file(
    "word/document.xml",
    '<w:document xmlns:w="urn:word"><w:p><w:r><w:t>Hello Word</w:t></w:r></w:p></w:document>',
  );
  await input(
    page,
    "text-to-pdf",
    "input.docx",
    await zip.generateAsync({ type: "nodebuffer" }),
  );
  const pdf = await output(page);
  await input(page, "pdf-to-text", "result.pdf", pdf);
  expect((await output(page)).toString()).toContain("Hello Word");
});
test("searchable image OCR round trip", async ({ page }) => {
  await page.goto("/image-to-text/");
  await page
    .locator("astro-island:not([ssr]) form.box .drop input")
    .setInputFiles("tests/fixtures/text.png");
  await page.locator('[name="ocrOutput"]').selectOption("Searchable PDF");
  const pdf = await output(page);
  await input(page, "pdf-to-text", "result.pdf", pdf);
  expect((await output(page)).toString().toUpperCase()).toContain("HELLO");
});

test("Hindi tool selection persists across navigation", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Search tools").fill("merge pdf");
  await page.getByRole("button", { name: "Language" }).click();
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await page.getByRole("heading", { name: "PDF जोड़ें" }).click();
  await expect(page.locator("fieldset button.primary")).toHaveText("PDF जोड़ें");
});
