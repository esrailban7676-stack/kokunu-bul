const CACHE_NAME = "kokunu-bul-shell-v31";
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
  "/css/account.css?v=31",
  "/css/catalog.css?v=31",
  "/css/daily-scent.css?v=31",
  "/css/gift.css?v=31",
  "/css/home-sections.css?v=31",
  "/css/home.css?v=31",
  "/css/layout.css?v=31",
  "/css/map.css?v=31",
  "/css/pages.css?v=31",
  "/css/perfume-info.css?v=31",
  "/css/perfume-page.css?v=31",
  "/css/phase7.css?v=31",
  "/css/phase8.css?v=31",
  "/css/phase9.css?v=31",
  "/css/quiz.css?v=31",
  "/css/reviews.css?v=31",
  "/css/styles.css?v=31",
  "/css/theme.css?v=31",
  "/css/tokens.css?v=31",
  "/js/account.js?v=31",
  "/js/api-member.js?v=31",
  "/js/api.js?v=31",
  "/js/buy-links.js?v=31",
  "/js/catalog-render.js?v=31",
  "/js/catalog.js?v=31",
  "/js/cities-data.js?v=31",
  "/js/compare.js?v=31",
  "/js/contact.js?v=31",
  "/js/daily-scent.js?v=31",
  "/js/diary-log.js?v=31",
  "/js/diary.js?v=31",
  "/js/dom.js?v=31",
  "/js/favorites.js?v=31",
  "/js/gift.js?v=31",
  "/js/hash-scroll.js?v=31",
  "/js/home-data.js?v=31",
  "/js/home-reviews.js?v=31",
  "/js/image-fallback.js?v=31",
  "/js/main.js?v=31",
  "/js/map.js?v=31",
  "/js/my-reviews.js?v=31",
  "/js/pairings-view.js?v=31",
  "/js/perfume-info.js?v=31",
  "/js/perfume-page.js?v=31",
  "/js/perfume-search.js?v=31",
  "/js/original-shops.js?v=31",
  "/js/photo-upload.js?v=31",
  "/js/province-perfumes.js?v=31",
  "/js/province-shops.js?v=31",
  "/js/qr-modal.js?v=31",
  "/js/qr.js?v=31",
  "/js/quiz-data.js?v=31",
  "/js/quiz-history.js?v=31",
  "/js/quiz-share.js?v=31",
  "/js/quiz.js?v=31",
  "/js/recipe.js?v=31",
  "/js/results.js?v=31",
  "/js/reviews-form.js?v=31",
  "/js/reviews-modal.js?v=31",
  "/js/reviews-render.js?v=31",
  "/js/reviews-section.js?v=31",
  "/js/scent-card.js?v=31",
  "/js/scent-history.js?v=31",
  "/js/session.js?v=31",
  "/js/share.js?v=31",
  "/js/static-page.js?v=31",
  "/js/stores-ui.js?v=31",
  "/js/stores.js?v=31",
  "/js/taste-onboarding.js?v=31",
  "/js/telemetry.js?v=31",
  "/js/ui-shell.js?v=31",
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
