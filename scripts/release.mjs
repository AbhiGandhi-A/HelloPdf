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
let headers = read("public/_headers").replace(
  "script-src 'self' 'unsafe-inline'",
  "script-src 'self' " + [...inline].join(" "),
);
if (process.env.PUBLIC_CF_BEACON) {
  if (!/^[a-zA-Z0-9]{32}$/.test(process.env.PUBLIC_CF_BEACON))
    throw Error("Invalid analytics site token");
  headers = headers
    .replace(
      "script-src 'self'",
      "script-src 'self' https://static.cloudflareinsights.com/beacon.min.js",
    )
    .replace(
      "connect-src 'self'",
      "connect-src 'self' https://cloudflareinsights.com",
    );
}
if (headers.split("\n").some((line) => line.length > 1900))
  throw Error("Check response header length");
// The homepage has its own meta policy allowing the consent-gated ad host.
if (process.env.PUBLIC_ADSTERRA !== "false") {
  const home = read("dist/index.html");
  const policy = home.replace(
    "script-src 'self' 'unsafe-inline'",
    "script-src 'self' " + [...inline].join(" "),
  );
  if (policy === home) throw Error("Missing homepage policy");
  writeFileSync("dist/index.html", policy);
  headers += "\n/\n  ! Content-Security-Policy\n";
}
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

const serviceWorker = read("dist/sw.js");
const fingerprint = createHash("sha256")
  .update(pages.map((file) => read("dist/" + file)).join(""))
  .digest("hex")
  .slice(0, 12);
writeFileSync(
  "dist/sw.js",
  serviceWorker
    .replace(
      "const allowed = new Set([",
      "const allowed = new Set([" +
        pages
          .filter(
            (p) =>
              p.endsWith("index.html") &&
              read("dist/" + p).includes("Workspace."),
          )
          .map(
            (p) =>
              JSON.stringify("/" + p.replaceAll("\\", "/").slice(0, -10)) + ",",
          )
          .join(""),
    )
    .replace("hellopdf-public-v3", "hellopdf-public-" + fingerprint),
);
