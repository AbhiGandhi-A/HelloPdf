import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
const read = (path) => readFileSync(path, "utf8");
const inline = new Set();
const pages = readdirSync("dist", { recursive: true }).filter((f) =>
  f.endsWith(".html"),
);
const titles = new Set();
for (const page of pages) {
  const html = read("dist/" + page);
  const title = html.match(/<title>(.+?)<\/title>/)?.[1];
  if (
    !title ||
    titles.has(title) ||
    !html.includes('rel="canonical"') ||
    !html.includes('name="description"')
  )
    throw Error("Check metadata in " + page);
  titles.add(title);
  for (const [, attrs, source] of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    if (
      !source ||
      attrs.includes("application/ld+json") ||
      attrs.includes("src=")
    )
      continue;
    inline.add(
      "'sha256-" + createHash("sha256").update(source).digest("base64") + "'",
    );
  }
}
const headers = read("public/_headers").replace(
  "script-src 'self' 'unsafe-inline'",
  "script-src 'self' " + [...inline].join(" "),
);
if (headers.split("\n").some((line) => line.length > 1900))
  throw Error("Check response header length");
writeFileSync("dist/_headers", headers);
const licenses = [];
for (const [path, pkg] of Object.entries(
  JSON.parse(read("package-lock.json")).packages,
)) {
  if (!path || !existsSync(path)) continue;
  const files = readdirSync(path, { withFileTypes: true }).filter(
    (f) => f.isFile() && /^(licen[sc]e|notice|copying)(\.|$)/i.test(f.name),
  );
  licenses.push(
    [
      path.split("node_modules/").pop() + " " + pkg.version,
      pkg.license,
      ...files.map((f) => read(path + "/" + f.name)),
    ].join("\n"),
  );
}
writeFileSync("dist/third-party-notices.txt", licenses.join("\n\n"));
console.log(
  "Metadata checked for",
  pages.length,
  "pages. Allowed inline script hashes:",
  inline.size,
);
