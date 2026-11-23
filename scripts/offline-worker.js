// FILES and VERSION are supplied by the production build.
const scope = self.registration.scope;
const prefix = "tutu-desk:" + scope + ":";
const cacheName = prefix + VERSION;
const indexPage = new URL("index.html", scope).href;
const urls = new Set(FILES.map((path) => new URL(path, scope).href));

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        await cache.addAll(
          [...urls].map((url) => new Request(url, { cache: "reload" })),
        );
      } catch (error) {
        await caches.delete(cacheName);
        throw error;
      }
    })(),
  );
});

// An update waits for the previous app windows to close before retiring their assets.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(prefix) && key !== cacheName)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.method !== "GET" ||
    request.headers.has("authorization") ||
    request.headers.has("range")
  )
    return;
  const address = new URL(request.url);
  address.search = "";
  address.hash = "";
  const isAppPage =
    request.mode === "navigate" &&
    (address.href === scope || address.href === indexPage);
  const cachedUrl = isAppPage ? indexPage : request.url;
  if (!urls.has(cachedUrl)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(cachedUrl)) || fetch(request);
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data !== "check-offline-copy" || !event.ports[0]) return;
  event.waitUntil(
    (async () => {
      const port = event.ports[0];
      try {
        const cache = await caches.open(cacheName);
        const present = new Set(
          (await cache.keys()).map((request) => request.url),
        );
        const missing = [...urls].filter((url) => !present.has(url));
        if (missing.length)
          await cache.addAll(
            missing.map((url) => new Request(url, { cache: "reload" })),
          );
        port.postMessage(true);
      } catch {
        port.postMessage(false);
      }
    })(),
  );
});
