const CACHE_NAME = "kokunu-bul-shell-v37";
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
  "/css/account.css?v=37",
  "/css/catalog.css?v=37",
  "/css/daily-scent.css?v=37",
  "/css/gift.css?v=37",
  "/css/home-sections.css?v=37",
  "/css/home.css?v=37",
  "/css/install.css?v=37",
  "/css/layout.css?v=37",
  "/css/map.css?v=37",
  "/css/pages.css?v=37",
  "/css/notes.css?v=37",
  "/css/perfume-info.css?v=37",
  "/css/perfume-page.css?v=37",
  "/css/phase7.css?v=37",
  "/css/phase8.css?v=37",
  "/css/phase9.css?v=37",
  "/css/quiz.css?v=37",
  "/css/reviews.css?v=37",
  "/css/styles.css?v=37",
  "/css/theme.css?v=37",
  "/css/tokens.css?v=37",
  "/js/account.js?v=37",
  "/js/api-member.js?v=37",
  "/js/api.js?v=37",
  "/js/buy-links.js?v=37",
  "/js/catalog-render.js?v=37",
  "/js/catalog.js?v=37",
  "/js/cities-data.js?v=37",
  "/js/compare.js?v=37",
  "/js/contact.js?v=37",
  "/js/daily-scent.js?v=37",
  "/js/diary-log.js?v=37",
  "/js/diary.js?v=37",
  "/js/dom.js?v=37",
  "/js/favorites.js?v=37",
  "/js/gift.js?v=37",
  "/js/hash-scroll.js?v=37",
  "/js/home-data.js?v=37",
  "/js/home-reviews.js?v=37",
  "/js/i18n-boot.js?v=37",
  "/js/i18n.js?v=37",
  "/js/image-fallback.js?v=37",
  "/js/install.js?v=37",
  "/js/main.js?v=37",
  "/js/map.js?v=37",
  "/js/my-reviews.js?v=37",
  "/js/pairings-view.js?v=37",
  "/js/perfume-info.js?v=37",
  "/js/perfume-page.js?v=37",
  "/js/perfume-search.js?v=37",
  "/js/notes.js?v=37",
  "/js/original-shops.js?v=37",
  "/js/photo-upload.js?v=37",
  "/js/province-perfumes.js?v=37",
  "/js/province-shops.js?v=37",
  "/js/qr-modal.js?v=37",
  "/js/qr.js?v=37",
  "/js/quiz-data.js?v=37",
  "/js/quiz-history.js?v=37",
  "/js/quiz-share.js?v=37",
  "/js/quiz.js?v=37",
  "/js/recipe.js?v=37",
  "/js/results.js?v=37",
  "/js/reviews-form.js?v=37",
  "/js/reviews-modal.js?v=37",
  "/js/reviews-render.js?v=37",
  "/js/reviews-section.js?v=37",
  "/js/scent-card.js?v=37",
  "/js/scent-history.js?v=37",
  "/js/session.js?v=37",
  "/js/share.js?v=37",
  "/js/static-page.js?v=37",
  "/js/stores-ui.js?v=37",
  "/js/stores.js?v=37",
  "/js/taste-onboarding.js?v=37",
  "/js/telemetry.js?v=37",
  "/js/ui-shell.js?v=37",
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
