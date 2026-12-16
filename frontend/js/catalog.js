import { fetchPerfumes } from "./api.js";
import {
  createCatalogCard,
  renderCatalogSkeletons,
  renderCatalogState,
  renderFilterChips,
} from "./catalog-render.js";
import { createCompareController } from "./compare.js";
import { isFavorite, toggleFavorite } from "./favorites.js";
import { openReviewsModal } from "./reviews-modal.js";
import { initShell, showToast } from "./ui-shell.js";

const SEARCH_DEBOUNCE_MS = 350;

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
  ["lüks", "Lüks / Niş"],
];

const RATING_OPTIONS = [
  ["", "Tümü"],
  ["4.5", "4.5★ ve üzeri"],
  ["4.0", "4.0★ ve üzeri"],
];

const state = {
  q: "",
  note: "",
  season: "",
  genderStyle: "",
  priceTier: "",
  minRating: "",
  sort: "default",
};

const gridEl = document.getElementById("catalogGrid");
const countEl = document.getElementById("catalogCountText");
const searchInput = document.getElementById("catalogSearchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const sortSelect = document.getElementById("catalogSortSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");

let debounceTimer = null;
let requestSeq = 0;

function syncCardButtons() {
  document.querySelectorAll("[data-fav-button-id]").forEach((btn) => {
    const active = isFavorite(Number(btn.dataset.favButtonId));
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
    btn.textContent = active ? "♥" : "♡";
  });

  document.querySelectorAll("[data-compare-button-id]").forEach((btn) => {
    const active = compareCtrl.isSelected(Number(btn.dataset.compareButtonId));
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
    btn.textContent = active ? "✓ Kıyas" : "⇄ Kıyas";
  });
}

function openPerfumeDetail(perfume) {
  openReviewsModal(perfume, {
    onNotify: showToast,
    onSummaryUpdated: (id, summary) => {
      if (perfume.id === id && summary) {
        perfume.average_rating = summary.average_rating;
        perfume.review_count = summary.review_count;
      }
    },
  });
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

function renderAllFilterGroups() {
  renderFilterChips(document.getElementById("noteFilterRow"), NOTE_OPTIONS, state.note, (val) => {
    state.note = val;
    renderAllFilterGroups();
    loadCatalog();
  });
  renderFilterChips(document.getElementById("seasonFilterRow"), SEASON_OPTIONS, state.season, (val) => {
    state.season = val;
    renderAllFilterGroups();
    loadCatalog();
  });
  renderFilterChips(document.getElementById("genderFilterRow"), GENDER_OPTIONS, state.genderStyle, (val) => {
    state.genderStyle = val;
    renderAllFilterGroups();
    loadCatalog();
  });
  renderFilterChips(document.getElementById("tierFilterRow"), TIER_OPTIONS, state.priceTier, (val) => {
    state.priceTier = val;
    renderAllFilterGroups();
    loadCatalog();
  });
  renderFilterChips(document.getElementById("ratingFilterRow"), RATING_OPTIONS, state.minRating, (val) => {
    state.minRating = val;
    renderAllFilterGroups();
    loadCatalog();
  });
  resetFiltersBtn?.classList.toggle("is-hidden", !hasActiveFilters());
}

function resetAllFilters() {
  state.q = "";
  state.note = "";
  state.season = "";
  state.genderStyle = "";
  state.priceTier = "";
  state.minRating = "";
  state.sort = "default";
  if (searchInput) searchInput.value = "";
  if (sortSelect) sortSelect.value = "default";
  clearSearchBtn?.classList.add("is-hidden");
  renderAllFilterGroups();
  loadCatalog();
}

async function loadCatalog() {
  const currentSeq = ++requestSeq;
  renderCatalogSkeletons(gridEl, 6);
  if (countEl) countEl.textContent = "Parfümler aranıyor...";

  try {
    const data = await fetchPerfumes({
      q: state.q,
      note: state.note,
      season: state.season,
      genderStyle: state.genderStyle,
      priceTier: state.priceTier,
      minRating: state.minRating ? Number(state.minRating) : undefined,
      sort: state.sort,
    });
    if (currentSeq !== requestSeq) return;

    const items = data.items || [];
    if (countEl) {
      countEl.textContent = `${items.length} parfüm listeleniyor`;
    }

    if (!items.length) {
      renderCatalogState(
        gridEl,
        "Seçtiğin arama veya filtrelere uyan parfüm bulunamadı. Filtreleri gevşeterek tekrar deneyebilirsin.",
        "Filtreleri Temizle",
        resetAllFilters
      );
      return;
    }

    const cards = items.map((perfume) =>
      createCatalogCard(perfume, {
        isCompared: compareCtrl.isSelected,
        onOpenDetail: openPerfumeDetail,
        onToggleFavorite: (item) => {
          const added = toggleFavorite(item);
          syncCardButtons();
          showToast(added ? `${item.name} favorilere eklendi.` : `${item.name} favorilerden çıkarıldı.`);
        },
        onToggleCompare: (item) => compareCtrl.toggle(item),
      })
    );
    gridEl.replaceChildren(...cards);
  } catch (error) {
    if (currentSeq !== requestSeq) return;
    if (countEl) countEl.textContent = "Katalog yüklenemedi";
    renderCatalogState(
      gridEl,
      error?.message || "Parfüm kataloğu şu anda yüklenemedi. Lütfen tekrar dene.",
      "Tekrar Dene",
      loadCatalog
    );
  }
}

searchInput?.addEventListener("input", () => {
  const raw = searchInput.value.slice(0, 80);
  if (raw !== searchInput.value) searchInput.value = raw;
  clearSearchBtn?.classList.toggle("is-hidden", !raw.trim());
  window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => {
    state.q = raw.trim();
    resetFiltersBtn?.classList.toggle("is-hidden", !hasActiveFilters());
    loadCatalog();
  }, SEARCH_DEBOUNCE_MS);
});

clearSearchBtn?.addEventListener("click", () => {
  if (searchInput) searchInput.value = "";
  clearSearchBtn.classList.add("is-hidden");
  state.q = "";
  resetFiltersBtn?.classList.toggle("is-hidden", !hasActiveFilters());
  loadCatalog();
});

sortSelect?.addEventListener("change", () => {
  state.sort = sortSelect.value;
  resetFiltersBtn?.classList.toggle("is-hidden", !hasActiveFilters());
  loadCatalog();
});

resetFiltersBtn?.addEventListener("click", resetAllFilters);

initShell({
  onFavoriteRemoved: syncCardButtons,
  onReconnect: loadCatalog,
});
renderAllFilterGroups();
loadCatalog();
