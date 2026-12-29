const CACHE = "midad-v1";
const CACHE_PREFIX = "midad-";
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./og.jpg",
  "./css/app.css",
  "./js/app.js",
  "./js/audio.js",
  "./js/chart.js",
  "./js/content.js",
  "./js/engine.js",
  "./js/keyboard.js",
  "./js/share.js",
  "./js/storage.js",
  "./fonts/JetBrainsMono-Regular.ttf",
  "./fonts/Newsreader-Italic.ttf",
  "./fonts/Newsreader.ttf",
  "./fonts/NotoNaskhArabic-Bold.ttf",
  "./fonts/NotoNaskhArabic-Regular.ttf",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const scopePath = new URL("./", self.location.href).pathname;
  if (url.pathname.indexOf(scopePath) !== 0) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetched = fetch(event.request).then((response) => {
        if (response && response.ok && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      }).catch(() => cached || caches.match("./index.html"));
      return cached || fetched;
    })
  );
});
