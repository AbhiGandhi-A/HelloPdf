const cacheName = "hellopdf-public-v2";
const allowed = new Set([
  "/",
  "/logo.svg",
  "/art.svg",
  "/word-counter/",
  "/image-resizer/",
  "/file-size-calculator/",
  "/merge-pdf/",
  "/split-pdf/",
  "/rotate-pdf/",
  "/signature-resizer/",
  "/image-compressor/",
]);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (
    req.method !== "GET" ||
    url.origin !== location.origin ||
    url.search ||
    !(
      allowed.has(url.pathname) ||
      url.pathname.startsWith("/_astro/") ||
      url.pathname.startsWith("/ocr/")
    )
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        const res = await fetch(req);
        if (
          res.ok &&
          !res.redirected &&
          !/private|no-store/.test(res.headers.get("cache-control") || "")
        )
          await cache.put(req, res.clone()).catch(() => {});
        return res;
      } catch {
        return (await cache.match(req)) || Response.error();
      }
    })(),
  );
});
