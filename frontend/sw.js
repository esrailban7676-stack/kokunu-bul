const CACHE_NAME = "kokunu-bul-shell-v30";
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
  "/assets/favicon.svg",
  "/css/account.css?v=30",
  "/css/catalog.css?v=30",
  "/css/daily-scent.css?v=30",
  "/css/gift.css?v=30",
  "/css/home-sections.css?v=30",
  "/css/home.css?v=30",
  "/css/layout.css?v=30",
  "/css/map.css?v=30",
  "/css/pages.css?v=30",
  "/css/perfume-info.css?v=30",
  "/css/perfume-page.css?v=30",
  "/css/phase7.css?v=30",
  "/css/phase8.css?v=30",
  "/css/phase9.css?v=30",
  "/css/quiz.css?v=30",
  "/css/reviews.css?v=30",
  "/css/styles.css?v=30",
  "/css/theme.css?v=30",
  "/css/tokens.css?v=30",
  "/js/account.js?v=30",
  "/js/api-member.js?v=30",
  "/js/api.js?v=30",
  "/js/buy-links.js?v=30",
  "/js/catalog-render.js?v=30",
  "/js/catalog.js?v=30",
  "/js/cities-data.js?v=30",
  "/js/compare.js?v=30",
  "/js/contact.js?v=30",
  "/js/daily-scent.js?v=30",
  "/js/diary-log.js?v=30",
  "/js/diary.js?v=30",
  "/js/dom.js?v=30",
  "/js/favorites.js?v=30",
  "/js/gift.js?v=30",
  "/js/hash-scroll.js?v=30",
  "/js/home-data.js?v=30",
  "/js/home-reviews.js?v=30",
  "/js/image-fallback.js?v=30",
  "/js/main.js?v=30",
  "/js/map.js?v=30",
  "/js/my-reviews.js?v=30",
  "/js/pairings-view.js?v=30",
  "/js/perfume-info.js?v=30",
  "/js/perfume-page.js?v=30",
  "/js/perfume-search.js?v=30",
  "/js/original-shops.js?v=30",
  "/js/photo-upload.js?v=30",
  "/js/province-perfumes.js?v=30",
  "/js/province-shops.js?v=30",
  "/js/qr-modal.js?v=30",
  "/js/qr.js?v=30",
  "/js/quiz-data.js?v=30",
  "/js/quiz-history.js?v=30",
  "/js/quiz-share.js?v=30",
  "/js/quiz.js?v=30",
  "/js/recipe.js?v=30",
  "/js/results.js?v=30",
  "/js/reviews-form.js?v=30",
  "/js/reviews-modal.js?v=30",
  "/js/reviews-render.js?v=30",
  "/js/reviews-section.js?v=30",
  "/js/scent-card.js?v=30",
  "/js/scent-history.js?v=30",
  "/js/session.js?v=30",
  "/js/share.js?v=30",
  "/js/static-page.js?v=30",
  "/js/stores-ui.js?v=30",
  "/js/stores.js?v=30",
  "/js/taste-onboarding.js?v=30",
  "/js/telemetry.js?v=30",
  "/js/ui-shell.js?v=30",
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
