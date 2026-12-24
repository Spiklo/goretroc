/* GORETROC — service worker PWA. Les pages et scripts sont revalidés auprès du serveur. */
const CACHE_NAME = "goretroc-pwa-20261224-2";
const STATIC_ASSETS = [
  "./styles.css?v=20261224-2",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/logo-192.png",
  "./icons/icon-512.png",
  "./icons/goretroc-icon-master.png"
];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(STATIC_ASSETS);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("goretroc-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const isDocumentOrScript = request.mode === "navigate" || /\.(?:html|js)$/.test(url.pathname);
  if (isDocumentOrScript) {
    event.respondWith(fetch(request, { cache: "no-store" }).catch(() => {
      if (request.mode === "navigate") return caches.match("./index.html");
      return Response.error();
    }));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});
