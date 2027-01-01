import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const pages = readdirSync("dist", { recursive: true })
  .map((p) => p.replaceAll("\\", "/"))
  .filter((p) => p.endsWith(".html") && p !== "native-ad/index.html");
const read = (p) => readFileSync("dist/" + p, "utf8");
const sitemap = read("sitemap.xml"),
  robots = read("robots.txt");
const canonical = new Set(),
  descriptions = new Set(),
  report = [];
const exists = (path) =>
  pages.includes(path.replace(/^\//, "").replace(/\/?$/, "/") + "index.html") ||
  path === "/";
for (const page of pages) {
  const markup = read(page);
  const value = (key) => markup.match(new RegExp(key + '="([^"]+)"'))?.[1];
  const url = value('rel="canonical" href'),
    description = value('name="description" content');
  const warnings = [];
  if (
    !url ||
    canonical.has(url) ||
    !description ||
    descriptions.has(description)
  )
    throw Error("Missing or repeated metadata " + page);
  canonical.add(url);
  descriptions.add(description);
  const broken = [...markup.matchAll(/<a\s[^>]*?href="(\/[^"]*)"/g)]
    .map((m) => m[1].split(/[?#]/)[0])
    .filter(
      (path) =>
        !exists(path) &&
        !path.startsWith("/api/") &&
        !path.startsWith("/account/"),
    );
  if (broken.length) throw Error("Broken links in " + page + " " + broken);
  if (
    (markup.match(/<h1\b/g) || []).length !== 1 ||
    /<img(?![^>]+alt=)/.test(markup)
  )
    throw Error("Check headings or alt text " + page);
  for (const m of markup.matchAll(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
  ))
    JSON.parse(m[1]);
  if (
    !markup.includes("og:image") ||
    !markup.includes("twitter:card") ||
    !markup.includes("schema.org")
  )
    throw Error("Missing metadata " + page);
  const indexed = !markup.includes('name="robots" content="noindex"');
  if (indexed !== sitemap.includes("<loc>" + url + "</loc>"))
    throw Error("Sitemap mismatch " + page);
  const words =
    markup
      .match(/<main>([\s\S]*?)<\/main>/)?.[1]
      .replace(
        /<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]*>/g,
        " ",
      )
      .trim()
      .split(/\s+/).length || 0;
  if (words < 80) warnings.push("Review short text");
  report.push({ page, words, indexed, warnings });
}
if (!robots.includes("sitemap.xml"))
  throw Error("Missing sitemap in robots.txt");
writeFileSync(".astro/seo-report.json", JSON.stringify(report, null, 2));
console.log(
  report.length,
  "SEO checks;",
  report.filter((p) => p.warnings.length).length,
  "short pages for editorial review",
);
