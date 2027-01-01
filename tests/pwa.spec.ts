import { test, expect } from "@playwright/test";
test.use({ serviceWorkers: "allow" });
test("previously used local tool works offline and only public assets enter the cache", async ({
  context,
  page,
}) => {
  await page.goto("/word-counter/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  async function count() {
    await page.waitForSelector("astro-island:not([ssr]) .drop");
    await page.locator("input[type=file]").setInputFiles({
      name: "private.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("one two three"),
    });
    await page.locator("fieldset button.primary").click();
    await expect(page.locator("pre")).toContainText("3 words");
  }
  await count();
  const cached = await page.evaluate(async () => {
    const names = await caches.keys();
    const keys = await Promise.all(
      names.map(async (n) => (await caches.open(n)).keys()),
    );
    return keys.flat().map((r) => new URL(r.url).pathname);
  });
  expect(cached).toContain("/word-counter/");
  expect(
    cached.every(
      (k) =>
        k === "/word-counter/" || k === "/logo.svg" || k.startsWith("/_astro/"),
    ),
  ).toBeTruthy();
  await context.setOffline(true);
  await page.reload();
  await count();
});
