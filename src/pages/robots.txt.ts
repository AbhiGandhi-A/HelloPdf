export function GET({ site }: { site: URL }) {
  return new Response(
    "User-agent: *\nDisallow: /admin\nSitemap: " +
      new URL("/sitemap.xml", site),
  );
}
