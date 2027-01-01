import { reviewed } from "../locales";
import { metadata } from "../publication";
import { tools } from "../tools";
import { info, guides } from "../info";
export function GET({ site }: { site: URL }) {
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      [
        "",
        "organize-pdf",
        ...tools.map((t) => t.id),
        ...Object.keys(info),
        ...Object.keys(guides),
        ...Object.keys(guides).flatMap((slug) =>
          reviewed(slug).map((language) => language + "/" + slug),
        ),
      ]
        .filter((id) => metadata("/" + id)?.indexed !== 0)
        .map(
          (id) =>
            "<url><loc>" +
            new URL(
              metadata("/" + id)?.canonical || (id ? "/" + id + "/" : "/"),
              site,
            ) +
            "</loc></url>",
        )
        .join("") +
      "</urlset>",
    { headers: { "Content-Type": "application/xml" } },
  );
}
