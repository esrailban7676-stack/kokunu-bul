const CACHE_NAME = "kokunu-bul-shell-v36";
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
  "/css/account.css?v=36",
  "/css/catalog.css?v=36",
  "/css/daily-scent.css?v=36",
  "/css/gift.css?v=36",
  "/css/home-sections.css?v=36",
  "/css/home.css?v=36",
  "/css/layout.css?v=36",
  "/css/map.css?v=36",
  "/css/pages.css?v=36",
  "/css/notes.css?v=36",
  "/css/perfume-info.css?v=36",
  "/css/perfume-page.css?v=36",
  "/css/phase7.css?v=36",
  "/css/phase8.css?v=36",
  "/css/phase9.css?v=36",
  "/css/quiz.css?v=36",
  "/css/reviews.css?v=36",
  "/css/styles.css?v=36",
  "/css/theme.css?v=36",
  "/css/tokens.css?v=36",
  "/js/account.js?v=36",
  "/js/api-member.js?v=36",
  "/js/api.js?v=36",
  "/js/buy-links.js?v=36",
  "/js/catalog-render.js?v=36",
  "/js/catalog.js?v=36",
  "/js/cities-data.js?v=36",
  "/js/compare.js?v=36",
  "/js/contact.js?v=36",
  "/js/daily-scent.js?v=36",
  "/js/diary-log.js?v=36",
  "/js/diary.js?v=36",
  "/js/dom.js?v=36",
  "/js/favorites.js?v=36",
  "/js/gift.js?v=36",
  "/js/hash-scroll.js?v=36",
  "/js/home-data.js?v=36",
  "/js/home-reviews.js?v=36",
  "/js/i18n-boot.js?v=36",
  "/js/i18n.js?v=36",
  "/js/image-fallback.js?v=36",
  "/js/main.js?v=36",
  "/js/map.js?v=36",
  "/js/my-reviews.js?v=36",
  "/js/pairings-view.js?v=36",
  "/js/perfume-info.js?v=36",
  "/js/perfume-page.js?v=36",
  "/js/perfume-search.js?v=36",
  "/js/notes.js?v=36",
  "/js/original-shops.js?v=36",
  "/js/photo-upload.js?v=36",
  "/js/province-perfumes.js?v=36",
  "/js/province-shops.js?v=36",
  "/js/qr-modal.js?v=36",
  "/js/qr.js?v=36",
  "/js/quiz-data.js?v=36",
  "/js/quiz-history.js?v=36",
  "/js/quiz-share.js?v=36",
  "/js/quiz.js?v=36",
  "/js/recipe.js?v=36",
  "/js/results.js?v=36",
  "/js/reviews-form.js?v=36",
  "/js/reviews-modal.js?v=36",
  "/js/reviews-render.js?v=36",
  "/js/reviews-section.js?v=36",
  "/js/scent-card.js?v=36",
  "/js/scent-history.js?v=36",
  "/js/session.js?v=36",
  "/js/share.js?v=36",
  "/js/static-page.js?v=36",
  "/js/stores-ui.js?v=36",
  "/js/stores.js?v=36",
  "/js/taste-onboarding.js?v=36",
  "/js/telemetry.js?v=36",
  "/js/ui-shell.js?v=36",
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
