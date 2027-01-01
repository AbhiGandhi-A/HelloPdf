import { expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
export async function verifyDownload(name: string, bytes: Buffer) {
  const format = name.split(".").pop();
  expect(bytes.length, name).toBeGreaterThan(0);
  if (format === "pdf")
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(0);
  else if (format === "zip") {
    const archive = await JSZip.loadAsync(bytes, { checkCRC32: true });
    const files = Object.values(archive.files).filter((f) => !f.dir);
    expect(files.length).toBeGreaterThan(0);
    for (const f of files)
      await verifyDownload(f.name, await f.async("nodebuffer"));
  } else if (format === "png")
    expect(bytes.subarray(1, 4).toString()).toBe("PNG");
  else if (format === "jpg") expect(bytes.readUInt16BE()).toBe(0xffd8);
  else if (format === "webp")
    expect(bytes.subarray(8, 12).toString()).toBe("WEBP");
  else {
    expect(format).toBe("txt");
    expect(bytes.toString("utf8").trim()).toBeTruthy();
  }
}
