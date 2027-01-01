export type Options = Record<string, string>;
const fail = (s: string): never => {
  throw Error(s);
};
function canvas(w: number, h: number) {
  if (!(w >= 1 && h >= 1 && w * h <= 20000000 && Math.max(w, h) <= 16384))
    fail("Use smaller dimensions (maximum 20 megapixels).");
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function encode(c: HTMLCanvasElement, ext = "png", quality = 0.9) {
  const mime = "image/" + (ext === "jpg" ? "jpeg" : ext);
  return new Promise<Blob>((resolve, reject) =>
    c.toBlob(
      (b) =>
        b?.type === mime
          ? resolve(b)
          : reject(Error("Image format unavailable in this browser.")),
      mime,
      quality,
    ),
  );
}
async function picture(file: Blob) {
  const im = await createImageBitmap(file);
  const c = canvas(im.width, im.height);
  c.getContext("2d")!.drawImage(im, 0, 0);
  im.close();
  return c;
}
async function ocrWorker(language: string) {
  const { createWorker } = await import("tesseract.js");
  const w = await createWorker(
    new Map([
      ["Hindi", "hin"],
      ["Spanish", "spa"],
      ["French", "fra"],
      ["German", "deu"],
    ]).get(language) ?? "eng",
    1,
    {
      workerPath: "/ocr/worker.min.js",
      langPath: location.origin + "/ocr",
      corePath: "/ocr",
      workerBlobURL: false,
    },
  );
  return w;
}
async function recognize(c: HTMLCanvasElement, o: Options) {
  const w = await ocrWorker(o.language);
  try {
    return (await w.recognize(c)).data.text;
  } finally {
    await w.terminate();
  }
}
export function range(s: string, n: number) {
  const a: number[] = [];
  for (const token of s.split(",")) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(token.trim());
    if (!m || +m[1] < 1 || +(m[2] || m[1]) > n || +(m[2] || m[1]) < +m[1])
      fail("Enter valid pages, for example 1, 3-5.");
    for (let i = +m![1]; i <= +(m![2] || m![1]); i++) {
      if (a.length >= 2000) fail("Select fewer pages.");
      a.push(i - 1);
    }
  }
  return a;
}
export async function reader(f: File, password?: string) {
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const task = pdf.getDocument({ password, data: await f.arrayBuffer() });
  let d;
  try {
    d = await task.promise;
  } catch (err) {
    await task.destroy();
    throw err;
  }
  if (await d.getPermissions()) {
    await d.loadingTask.destroy();
    fail("Restricted document. Use an unrestricted copy.");
  }
  return d;
}
export async function render(d: any, i: number, scale = 1) {
  const p = await d.getPage(i),
    v = p.getViewport({ scale }),
    c = canvas(v.width, v.height);
  await p.render({ canvas: c, viewport: v }).promise;
  return c;
}
export async function run(
  id: string,
  files: File[],
  o: Options,
  progress: (n: number) => void,
  ink?: HTMLCanvasElement,
  extra?: File,
) {
  const f = files[0],
    result = (blob: Blob, ext: string, note = "") => ({ blob, ext, note }),
    txt = (note: string) =>
      result(new Blob([note], { type: "text/plain" }), "txt", note);
  const target = Number(o.target) * 1000;
  if (id === "file-size-calculator")
    return txt(
      f.size + " bytes · " + f.size / 1000 + " KB · " + f.size / 1e6 + " MB",
    );
  if (id === "word-counter") {
    const s = await f.text();
    return txt(
      (s.match(/\S+/gu) || []).length +
        " words · " +
        Array.from(s).length +
        " characters",
    );
  }
  if (id === "qr-code-generator") {
    const c = canvas(512, 512);
    await (await import("qrcode")).default.toCanvas(c, o.text, { width: 512 });
    return result(await encode(c), "png");
  }
  if (id === "signature-creator") return result(await encode(ink!), "png");
  if (id === "base64-to-image") {
    const s = atob((await f.text()).split(",").pop()!);
    return result(
      await encode(
        await picture(new Blob([Uint8Array.from(s, (c) => c.charCodeAt(0))])),
      ),
      "png",
    );
  }
  if (o.image) {
    let c = await picture(f);
    if (id === "image-to-text") {
      if (o.ocrOutput !== "Searchable PDF") return txt(await recognize(c, o));
      const worker = await ocrWorker(o.language);
      try {
        const { data } = await worker.recognize(
          c,
          { pdfTextOnly: false },
          { pdf: true },
        );
        if (!data.pdf) throw Error("Could not generate a searchable PDF.");
        return result(
          new Blob([new Uint8Array(data.pdf)], { type: "application/pdf" }),
          "pdf",
        );
      } finally {
        await worker.terminate();
      }
    }
    if (id === "image-to-base64") {
      const r = new FileReader();
      return txt(
        await new Promise<string>((resolve, reject) => {
          r.onload = () => resolve(String(r.result));
          r.onerror = reject;
          r.readAsDataURL(f);
        }),
      );
    }
    let ext = o.format || "png";
    const w = c.width,
      h = c.height;
    if (o.width) {
      const dest = canvas(+o.width, +o.height),
        ctx = dest.getContext("2d")!;
      if (id === "image-cropper") {
        if (+o.x + dest.width > w || +o.y + dest.height > h)
          fail("Crop extends beyond the picture.");
        ctx.drawImage(c, -o.x, -o.y);
      } else if (id === "passport-photo-maker") {
        const scale = Math.max(dest.width / w, dest.height / h);
        ctx.drawImage(
          c,
          (dest.width - w * scale) / 2,
          (dest.height - h * scale) / 2,
          w * scale,
          h * scale,
        );
      } else ctx.drawImage(c, 0, 0, dest.width, dest.height);
      c = dest;
    }
    let ctx = c.getContext("2d")!;
    if (o.text) {
      ctx.font = "bold " + w / 16 + "px sans-serif";
      ctx.fillStyle = "#ffffffbb";
      ctx.shadowBlur = 4;
      ctx.shadowColor = "black";
      ctx.fillText(o.text, w * 0.05, h * 0.8, w * 0.9);
    }
    if (ext === "jpg") {
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, c.width, c.height);
    }
    let b = await encode(c, ext, +o.quality / 100 || 0.9);
    for (let i = 1; target && b.size > target && i < 10; i++) {
      const temp = canvas(
        Math.max(1, w * 0.86 ** i),
        Math.max(1, h * 0.86 ** i),
      );
      temp.getContext("2d")!.drawImage(c, 0, 0, temp.width, temp.height);
      b = await encode(temp, ext, Math.max(0.45, 0.9 - i * 0.05));
      progress(i / 10);
    }
    return result(
      b,
      ext,
      target && b.size > target ? "Target not reached." : "",
    );
  }
  const { PDFDocument, degrees, rgb, PDFName } = await import("pdf-lib");
  const create = () => PDFDocument.create({ updateMetadata: false });
  const load = async (file: File) =>
    PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  let out = await create();
  const save = async (doc = out) =>
    new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" });
  async function copy(doc: any, idx: number[]) {
    for (const page of await out.copyPages(doc, idx)) out.addPage(page);
  }
  if (id === "compress-pdf" && o.compression === "Preserve text") {
    const b = await save(await load(f));
    return result(
      b.size < f.size ? b : f,
      "pdf",
      b.size < f.size
        ? "Text preserved."
        : "Original retained because rewriting did not reduce size.",
    );
  }
  if (id === "edit-pdf" && o.mode === "Redact") {
    const d = await reader(f);
    try {
      if (
        d.numPages > 300 ||
        !Number.isInteger(+o.page) ||
        +o.page < 1 ||
        +o.page > d.numPages
      )
        fail("Select a valid page within a document of up to 300 pages.");
      for (let i = 1; i <= d.numPages; i++) {
        const c = await render(d, i, 2);
        if (i === +o.page) {
          const [x, y, w, h] = [o.x, o.y, o.width, o.height].map(
            (v) => 2 * Number(v),
          );
          if (
            ![x, y, w, h].every(Number.isInteger) ||
            x < 0 ||
            y < 0 ||
            w <= 0 ||
            h <= 0 ||
            x + w > c.width ||
            y + h > c.height
          )
            fail("Keep the rectangle inside the page.");
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "#000";
          ctx.fillRect(x, c.height - y - h, w, h);
        }
        const image = await out.embedPng(await (await encode(c)).arrayBuffer());
        const width = c.width / 2,
          height = c.height / 2;
        out.addPage([width, height]).drawImage(image, { width, height });
        c.width = 0;
        (await d.getPage(i)).cleanup();
        progress(i / d.numPages);
      }
      return result(
        await save(),
        "pdf",
        "Check the black rectangle before sharing. All pages were flattened.",
      );
    } finally {
      await d.loadingTask.destroy();
    }
  }
  if (["text-to-pdf", "html-to-pdf", "markdown-to-pdf"].includes(id)) {
    let s =
      id === "text-to-pdf" && /\.docx$/i.test(f.name)
        ? await wordText(f)
        : await f.text();
    if (id === "html-to-pdf") s = s.replace(/<[^>]*>/g, " ");
    if (id === "markdown-to-pdf") s = s.replace(/[*_`#]/g, "");
    if (s.length > 150000) fail("Use fewer than 150,000 characters.");
    let p = out.addPage(),
      y = 800;
    for (const line of s.replaceAll("\t", "    ").split(/\r?\n/))
      for (const part of line.match(/.{1,70}/g) || [""]) {
        if (y < 40) {
          p = out.addPage();
          y = 800;
        }
        p.drawText(part, { x: 40, y, size: 12 });
        y -= 17;
      }
  } else if (id.endsWith("-to-pdf")) {
    for (const file of files) {
      const c = await picture(file);
      const im = await out.embedPng(await (await encode(c)).arrayBuffer());
      out.addPage([c.width, c.height]).drawImage(im);
      progress((files.indexOf(file) + 1) / files.length);
    }
  } else if (id === "merge-pdf") {
    for (const file of files) {
      const doc = await load(file);
      await copy(doc, doc.getPageIndices());
      progress((files.indexOf(file) + 1) / files.length);
    }
  } else if (
    [
      "compress-pdf",
      "optimize-scanned-pdf",
      "grayscale-pdf",
      "pdf-to-text",
      "compare-pdf-text",
      "ocr-pdf",
      "pdf-to-jpg",
      "pdf-to-png",
      "pdf-to-webp",
      "extract-images-from-pdf",
      "create-pdf-contact-sheet",
    ].includes(id)
  ) {
    async function read(file: File) {
      const d = await reader(file, o.password || undefined),
        n = d.numPages;
      try {
        if (n > 300)
          fail("Split this document into sections of 300 pages or fewer.");
        if (id === "ocr-pdf") {
          const worker = await ocrWorker(o.language),
            lines: string[] = [];
          try {
            for (let i = 1; i <= n; i++) {
              progress((i - 1) / n);
              const c = await render(d, i, 1.6);
              if (o.ocrOutput === "Searchable PDF") {
                const { data } = await worker.recognize(
                  c,
                  { pdfTextOnly: false },
                  { pdf: true },
                );
                if (!data.pdf)
                  throw Error("Could not generate a searchable PDF.");
                await copy(
                  await PDFDocument.load(new Uint8Array(data.pdf)),
                  [0],
                );
              } else lines.push((await worker.recognize(c)).data.text);
              c.width = 0;
              (await d.getPage(i)).cleanup();
              progress(i / n);
            }
            return o.ocrOutput === "Searchable PDF"
              ? result(await save(), "pdf")
              : lines.join("\n");
          } finally {
            await worker.terminate();
          }
        }
        if (["pdf-to-text", "compare-pdf-text"].includes(id)) {
          let lines = [];
          for (let i = 1; i <= n; i++) {
            lines.push(
              (await (await d.getPage(i)).getTextContent()).items
                .map((x: any) => x.str + (x.hasEOL ? "\n" : " "))
                .join(""),
            );
            (await d.getPage(i)).cleanup();
            progress(i / n);
          }
          return lines.join("\n");
        }
        if (id.startsWith("pdf-to-") || id === "extract-images-from-pdf") {
          const zip = new (await import("jszip")).default();
          let count = 0;
          for (let i = 1; i <= n; i++) {
            const c = await render(d, i, 1.5);
            if (id.startsWith("pdf-to-")) {
              const ext = id.slice(7);
              zip.file(i + "." + ext, await encode(c, ext));
              count++;
            } else {
              const p = await d.getPage(i);
              for (const [key, im] of [
                ...(p.objs as any),
                ...(p.commonObjs as any),
              ]) {
                if (!key.includes("img_") || !im?.width || !im?.height)
                  continue;
                const dest = canvas(im.width, im.height),
                  ctx = dest.getContext("2d")!;
                if (im.bitmap) ctx.drawImage(im.bitmap, 0, 0);
                else if (im.data && [2, 3].includes(im.kind)) {
                  let data = ctx.createImageData(im.width, im.height);
                  for (let k = 0, l = 0; k < data.data.length; k += 4) {
                    data.data[k] = im.data[l++];
                    data.data[k + 1] = im.data[l++];
                    data.data[k + 2] = im.data[l++];
                    data.data[k + 3] = im.kind === 3 ? im.data[l++] : 255;
                  }
                  ctx.putImageData(data, 0, 0);
                } else continue;
                zip.file(++count + ".png", await encode(dest));
              }
            }
            (await d.getPage(i)).cleanup();
            progress(i / n);
          }
          if (!count) fail("No supported embedded raster images found.");
          return result(await zip.generateAsync({ type: "blob" }), "zip");
        }
        let best = file as Blob;
        for (let k = 0; k < (target ? 5 : 1); k++) {
          out = await create();
          const sheet =
            id === "create-pdf-contact-sheet"
              ? out.addPage([600, Math.ceil(n / 4) * 200])
              : null;
          for (let i = 1; i <= n; i++) {
            const scale = sheet ? 0.5 : target ? 1.6 - k * 0.27 : 1.35;
            const c = await render(d, i, scale);
            if (id === "grayscale-pdf") {
              const ctx = c.getContext("2d")!,
                data = ctx.getImageData(0, 0, c.width, c.height),
                a = data.data;
              for (let j = 0; j < a.length; j += 4)
                a[j] =
                  a[j + 1] =
                  a[j + 2] =
                    0.299 * a[j] + 0.587 * a[j + 1] + 0.114 * a[j + 2];
              ctx.putImageData(data, 0, 0);
            }
            const im = await out.embedJpg(
              await (
                await encode(
                  c,
                  "jpg",
                  target ? 0.8 - k * 0.11 : +o.quality / 100 || 0.8,
                )
              ).arrayBuffer(),
            );
            if (sheet)
              sheet.drawImage(im, {
                x: 5 + ((i - 1) % 4) * 150,
                y: sheet.getHeight() - Math.ceil(i / 4) * 200 + 5,
                ...im.scaleToFit(140, 190),
              });
            else {
              const width = c.width / scale,
                height = c.height / scale;
              out.addPage([width, height]).drawImage(im, { width, height });
            }
            (await d.getPage(i)).cleanup();
            progress((k + i / n) / (target ? 5 : 1));
          }
          const b = await save();
          if (sheet || id === "grayscale-pdf") return result(b, "pdf");
          if (b.size < best.size) best = b;
          if (!target || best.size <= target) break;
        }
        return result(
          best,
          "pdf",
          (best === file
            ? "Original retained because compression did not reduce size. "
            : "") + (target && best.size > target ? "Target not reached." : ""),
        );
      } finally {
        await d.loadingTask.destroy();
      }
    }
    const a = await read(f);
    if (typeof a !== "string") return a;
    if (id === "compare-pdf-text") {
      const b = String(await read(files[1])).split("\n"),
        x = a.split("\n");
      return txt(
        Array.from({ length: Math.max(x.length, b.length) }, (_, i) =>
          x[i] === b[i]
            ? ""
            : "Line " + (i + 1) + "\n− " + (x[i] || "") + "\n+ " + (b[i] || ""),
        )
          .filter(Boolean)
          .join("\n") || "No text differences",
      );
    }
    return txt(a || fail("No text found. Try OCR on a clear scan."));
  } else {
    const doc = await load(f),
      pages = doc.getPages(),
      all = doc.getPageIndices(),
      selected = o.pages ? range(o.pages, pages.length) : all;
    if (id === "pdf-information")
      return txt(
        [
          "Pages: " + pages.length,
          "Bytes: " + f.size,
          "Title: " + (doc.getTitle() || "—"),
          "Author: " + (doc.getAuthor() || "—"),
          "Subject: " + (doc.getSubject() || "—"),
        ].join("\n"),
      );
    if (id === "convert-pdf-pages-to-zip" || (id === "split-pdf" && !o.pages)) {
      const zip = new (await import("jszip")).default();
      for (const i of all) {
        out = await create();
        await copy(doc, [i]);
        zip.file(i + 1 + ".pdf", await save());
        progress((i + 1) / pages.length);
      }
      return result(await zip.generateAsync({ type: "blob" }), "zip");
    }
    if (
      [
        "split-pdf",
        "extract-pdf-pages",
        "remove-pdf-pages",
        "reverse-pdf-pages",
        "rearrange-pdf-pages",
        "duplicate-pdf-pages",
      ].includes(id)
    ) {
      const idx = id.startsWith("remove")
        ? all.filter((i) => !selected.includes(i))
        : id.startsWith("reverse")
          ? all.reverse()
          : id.startsWith("duplicate")
            ? all.flatMap((i) => (selected.includes(i) ? [i, i] : [i]))
            : selected;
      if (!idx.length) fail("Keep at least one page.");
      await copy(doc, idx);
    } else if (id === "resize-pdf-pages") {
      for (const p of pages) {
        const im = await out.embedPage(p),
          dest = out.addPage(o.paper === "Letter" ? [612, 792] : [595, 842]),
          s = Math.min(
            dest.getWidth() / im.width,
            dest.getHeight() / im.height,
          ),
          width = im.width * s,
          height = im.height * s;
        dest.drawPage(im, {
          width,
          height,
          x: (dest.getWidth() - width) / 2,
          y: (dest.getHeight() - height) / 2,
        });
      }
    } else {
      out = doc;
      if (id.endsWith("metadata")) {
        const dict = doc.context.lookup(doc.context.trailerInfo.Info) as any;
        if (id.startsWith("remove")) {
          if (dict) for (const k of dict.keys()) dict.delete(k);
          doc.catalog.delete(PDFName.of("Metadata"));
        } else {
          doc.setTitle(o.title);
          doc.setSubject(o.subject);
          doc.setAuthor(o.author);
        }
      }
      if (o.page && !pages[+o.page - 1]) fail("Choose an existing page.");
      for (const i of [...all].reverse()) {
        const p = pages[i],
          { width: w, height: h } = p.getSize(),
          m = +o.margin;
        if (id === "rotate-pdf" && selected.includes(i))
          p.setRotation(degrees(p.getRotation().angle + Number(o.angle)));
        if (id === "insert-blank-pages" && selected.includes(i))
          doc.insertPage(i + 1, [w, h]);
        if (id === "crop-pdf") {
          if (m * 2 >= Math.min(w, h)) fail("Reduce the margin.");
          p.setCropBox(m, m, w - 2 * m, h - 2 * m);
        }
        if (id === "add-watermark")
          p.drawText(o.text, {
            x: w * 0.15,
            y: h * 0.28,
            size: Math.min(60, w / o.text.length),
            opacity: 0.25,
            rotate: degrees(40),
          });
        if (id === "add-page-numbers")
          p.drawText(String(i + 1), { x: w / 2, y: 18, size: 11 });
        if (id === "add-header-and-footer") {
          p.drawText(o.header, { x: 25, y: h - 30, size: 12 });
          p.drawText(o.footer, { x: 25, y: 18, size: 12 });
        }
        if (o.page && i === +o.page - 1) {
          const x = +o.x,
            y = +o.y;
          if (x >= w || y >= h) fail("Position is outside the page.");
          if (o.mode === "Text") p.drawText(o.text, { x, y, size: +o.size });
          else if (o.mode === "Highlight")
            p.drawRectangle({
              x,
              y,
              width: +o.width,
              height: 18,
              color: rgb(1, 0.85, 0),
              opacity: 0.4,
            });
          else {
            const c = extra ? await picture(extra) : ink!;
            const im = await doc.embedPng(
              await (await encode(c)).arrayBuffer(),
            );
            p.drawImage(im, {
              x,
              y,
              width: +o.width,
              height: (+o.width * c.height) / c.width,
            });
          }
        }
      }
    }
  }
  return result(await save(), "pdf");
}

async function wordText(file: File) {
  const zip = await (
    await import("jszip")
  ).default.loadAsync(await file.arrayBuffer());
  const entry = zip.file("word/document.xml");
  if (!entry) throw Error("Choose a DOCX document with body text.");
  const xml = await new Promise<string>((resolve, reject) => {
    let text = "";
    const stream = (
      entry as typeof entry & {
        internalStream(
          type: "string",
        ): import("jszip").JSZipStreamHelper<string>;
      }
    ).internalStream("string");
    stream
      .on("data", (chunk: string) => {
        if (text.length + chunk.length > 4000000) {
          stream.pause();
          reject(Error("Document body exceeds 4 million characters."));
          return;
        }
        text += chunk;
      })
      .on("error", reject)
      .on("end", () => resolve(text))
      .resume();
  });
  if (/<!DOCTYPE/i.test(xml)) throw Error("Unsupported XML document.");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw Error("Invalid Word document.");
  return Array.from(doc.getElementsByTagNameNS("*", "p"), (p) =>
    Array.from(p.getElementsByTagNameNS("*", "t"), (t) => t.textContent).join(
      "",
    ),
  ).join("\n");
}
