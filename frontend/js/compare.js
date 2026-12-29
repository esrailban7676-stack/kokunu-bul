import { createKnownAs } from "./perfume-info.js?v=32";
import { isFavorite, toggleFavorite } from "./favorites.js?v=32";
import { applyImageFallback } from "./image-fallback.js?v=32";
import { formatRatingText } from "./reviews-render.js?v=32";
import { TIER_LABELS } from "./catalog-render.js?v=32";

const MAX_COMPARE = 3;

function createMeter(label, score) {
  const row = document.createElement("div");
  row.className = "meter-row";
  const lbl = document.createElement("span");
  lbl.textContent = label;
  const track = document.createElement("div");
  track.className = "meter-track";
  const fill = document.createElement("div");
  fill.className = "meter-fill";
  fill.style.width = `${Math.min(100, Math.max(0, (Number(score) / 5) * 100))}%`;
  track.appendChild(fill);
  const val = document.createElement("span");
  val.className = "meter-value";
  val.textContent = `${score}/5`;
  row.append(lbl, track, val);
  return row;
}

function createBlock(label, textOrList) {
  const block = document.createElement("div");
  block.className = "compare-row-block";
  const title = document.createElement("span");
  title.className = "compare-row-label";
  title.textContent = label;
  block.appendChild(title);

  if (Array.isArray(textOrList)) {
    const row = document.createElement("div");
    row.className = "tag-row";
    row.style.marginTop = "0";
    textOrList.forEach((item) => {
      const pill = document.createElement("span");
      pill.className = "tag-pill";
      pill.textContent = item;
      row.appendChild(pill);
    });
    block.appendChild(row);
  } else {
    const p = document.createElement("div");
    p.textContent = textOrList;
    block.appendChild(p);
  }
  return block;
}

export function createCompareController({ onNotify, onOpenDetail, onSyncUI }) {
  const selected = [];
  const barEl = document.getElementById("compareBar");
  const barItemsEl = document.getElementById("compareBarItems");
  const openBtn = document.getElementById("openCompareBtn");
  const clearBtn = document.getElementById("clearCompareBtn");
  const modalEl = document.getElementById("compareModal");
  const modalBodyEl = document.getElementById("compareModalBody");
  const closeModalBtn = document.getElementById("closeCompareModalBtn");

  function isSelected(id) {
    return selected.some((item) => item.id === id);
  }

  function closeModal() {
    modalEl?.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  function renderBar() {
    if (!barEl || !barItemsEl || !openBtn) return;
    barItemsEl.replaceChildren();

    if (!selected.length) {
      barEl.classList.add("is-hidden");
      document.body.classList.remove("has-compare-bar");
      return;
    }

    barEl.classList.remove("is-hidden");
    document.body.classList.add("has-compare-bar");

    selected.forEach((perfume) => {
      const chip = document.createElement("span");
      chip.className = "compare-chip";
      const thumb = document.createElement("img");
      thumb.className = "compare-chip-thumb";
      thumb.src = perfume.image_url;
      thumb.alt = perfume.name;
      const name = document.createElement("span");
      name.textContent = perfume.name;
      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "compare-chip-remove";
      rmBtn.setAttribute("aria-label", `${perfume.name} karşılaştırmadan çıkar`);
      rmBtn.textContent = "×";
      rmBtn.addEventListener("click", () => toggle(perfume));
      chip.append(thumb, name, rmBtn);
      barItemsEl.appendChild(chip);
    });

    openBtn.textContent = `Karşılaştır (${selected.length}/${MAX_COMPARE})`;
    openBtn.disabled = selected.length < 2;
  }

  function renderModal() {
    if (!modalBodyEl) return;
    modalBodyEl.replaceChildren();
    if (selected.length < 2) {
      closeModal();
      return;
    }

    const grid = document.createElement("div");
    grid.className = "compare-grid";

    selected.forEach((perfume) => {
      const col = document.createElement("article");
      col.className = "compare-col";

      const img = document.createElement("img");
      img.className = "perfume-img";
      img.src = perfume.image_url;
      img.alt = `${perfume.brand} ${perfume.name}`;
      img.width = 480;
      img.height = 360;
      applyImageFallback(img, perfume);

      const head = document.createElement("div");
      head.className = "compare-col-head";
      const titleWrap = document.createElement("div");
      const brand = document.createElement("div");
      brand.className = "review-modal-brand";
      brand.textContent = `${perfume.brand}, ${perfume.gender_style}`;
      const name = document.createElement("h3");
      name.textContent = perfume.name;
      titleWrap.append(brand, name);
      const knownAs = createKnownAs(perfume);
      if (knownAs) titleWrap.appendChild(knownAs);

      const tier = document.createElement("span");
      tier.className = "tier-badge";
      tier.textContent = TIER_LABELS[perfume.price_tier] || perfume.price_tier;
      head.append(titleWrap, tier);

      const rating = document.createElement("span");
      rating.className = "perfume-rating-chip";
      rating.style.marginTop = "0";
      rating.textContent = formatRatingText(perfume.average_rating, perfume.review_count);

      const perfBlock = document.createElement("div");
      perfBlock.className = "compare-row-block";
      const perfLabel = document.createElement("span");
      perfLabel.className = "compare-row-label";
      perfLabel.textContent = "Kalıcılık ve yayılım (tahminî)";
      const meters = document.createElement("div");
      meters.className = "summary-bars";
      meters.append(
        createMeter("Kalıcılık", perfume.longevity_score),
        createMeter("Yayılım", perfume.sillage_score)
      );
      perfBlock.append(perfLabel, meters);

      const actions = document.createElement("div");
      actions.className = "compare-col-actions";

      const detailBtn = document.createElement("button");
      detailBtn.type = "button";
      detailBtn.className = "btn btn-primary btn-sm";
      detailBtn.textContent = "Yorumlar";
      detailBtn.addEventListener("click", () => {
        closeModal();
        onOpenDetail?.(perfume);
      });

      const favBtn = document.createElement("button");
      favBtn.type = "button";
      favBtn.className = "btn btn-secondary btn-sm";
      const syncFav = (active) => {
        favBtn.textContent = active ? "Favorilerde" : "Favorilere Ekle";
      };
      syncFav(isFavorite(perfume.id));
      favBtn.addEventListener("click", () => {
        const nowFav = toggleFavorite(perfume);
        syncFav(nowFav);
        onSyncUI?.();
        onNotify?.(nowFav ? `${perfume.name} favorilere eklendi.` : `${perfume.name} favorilerden çıkarıldı.`);
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn btn-secondary btn-sm";
      removeBtn.textContent = "Çıkar";
      removeBtn.addEventListener("click", () => {
        toggle(perfume);
        renderModal();
      });

      actions.append(detailBtn, favBtn, removeBtn);

      col.append(
        img,
        head,
        rating,
        createBlock("Üst notalar", perfume.top_notes),
        createBlock("Kalp notaları", perfume.heart_notes),
        createBlock("Dip notalar", perfume.base_notes),
        perfBlock,
        createBlock("Mevsim", perfume.seasons || []),
        createBlock("Cilt tipi", perfume.skin_types || []),
        actions
      );
      grid.appendChild(col);
    });

    modalBodyEl.appendChild(grid);
  }

  function openModal() {
    if (selected.length < 2) {
      onNotify?.("Karşılaştırmak için en az 2 parfüm seçmelisin.");
      return;
    }
    renderModal();
    modalEl?.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function toggle(perfume) {
    const idx = selected.findIndex((item) => item.id === perfume.id);
    if (idx >= 0) {
      selected.splice(idx, 1);
      onNotify?.(`${perfume.name} karşılaştırmadan çıkarıldı.`);
    } else {
      if (selected.length >= MAX_COMPARE) {
        onNotify?.(`En fazla ${MAX_COMPARE} parfümü yan yana karşılaştırabilirsin.`);
        return false;
      }
      selected.push(perfume);
      onNotify?.(`${perfume.name} karşılaştırmaya eklendi (${selected.length}/${MAX_COMPARE}).`);
    }
    renderBar();
    onSyncUI?.();
    return true;
  }

  function clear() {
    selected.length = 0;
    renderBar();
    closeModal();
    onSyncUI?.();
  }

  openBtn?.addEventListener("click", openModal);
  clearBtn?.addEventListener("click", clear);
  closeModalBtn?.addEventListener("click", closeModal);
  modalEl?.addEventListener("click", (e) => {
    if (e.target === modalEl) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl?.classList.contains("is-open")) closeModal();
  });

  return { isSelected, toggle, clear, openModal };
}
