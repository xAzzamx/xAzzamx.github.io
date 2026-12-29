const CACHE = "azzam-ai-lab-v7";
const CACHE_PREFIX = "azzam-ai-lab-";
const MODEL_HOSTS = [
  "huggingface.co",
  "hf.co",
  "cdn-lfs.huggingface.co",
  "cas-bridge.xethub.hf.co",
  "cdn.jsdelivr.net",
];

function scopePath() {
  return new URL("./", self.location.href).pathname;
}

function scoped(path) {
  return new URL(path, self.location.href).href;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      cache.addAll([
        "./",
        "./index.html",
        "./manifest.webmanifest",
        "./icons/icon.svg",
        "./media/hero.webp",
        "./fonts/alexandria-arabic-400-normal.woff2",
        "./fonts/alexandria-arabic-700-normal.woff2",
        "./fonts/alexandria-latin-400-normal.woff2",
        "./fonts/alexandria-latin-700-normal.woff2",
      ])
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

function isModelHost(url) {
  return MODEL_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith("." + host));
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const base = scopePath();
  if (sameOrigin && url.pathname.indexOf(base) !== 0) return;
  if (!sameOrigin && !isModelHost(url)) return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      const cacheFirst = isModelHost(url)
        || url.pathname.startsWith(base + "assets/")
        || url.pathname.startsWith(base + "tesseract/")
        || url.pathname.startsWith(base + "tessdata/")
        || url.pathname.startsWith(base + "fonts/")
        || url.pathname.startsWith(base + "media/")
        || url.pathname.startsWith(base + "models/")
        || url.pathname.startsWith(base + "mediapipe/")
        || url.pathname.startsWith(base + "__cursor/assets/");

      if (cached && cacheFirst) return cached;

      try {
        const response = await fetch(request);
        if (response && response.ok && (sameOrigin || response.type === "cors" || response.type === "basic")) {
          cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        if (cached) return cached;
        if (request.mode === "navigate") {
          const fallback = await cache.match(scoped("./index.html")) || await cache.match(scoped("./"));
          if (fallback) return fallback;
        }
        throw error;
      }
    })
  );
});
