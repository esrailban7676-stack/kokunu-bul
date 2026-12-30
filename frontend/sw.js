const CACHE_NAME = "kokunu-bul-shell-v41";
// CSS veya JS değişince HTML ve import adreslerindeki ?v= sayısını ve CACHE_NAME değerini birlikte artır
const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/account.html",
  "/catalog.html",
  "/gift.html",
  "/gizlilik.html",
  "/iletisim.html",
  "/indir.html",
  "/kosullar.html",
  "/quiz.html",
  "/recipe.html",
  "/stores.html",
  "/manifest.json",
  "/assets/simge.svg",
  "/css/account.css?v=41",
  "/css/catalog.css?v=41",
  "/css/daily-scent.css?v=41",
  "/css/gift.css?v=41",
  "/css/home-sections.css?v=41",
  "/css/home.css?v=41",
  "/css/install.css?v=41",
  "/css/layout.css?v=41",
  "/css/map.css?v=41",
  "/css/pages.css?v=41",
  "/css/notes.css?v=41",
  "/css/perfume-info.css?v=41",
  "/css/perfume-page.css?v=41",
  "/css/phase7.css?v=41",
  "/css/phase8.css?v=41",
  "/css/phase9.css?v=41",
  "/css/quiz.css?v=41",
  "/css/reviews.css?v=41",
  "/css/styles.css?v=41",
  "/css/theme.css?v=41",
  "/css/tokens.css?v=41",
  "/js/account.js?v=41",
  "/js/api-member.js?v=41",
  "/js/api.js?v=41",
  "/js/buy-links.js?v=41",
  "/js/catalog-render.js?v=41",
  "/js/catalog.js?v=41",
  "/js/cities-data.js?v=41",
  "/js/compare.js?v=41",
  "/js/contact.js?v=41",
  "/js/daily-scent.js?v=41",
  "/js/diary-log.js?v=41",
  "/js/diary.js?v=41",
  "/js/dom.js?v=41",
  "/js/favorites.js?v=41",
  "/js/gift.js?v=41",
  "/js/hash-scroll.js?v=41",
  "/js/home-data.js?v=41",
  "/js/home-reviews.js?v=41",
  "/js/i18n-boot.js?v=41",
  "/js/i18n.js?v=41",
  "/js/image-fallback.js?v=41",
  "/js/install.js?v=41",
  "/js/main.js?v=41",
  "/js/map.js?v=41",
  "/js/my-reviews.js?v=41",
  "/js/pairings-view.js?v=41",
  "/js/perfume-info.js?v=41",
  "/js/perfume-page.js?v=41",
  "/js/perfume-search.js?v=41",
  "/js/notes.js?v=41",
  "/js/original-shops.js?v=41",
  "/js/photo-upload.js?v=41",
  "/js/province-perfumes.js?v=41",
  "/js/province-shops.js?v=41",
  "/js/qr-modal.js?v=41",
  "/js/qr.js?v=41",
  "/js/quiz-data.js?v=41",
  "/js/quiz-history.js?v=41",
  "/js/quiz-share.js?v=41",
  "/js/quiz.js?v=41",
  "/js/recipe.js?v=41",
  "/js/results.js?v=41",
  "/js/reviews-form.js?v=41",
  "/js/reviews-modal.js?v=41",
  "/js/reviews-render.js?v=41",
  "/js/reviews-section.js?v=41",
  "/js/scent-card.js?v=41",
  "/js/scent-history.js?v=41",
  "/js/session.js?v=41",
  "/js/share.js?v=41",
  "/js/static-page.js?v=41",
  "/js/stores-ui.js?v=41",
  "/js/stores.js?v=41",
  "/js/taste-onboarding.js?v=41",
  "/js/telemetry.js?v=41",
  "/js/ui-shell.js?v=41",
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
