// Offline support for the desert: keep the page, the route data and every map tile already seen.
// Page files: network first, cache when offline. Libraries, fonts and map tiles: cache first.
const CACHE = "marsaba-v1";
const TILES = "marsaba-tiles-v1";
const SHELL = ["./", "index.html", "routes.js", "mar-saba-routes.gpx"];
const TILE_HOSTS = /(^|\.)tile\.openstreetmap\.org$|(^|\.)tile\.opentopomap\.org$|^server\.arcgisonline\.com$/;
const LIB_HOSTS = /^cdnjs\.cloudflare\.com$|^fonts\.(googleapis|gstatic)\.com$/;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== TILES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function cacheFirst(request, name) {
  return caches.match(request).then((hit) => hit || fetch(request).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(name).then((cache) => cache.put(request, copy));
    }
    return res;
  }));
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (TILE_HOSTS.test(url.hostname)) { event.respondWith(cacheFirst(request, TILES)); return; }
  if (LIB_HOSTS.test(url.hostname)) { event.respondWith(cacheFirst(request, CACHE)); return; }
  if (url.origin !== self.location.origin) return;
  event.respondWith(fetch(request).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((cache) => cache.put(request, copy));
    }
    return res;
  }).catch(() => caches.match(request).then((hit) => hit || caches.match("index.html"))));
});
