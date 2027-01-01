import { test, expect } from "@playwright/test";
test("manual deletion and expiry invalidate the download and reset the tool", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2027-01-01T00:00:00Z") });
  await page.goto("/jpg-to-pdf/");
  await page.waitForSelector("astro-island:not([ssr]) .drop");
  await page.clock.pauseAt(new Date("2027-01-01T00:05:00Z"));
  async function convert() {
    await page.locator("input[type=file]").setInputFiles("public/192.png");
    await page.locator("fieldset button.primary").click();
    await expect(page.getByRole("timer")).toHaveText("2:00");
    return (await page.locator("[download]").getAttribute("href"))!;
  }
  async function cleared(url: string) {
    await expect(page.locator("[download]")).toHaveCount(0);
    await expect(page.locator(".row")).toHaveCount(0);
    await expect(page.locator(".drop")).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(async (link) => {
          try {
            return (await fetch(link)).ok;
          } catch {
            return false;
          }
        }, url),
      )
      .toBe(false);
  }
  const first = await convert();
  await page.clock.fastForward(30000);
  await expect(page.getByRole("timer")).toHaveText("1:30");
  await page.getByRole("button", { name: "Delete files" }).click();
  await expect(page.getByRole("status")).toContainText("Files deleted");
  await cleared(first);
  const second = await convert();
  await page.clock.fastForward(119000);
  await expect(page.getByRole("timer")).toHaveText("0:01");
  await page.clock.fastForward(1000);
  await expect(page.getByRole("status")).toContainText("automatically deleted");
  await cleared(second);
});
