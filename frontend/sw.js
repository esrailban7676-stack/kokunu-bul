const CACHE_NAME = "kokunu-bul-shell-v42";
// CSS veya JS değişince HTML ve import adreslerindeki ?v= sayısını ve CACHE_NAME değerini birlikte artır
const SHELL_ASSETS = [
  "/",
  "/index.html",
  "/account.html",
  "/catalog.html",
  "/danisman.html",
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
  "/css/account.css?v=42",
  "/css/advisor.css?v=42",
  "/css/catalog.css?v=42",
  "/css/daily-scent.css?v=42",
  "/css/gift.css?v=42",
  "/css/home-sections.css?v=42",
  "/css/home.css?v=42",
  "/css/install.css?v=42",
  "/css/layout.css?v=42",
  "/css/map.css?v=42",
  "/css/pages.css?v=42",
  "/css/notes.css?v=42",
  "/css/perfume-info.css?v=42",
  "/css/perfume-page.css?v=42",
  "/css/phase7.css?v=42",
  "/css/phase8.css?v=42",
  "/css/phase9.css?v=42",
  "/css/quiz.css?v=42",
  "/css/reviews.css?v=42",
  "/css/styles.css?v=42",
  "/css/theme.css?v=42",
  "/css/tokens.css?v=42",
  "/js/account.js?v=42",
  "/js/advisor.js?v=42",
  "/js/api-member.js?v=42",
  "/js/api.js?v=42",
  "/js/buy-links.js?v=42",
  "/js/catalog-render.js?v=42",
  "/js/catalog.js?v=42",
  "/js/cities-data.js?v=42",
  "/js/compare.js?v=42",
  "/js/contact.js?v=42",
  "/js/daily-scent.js?v=42",
  "/js/diary-log.js?v=42",
  "/js/diary.js?v=42",
  "/js/dom.js?v=42",
  "/js/favorites.js?v=42",
  "/js/gift.js?v=42",
  "/js/hash-scroll.js?v=42",
  "/js/home-ask.js?v=42",
  "/js/home-data.js?v=42",
  "/js/home-reviews.js?v=42",
  "/js/i18n-boot.js?v=42",
  "/js/i18n.js?v=42",
  "/js/image-fallback.js?v=42",
  "/js/install.js?v=42",
  "/js/main.js?v=42",
  "/js/map.js?v=42",
  "/js/my-reviews.js?v=42",
  "/js/pairings-view.js?v=42",
  "/js/perfume-info.js?v=42",
  "/js/perfume-page.js?v=42",
  "/js/perfume-search.js?v=42",
  "/js/notes.js?v=42",
  "/js/original-shops.js?v=42",
  "/js/photo-upload.js?v=42",
  "/js/province-perfumes.js?v=42",
  "/js/province-shops.js?v=42",
  "/js/qr-modal.js?v=42",
  "/js/qr.js?v=42",
  "/js/quiz-data.js?v=42",
  "/js/quiz-history.js?v=42",
  "/js/quiz-share.js?v=42",
  "/js/quiz.js?v=42",
  "/js/recipe.js?v=42",
  "/js/results.js?v=42",
  "/js/reviews-form.js?v=42",
  "/js/reviews-modal.js?v=42",
  "/js/reviews-render.js?v=42",
  "/js/reviews-section.js?v=42",
  "/js/scent-card.js?v=42",
  "/js/scent-history.js?v=42",
  "/js/session.js?v=42",
  "/js/share.js?v=42",
  "/js/static-page.js?v=42",
  "/js/stores-ui.js?v=42",
  "/js/stores.js?v=42",
  "/js/taste-onboarding.js?v=42",
  "/js/telemetry.js?v=42",
  "/js/ui-shell.js?v=42",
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
