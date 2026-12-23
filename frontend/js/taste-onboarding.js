import { fetchPerfumes, requestTasteProfile } from "./api.js";
import {
  clearScentHistory,
  getHistoryCounts,
  getHistoryPayload,
  getScentHistory,
  setPerfumeReaction,
} from "./scent-history.js";

const REACTIONS = [
  { key: "loved", label: "♥ Bayıldım" },
  { key: "liked", label: "👍 Beğendim" },
  { key: "disliked", label: "✕ Uymadı" },
];

export function initTasteOnboarding() {
  const section = document.getElementById("tasteOnboardingSection");
  const pickerGrid = document.getElementById("tastePickerGrid");
  const searchInput = document.getElementById("tasteSearchInput");
  const statsPill = document.getElementById("tasteStatsPill");
  const resetBtn = document.getElementById("tasteResetBtn");
  const toggleBtn = document.getElementById("tasteToggleBtn");
  const bodyWrap = document.getElementById("tasteBodyWrap");
  const discoveriesWrap = document.getElementById("tasteDiscoveriesWrap");
  const discoveriesGrid = document.getElementById("tasteDiscoveriesGrid");
  const discoveriesSummary = document.getElementById("tasteDiscoveriesSummary");

  if (!section || !pickerGrid) return;

  let catalog = [];
  let debounceTimer = null;

  function updateStats() {
    if (!statsPill) return;
    const { total, loved, liked, disliked } = getHistoryCounts();
    statsPill.textContent = total
      ? `${total} parfüm seçildi (♥ ${loved} · 👍 ${liked} · ✕ ${disliked})`
      : "Henüz parfüm seçilmedi";
  }

  function renderDiscoveries(data) {
    if (!discoveriesWrap || !discoveriesGrid || !discoveriesSummary) return;
    const recs = data?.recommendations || [];
    if (!recs.length) {
      discoveriesWrap.classList.add("is-hidden");
      discoveriesGrid.replaceChildren();
      return;
    }

    discoveriesWrap.classList.remove("is-hidden");
    discoveriesSummary.textContent = data.summary || "";
    discoveriesGrid.replaceChildren();

    recs.forEach((item) => {
      const card = document.createElement("article");
      card.className = "taste-discovery-card";

      const badge = document.createElement("span");
      badge.className = "taste-match-badge";
      badge.textContent = `%${item.match_score} Uyum`;

      const title = document.createElement("h4");
      title.className = "taste-item-name";
      title.textContent = `${item.brand} — ${item.name}`;

      const why = document.createElement("p");
      why.className = "taste-item-notes";
      why.textContent = item.why_it_fits || item.description;

      const link = document.createElement("a");
      link.className = "btn btn-secondary btn-sm";
      link.href = `/recipe.html?id=${encodeURIComponent(item.id)}`;
      link.textContent = "Reçeteyi Gör";

      card.append(badge, title, why, link);
      discoveriesGrid.appendChild(card);
    });
  }

  async function refreshTasteProfile() {
    updateStats();
    const { total } = getHistoryCounts();
    if (!total) {
      renderDiscoveries({ recommendations: [] });
      return;
    }
    try {
      const data = await requestTasteProfile(getHistoryPayload());
      renderDiscoveries(data);
    } catch (_err) {
      // Keep UI responsive even if offline
    }
  }

  function renderPicker(items) {
    const history = getScentHistory();
    pickerGrid.replaceChildren();

    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "taste-item-notes";
      empty.textContent = "Aramana uyan parfüm bulunamadı.";
      pickerGrid.appendChild(empty);
      return;
    }

    items.slice(0, 8).forEach((perfume) => {
      const currentReaction = history[String(perfume.id)] || "";
      const card = document.createElement("article");
      card.className = currentReaction ? "taste-item-card has-reaction" : "taste-item-card";

      const brand = document.createElement("span");
      brand.className = "taste-item-brand";
      brand.textContent = perfume.brand;

      const name = document.createElement("div");
      name.className = "taste-item-name";
      name.textContent = perfume.name;

      const notes = document.createElement("div");
      notes.className = "taste-item-notes";
      notes.textContent = (perfume.floral_tags || []).slice(0, 3).join(" · ");

      const group = document.createElement("div");
      group.className = "reaction-group";
      REACTIONS.forEach((r) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = currentReaction === r.key ? "reaction-btn is-active" : "reaction-btn";
        btn.dataset.reaction = r.key;
        btn.setAttribute("aria-pressed", String(currentReaction === r.key));
        btn.textContent = r.label;
        btn.addEventListener("click", () => {
          setPerfumeReaction(perfume.id, r.key);
          renderPicker(items);
          refreshTasteProfile();
        });
        group.appendChild(btn);
      });

      card.append(brand, name, notes, group);
      pickerGrid.appendChild(card);
    });
  }

  searchInput?.addEventListener("input", () => {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        renderPicker(catalog);
        return;
      }
      const filtered = catalog.filter((p) => {
        const hay = `${p.brand} ${p.name} ${(p.floral_tags || []).join(" ")} ${p.heart_notes}`.toLowerCase();
        return hay.includes(q);
      });
      renderPicker(filtered);
    }, 300);
  });

  resetBtn?.addEventListener("click", () => {
    clearScentHistory();
    renderPicker(catalog);
    refreshTasteProfile();
  });

  toggleBtn?.addEventListener("click", () => {
    if (!bodyWrap) return;
    const hidden = bodyWrap.classList.toggle("is-hidden");
    toggleBtn.textContent = hidden ? "Koku Geçmişini Aç" : "Geç / Gizle";
    toggleBtn.setAttribute("aria-expanded", String(!hidden));
  });

  fetchPerfumes({ limit: 50, sort: "popular" })
    .then((res) => {
      catalog = res.items || [];
      renderPicker(catalog);
      refreshTasteProfile();
    })
    .catch(() => {
      pickerGrid.replaceChildren();
    });
}
