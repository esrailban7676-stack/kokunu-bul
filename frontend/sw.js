const CACHE_NAME = "kokunu-bul-shell-v35";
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
  "/css/account.css?v=35",
  "/css/catalog.css?v=35",
  "/css/daily-scent.css?v=35",
  "/css/gift.css?v=35",
  "/css/home-sections.css?v=35",
  "/css/home.css?v=35",
  "/css/layout.css?v=35",
  "/css/map.css?v=35",
  "/css/pages.css?v=35",
  "/css/notes.css?v=35",
  "/css/perfume-info.css?v=35",
  "/css/perfume-page.css?v=35",
  "/css/phase7.css?v=35",
  "/css/phase8.css?v=35",
  "/css/phase9.css?v=35",
  "/css/quiz.css?v=35",
  "/css/reviews.css?v=35",
  "/css/styles.css?v=35",
  "/css/theme.css?v=35",
  "/css/tokens.css?v=35",
  "/js/account.js?v=35",
  "/js/api-member.js?v=35",
  "/js/api.js?v=35",
  "/js/buy-links.js?v=35",
  "/js/catalog-render.js?v=35",
  "/js/catalog.js?v=35",
  "/js/cities-data.js?v=35",
  "/js/compare.js?v=35",
  "/js/contact.js?v=35",
  "/js/daily-scent.js?v=35",
  "/js/diary-log.js?v=35",
  "/js/diary.js?v=35",
  "/js/dom.js?v=35",
  "/js/favorites.js?v=35",
  "/js/gift.js?v=35",
  "/js/hash-scroll.js?v=35",
  "/js/home-data.js?v=35",
  "/js/home-reviews.js?v=35",
  "/js/i18n-boot.js?v=35",
  "/js/i18n.js?v=35",
  "/js/image-fallback.js?v=35",
  "/js/main.js?v=35",
  "/js/map.js?v=35",
  "/js/my-reviews.js?v=35",
  "/js/pairings-view.js?v=35",
  "/js/perfume-info.js?v=35",
  "/js/perfume-page.js?v=35",
  "/js/perfume-search.js?v=35",
  "/js/notes.js?v=35",
  "/js/original-shops.js?v=35",
  "/js/photo-upload.js?v=35",
  "/js/province-perfumes.js?v=35",
  "/js/province-shops.js?v=35",
  "/js/qr-modal.js?v=35",
  "/js/qr.js?v=35",
  "/js/quiz-data.js?v=35",
  "/js/quiz-history.js?v=35",
  "/js/quiz-share.js?v=35",
  "/js/quiz.js?v=35",
  "/js/recipe.js?v=35",
  "/js/results.js?v=35",
  "/js/reviews-form.js?v=35",
  "/js/reviews-modal.js?v=35",
  "/js/reviews-render.js?v=35",
  "/js/reviews-section.js?v=35",
  "/js/scent-card.js?v=35",
  "/js/scent-history.js?v=35",
  "/js/session.js?v=35",
  "/js/share.js?v=35",
  "/js/static-page.js?v=35",
  "/js/stores-ui.js?v=35",
  "/js/stores.js?v=35",
  "/js/taste-onboarding.js?v=35",
  "/js/telemetry.js?v=35",
  "/js/ui-shell.js?v=35",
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
