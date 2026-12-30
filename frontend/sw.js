const CACHE_NAME = "kokunu-bul-shell-v40";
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
  "/css/account.css?v=40",
  "/css/catalog.css?v=40",
  "/css/daily-scent.css?v=40",
  "/css/gift.css?v=40",
  "/css/home-sections.css?v=40",
  "/css/home.css?v=40",
  "/css/install.css?v=40",
  "/css/layout.css?v=40",
  "/css/map.css?v=40",
  "/css/pages.css?v=40",
  "/css/notes.css?v=40",
  "/css/perfume-info.css?v=40",
  "/css/perfume-page.css?v=40",
  "/css/phase7.css?v=40",
  "/css/phase8.css?v=40",
  "/css/phase9.css?v=40",
  "/css/quiz.css?v=40",
  "/css/reviews.css?v=40",
  "/css/styles.css?v=40",
  "/css/theme.css?v=40",
  "/css/tokens.css?v=40",
  "/js/account.js?v=40",
  "/js/api-member.js?v=40",
  "/js/api.js?v=40",
  "/js/buy-links.js?v=40",
  "/js/catalog-render.js?v=40",
  "/js/catalog.js?v=40",
  "/js/cities-data.js?v=40",
  "/js/compare.js?v=40",
  "/js/contact.js?v=40",
  "/js/daily-scent.js?v=40",
  "/js/diary-log.js?v=40",
  "/js/diary.js?v=40",
  "/js/dom.js?v=40",
  "/js/favorites.js?v=40",
  "/js/gift.js?v=40",
  "/js/hash-scroll.js?v=40",
  "/js/home-data.js?v=40",
  "/js/home-reviews.js?v=40",
  "/js/i18n-boot.js?v=40",
  "/js/i18n.js?v=40",
  "/js/image-fallback.js?v=40",
  "/js/install.js?v=40",
  "/js/main.js?v=40",
  "/js/map.js?v=40",
  "/js/my-reviews.js?v=40",
  "/js/pairings-view.js?v=40",
  "/js/perfume-info.js?v=40",
  "/js/perfume-page.js?v=40",
  "/js/perfume-search.js?v=40",
  "/js/notes.js?v=40",
  "/js/original-shops.js?v=40",
  "/js/photo-upload.js?v=40",
  "/js/province-perfumes.js?v=40",
  "/js/province-shops.js?v=40",
  "/js/qr-modal.js?v=40",
  "/js/qr.js?v=40",
  "/js/quiz-data.js?v=40",
  "/js/quiz-history.js?v=40",
  "/js/quiz-share.js?v=40",
  "/js/quiz.js?v=40",
  "/js/recipe.js?v=40",
  "/js/results.js?v=40",
  "/js/reviews-form.js?v=40",
  "/js/reviews-modal.js?v=40",
  "/js/reviews-render.js?v=40",
  "/js/reviews-section.js?v=40",
  "/js/scent-card.js?v=40",
  "/js/scent-history.js?v=40",
  "/js/session.js?v=40",
  "/js/share.js?v=40",
  "/js/static-page.js?v=40",
  "/js/stores-ui.js?v=40",
  "/js/stores.js?v=40",
  "/js/taste-onboarding.js?v=40",
  "/js/telemetry.js?v=40",
  "/js/ui-shell.js?v=40",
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
