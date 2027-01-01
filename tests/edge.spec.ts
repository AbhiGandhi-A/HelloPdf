import { test, expect } from "@playwright/test";
test("corrupt PDF rejected without a download", async ({ page }) => {
  await page.goto("/rotate-pdf/");
  await page.waitForSelector("astro-island:not([ssr]) form.box");
  await page.locator("input[type=file]").setInputFiles({
    name: "broken.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.6\nbroken file"),
  });
  await page.locator("fieldset button.primary").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.locator("[download]")).toHaveCount(0);
});
test("cancelling OCR returns to empty inputs", async ({ page }) => {
  await page.route(
    "**/ocr/*",
    (route) =>
      new Promise<void>((resolve) =>
        setTimeout(() => {
          void route.abort().catch(() => {});
          resolve();
        }, 2000),
      ),
  );
  await page.goto("/image-to-text/");
  await page.waitForSelector("astro-island:not([ssr]) form.box");
  await page
    .locator("input[type=file]")
    .setInputFiles("tests/fixtures/text.png");
  await page.locator("fieldset button.primary").click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.waitForSelector("astro-island:not([ssr]) .drop");
  await expect(page.locator(".row")).toHaveCount(0);
});
