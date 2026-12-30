import { getLocale } from "./i18n.js?v=40";

export const SKIN_LABELS = {
  "": "Tüm Cilt Tipleri",
  kuru: "Kuru Cilt",
  karma: "Karma Cilt",
  "yağlı": "Yağlı Cilt",
};

export function renderStarsText(score) {
  const filled = Math.max(0, Math.min(5, Math.round(score || 0)));
  return "★".repeat(filled) + "☆".repeat(5 - filled);
}

export function formatRatingText(avgRating, reviewCount) {
  if (!reviewCount) return "Henüz yorum yok";
  return `★ ${Number(avgRating).toFixed(1)} (${reviewCount} yorum)`;
}

export function syncPerfumeCardBadges(perfumeId, summary) {
  document.querySelectorAll(`[data-rating-badge-id="${perfumeId}"]`).forEach((badge) => {
    badge.textContent = formatRatingText(summary.average_rating, summary.review_count);
  });
}

function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(getLocale(), { day: "numeric", month: "short", year: "numeric" });
}

function buildMeterRow(label, value) {
  const row = document.createElement("div");
  row.className = "meter-row";
  const labelEl = document.createElement("span");
  labelEl.textContent = label;
  const track = document.createElement("div");
  track.className = "meter-track";
  const fill = document.createElement("div");
  fill.className = "meter-fill";
  const safeVal = Number(value) || 0;
  fill.style.width = `${Math.min(100, Math.max(0, (safeVal / 5) * 100))}%`;
  track.appendChild(fill);
  const valEl = document.createElement("span");
  valEl.className = "meter-value";
  valEl.textContent = safeVal ? `${safeVal.toFixed(1)}/5` : "—";
  row.append(labelEl, track, valEl);
  return row;
}

export function renderSummaryPanel(container, summary) {
  container.replaceChildren();
  const left = document.createElement("div");
  left.className = "summary-score-block";

  const big = document.createElement("span");
  big.className = "summary-big-score";
  big.textContent = summary.review_count ? Number(summary.average_rating).toFixed(1) : "—";

  const meta = document.createElement("div");
  const stars = document.createElement("div");
  stars.className = "summary-stars";
  stars.textContent = renderStarsText(summary.average_rating);
  const count = document.createElement("div");
  count.className = "summary-count";
  count.textContent = summary.review_count
    ? `${summary.review_count} kullanıcı değerlendirmesi`
    : "Henüz değerlendirme yok";
  meta.append(stars, count);
  left.append(big, meta);

  const bars = document.createElement("div");
  bars.className = "summary-bars";
  bars.append(
    buildMeterRow("Kalıcılık", summary.average_longevity),
    buildMeterRow("Yayılım", summary.average_sillage)
  );

  container.append(left, bars);
}

export function createReviewCard(review) {
  const item = document.createElement("article");
  item.className = "review-item";

  const head = document.createElement("div");
  head.className = "review-item-head";
  const authorWrap = document.createElement("div");
  const author = document.createElement("span");
  author.className = "review-author";
  author.translate = false;
  author.textContent = review.author_name;
  const skinPill = document.createElement("span");
  skinPill.className = "tag-pill";
  skinPill.style.marginLeft = "0.5rem";
  skinPill.textContent = SKIN_LABELS[review.skin_type] || review.skin_type;
  authorWrap.append(author, skinPill);

  const dateEl = document.createElement("span");
  dateEl.className = "review-date";
  dateEl.textContent = formatDate(review.created_at);
  head.append(authorWrap, dateEl);

  const starsLine = document.createElement("div");
  starsLine.className = "review-stars-line";
  const stars = document.createElement("span");
  stars.className = "review-stars-gold";
  stars.textContent = `${renderStarsText(review.rating)} ${review.rating}/5`;
  const lon = document.createElement("span");
  lon.textContent = `Kalıcılık: ${review.longevity_rating}/5`;
  const sil = document.createElement("span");
  sil.textContent = `Yayılım: ${review.sillage_rating}/5`;
  starsLine.append(stars, lon, sil);

  const comment = document.createElement("p");
  comment.className = "review-comment";
  comment.translate = false;
  comment.dir = "auto";
  comment.textContent = review.comment;

  item.append(head, starsLine, comment);
  return item;
}
