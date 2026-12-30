import { fetchPerfumes, requestTasteProfile } from "./api.js?v=36";
import { pickDistinctImages } from "./home-data.js?v=36";
import { applyImageFallback } from "./image-fallback.js?v=36";
import { createKnownAs } from "./perfume-info.js?v=36";
import { searchPerfumes } from "./perfume-search.js?v=36";
import {
  clearScentHistory,
  getHistoryCounts,
  getHistoryPayload,
  getScentHistory,
  setPerfumeReaction,
} from "./scent-history.js?v=36";

const REACTION_CYCLE = ["", "loved", "liked", "disliked"];
const REACTION_LABELS = {
  "": "Kullanmadım",
  loved: "Bayıldım",
  liked: "Beğendim",
  disliked: "Bana uymadı",
};
const STARTER_COUNT = 6;
const SEARCH_COUNT = 12;
const SEARCH_DEBOUNCE_MS = 300;
const PROFILE_DEBOUNCE_MS = 450;

export function initTasteOnboarding({ onNotify } = {}) {
  const pickerGrid = document.getElementById("tastePickerGrid");
  const searchInput = document.getElementById("tasteSearchInput");
  const statusText = document.getElementById("tasteStatusText");
  const resetBtn = document.getElementById("tasteResetBtn");
  const discoveriesWrap = document.getElementById("tasteDiscoveriesWrap");
  const discoveriesGrid = document.getElementById("tasteDiscoveriesGrid");
  const discoveriesSummary = document.getElementById("tasteDiscoveriesSummary");
  if (!pickerGrid) return;

  let catalog = [];
  let starters = [];
  let searchTimer = null;
  let profileTimer = null;
  let profileSeq = 0;

  function updateStatus() {
    const { total } = getHistoryCounts();
    if (statusText) {
      statusText.textContent = total
        ? `${total} parfüm işaretledin. Önerilerin buna göre şekilleniyor.`
        : "Henüz parfüm işaretlemedin.";
    }
    resetBtn?.classList.toggle("is-hidden", !total);
  }

  function createDiscoveryCard(item) {
    const card = document.createElement("article");
    card.className = "taste-discovery-card";

    const img = document.createElement("img");
    img.src = item.image_url;
    img.alt = "";
    img.loading = "lazy";
    img.width = 92;
    img.height = 124;

    const body = document.createElement("div");
    const badge = document.createElement("span");
    badge.className = "taste-match-badge";
    badge.textContent = `%${item.match_score} uyum`;
    const title = document.createElement("h4");
    title.className = "taste-item-name";
    title.textContent = `${item.brand} ${item.name}`;
    const why = document.createElement("p");
    why.className = "taste-item-notes";
    why.textContent = item.why_it_fits || item.description;
    const link = document.createElement("a");
    link.className = "btn btn-secondary btn-sm";
    link.href = item.page_url;
    link.textContent = "Parfümü Gör";
    link.setAttribute("aria-label", `${item.name} sayfasını aç`);

    const knownAs = createKnownAs(item);
    body.append(badge, title, ...(knownAs ? [knownAs] : []), why, link);
    card.append(img, body);
    return card;
  }

  function renderDiscoveries(data) {
    if (!discoveriesWrap || !discoveriesGrid) return;
    const recs = data?.recommendations || [];
    discoveriesWrap.classList.toggle("is-hidden", !recs.length);
    if (discoveriesSummary) discoveriesSummary.textContent = recs.length ? data.summary || "" : "";
    discoveriesGrid.replaceChildren(...recs.map(createDiscoveryCard));
  }

  function refreshProfile() {
    updateStatus();
    window.clearTimeout(profileTimer);
    const seq = ++profileSeq;
    if (!getHistoryCounts().total) {
      renderDiscoveries(null);
      return;
    }
    // Art arda dokunuşlarda sunucuya tek istek gitsin
    profileTimer = window.setTimeout(async () => {
      try {
        const data = await requestTasteProfile(getHistoryPayload());
        if (seq === profileSeq) renderDiscoveries(data);
      } catch (_err) {
        // Keep UI responsive even if offline
      }
    }, PROFILE_DEBOUNCE_MS);
  }

  function createBottle(perfume) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hm-bottle";

    const img = document.createElement("img");
    img.src = perfume.image_url;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 640;
    img.height = 480;
    const name = document.createElement("strong");
    name.textContent = `${perfume.brand} ${perfume.name}`;
    const tag = document.createElement("span");
    tag.className = "hm-bottle-tag";
    btn.append(img, name, tag);
    applyImageFallback(img, perfume);

    const readReaction = () => getScentHistory()[String(perfume.id)] || "";
    const sync = () => {
      const reaction = readReaction();
      btn.dataset.reaction = reaction;
      tag.textContent = REACTION_LABELS[reaction];
    };

    btn.addEventListener("click", () => {
      const current = readReaction();
      const next = REACTION_CYCLE[(REACTION_CYCLE.indexOf(current) + 1) % REACTION_CYCLE.length];
      setPerfumeReaction(perfume.id, next);
      if (readReaction() !== next) {
        onNotify?.("Bu işaret kaydedilemedi. Bir grupta en fazla 20 parfüm tutabilirsin.");
      }
      sync();
      refreshProfile();
    });
    sync();
    return btn;
  }

  function renderPicker(items) {
    if (!items.length) {
      const empty = document.createElement("p");
      empty.textContent = "Aramana uyan parfüm bulunamadı.";
      pickerGrid.replaceChildren(empty);
      return;
    }
    pickerGrid.replaceChildren(...items.map(createBottle));
  }

  searchInput?.addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      if (searchInput.value.trim()) renderPicker(searchPerfumes(catalog, searchInput.value, SEARCH_COUNT));
      else renderPicker(starters);
    }, SEARCH_DEBOUNCE_MS);
  });

  resetBtn?.addEventListener("click", () => {
    clearScentHistory();
    if (searchInput) searchInput.value = "";
    renderPicker(starters);
    refreshProfile();
    pickerGrid.querySelector("button")?.focus({ preventScroll: true });
  });

  /** İşaretlenenleri öne alır, kalan yerleri farklı görselli popüler parfümlerle doldurur. */
  function renderStarters() {
    const history = getScentHistory();
    const marked = catalog.filter((p) => history[String(p.id)]);
    const fresh = pickDistinctImages(catalog.filter((p) => !history[String(p.id)]), STARTER_COUNT);
    starters = [...marked, ...fresh].slice(0, Math.max(STARTER_COUNT, marked.length));
    renderPicker(starters);
    refreshProfile();
  }

  window.addEventListener("kokunu:synced", () => {
    if (catalog.length) renderStarters();
  });

  updateStatus();
  fetchPerfumes({ limit: 300, sort: "popular" })
    .then((res) => {
      catalog = res.items || [];
      renderStarters();
    })
    .catch(() => {
      const failed = document.createElement("p");
      failed.textContent = "Parfümler şu anda yüklenemedi. Sayfayı yenileyip tekrar dene.";
      pickerGrid.replaceChildren(failed);
    });
}
