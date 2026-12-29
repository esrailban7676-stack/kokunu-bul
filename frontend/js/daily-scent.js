import { requestDailyScent } from "./api.js?v=30";
import { TURKISH_LOCATIONS } from "./cities-data.js?v=30";
import { logToday } from "./diary-log.js?v=30";
import { getFavorites } from "./favorites.js?v=30";
import { applyImageFallback } from "./image-fallback.js?v=30";
import { openReviewsModal } from "./reviews-modal.js?v=30";
import { getHistoryPayload } from "./scent-history.js?v=30";

/** Yalnızca seçilen şehrin adı tarayıcıda tutulur; GPS konumu hiçbir yere yazılmaz. */
const CITY_KEY = "kokunu_bul_daily_city_v1";
const RELOAD_DELAY_MS = 400;

const CITIES = new Map();
TURKISH_LOCATIONS.forEach(({ label, lat, lng }) => {
  const name = label.split(" / ")[0];
  if (!CITIES.has(name)) CITIES.set(name, { name, lat, lng });
});

const el = (id) => document.getElementById(id);

let place = null;
let picks = [];
let source = "catalog";
let index = 0;
let loadSeq = 0;
let reloadTimer = null;
let notify = () => {};

function readCity() {
  try {
    return CITIES.get(window.localStorage.getItem(CITY_KEY)) || null;
  } catch (_err) {
    return null;
  }
}

function saveCity(name) {
  try {
    if (name) window.localStorage.setItem(CITY_KEY, name);
    else window.localStorage.removeItem(CITY_KEY);
  } catch (_err) {
    // Özel gezinmede depolama kapalı olabilir
  }
}

function renderWeather({ weather, season }) {
  const line = el("dailyWeather");
  if (weather) {
    line.textContent = `${place.name} bugün ${weather.temperature}°, ${weather.condition}. Önerimiz bu havaya göre.`;
  } else if (place) {
    line.textContent = `Hava durumu şu an alınamadı, ${season} mevsimine göre öneriyoruz.`;
  } else {
    line.textContent = `Şimdilik ${season} mevsimine göre öneriyoruz. Şehrini seç, bugünkü havaya göre seçelim.`;
  }
}

function renderPick() {
  const perfume = picks[index];
  const oldImage = el("dailyFigure").firstElementChild;
  const img = document.createElement("img");
  img.alt = perfume.image_url.includes("/gercek/") ? `${perfume.name} şişesi` : `${perfume.name} için temsilî görsel`;
  img.width = 640;
  img.height = 480;
  img.decoding = "async";
  applyImageFallback(img, perfume);
  img.src = perfume.image_url;
  if (oldImage) oldImage.replaceWith(img);
  else el("dailyFigure").append(img);

  el("dailySource").textContent = source === "wardrobe" ? "Senin kokularından" : "Katalogdan bir keşif";
  el("dailyName").textContent = perfume.name;
  el("dailyBrand").textContent = perfume.brand;
  el("dailyReason").textContent = perfume.daily_reason;
  el("dailyActions").hidden = false;
  el("dailyNext").hidden = picks.length < 2;
}

function renderError(message) {
  picks = [];
  el("dailyWeather").textContent = "";
  el("dailySource").textContent = "";
  el("dailyName").textContent = "Bugünün önerisi yüklenemedi";
  el("dailyBrand").textContent = "";
  el("dailyReason").textContent = message;
  el("dailyActions").hidden = true;
}

export async function loadDailyScent() {
  if (!el("dailyPick")) return;
  const seq = ++loadSeq;
  const history = getHistoryPayload();
  const owned = [
    ...getFavorites().map((item) => item.id),
    ...history.loved_perfume_ids,
    ...history.liked_perfume_ids,
  ];
  el("dailyPick").setAttribute("aria-busy", "true");
  try {
    const data = await requestDailyScent({
      owned_ids: [...new Set(owned)].slice(0, 240),
      disliked_ids: history.disliked_perfume_ids,
      ...(place ? { lat: place.lat, lng: place.lng } : {}),
    });
    if (seq !== loadSeq) return;
    if (!data.items.length) {
      renderError("Sana uygun bir parfüm bulamadık. Koku geçmişindeki işaretleri gözden geçirebilirsin.");
      return;
    }
    picks = data.items;
    source = data.source;
    index = 0;
    renderWeather(data);
    renderPick();
  } catch (error) {
    if (seq === loadSeq) renderError(error?.message || "Lütfen biraz sonra tekrar dene.");
  } finally {
    if (seq === loadSeq) el("dailyPick").removeAttribute("aria-busy");
  }
}

function useMyLocation() {
  const btn = el("dailyLocate");
  if (!navigator.geolocation) {
    notify("Tarayıcın konum özelliğini desteklemiyor. Listeden şehrini seçebilirsin.");
    return;
  }
  btn.disabled = true;
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      btn.disabled = false;
      // Yaklaşık 10 km'ye yuvarlanır; hava durumu için tam konum gerekmez
      place = {
        name: "Bulunduğun yer",
        lat: Number(coords.latitude.toFixed(1)),
        lng: Number(coords.longitude.toFixed(1)),
      };
      saveCity(null);
      el("dailyCity").value = "";
      loadDailyScent();
    },
    () => {
      btn.disabled = false;
      notify("Konumuna ulaşamadık. Listeden şehrini seçebilirsin.");
    },
    { timeout: 10000, maximumAge: 600000 }
  );
}

function scheduleReload() {
  window.clearTimeout(reloadTimer);
  reloadTimer = window.setTimeout(loadDailyScent, RELOAD_DELAY_MS);
}

export function initDailyScent({ onNotify } = {}) {
  if (!el("dailyPick")) return;
  notify = onNotify || notify;
  const select = el("dailyCity");
  [...CITIES.keys()]
    .sort((a, b) => a.localeCompare(b, "tr"))
    .forEach((name) => select.add(new Option(name, name)));

  place = readCity();
  select.value = place?.name || "";
  select.addEventListener("change", () => {
    place = CITIES.get(select.value) || null;
    saveCity(place?.name);
    loadDailyScent();
  });
  el("dailyLocate").addEventListener("click", useMyLocation);
  el("dailyNext").addEventListener("click", () => {
    index = (index + 1) % picks.length;
    renderPick();
  });
  el("dailyLog").addEventListener("click", () => logToday(picks[index], notify));
  el("dailyDetail").addEventListener("click", () => {
    openReviewsModal(picks[index], { onNotify: notify });
  });
  // Favori veya koku geçmişi değişince öneri de güncellenir
  window.addEventListener("kokunu:local-change", scheduleReload);
  window.addEventListener("kokunu:synced", scheduleReload);
  loadDailyScent();
}
