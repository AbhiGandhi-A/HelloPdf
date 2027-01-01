import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("release headers allow theme, navigation and OCR assets", async ({
  page,
}) => {
  const policy = readFileSync("dist/_headers", "utf8").match(
    /Content-Security-Policy: (.+)/,
  )![1];
  expect(policy.split(";").find((s) => s.includes("script-src"))).not.toContain(
    "'unsafe-inline'",
  );
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", async (route) => {
    const req = route.request();
    if (req.resourceType() !== "document") return route.continue();
    const res = await route.fetch();
    return route.fulfill({
      response: res,
      headers: { ...res.headers(), "content-security-policy": policy },
    });
  });
  await page.goto("/");
  await page.waitForSelector("astro-island:not([ssr]) .bar");
  await page.getByLabel("Switch theme").click();
  await expect(page.locator("html")).toHaveClass("dark");
  await page.getByRole("button", { name: "All Tools" }).first().click();
  await page
    .locator(".mega")
    .getByText("Image to text", { exact: true })
    .click();
  await page.waitForSelector("astro-island:not([ssr]) .drop");
  await page.locator("input[type=file]").setInputFiles("public/192.png");
  await page.locator("fieldset button.primary").click();
  await expect(page.locator("[download]")).toBeVisible({ timeout: 20000 });
  expect(errors).toEqual([]);
});
test("over-limit files are rejected before processing", async ({ page }) => {
  await page.goto("/merge-pdf/");
  await page.waitForSelector("astro-island:not([ssr]) .drop");
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array(50000001)], "large.pdf"));
    document.querySelector(".drop")!.dispatchEvent(
      new DragEvent("drop", {
        dataTransfer: dt,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(page.getByRole("alert")).toContainText("50 MB");
});
test("preference version, withdrawal and local document isolation", async ({
  page,
}) => {
  const sent: string[] = [];
  page.on("request", (req) => {
    if (
      req.method() !== "GET" ||
      !req.url().startsWith("http://127.0.0.1:4321/")
    )
      sent.push(req.url());
  });
  await page.goto("/merge-pdf/");
  await page.locator("#cookies").click();
  await page.getByText("Accept all", { exact: true }).click();
  await page.locator("#cookies").click();
  await page.getByText("Reject optional", { exact: true }).click();
  expect(
    await page.evaluate(() => JSON.parse(localStorage["hellopdf-consent"])),
  ).toEqual({
    version: 1,
    analytics: false,
    advertising: false,
    personalized: false,
  });
  await page.waitForSelector("astro-island:not([ssr]) form.box");
  await page.locator("input[type=file]").setInputFiles({
    name: "empty.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.alloc(0),
  });
  await expect(page.getByRole("alert")).toContainText("empty");
  expect(sent).toEqual([]);
});
