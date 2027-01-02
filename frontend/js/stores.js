import { fetchNearbyShops, searchPlace } from "./api.js?v=42";
import { filterLocations } from "./cities-data.js?v=42";
import { PROVINCES, nearestProvince, provinceFromLabel } from "./province-shops.js?v=42";
import { renderProvincePerfumes } from "./province-perfumes.js?v=42";
import { PerfumeryMap } from "./map.js?v=42";
import {
  renderEmptyShopsState,
  renderErrorShopsState,
  renderProvinceShops,
  renderShopCards,
  renderShopSkeletons,
  renderUnavailableState,
} from "./stores-ui.js?v=42";
import { initShell, showToast } from "./ui-shell.js?v=42";

const el = (id) => document.getElementById(id);
const findNearbyBtn = el("findNearbyBtn");
const addressForm = el("addressForm");
const addressInput = el("addressInput");
const addressBtn = el("addressBtn");
const cityChips = el("cityChips");
const locationNotice = el("locationNotice");
const resultsToolbar = el("resultsToolbar");
const resultsSummary = el("resultsSummary");
const shopsList = el("shopsList");
const perfumeContextBanner = el("perfumeContextBanner");
const provinceSelect = el("provinceSelect");
const provinceSection = el("provinceShops");
const radiusPills = document.querySelectorAll("[data-radius]");

let currentOrigin = null;
let currentRadius = 5000;
let activeShopId = null;
const RADIUS_STEPS = [5000, 15000, 25000];
let searchSeq = 0;

const perfumeryMap = new PerfumeryMap("perfumeryMap", (shopId) => highlightShopCard(shopId));

function setNotice(message) {
  if (!locationNotice) return;
  locationNotice.textContent = message;
  locationNotice.classList.remove("is-hidden");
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

/** Yeni bir yerde hiç mağaza çıkmazsa çevreyi kendiliğinden genişletir. */
async function searchShopsAtOrigin(origin, { widen = false } = {}) {
  const seq = ++searchSeq;
  currentOrigin = origin;
  const province = provinceFromLabel(origin.label) || nearestProvince(origin);
  provinceSelect.value = province.name;
  renderProvinceShops(provinceSection, province);
  renderProvincePerfumes(provinceSection, province);
  activeShopId = null;
  renderShopSkeletons(shopsList);
  resultsSummary.textContent = `${origin.label} çevresi aranıyor…`;
  resultsToolbar?.classList.remove("is-hidden");
  syncRadiusButtons();

  try {
    let data = await fetchNearbyShops(origin.lat, origin.lng, currentRadius);
    while (widen && data.source !== "unavailable" && !data.items.length && currentRadius < 25000) {
      if (seq !== searchSeq) return;
      currentRadius = RADIUS_STEPS.find((step) => step > currentRadius);
      syncRadiusButtons();
      data = await fetchNearbyShops(origin.lat, origin.lng, currentRadius);
    }
    if (seq !== searchSeq) return;
    const items = data.items || [];
    perfumeryMap.updateView(origin, items, currentRadius);

    const kmText = `${Math.round(currentRadius / 1000)} km`;
    if (data.source === "unavailable") {
      if (resultsSummary) resultsSummary.textContent = "Mağaza listesi şu an alınamadı.";
      renderUnavailableState(shopsList, data.search_url, () => searchShopsAtOrigin(origin));
      return;
    }
    if (resultsSummary) {
      const perfumeries = items.filter((shop) => shop.category === "Parfümeri").length;
      const others = items.length - perfumeries;
      resultsSummary.textContent = `${origin.label}, ${kmText} içinde ${perfumeries} parfümeri${others ? ` ve ${others} kozmetik mağazası` : ""}. En yakın parfümeriler üstte.`;
    }

    if (!items.length) {
      renderEmptyShopsState(shopsList, currentRadius, updateRadius, data.search_url);
      return;
    }

    renderShopCards(shopsList, items, activeShopId, (shopId) => {
      highlightShopCard(shopId);
      perfumeryMap.focusShop(shopId);
    });
  } catch (_error) {
    if (seq !== searchSeq) return;
    renderErrorShopsState(shopsList, () => searchShopsAtOrigin(origin));
  }
}

function requestBrowserLocation() {
  if (!("geolocation" in navigator)) {
    setNotice("Tarayıcın konum servisini desteklemiyor. Bulunduğun yeri yazabilirsin.");
    addressInput.focus();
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
      searchShopsAtOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: "Bulunduğun yer" }, { widen: true });
      provinceSection.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    (err) => {
      findNearbyBtn.disabled = false;
      findNearbyBtn.textContent = "Yakınımdaki Parfümcüleri Bul";
      const msgs = {
        1: "Konum izni verilmedi. Bulunduğun yeri yazarak da yakındaki parfümcüleri görebilirsin.",
        2: "Cihazından konum alınamadı. Bulunduğun yeri yazarak devam edebilirsin.",
        3: "Konum isteği zaman aşımına uğradı. Tekrar dene ya da bulunduğun yeri yaz.",
      };
      setNotice(msgs[err.code] || msgs[2]);
      addressInput.focus();
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
}

function createChip(place) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = currentOrigin?.label === place.label ? "city-chip is-selected" : "city-chip";
  chip.textContent = place.label;
  chip.addEventListener("click", () => goToPlace(place));
  return chip;
}

let chipPlaces = filterLocations("");

function renderChips() {
  cityChips.replaceChildren(...chipPlaces.map(createChip));
}

function goToPlace(place) {
  setNotice(`${place.label} çevresindeki parfümcüler listeleniyor.`);
  currentRadius = RADIUS_STEPS[0];
  searchShopsAtOrigin(place, { widen: true });
  renderChips();
  provinceSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Yazılan yer bulunursa mağazalar hemen listelenir; benzer adlar düğme olarak sunulur. */
async function searchTypedPlace(event) {
  event.preventDefault();
  const text = addressInput.value.trim();
  if (text.length < 2) return;
  addressBtn.disabled = true;
  setNotice("Yazdığın yer aranıyor…");
  try {
    const { items } = await searchPlace(text);
    if (!items.length) {
      setNotice("Bu yeri bulamadık. İlçe veya şehir adını da ekleyip tekrar dene.");
      return;
    }
    chipPlaces = items;
    goToPlace(items[0]);
    if (items.length > 1) setNotice(`${items[0].label} için listeliyoruz. Başka bir yeri kastettiysen aşağıdan seç.`);
  } catch (error) {
    setNotice(error?.message || "Adres aranamadı. Lütfen tekrar dene.");
  } finally {
    addressBtn.disabled = false;
  }
}

/** Konum izni daha önce verildiyse sayfa açılır açılmaz sonuç gösterilir; verilmediyse izin sorulmaz. */
async function locateIfAllowed() {
  try {
    const permission = await navigator.permissions.query({ name: "geolocation" });
    if (permission.state === "granted") requestBrowserLocation();
  } catch (_err) {
    // Tarayıcı izin durumunu bildirmiyorsa düğmeyle devam edilir
  }
}

function setupPage() {
  const perfumeName = (new URLSearchParams(window.location.search).get("perfume") || "").trim().slice(0, 80);
  if (perfumeName && perfumeContextBanner) {
    perfumeContextBanner.textContent = `Teninde denemek istediğin koku: ${perfumeName}`;
    perfumeContextBanner.classList.remove("is-hidden");
  }
  perfumeryMap.init();
  renderChips();
  findNearbyBtn?.addEventListener("click", requestBrowserLocation);
  provinceSelect.append(...PROVINCES.map(({ name }) => new Option(name, name)));
  provinceSelect.addEventListener("change", () => {
    const chosen = PROVINCES.find((item) => item.name === provinceSelect.value);
    if (chosen) goToPlace({ label: chosen.name, lat: chosen.lat, lng: chosen.lng });
  });
  addressForm.addEventListener("submit", searchTypedPlace);
  radiusPills.forEach((btn) => btn.addEventListener("click", () => updateRadius(Number(btn.dataset.radius))));
  initShell({
    onReconnect: () => {
      if (currentOrigin) searchShopsAtOrigin(currentOrigin);
    },
  });
}

setupPage();
locateIfAllowed();
