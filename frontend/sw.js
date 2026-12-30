const CACHE_NAME = "kokunu-bul-shell-v38";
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
  "/css/account.css?v=38",
  "/css/catalog.css?v=38",
  "/css/daily-scent.css?v=38",
  "/css/gift.css?v=38",
  "/css/home-sections.css?v=38",
  "/css/home.css?v=38",
  "/css/install.css?v=38",
  "/css/layout.css?v=38",
  "/css/map.css?v=38",
  "/css/pages.css?v=38",
  "/css/notes.css?v=38",
  "/css/perfume-info.css?v=38",
  "/css/perfume-page.css?v=38",
  "/css/phase7.css?v=38",
  "/css/phase8.css?v=38",
  "/css/phase9.css?v=38",
  "/css/quiz.css?v=38",
  "/css/reviews.css?v=38",
  "/css/styles.css?v=38",
  "/css/theme.css?v=38",
  "/css/tokens.css?v=38",
  "/js/account.js?v=38",
  "/js/api-member.js?v=38",
  "/js/api.js?v=38",
  "/js/buy-links.js?v=38",
  "/js/catalog-render.js?v=38",
  "/js/catalog.js?v=38",
  "/js/cities-data.js?v=38",
  "/js/compare.js?v=38",
  "/js/contact.js?v=38",
  "/js/daily-scent.js?v=38",
  "/js/diary-log.js?v=38",
  "/js/diary.js?v=38",
  "/js/dom.js?v=38",
  "/js/favorites.js?v=38",
  "/js/gift.js?v=38",
  "/js/hash-scroll.js?v=38",
  "/js/home-data.js?v=38",
  "/js/home-reviews.js?v=38",
  "/js/i18n-boot.js?v=38",
  "/js/i18n.js?v=38",
  "/js/image-fallback.js?v=38",
  "/js/install.js?v=38",
  "/js/main.js?v=38",
  "/js/map.js?v=38",
  "/js/my-reviews.js?v=38",
  "/js/pairings-view.js?v=38",
  "/js/perfume-info.js?v=38",
  "/js/perfume-page.js?v=38",
  "/js/perfume-search.js?v=38",
  "/js/notes.js?v=38",
  "/js/original-shops.js?v=38",
  "/js/photo-upload.js?v=38",
  "/js/province-perfumes.js?v=38",
  "/js/province-shops.js?v=38",
  "/js/qr-modal.js?v=38",
  "/js/qr.js?v=38",
  "/js/quiz-data.js?v=38",
  "/js/quiz-history.js?v=38",
  "/js/quiz-share.js?v=38",
  "/js/quiz.js?v=38",
  "/js/recipe.js?v=38",
  "/js/results.js?v=38",
  "/js/reviews-form.js?v=38",
  "/js/reviews-modal.js?v=38",
  "/js/reviews-render.js?v=38",
  "/js/reviews-section.js?v=38",
  "/js/scent-card.js?v=38",
  "/js/scent-history.js?v=38",
  "/js/session.js?v=38",
  "/js/share.js?v=38",
  "/js/static-page.js?v=38",
  "/js/stores-ui.js?v=38",
  "/js/stores.js?v=38",
  "/js/taste-onboarding.js?v=38",
  "/js/telemetry.js?v=38",
  "/js/ui-shell.js?v=38",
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
