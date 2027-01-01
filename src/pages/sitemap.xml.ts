import { tools } from "../tools";
import { info, guides } from "../info";
export function GET({ site }) {
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      [
        "",
        ...tools.map((t) => t.id),
        ...Object.keys(info),
        ...Object.keys(guides),
      ]
        .map(
          (id) =>
            "<url><loc>" +
            new URL(id ? "/" + id + "/" : "/", site) +
            "</loc></url>",
        )
        .join("") +
      "</urlset>",
    { headers: { "Content-Type": "application/xml" } },
  );
}
