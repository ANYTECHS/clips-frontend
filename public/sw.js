const STATIC_CACHE = "clips-static-v1";
const CACHE_PREFIX = "clips-";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await cache.add("/offline.html").catch(() => undefined);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== STATIC_CACHE)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(url) {
  return (
    url.origin === self.location.origin &&
    (
      url.pathname.startsWith("/_next/static/") ||
      url.pathname.startsWith("/_next/image") ||
      /\.(?:js|css|woff2?|ttf|otf|avif|webp|png|jpg|jpeg|svg|ico)$/i.test(url.pathname)
    )
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (isStaticAsset(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        const cached = await cache.match(request);
        if (cached) return cached;

        try {
          const response = await fetch(request);
          if (response.ok && response.type !== "opaque") {
            await cache.put(request, response.clone());
          }
          return response;
        } catch {
          return new Response("Static asset unavailable offline.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.status >= 200 && response.status < 500) return response;
          throw new Error("API request failed");
        } catch {
          return new Response(
            JSON.stringify({
              error: "Offline",
              message: "This API request requires an internet connection.",
              code: "OFFLINE",
            }),
            {
              status: 503,
              headers: {
                "Content-Type": "application/json",
                "Cache-Control": "no-store",
              },
            },
          );
        }
      })(),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          return caches.match("/offline.html").then(
            (offline) =>
              offline ||
              new Response("You are offline.", {
                status: 503,
                headers: { "Content-Type": "text/plain; charset=utf-8" },
              }),
          );
        }
      })(),
    );
  }
});
