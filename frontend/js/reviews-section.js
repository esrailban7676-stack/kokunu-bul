import { fetchPerfumeReviews } from "./api.js?v=35";
import { createReviewForm } from "./reviews-form.js?v=35";
import { SKIN_LABELS, createReviewCard, renderSummaryPanel, syncPerfumeCardBadges } from "./reviews-render.js?v=35";

function buildFilterControls(onFilterChange, onSortChange) {
  const controls = document.createElement("div");
  controls.className = "review-controls";
  const filterRow = document.createElement("div");
  filterRow.className = "skin-filter-row";
  filterRow.setAttribute("role", "group");
  filterRow.setAttribute("aria-label", "Cilt tipine göre filtrele");

  const keys = Object.keys(SKIN_LABELS);
  const buttons = keys.map((skinKey) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = skinKey === "" ? "filter-pill is-active" : "filter-pill";
    btn.setAttribute("aria-pressed", String(skinKey === ""));
    btn.textContent = SKIN_LABELS[skinKey];
    btn.addEventListener("click", () => {
      buttons.forEach((b, idx) => {
        const active = keys[idx] === skinKey;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      onFilterChange(skinKey);
    });
    filterRow.appendChild(btn);
    return btn;
  });

  const sortSelect = document.createElement("select");
  sortSelect.className = "review-sort-select";
  sortSelect.setAttribute("aria-label", "Yorumları sırala");
  [["newest", "En Yeni"], ["highest", "En Yüksek Puan"]].forEach(([v, t]) => {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = t;
    sortSelect.appendChild(opt);
  });
  sortSelect.addEventListener("change", () => onSortChange(sortSelect.value));
  controls.append(filterRow, sortSelect);
  return controls;
}

function renderPagination(container, pagination, onChangePage) {
  container.replaceChildren();
  if (pagination.total_pages <= 1) return;
  const prev = document.createElement("button");
  Object.assign(prev, { type: "button", className: "btn btn-secondary btn-sm", textContent: "← Önceki", disabled: !pagination.has_prev });
  prev.addEventListener("click", () => onChangePage(pagination.page - 1));
  const info = document.createElement("span");
  info.textContent = `Sayfa ${pagination.page} / ${pagination.total_pages}`;
  const next = document.createElement("button");
  Object.assign(next, { type: "button", className: "btn btn-secondary btn-sm", textContent: "Sonraki →", disabled: !pagination.has_next });
  next.addEventListener("click", () => onChangePage(pagination.page + 1));
  container.append(prev, info, next);
}

/** Puan özeti, filtreler, yorum listesi ve form. Hem pencerede hem parfüm sayfasında kullanılır. */
export function createReviewsSection(perfume, { onSummaryUpdated, onNotify } = {}) {
  const state = { page: 1, limit: 6, sort: "newest", skinType: "" };
  const summaryPanel = document.createElement("section");
  summaryPanel.className = "review-summary-panel";
  summaryPanel.setAttribute("aria-label", "Puan özeti");
  const listEl = document.createElement("div");
  listEl.className = "review-list";
  listEl.setAttribute("aria-live", "polite");
  const paginationEl = document.createElement("div");
  paginationEl.className = "review-pagination";

  const loadReviews = async () => {
    listEl.replaceChildren();
    paginationEl.replaceChildren();
    const skel = document.createElement("div");
    skel.className = "skeleton-card";
    skel.style.minHeight = "110px";
    listEl.appendChild(skel);

    try {
      const data = await fetchPerfumeReviews(perfume.id, state);
      renderSummaryPanel(summaryPanel, data.summary);
      syncPerfumeCardBadges(perfume.id, data.summary);
      onSummaryUpdated?.(perfume.id, data.summary);
      if (!data.items.length) {
        const empty = document.createElement("div");
        empty.className = "state-box";
        const msg = document.createElement("p");
        msg.textContent = state.skinType
          ? `${SKIN_LABELS[state.skinType]} için henüz yorum eklenmemiş. İlk yorumu sen paylaş!`
          : "Bu parfüm için henüz yorum yok. İlk deneyimini aşağıdan paylaş!";
        empty.appendChild(msg);
        listEl.replaceChildren(empty);
      } else {
        listEl.replaceChildren(...data.items.map(createReviewCard));
      }
      renderPagination(paginationEl, data.pagination, (p) => { state.page = p; loadReviews(); });
    } catch (error) {
      const box = document.createElement("div");
      box.className = "state-box";
      const msg = document.createElement("p");
      msg.textContent = error.message || "Yorumlar yüklenemedi.";
      const retry = document.createElement("button");
      Object.assign(retry, { type: "button", className: "btn btn-secondary btn-sm", textContent: "Tekrar Dene" });
      retry.addEventListener("click", loadReviews);
      box.append(msg, retry);
      listEl.replaceChildren(box);
    }
  };

  const controls = buildFilterControls(
    (skinKey) => { state.skinType = skinKey; state.page = 1; loadReviews(); },
    (sortVal) => { state.sort = sortVal; state.page = 1; loadReviews(); }
  );

  const formEl = createReviewForm(perfume.id, {
    onNotify,
    onCreated: (result) => {
      if (result.summary) {
        renderSummaryPanel(summaryPanel, result.summary);
        syncPerfumeCardBadges(perfume.id, result.summary);
        onSummaryUpdated?.(perfume.id, result.summary);
      }
      if (!result.review) return;
      const matches = !state.skinType || state.skinType === result.review.skin_type;
      if (matches && state.page === 1 && state.sort === "newest") {
        listEl.querySelector(".state-box")?.remove();
        listEl.prepend(createReviewCard(result.review));
      } else {
        loadReviews();
      }
    },
  });

  loadReviews();
  return [summaryPanel, controls, listEl, paginationEl, formEl];
}
