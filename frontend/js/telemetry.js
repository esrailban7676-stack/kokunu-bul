/** Kişiye bağlı olmayan sayaçlar ve hata bildirimi. Çerez veya kimlik göndermez, hatası siteyi etkilemez. */
const PAGE_EVENTS = {
  "/": "sayfa_ana", "/index.html": "sayfa_ana", "/quiz.html": "sayfa_test", "/catalog.html": "sayfa_katalog",
  "/stores.html": "sayfa_magaza", "/gift.html": "sayfa_hediye", "/account.html": "sayfa_hesap",
};
const MAX_ERRORS = 3;
let sentErrors = 0;

function send(path, body) {
  fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
}

export function track(name) {
  send("/api/olay", { name });
}

function reportError(message) {
  if (!message || sentErrors >= MAX_ERRORS || navigator.onLine === false) return;
  sentErrors += 1;
  send("/api/hata", { message: String(message).slice(0, 300), page: window.location.pathname.slice(0, 120) });
}

export function initTelemetry() {
  if (window.location.protocol === "file:") return;
  const { pathname } = window.location;
  const event = pathname.startsWith("/parfum/") ? "sayfa_parfum" : PAGE_EVENTS[pathname];
  if (event) track(event);
  window.addEventListener("error", (e) => {
    if (e.filename?.startsWith(window.location.origin)) {
      reportError(`${e.message} (${e.filename.split("/").pop().split("?")[0]}:${e.lineno})`);
    }
  });
  window.addEventListener("unhandledrejection", (e) => reportError(e.reason?.message || "Yakalanmayan hata"));
}
