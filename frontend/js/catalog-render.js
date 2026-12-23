import { isFavorite } from "./favorites.js";
import { applyImageFallback } from "./image-fallback.js";
import { openQrRecipeModal } from "./qr-modal.js";
import { formatRatingText } from "./reviews-render.js";

export const TIER_LABELS = {
  ekonomik: "Ekonomik",
  orta: "Orta",
  lüks: "Lüks / Niş",
};

export function renderFilterChips(container, options, activeValue, onSelect) {
  if (!container) return;
  container.replaceChildren();
  options.forEach(([value, label]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const active = activeValue === value;
    btn.className = active ? "filter-pill is-active" : "filter-pill";
    btn.setAttribute("aria-pressed", String(active));
    btn.dataset.filterValue = value;
    btn.textContent = label;
    btn.addEventListener("click", () => onSelect(value));
    container.appendChild(btn);
  });
}

export function renderCatalogSkeletons(container, count = 6) {
  if (!container) return;
  container.replaceChildren();
  for (let i = 0; i < count; i += 1) {
    const skel = document.createElement("div");
    skel.className = "skeleton-card";
    skel.setAttribute("aria-hidden", "true");
    container.appendChild(skel);
  }
}

export function renderCatalogState(container, message, actionLabel, onAction) {
  if (!container) return;
  container.replaceChildren();

  const box = document.createElement("div");
  box.className = "state-box";
  box.style.gridColumn = "1 / -1";

  const text = document.createElement("p");
  text.textContent = message;
  box.appendChild(text);

  if (actionLabel && typeof onAction === "function") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-secondary btn-sm";
    btn.textContent = actionLabel;
    btn.addEventListener("click", onAction);
    box.appendChild(btn);
  }

  container.appendChild(box);
}

function createNoteLine(label, value) {
  const line = document.createElement("div");
  line.className = "catalog-note-line";
  const strong = document.createElement("strong");
  strong.textContent = `${label}: `;
  const span = document.createElement("span");
  span.textContent = value;
  line.append(strong, span);
  return line;
}

export function createCatalogCard(perfume, handlers) {
  const card = document.createElement("article");
  card.className = "perfume-card catalog-card";

  const img = document.createElement("img");
  img.className = "perfume-img";
  img.src = perfume.image_url;
  img.alt = `${perfume.brand} ${perfume.name} parfüm şişesi`;
  img.loading = "lazy";
  img.decoding = "async";
  img.width = 480;
  img.height = 360;
  applyImageFallback(img, perfume);

  const meta = document.createElement("div");
  meta.className = "perfume-meta";
  const brand = document.createElement("span");
  brand.textContent = perfume.brand;
  const style = document.createElement("span");
  style.textContent = perfume.gender_style;
  meta.append(brand, style);

  const topRow = document.createElement("div");
  topRow.className = "catalog-card-top";
  const title = document.createElement("h3");
  title.style.margin = "0";
  title.textContent = perfume.name;
  const tier = document.createElement("span");
  tier.className = "tier-badge";
  tier.textContent = TIER_LABELS[perfume.price_tier] || perfume.price_tier;
  topRow.append(title, tier);

  const desc = document.createElement("p");
  desc.className = "perfume-desc";
  desc.textContent = perfume.description;

  const notesBox = document.createElement("div");
  notesBox.className = "catalog-notes-preview";
  notesBox.append(
    createNoteLine("Üst", perfume.top_notes),
    createNoteLine("Orta", perfume.heart_notes),
    createNoteLine("Alt", perfume.base_notes)
  );

  const metrics = document.createElement("div");
  metrics.className = "catalog-metrics-line";
  const ratingChip = document.createElement("span");
  ratingChip.className = "perfume-rating-chip";
  ratingChip.style.marginTop = "0";
  ratingChip.dataset.ratingBadgeId = String(perfume.id);
  ratingChip.textContent = formatRatingText(perfume.average_rating, perfume.review_count);

  const perfSpan = document.createElement("span");
  perfSpan.textContent = `Kalıcılık ${perfume.longevity_score}/5 • Yayılım ${perfume.sillage_score}/5`;
  metrics.append(ratingChip, perfSpan);

  const tagRow = document.createElement("div");
  tagRow.className = "tag-row";
  (perfume.seasons || []).slice(0, 3).forEach((season) => {
    const pill = document.createElement("span");
    pill.className = "tag-pill";
    pill.textContent = season;
    tagRow.appendChild(pill);
  });

  const actions = document.createElement("div");
  actions.className = "catalog-card-actions";

  const detailBtn = document.createElement("button");
  detailBtn.type = "button";
  detailBtn.className = "btn btn-primary btn-sm";
  detailBtn.textContent = "Detay & Yorumlar";
  detailBtn.setAttribute("aria-label", `${perfume.name} detaylarını ve yorumlarını aç`);
  detailBtn.addEventListener("click", () => handlers.onOpenDetail(perfume));

  const favActive = isFavorite(perfume.id);
  const favBtn = document.createElement("button");
  favBtn.type = "button";
  favBtn.className = favActive ? "btn btn-secondary btn-icon-action is-active" : "btn btn-secondary btn-icon-action";
  favBtn.dataset.favButtonId = String(perfume.id);
  favBtn.setAttribute("aria-pressed", String(favActive));
  favBtn.setAttribute("aria-label", `${perfume.name} favori durumu`);
  favBtn.textContent = favActive ? "♥" : "♡";
  favBtn.addEventListener("click", () => handlers.onToggleFavorite(perfume, favBtn));

  const cmpActive = handlers.isCompared(perfume.id);
  const cmpBtn = document.createElement("button");
  cmpBtn.type = "button";
  cmpBtn.className = cmpActive ? "btn btn-secondary btn-icon-action is-active" : "btn btn-secondary btn-icon-action";
  cmpBtn.dataset.compareButtonId = String(perfume.id);
  cmpBtn.setAttribute("aria-pressed", String(cmpActive));
  cmpBtn.setAttribute("aria-label", `${perfume.name} karşılaştırmaya ekle veya çıkar`);
  cmpBtn.textContent = cmpActive ? "✓ Kıyas" : "⇄ Kıyas";
  cmpBtn.addEventListener("click", () => handlers.onToggleCompare(perfume));

  const qrBtn = document.createElement("button");
  qrBtn.type = "button";
  qrBtn.className = "btn btn-secondary btn-icon-action";
  qrBtn.setAttribute("aria-label", `${perfume.name} QR reçetesini göster`);
  qrBtn.textContent = "📱 QR";
  qrBtn.addEventListener("click", () => openQrRecipeModal(perfume));

  actions.append(detailBtn, qrBtn, favBtn, cmpBtn);
  card.append(img, meta, topRow, desc, notesBox, metrics, tagRow, actions);
  return card;
}
