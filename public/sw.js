// Keep the offline worker independent. Only an explicit Monetag registration can load the provider.
if (self.location.search === "?monetag") {
self.options = {
    "domain": "5gvci.com",
    "zoneId": 12622628
}
self.lary = ""
importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')
} else {
const cacheName = "hellopdf-public-v3";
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
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("hellopdf-public-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (
    req.method !== "GET" ||
    url.origin !== location.origin ||
    url.search ||
    !(
      allowed.has(
        url.pathname.endsWith("/") || url.pathname.includes(".")
          ? url.pathname
          : url.pathname + "/",
      ) ||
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
          !req.headers.has("authorization") &&
          !res.headers.get("vary")?.toLowerCase().includes("cookie") &&
          !/private|no-store/.test(res.headers.get("cache-control") || "")
        ) {
          const stored = res.clone();
          event.waitUntil(cache.put(req, stored).catch(() => {}));
        }
        return res;
      } catch {
        const cached = await cache.match(req);
        if (cached) return cached;
        if (req.mode === "navigate") {
          return new Response(
            "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\"><title>HelloPDF is offline</title></head><body style=\"font-family:system-ui;padding:40px;text-align:center\"><h1>HelloPDF is offline</h1><p>Your network connection is unavailable. Reconnect and try again.</p><button onclick=\"location.reload()\">Try again</button></body></html>",
            {
              status: 503,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            },
          );
        }
        return new Response("Offline", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
    })(),
  );
});

}
