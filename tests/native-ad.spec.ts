import { test, expect } from "@playwright/test";
test("native banner requires consent and stays off document pages", async ({
  page,
}) => {
  let calls = 0;
  await page.route("https://bauval.org/**", (route) => {
    if (route.request().url().includes("/22/"))
      return route.fulfill({ contentType: "text/javascript", body: "" });
    calls++;
    return route.fulfill({
      contentType: "text/javascript",
      body: 'document.getElementById("container-a8898932e956035d7109aa901898ee08").textContent="Mock banner"',
    });
  });
  await page.goto("/");
  const ad = page.locator("#native-placement [data-size]");
  await expect(ad).toHaveCount(0);
  await page.locator("#cookies").click();
  await page.locator("#advertising").check();
  await page.locator('[data-choice="save"]').click();
  await expect(ad).toHaveCount(0);
  expect(calls).toBe(0);
  await page.locator("#cookies").click();
  await page.locator('[data-choice="all"]').click();
  await ad.scrollIntoViewIfNeeded();
  await expect(ad.getByText("Mock banner")).toBeVisible();
  expect(calls).toBe(1);
  await page.goto("/merge-pdf/");
  await expect(page.locator('script[src^="https://bauval.org/"]')).toHaveCount(
    0,
  );
  expect(calls).toBe(1);
  await page.goto("/");
  await ad.scrollIntoViewIfNeeded();
  await expect(ad.getByText("Mock banner")).toBeVisible();
  await page.locator("#cookies").click();
  await page.locator('[data-choice="reject"]').click();
  await expect(ad).toHaveCount(0);
});

test("responsive banners use sequential options and unload on withdrawal", async ({
  page,
}) => {
  await page.route("https://bauval.org/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `
 (()=>{const opts=window.atOptions;
 if(opts && opts.format==="iframe" && document.currentScript.src.endsWith("/22/"+opts.key)){
 const el=document.createElement("span");el.textContent=opts.width+"x"+opts.height;document.currentScript.after(el);
 }})();`,
    }),
  );
  await page.goto("/");
  await expect(page.locator('script[src^="https://bauval.org/"]')).toHaveCount(
    0,
  );
  await page.locator("#cookies").click();
  await page.locator('[data-choice="all"]').click();
  for (const [width, height, slot, size] of [
    [1366, 850, "side", "160x600"],
    [1366, 700, "side", "160x300"],
    [1024, 720, "bottom", "728x90"],
    [640, 700, "bottom", "468x60"],
    [375, 800, "bottom", "320x50"],
    [310, 650, "bottom", "300x250"],
  ] as const) {
    await page.setViewportSize({ width, height });
    const ad = page.locator("#" + slot + "-banner [data-size]");
    await expect(ad).toHaveAttribute("data-size", size);
    await ad.scrollIntoViewIfNeeded();
    await expect(ad.getByText(size)).toBeVisible();
    const box = await ad.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
  }
  await page.locator("#cookies").click();
  await page.locator('[data-choice="reject"]').click();
  await expect(page.locator('script[src^="https://bauval.org/"]')).toHaveCount(
    0,
  );
});
test("first visit offers a homepage ad choice and remembers rejection", async ({
  page,
}) => {
  await page.route("https://bauval.org/**", (r) =>
    r.fulfill({ contentType: "text/javascript", body: "" }),
  );
  await page.goto("/");
  await expect(page.locator("#ad-choice")).toBeVisible();
  await page.getByRole("button", { name: "Decline ads" }).click();
  await page.reload();
  await expect(page.locator("#ad-choice")).toBeHidden();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: "Allow personalized ads" }).click();
  await expect(page.locator("#native-placement [data-size]")).toHaveCount(1);
  await expect(page.locator("#ad-choice")).toBeHidden();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage["hellopdf-consent"]).analytics,
    ),
  ).toBe(false);
});

test("empty and blocked ad responses release their space", async ({ page }) => {
  await page.route("https://bauval.org/**", (r) =>
    r.request().url().includes("/21/")
      ? r.fulfill({ contentType: "text/javascript", body: "" })
      : r.abort(),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Allow personalized ads" }).click();
  await page.locator("#native-placement [data-size]").scrollIntoViewIfNeeded();

  await expect(page.locator("#native-placement")).toBeHidden({
    timeout: 15000,
  });
  await page.locator("#bottom-banner").scrollIntoViewIfNeeded();
  await expect(page.locator("#bottom-banner")).toBeHidden({ timeout: 15000 });
  await page.evaluate(() => window.dispatchEvent(new Event("preferences")));
  await expect(page.locator("#native-placement [data-size]")).toHaveCount(0);
});
test("footer still loads after browsing the tool grid past the empty-slot timeout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  let requests = 0;
  await page.route("https://bauval.org/**", (route) => {
    if (route.request().url().includes("/21/"))
      return route.fulfill({ contentType: "text/javascript", body: "" });
    requests++;
    return route.fulfill({
      contentType: "text/javascript",
      body: `{
    const banner=document.createElement("iframe");
    banner.width=window.atOptions.width;
    banner.height=window.atOptions.height;
    banner.srcdoc="<p>Footer creative</p>";
    document.currentScript.after(banner);
  }`,
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Allow personalized ads" }).click();
  const footer = page.locator("#bottom-banner");
  await expect(footer.locator("[data-size]")).toHaveAttribute(
    "data-size",
    "728x90",
  );
  await expect(page.locator("#native-placement")).toBeHidden({
    timeout: 15000,
  });
  expect(requests).toBe(0);
  await footer.scrollIntoViewIfNeeded();
  await expect(
    footer.locator("iframe").contentFrame().getByText("Footer creative"),
  ).toBeVisible();
  expect(requests).toBe(1);
});
