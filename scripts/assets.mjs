import { mkdirSync, readdirSync, copyFileSync } from "node:fs";
import { basename } from "node:path";
import "./snapshot.mjs";
mkdirSync("public/ocr", { recursive: true });
const core = "node_modules/tesseract.js-core/";
for (const path of [
  "node_modules/tesseract.js/dist/worker.min.js",
  ...["eng", "hin", "spa", "fra", "deu"].map(
    (lang) =>
      "node_modules/@tesseract.js-data/" +
      lang +
      "/4.0.0_best_int/" +
      lang +
      ".traineddata.gz",
  ),
  ...readdirSync(core)
    .filter((name) => name.endsWith("lstm.wasm.js"))
    .map((name) => core + name),
])
  copyFileSync(path, "public/ocr/" + basename(path));
