import { fetchPerfumes } from "./api.js?v=40";
import {
  createCatalogCard,
  renderCatalogSkeletons,
  renderCatalogState,
  renderFilterChips,
} from "./catalog-render.js?v=40";
import { createCompareController } from "./compare.js?v=40";
import { isFavorite, toggleFavorite } from "./favorites.js?v=40";
import { openReviewsModal } from "./reviews-modal.js?v=40";
import { initShell, showToast } from "./ui-shell.js?v=40";

const SEARCH_DEBOUNCE_MS = 350;
const PAGE_SIZE = 12;

const NOTE_OPTIONS = [
  ["", "Tümü"],
  ["gül", "Gül"],
  ["yasemin", "Yasemin"],
  ["lavanta", "Lavanta"],
  ["vanilya", "Vanilya"],
  ["narenciye", "Narenciye"],
  ["odunsu", "Odunsu"],
  ["amber", "Amber"],
  ["baharatlı", "Baharatlı"],
  ["deniz", "Deniz"],
  ["meyveli", "Meyveli"],
  ["misk", "Misk"],
  ["pudralı", "Pudralı"],
];

const SEASON_OPTIONS = [
  ["", "Tümü"],
  ["ilkbahar", "İlkbahar"],
  ["yaz", "Yaz"],
  ["sonbahar", "Sonbahar"],
  ["kış", "Kış"],
];

const GENDER_OPTIONS = [
  ["", "Tümü"],
  ["kadın", "Kadın"],
  ["erkek", "Erkek"],
  ["unisex", "Unisex"],
];

const TIER_OPTIONS = [
  ["", "Tümü"],
  ["ekonomik", "Ekonomik"],
  ["orta", "Orta"],
  ["lüks", "Lüks"],
];

const RATING_OPTIONS = [
  ["", "Tümü"],
  ["4.5", "4.5★ ve üzeri"],
  ["4.0", "4.0★ ve üzeri"],
];

const URL_KEYS = {
  q: "q", note: "note", season: "season", genderStyle: "gender", priceTier: "tier", minRating: "puan",
};

const state = {
  q: "",
  note: "",
  season: "",
  genderStyle: "",
  priceTier: "",
  minRating: "",
  sort: "default",
  shown: PAGE_SIZE,
};

const gridEl = document.getElementById("catalogGrid");
const countEl = document.getElementById("catalogCountText");
const searchInput = document.getElementById("catalogSearchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const sortSelect = document.getElementById("catalogSortSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");

const moreWrap = document.getElementById("catalogMore");
const moreBtn = document.getElementById("loadMoreBtn");
const progressEl = document.getElementById("catalogProgress");
const filterCountEl = document.getElementById("filterCount");
const filterPanel = document.getElementById("filterPanel");

let debounceTimer = null;
let requestSeq = 0;

function syncCardButtons() {
  document.querySelectorAll("[data-fav-button-id]").forEach((btn) => {
    const active = isFavorite(Number(btn.dataset.favButtonId));
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
    btn.textContent = active ? "Favorilerde" : "Favori";
  });

  document.querySelectorAll("[data-compare-button-id]").forEach((btn) => {
    const active = compareCtrl.isSelected(Number(btn.dataset.compareButtonId));
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
    btn.textContent = active ? "Kıyasta" : "Kıyasla";
  });
}

function openPerfumeDetail(perfume) {
  openReviewsModal(perfume, { onNotify: showToast });
}

const compareCtrl = createCompareController({
  onNotify: showToast,
  onOpenDetail: openPerfumeDetail,
  onSyncUI: syncCardButtons,
});

function hasActiveFilters() {
  return Boolean(
    state.q ||
      state.note ||
      state.season ||
      state.genderStyle ||
      state.priceTier ||
      state.minRating ||
      state.sort !== "default"
  );
}

/** Her değişiklik ilk sayfaya döner. */
function applyFilter(key, value) {
  state[key] = value;
  state.shown = PAGE_SIZE;
  renderAllFilterGroups();
  loadCatalog();
}

function renderAllFilterGroups() {
  [
    ["noteFilterRow", NOTE_OPTIONS, "note"],
    ["seasonFilterRow", SEASON_OPTIONS, "season"],
    ["genderFilterRow", GENDER_OPTIONS, "genderStyle"],
    ["tierFilterRow", TIER_OPTIONS, "priceTier"],
    ["ratingFilterRow", RATING_OPTIONS, "minRating"],
  ].forEach(([rowId, options, key]) => {
    const row = document.getElementById(rowId);
    const focused = row.contains(document.activeElement);
    renderFilterChips(row, options, state[key], (value) => applyFilter(key, value));
    if (focused) row.querySelector(".is-active")?.focus();
  });
  const count = [state.note, state.season, state.genderStyle, state.priceTier, state.minRating].filter(Boolean).length;
  filterCountEl.textContent = String(count);
  filterCountEl.classList.toggle("is-hidden", !count);
  resetFiltersBtn?.classList.toggle("is-hidden", !hasActiveFilters());
}

/** Filtreler adreste durur: geri tuşu ve paylaşılan bağlantı aynı listeyi açar. */
function syncUrl() {
  const params = new URLSearchParams();
  Object.entries(URL_KEYS).forEach(([key, name]) => state[key] && params.set(name, state[key]));
  if (state.sort !== "default") params.set("sirala", state.sort);
  if (state.shown > PAGE_SIZE) params.set("adet", String(state.shown));
  window.history.replaceState(null, "", `/catalog.html${params.size ? `?${params}` : ""}`);
}

function resetAllFilters() {
  state.q = "";
  state.note = "";
  state.season = "";
  state.genderStyle = "";
  state.priceTier = "";
  state.minRating = "";
  state.sort = "default";
  state.shown = PAGE_SIZE;
  if (searchInput) searchInput.value = "";
  if (sortSelect) sortSelect.value = "default";
  clearSearchBtn?.classList.add("is-hidden");
  renderAllFilterGroups();
  loadCatalog();
}

function createCard(perfume) {
  return createCatalogCard(perfume, {
    onToggleFavorite: (item) => {
      const added = toggleFavorite(item);
      syncCardButtons();
      showToast(added ? `${item.name} favorilerine eklendi.` : `${item.name} favorilerinden çıkarıldı.`);
    },
    onToggleCompare: (item) => compareCtrl.toggle(item),
  });
}

function requestPage(offset, limit) {
  return fetchPerfumes({
    q: state.q,
    note: state.note,
    season: state.season,
    genderStyle: state.genderStyle,
    priceTier: state.priceTier,
    minRating: state.minRating ? Number(state.minRating) : undefined,
    sort: state.sort,
    offset,
    limit,
  });
}

function renderProgress(total) {
  const count = gridEl.querySelectorAll(".ct-card").length;
  countEl.textContent = `${total} parfüm`;
  progressEl.textContent = `${total} parfümden ${count} tanesini gördün.`;
  moreWrap.classList.toggle("is-hidden", count >= total);
}

async function loadCatalog() {
  const currentSeq = ++requestSeq;
  syncUrl();
  moreWrap.classList.add("is-hidden");
  renderCatalogSkeletons(gridEl, 6);
  countEl.textContent = "Parfümler aranıyor…";

  try {
    const data = await requestPage(0, state.shown);
    if (currentSeq !== requestSeq) return;
    if (data.reviewed) document.getElementById("ratingGroup").classList.remove("is-hidden");
    if (!data.items.length) {
      countEl.textContent = "Parfüm bulunamadı";
      renderCatalogState(
        gridEl,
        "Bu aramaya uyan parfüm yok. Yazımı kontrol et ya da filtrelerden birini kaldır.",
        "Filtreleri Temizle",
        resetAllFilters
      );
      return;
    }
    gridEl.replaceChildren(...data.items.map(createCard));
    syncCardButtons();
    renderProgress(data.total);
  } catch (error) {
    if (currentSeq !== requestSeq) return;
    countEl.textContent = "Katalog yüklenemedi";
    renderCatalogState(gridEl, error?.message || "Katalog yüklenemedi. Lütfen tekrar dene.", "Tekrar Dene", loadCatalog);
  }
}

async function loadMore() {
  const currentSeq = requestSeq;
  moreBtn.disabled = true;
  try {
    const data = await requestPage(state.shown, PAGE_SIZE);
    if (currentSeq !== requestSeq) return;
    const cards = data.items.map(createCard);
    gridEl.append(...cards);
    state.shown += data.items.length;
    syncUrl();
    syncCardButtons();
    renderProgress(data.total);
    cards[0]?.querySelector("a")?.focus({ preventScroll: true });
  } catch (error) {
    showToast(error?.message || "Devamı yüklenemedi. Lütfen tekrar dene.");
  } finally {
    moreBtn.disabled = false;
  }
}

moreBtn.addEventListener("click", loadMore);

searchInput?.addEventListener("input", () => {
  const raw = searchInput.value.slice(0, 80);
  if (raw !== searchInput.value) searchInput.value = raw;
  clearSearchBtn?.classList.toggle("is-hidden", !raw.trim());
  window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => {
    applyFilter("q", raw.trim());
  }, SEARCH_DEBOUNCE_MS);
});

clearSearchBtn?.addEventListener("click", () => {
  if (searchInput) searchInput.value = "";
  clearSearchBtn.classList.add("is-hidden");
  applyFilter("q", "");
  searchInput?.focus();
});

sortSelect?.addEventListener("change", () => {
  applyFilter("sort", sortSelect.value);
});

resetFiltersBtn?.addEventListener("click", resetAllFilters);

/** Ana ekrandan gelen ?q=, ?note=, ?season= ve ?gender= değerlerini başlangıç filtresi yapar. */
function applyUrlFilters() {
  const params = new URLSearchParams(window.location.search);
  const allowed = (options, value) => (options.some(([key]) => key === value) ? value : "");
  state.q = (params.get("q") || "").trim().slice(0, 80);
  state.note = allowed(NOTE_OPTIONS, params.get("note"));
  state.season = allowed(SEASON_OPTIONS, params.get("season"));
  state.genderStyle = allowed(GENDER_OPTIONS, params.get("gender"));
  state.priceTier = allowed(TIER_OPTIONS, params.get("tier"));
  state.minRating = allowed(RATING_OPTIONS, params.get("puan"));
  const sort = params.get("sirala");
  if ([...sortSelect.options].some((opt) => opt.value === sort)) state.sort = sort;
  sortSelect.value = state.sort;
  const shown = Number(params.get("adet"));
  if (Number.isInteger(shown)) state.shown = Math.min(300, Math.max(PAGE_SIZE, shown));
  filterPanel.open = window.matchMedia("(min-width: 860px)").matches;
  if (searchInput) searchInput.value = state.q;
  clearSearchBtn?.classList.toggle("is-hidden", !state.q);
}

initShell({
  onFavoriteRemoved: syncCardButtons,
  onReconnect: loadCatalog,
});
window.addEventListener("kokunu:synced", syncCardButtons);
applyUrlFilters();
renderAllFilterGroups();
loadCatalog();
