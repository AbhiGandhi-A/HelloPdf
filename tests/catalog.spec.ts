import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { tools } from "../src/tools";
import fs from "node:fs";
test("catalog operations produce output", async ({ page }) => {
  test.setTimeout(360000);
  const doc = await PDFDocument.create();
  for (let i = 0; i < 2; i++)
    doc.addPage().drawText("Hello PDF", { size: 40, x: 40, y: 550 });
  const pdf = {
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await doc.save()),
  };
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  for (const { id } of tools) {
    if (
      [
        "merge-pdf",
        "split-pdf",
        "compress-pdf",
        "pdf-to-jpg",
        "pdf-to-text",
        "edit-pdf",
        "rotate-pdf",
        "image-resizer",
        "extract-images-from-pdf",
      ].includes(id)
    )
      continue;
    await test.step(id, async () => {
      await page.goto("/" + id + "/");
      await page.waitForSelector("astro-island:not([ssr]) form.box");
      const file = page.locator(".drop input");
      if (await file.count()) {
        const accept = await file.getAttribute("accept");
        await file.setInputFiles(
          accept === ".pdf"
            ? id === "compare-pdf-text"
              ? [pdf, pdf]
              : pdf
            : accept
              ? "public/512.png"
              : {
                  name: "note.txt",
                  mimeType: "text/plain",
                  buffer:
                    id === "base64-to-image"
                      ? Buffer.from(
                          fs.readFileSync("public/192.png").toString("base64"),
                        )
                      : Buffer.from("Hello PDF"),
                },
        );
      }
      if (id === "pdf-viewer") {
        await expect(page.locator(".preview")).toBeVisible();
        return;
      }
      for (const el of await page.locator("fieldset input[type=text]").all())
        await el.fill(
          (await el.getAttribute("name")) === "pages" ? "1" : "Test",
        );
      const canvas = page.locator("canvas");
      if (await canvas.count()) {
        await canvas.scrollIntoViewIfNeeded();
        const b = (await canvas.boundingBox())!;
        await page.mouse.move(b.x + 10, b.y + 30);
        await page.mouse.down();
        await page.mouse.move(b.x + 60, b.y + 60);
        await page.mouse.up();
      }
      await page.locator("fieldset button.primary").click();
      await page
        .locator("[download],[role=alert]")
        .first()
        .waitFor({ timeout: 15000 });
      expect
        .soft(await page.locator("[role=alert]").allTextContents(), id)
        .toEqual([]);
    });
  }
  expect(errors).toEqual([]);
});
