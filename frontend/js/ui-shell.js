import { t } from "./i18n.js?v=35";
import { fetchPerfumes } from "./api.js?v=35";
import { refreshStoredFavorites, renderFavoritesDrawer, updateFavoriteBadges } from "./favorites.js?v=35";
import { initSession } from "./session.js?v=35";
import { initTelemetry } from "./telemetry.js?v=35";

let toastTimer = null;
let offlineBannerEl = null;

export function showToast(message) {
  const toastEl = document.getElementById("toast");
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove("is-visible");
  }, 3200);
}

function ensureOfflineBanner(onRetry) {
  if (offlineBannerEl) return offlineBannerEl;

  const banner = document.createElement("div");
  banner.id = "offlineBanner";
  banner.className = "offline-banner is-hidden";
  banner.setAttribute("role", "alert");
  banner.setAttribute("aria-live", "assertive");

  const text = document.createElement("span");
  text.textContent = "İnternet bağlantısı yok. Bağlantın geri geldiğinde tekrar deneyebilirsin.";

  const retryBtn = document.createElement("button");
  retryBtn.type = "button";
  retryBtn.className = "btn btn-secondary btn-sm";
  retryBtn.textContent = "Tekrar Dene";
  retryBtn.addEventListener("click", () => {
    if (!navigator.onLine) {
      showToast("İnternet bağlantısı hâlâ algılanamıyor.");
      return;
    }
    banner.classList.add("is-hidden");
    if (typeof onRetry === "function") {
      onRetry();
    } else {
      window.location.reload();
    }
  });

  banner.append(text, retryBtn);
  const header = document.querySelector(".site-header, .hm-header");
  if (header && header.parentNode) {
    header.parentNode.insertBefore(banner, header.nextSibling);
  } else {
    document.body.prepend(banner);
  }
  offlineBannerEl = banner;
  return banner;
}

export function initConnectivityMonitor(onRetry) {
  const banner = ensureOfflineBanner(onRetry);
  const sync = () => {
    banner.classList.toggle("is-hidden", navigator.onLine !== false);
  };
  sync();
  window.addEventListener("offline", sync);
  window.addEventListener("online", () => {
    sync();
    showToast("İnternet bağlantısı yeniden kuruldu.");
    if (typeof onRetry === "function") onRetry();
  });
}

function initAccountLink() {
  window.addEventListener("kokunu:session", (event) => {
    const { user } = event.detail;
    document.querySelectorAll("[data-account-link]").forEach((link) => {
      link.translate = !user;
      link.textContent = user ? user.name : t("Giriş Yap");
      if (user) link.setAttribute("aria-label", `Hesabım, ${user.name}`);
      else link.removeAttribute("aria-label");
    });
  });
  window.addEventListener("kokunu:synced", updateFavoriteBadges);
}

/** Özellikler menüsü dışarı tıklanınca, bağlantı seçilince veya Escape ile kapanır. */
function initFeatureMenu() {
  const menu = document.querySelector(".hm-more");
  if (!menu) return;
  document.addEventListener("click", (event) => {
    if (menu.open && (!menu.contains(event.target) || event.target.closest(".hm-more-panel a"))) menu.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary").focus();
  });
}

export function initShell({ onFavoriteRemoved, onReconnect } = {}) {
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");
  const drawerBackdrop = document.getElementById("favoritesDrawer");
  const drawerList = document.getElementById("favoritesList");
  const closeDrawerBtn = document.getElementById("closeFavoritesBtn");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  document.querySelectorAll("[data-open-favorites]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      if (mainNav?.classList.contains("is-open")) {
        mainNav.classList.remove("is-open");
        menuToggle?.setAttribute("aria-expanded", "false");
      }
      renderFavoritesDrawer(drawerList, onFavoriteRemoved);
      drawerBackdrop?.classList.add("is-open");
      closeDrawerBtn?.focus();
    });
  });

  closeDrawerBtn?.addEventListener("click", () => drawerBackdrop?.classList.remove("is-open"));
  drawerBackdrop?.addEventListener("click", (event) => {
    if (event.target === drawerBackdrop) drawerBackdrop.classList.remove("is-open");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && drawerBackdrop?.classList.contains("is-open")) {
      drawerBackdrop.classList.remove("is-open");
    }
  });

  initFeatureMenu();
  initTelemetry();
  updateFavoriteBadges();
  refreshStoredFavorites(() => fetchPerfumes(0).then((data) => data.items));
  initAccountLink();
  initSession();
  initConnectivityMonitor(onReconnect);

  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}
