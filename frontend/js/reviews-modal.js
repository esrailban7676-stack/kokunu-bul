import { fetchPerfumeReviews } from "./api.js";
import { applyImageFallback } from "./image-fallback.js";
import { createPairingsSection } from "./pairings-view.js";
import { openQrRecipeModal } from "./qr-modal.js";
import { createReviewForm } from "./reviews-form.js";
import {
  SKIN_LABELS,
  createReviewCard,
  renderSummaryPanel,
  syncPerfumeCardBadges,
} from "./reviews-render.js";

let backdropEl = null;
let modalBodyEl = null;
let activeState = null;

function ensureModalShell() {
  if (backdropEl) return;
  backdropEl = document.createElement("div");
  backdropEl.id = "reviewsModal";
  backdropEl.className = "review-modal-backdrop";
  backdropEl.setAttribute("role", "dialog");
  backdropEl.setAttribute("aria-modal", "true");
  backdropEl.setAttribute("aria-labelledby", "reviewsModalTitle");

  const panel = document.createElement("div");
  panel.className = "review-modal";
  const head = document.createElement("div");
  head.className = "review-modal-head";
  const perfumeInfo = document.createElement("div");
  perfumeInfo.className = "review-modal-perfume";
  perfumeInfo.id = "reviewsModalPerfume";

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "btn btn-secondary btn-sm";
  closeBtn.setAttribute("aria-label", "Yorum penceresini kapat");
  closeBtn.textContent = "Kapat";
  closeBtn.addEventListener("click", closeReviewsModal);

  head.append(perfumeInfo, closeBtn);
  modalBodyEl = document.createElement("div");
  modalBodyEl.className = "review-modal-body";
  panel.append(head, modalBodyEl);
  backdropEl.appendChild(panel);
  document.body.appendChild(backdropEl);

  backdropEl.addEventListener("click", (e) => { if (e.target === backdropEl) closeReviewsModal(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && backdropEl?.classList.contains("is-open")) closeReviewsModal();
  });
}

export function closeReviewsModal() {
  backdropEl?.classList.remove("is-open");
  document.body.style.overflow = "";
}

function renderModalHeader(perfume) {
  const headerPerfume = document.getElementById("reviewsModalPerfume");
  headerPerfume.replaceChildren();
  const thumb = document.createElement("img");
  Object.assign(thumb, { className: "review-modal-thumb", src: perfume.image_url, alt: `${perfume.brand} ${perfume.name}` });
  applyImageFallback(thumb, perfume);
  const titleWrap = document.createElement("div");
  const brandEl = document.createElement("div");
  brandEl.className = "review-modal-brand";
  brandEl.textContent = perfume.brand;
  const titleEl = document.createElement("h2");
  titleEl.id = "reviewsModalTitle";
  titleEl.className = "review-modal-title";
  titleEl.textContent = perfume.name;
  titleWrap.append(brandEl, titleEl);
  headerPerfume.append(thumb, titleWrap);
}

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

function buildPerfumeProfileBox(perfume) {
  const box = document.createElement("section");
  box.className = "review-profile-panel";
  box.setAttribute("aria-label", "Parfüm notaları ve özellikleri");

  if (perfume.description) {
    const desc = document.createElement("p");
    desc.className = "perfume-desc";
    desc.textContent = perfume.description;
    box.appendChild(desc);
  }

  const notes = document.createElement("div");
  notes.className = "review-profile-notes";
  [
    ["Üst Notalar", perfume.top_notes],
    ["Orta Notalar", perfume.heart_notes],
    ["Alt Notalar", perfume.base_notes],
  ].forEach(([label, text]) => {
    if (!text) return;
    const item = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;
    const val = document.createElement("span");
    val.textContent = text;
    item.append(strong, val);
    notes.appendChild(item);
  });
  box.appendChild(notes);

  const metaRow = document.createElement("div");
  metaRow.className = "review-profile-meta";
  const specs = document.createElement("span");
  specs.textContent = `Kalıcılık: ${perfume.longevity_score}/5 • Yayılım: ${perfume.sillage_score}/5 • ${(perfume.seasons || []).join(", ")}`;
  const tryLink = document.createElement("a");
  tryLink.className = "btn btn-secondary btn-sm";
  tryLink.href = `/stores.html?perfume=${encodeURIComponent(`${perfume.brand} ${perfume.name}`)}`;
  tryLink.textContent = "Yakınımda Dene";
  const qrBtn = document.createElement("button");
  qrBtn.type = "button";
  qrBtn.className = "btn btn-secondary btn-sm";
  qrBtn.textContent = "📱 Parfümcüye Göster (QR)";
  qrBtn.addEventListener("click", () => openQrRecipeModal(perfume));
  metaRow.append(specs, qrBtn, tryLink);
  box.appendChild(metaRow);
  return box;
}

export function openReviewsModal(perfume, { onSummaryUpdated, onNotify } = {}) {
  ensureModalShell();
  activeState = { perfume, page: 1, limit: 6, sort: "newest", skinType: "" };
  renderModalHeader(perfume);

  const profileBox = buildPerfumeProfileBox(perfume);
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
      const data = await fetchPerfumeReviews(perfume.id, activeState);
      renderSummaryPanel(summaryPanel, data.summary);
      syncPerfumeCardBadges(perfume.id, data.summary);
      onSummaryUpdated?.(perfume.id, data.summary);
      if (!data.items.length) {
        const empty = document.createElement("div");
        empty.className = "state-box";
        const msg = document.createElement("p");
        msg.textContent = activeState.skinType
          ? `${SKIN_LABELS[activeState.skinType]} için henüz yorum eklenmemiş. İlk yorumu sen paylaş!`
          : "Bu parfüm için henüz yorum yok. İlk deneyimini aşağıdan paylaş!";
        empty.appendChild(msg);
        listEl.replaceChildren(empty);
      } else {
        listEl.replaceChildren(...data.items.map(createReviewCard));
      }
      renderPagination(paginationEl, data.pagination, (p) => { activeState.page = p; loadReviews(); });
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
    (skinKey) => { activeState.skinType = skinKey; activeState.page = 1; loadReviews(); },
    (sortVal) => { activeState.sort = sortVal; activeState.page = 1; loadReviews(); }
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
      const matches = !activeState.skinType || activeState.skinType === result.review.skin_type;
      if (matches && activeState.page === 1 && activeState.sort === "newest") {
        listEl.querySelector(".state-box")?.remove();
        listEl.prepend(createReviewCard(result.review));
      } else {
        loadReviews();
      }
    },
  });

  const pairingsSection = createPairingsSection(perfume.id, {
    onSelectPerfume: (selected) => openReviewsModal(selected, { onSummaryUpdated, onNotify }),
  });

  modalBodyEl.replaceChildren(
    profileBox,
    pairingsSection,
    summaryPanel,
    controls,
    listEl,
    paginationEl,
    formEl
  );
  backdropEl.classList.add("is-open");
  document.body.style.overflow = "hidden";
  loadReviews();
}
