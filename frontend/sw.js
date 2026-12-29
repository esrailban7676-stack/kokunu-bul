const CACHE_NAME = "kokunu-bul-shell-v32";
// CSS veya JS değişince HTML ve import adreslerindeki ?v= sayısını ve CACHE_NAME değerini birlikte artır
const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/account.html",
  "/catalog.html",
  "/gift.html",
  "/gizlilik.html",
  "/iletisim.html",
  "/kosullar.html",
  "/quiz.html",
  "/recipe.html",
  "/stores.html",
  "/manifest.json",
  "/assets/simge.svg",
  "/css/account.css?v=32",
  "/css/catalog.css?v=32",
  "/css/daily-scent.css?v=32",
  "/css/gift.css?v=32",
  "/css/home-sections.css?v=32",
  "/css/home.css?v=32",
  "/css/layout.css?v=32",
  "/css/map.css?v=32",
  "/css/pages.css?v=32",
  "/css/perfume-info.css?v=32",
  "/css/perfume-page.css?v=32",
  "/css/phase7.css?v=32",
  "/css/phase8.css?v=32",
  "/css/phase9.css?v=32",
  "/css/quiz.css?v=32",
  "/css/reviews.css?v=32",
  "/css/styles.css?v=32",
  "/css/theme.css?v=32",
  "/css/tokens.css?v=32",
  "/js/account.js?v=32",
  "/js/api-member.js?v=32",
  "/js/api.js?v=32",
  "/js/buy-links.js?v=32",
  "/js/catalog-render.js?v=32",
  "/js/catalog.js?v=32",
  "/js/cities-data.js?v=32",
  "/js/compare.js?v=32",
  "/js/contact.js?v=32",
  "/js/daily-scent.js?v=32",
  "/js/diary-log.js?v=32",
  "/js/diary.js?v=32",
  "/js/dom.js?v=32",
  "/js/favorites.js?v=32",
  "/js/gift.js?v=32",
  "/js/hash-scroll.js?v=32",
  "/js/home-data.js?v=32",
  "/js/home-reviews.js?v=32",
  "/js/image-fallback.js?v=32",
  "/js/main.js?v=32",
  "/js/map.js?v=32",
  "/js/my-reviews.js?v=32",
  "/js/pairings-view.js?v=32",
  "/js/perfume-info.js?v=32",
  "/js/perfume-page.js?v=32",
  "/js/perfume-search.js?v=32",
  "/js/original-shops.js?v=32",
  "/js/photo-upload.js?v=32",
  "/js/province-perfumes.js?v=32",
  "/js/province-shops.js?v=32",
  "/js/qr-modal.js?v=32",
  "/js/qr.js?v=32",
  "/js/quiz-data.js?v=32",
  "/js/quiz-history.js?v=32",
  "/js/quiz-share.js?v=32",
  "/js/quiz.js?v=32",
  "/js/recipe.js?v=32",
  "/js/results.js?v=32",
  "/js/reviews-form.js?v=32",
  "/js/reviews-modal.js?v=32",
  "/js/reviews-render.js?v=32",
  "/js/reviews-section.js?v=32",
  "/js/scent-card.js?v=32",
  "/js/scent-history.js?v=32",
  "/js/session.js?v=32",
  "/js/share.js?v=32",
  "/js/static-page.js?v=32",
  "/js/stores-ui.js?v=32",
  "/js/stores.js?v=32",
  "/js/taste-onboarding.js?v=32",
  "/js/telemetry.js?v=32",
  "/js/ui-shell.js?v=32",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS.map((url) => new Request(url, { cache: "reload" })))).catch(() => {})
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
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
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
