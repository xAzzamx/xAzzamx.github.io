const CACHE = "kalimat-v2";
const CACHE_PREFIX = "kalimat-";
const ASSETS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/game.js",
  "./js/words.js",
  "./manifest.webmanifest",
  "./fonts/aref-ruqaa-bold.woff2",
  "./fonts/aref-ruqaa.woff2",
  "./fonts/reem-kufi.woff2",
  "./fonts/amiri.woff2",
  "./fonts/amiri-bold.woff2",
  "./assets/pattern-night.jpg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./og.jpg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var scopePath = new URL("./", self.location.href).pathname;
  if (new URL(event.request.url).pathname.indexOf(scopePath) !== 0) return;
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (response) {
        var copy = response.clone();
        if (response.ok && event.request.url.indexOf(self.location.origin) === 0) {
          caches.open(CACHE).then(function (cache) {
            cache.put(event.request, copy);
          });
        }
        return response;
      }).catch(function () {
        if (event.request.mode === "navigate") {
          return caches.match("./index.html");
        }
        return caches.match("./");
      });
    })
  );
});
