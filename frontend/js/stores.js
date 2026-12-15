import { fetchNearbyShops } from "./api.js";
import { filterLocations } from "./cities-data.js";
import { renderFavoritesDrawer, updateFavoriteBadges } from "./favorites.js";
import { PerfumeryMap } from "./map.js";
import {
  renderEmptyShopsState,
  renderErrorShopsState,
  renderShopCards,
  renderShopSkeletons,
} from "./stores-ui.js";

const el = (id) => document.getElementById(id);
const findNearbyBtn = el("findNearbyBtn");
const toggleManualBtn = el("toggleManualBtn");
const manualPanel = el("manualLocationPanel");
const citySearchInput = el("citySearchInput");
const cityChips = el("cityChips");
const locationNotice = el("locationNotice");
const resultsToolbar = el("resultsToolbar");
const resultsSummary = el("resultsSummary");
const shopsList = el("shopsList");
const perfumeContextBanner = el("perfumeContextBanner");
const toastEl = el("toast");
const menuToggle = el("menuToggle");
const mainNav = el("mainNav");
const drawerBackdrop = el("favoritesDrawer");
const drawerList = el("favoritesList");
const closeDrawerBtn = el("closeFavoritesBtn");
const radiusPills = document.querySelectorAll("[data-radius]");

let currentOrigin = null;
let currentRadius = 5000;
let activeShopId = null;
let debounceTimer = null;
let toastTimer = null;

const perfumeryMap = new PerfumeryMap("perfumeryMap", (shopId) => highlightShopCard(shopId));

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 3200);
}

function setNotice(message) {
  if (!locationNotice) return;
  locationNotice.textContent = message;
  locationNotice.classList.remove("is-hidden");
}

function showManualPanel(focusInput = false) {
  manualPanel?.classList.remove("is-hidden");
  if (focusInput) citySearchInput?.focus();
}

function highlightShopCard(shopId) {
  activeShopId = shopId;
  document.querySelectorAll(".shop-card").forEach((card) => {
    const isMatch = card.dataset.shopId === shopId;
    card.classList.toggle("is-active", isMatch);
    if (isMatch) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

function syncRadiusButtons() {
  radiusPills.forEach((btn) => {
    const active = Number(btn.dataset.radius) === currentRadius;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

function updateRadius(newRadius) {
  currentRadius = newRadius;
  syncRadiusButtons();
  showToast(`Arama yarıçapı ${newRadius / 1000} km olarak güncellendi.`);
  if (currentOrigin) searchShopsAtOrigin(currentOrigin);
}

async function searchShopsAtOrigin(origin) {
  currentOrigin = origin;
  activeShopId = null;
  renderShopSkeletons(shopsList);
  resultsToolbar?.classList.remove("is-hidden");
  syncRadiusButtons();

  try {
    const data = await fetchNearbyShops(origin.lat, origin.lng, currentRadius);
    const items = data.items || [];
    perfumeryMap.updateView(origin, items, currentRadius);

    const kmText = `${Math.round(currentRadius / 1000)} km`;
    const sourceNote = data.source === "fallback" ? " • Yedek mağaza dizini" : "";
    if (resultsSummary) {
      resultsSummary.textContent = `${origin.label} çevresinde ${items.length} parfümcü bulundu (${kmText}${sourceNote}).`;
    }

    if (!items.length) {
      renderEmptyShopsState(shopsList, currentRadius, updateRadius);
      return;
    }

    renderShopCards(shopsList, items, activeShopId, (shopId) => {
      highlightShopCard(shopId);
      perfumeryMap.focusShop(shopId);
    });
  } catch (_error) {
    renderErrorShopsState(shopsList, () => searchShopsAtOrigin(origin));
  }
}

function requestBrowserLocation() {
  if (!("geolocation" in navigator)) {
    setNotice("Tarayıcın konum servisini desteklemiyor. Aşağıdan şehir veya ilçe seçebilirsin.");
    showManualPanel(true);
    return;
  }

  findNearbyBtn.disabled = true;
  findNearbyBtn.textContent = "Konum alınıyor...";
  setNotice("Konum izni bekleniyor. Verin yalnızca anlık sorgu için kullanılacak, kaydedilmeyecek.");

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      findNearbyBtn.disabled = false;
      findNearbyBtn.textContent = "Yakınımdaki Parfümcüleri Bul";
      setNotice("Anlık konumun alındı (kaydedilmedi). En yakın parfümcüler listeleniyor.");
      searchShopsAtOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: "Mevcut Konumun" });
    },
    (err) => {
      findNearbyBtn.disabled = false;
      findNearbyBtn.textContent = "Yakınımdaki Parfümcüleri Bul";
      const msgs = {
        1: "Konum izni verilmedi. Aşağıdan şehir veya ilçe seçerek yakındaki parfümcüleri görebilirsin.",
        2: "Cihazından konum alınamadı. Aşağıdan şehir veya ilçe seçerek devam edebilirsin.",
        3: "Konum isteği zaman aşımına uğradı. Tekrar deneyebilir veya şehir/ilçe seçebilirsin.",
      };
      setNotice(msgs[err.code] || msgs[2]);
      showManualPanel(true);
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
  );
}

function renderCityChips(query = "") {
  if (!cityChips) return;
  const matches = filterLocations(query);
  cityChips.replaceChildren();
  if (!matches.length) {
    const empty = document.createElement("span");
    empty.className = "results-summary";
    empty.textContent = "Eşleşen şehir veya ilçe bulunamadı.";
    cityChips.appendChild(empty);
    return;
  }
  matches.forEach((loc) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = currentOrigin?.label === loc.label ? "city-chip is-selected" : "city-chip";
    btn.textContent = loc.label;
    btn.addEventListener("click", () => {
      setNotice(`${loc.label} için yakındaki parfümcüler listeleniyor.`);
      searchShopsAtOrigin(loc);
      renderCityChips(citySearchInput?.value || "");
    });
    cityChips.appendChild(btn);
  });
}

function setupPage() {
  const perfumeName = (new URLSearchParams(window.location.search).get("perfume") || "").trim().slice(0, 80);
  if (perfumeName && perfumeContextBanner) {
    perfumeContextBanner.textContent = `Teninde denemek istediğin koku: ${perfumeName}`;
    perfumeContextBanner.classList.remove("is-hidden");
  }
  perfumeryMap.init();
  renderCityChips();
  findNearbyBtn?.addEventListener("click", requestBrowserLocation);
  toggleManualBtn?.addEventListener("click", () => showManualPanel(true));
  citySearchInput?.addEventListener("input", (event) => {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => renderCityChips(event.target.value), 300);
  });
  radiusPills.forEach((btn) => btn.addEventListener("click", () => updateRadius(Number(btn.dataset.radius))));
  menuToggle?.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
  document.querySelectorAll("[data-open-favorites]").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.preventDefault();
      renderFavoritesDrawer(drawerList);
      drawerBackdrop?.classList.add("is-open");
    });
  });
  closeDrawerBtn?.addEventListener("click", () => drawerBackdrop?.classList.remove("is-open"));
  drawerBackdrop?.addEventListener("click", (e) => { if (e.target === drawerBackdrop) drawerBackdrop.classList.remove("is-open"); });
  updateFavoriteBadges();
}

setupPage();
