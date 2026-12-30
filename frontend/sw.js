const CACHE_NAME = "kokunu-bul-shell-v39";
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
  "/css/account.css?v=39",
  "/css/catalog.css?v=39",
  "/css/daily-scent.css?v=39",
  "/css/gift.css?v=39",
  "/css/home-sections.css?v=39",
  "/css/home.css?v=39",
  "/css/install.css?v=39",
  "/css/layout.css?v=39",
  "/css/map.css?v=39",
  "/css/pages.css?v=39",
  "/css/notes.css?v=39",
  "/css/perfume-info.css?v=39",
  "/css/perfume-page.css?v=39",
  "/css/phase7.css?v=39",
  "/css/phase8.css?v=39",
  "/css/phase9.css?v=39",
  "/css/quiz.css?v=39",
  "/css/reviews.css?v=39",
  "/css/styles.css?v=39",
  "/css/theme.css?v=39",
  "/css/tokens.css?v=39",
  "/js/account.js?v=39",
  "/js/api-member.js?v=39",
  "/js/api.js?v=39",
  "/js/buy-links.js?v=39",
  "/js/catalog-render.js?v=39",
  "/js/catalog.js?v=39",
  "/js/cities-data.js?v=39",
  "/js/compare.js?v=39",
  "/js/contact.js?v=39",
  "/js/daily-scent.js?v=39",
  "/js/diary-log.js?v=39",
  "/js/diary.js?v=39",
  "/js/dom.js?v=39",
  "/js/favorites.js?v=39",
  "/js/gift.js?v=39",
  "/js/hash-scroll.js?v=39",
  "/js/home-data.js?v=39",
  "/js/home-reviews.js?v=39",
  "/js/i18n-boot.js?v=39",
  "/js/i18n.js?v=39",
  "/js/image-fallback.js?v=39",
  "/js/install.js?v=39",
  "/js/main.js?v=39",
  "/js/map.js?v=39",
  "/js/my-reviews.js?v=39",
  "/js/pairings-view.js?v=39",
  "/js/perfume-info.js?v=39",
  "/js/perfume-page.js?v=39",
  "/js/perfume-search.js?v=39",
  "/js/notes.js?v=39",
  "/js/original-shops.js?v=39",
  "/js/photo-upload.js?v=39",
  "/js/province-perfumes.js?v=39",
  "/js/province-shops.js?v=39",
  "/js/qr-modal.js?v=39",
  "/js/qr.js?v=39",
  "/js/quiz-data.js?v=39",
  "/js/quiz-history.js?v=39",
  "/js/quiz-share.js?v=39",
  "/js/quiz.js?v=39",
  "/js/recipe.js?v=39",
  "/js/results.js?v=39",
  "/js/reviews-form.js?v=39",
  "/js/reviews-modal.js?v=39",
  "/js/reviews-render.js?v=39",
  "/js/reviews-section.js?v=39",
  "/js/scent-card.js?v=39",
  "/js/scent-history.js?v=39",
  "/js/session.js?v=39",
  "/js/share.js?v=39",
  "/js/static-page.js?v=39",
  "/js/stores-ui.js?v=39",
  "/js/stores.js?v=39",
  "/js/taste-onboarding.js?v=39",
  "/js/telemetry.js?v=39",
  "/js/ui-shell.js?v=39",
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
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || url.pathname.endsWith(".apk")) return;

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
