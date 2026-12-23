const CACHE_NAME = "kokunu-bul-shell-v8";
const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/quiz.html",
  "/catalog.html",
  "/stores.html",
  "/recipe.html",
  "/manifest.json",
  "/assets/favicon.svg",
  "/css/tokens.css",
  "/css/layout.css",
  "/css/styles.css",
  "/css/quiz.css",
  "/css/catalog.css",
  "/css/reviews.css",
  "/css/phase7.css",
  "/css/phase8.css",
  "/js/api.js",
  "/js/ui-shell.js",
  "/js/favorites.js",
  "/js/quiz.js",
  "/js/results.js",
  "/js/scent-card.js",
  "/js/qr.js",
  "/js/qr-modal.js",
  "/js/recipe.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return res;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("/quiz.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
    )
  );
});
