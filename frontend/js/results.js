import { isFavorite, toggleFavorite } from "./favorites.js";
import { applyImageFallback } from "./image-fallback.js";
import { openQrRecipeModal } from "./qr-modal.js";
import { formatRatingText } from "./reviews-render.js";

const TIER_LABELS = {
  ekonomik: "Ekonomik / Muadil",
  orta: "Orta Segment",
  lüks: "Lüks / Niş",
};

function createNoteRow(label, notesText) {
  const row = document.createElement("div");
  row.className = "pyramid-row";

  const labelEl = document.createElement("span");
  labelEl.className = "pyramid-label";
  labelEl.textContent = `${label}:`;
  row.appendChild(labelEl);

  notesText.split(",").forEach((note) => {
    const cleaned = note.trim();
    if (!cleaned) return;
    const pill = document.createElement("span");
    pill.className = "tag-pill";
    pill.textContent = cleaned;
    row.appendChild(pill);
  });

  return row;
}

function buildPerfumeResultCard(perfume, badgeLabel, isPrimary, handlers) {
  const card = document.createElement("article");
  card.className = isPrimary ? "perfume-card primary-card" : "perfume-card";

  const topBar = document.createElement("div");
  topBar.className = "perfume-meta";
  const labelSpan = document.createElement("span");
  labelSpan.textContent = `${badgeLabel} • ${perfume.brand}`;
  const scoreBadge = document.createElement("span");
  scoreBadge.className = "match-badge";
  scoreBadge.textContent = `%${perfume.match_score} Uyum`;
  topBar.append(labelSpan, scoreBadge);

  const img = document.createElement("img");
  img.className = "perfume-img";
  img.src = perfume.image_url;
  img.alt = `${perfume.brand} ${perfume.name} parfüm görseli`;
  img.loading = "lazy";
  img.decoding = "async";
  img.width = 480;
  img.height = 360;
  applyImageFallback(img, perfume);

  const title = document.createElement("h3");
  title.textContent = perfume.name;

  const ratingChip = document.createElement("span");
  ratingChip.className = "perfume-rating-chip";
  ratingChip.dataset.ratingBadgeId = String(perfume.id);
  ratingChip.textContent = formatRatingText(perfume.average_rating, perfume.review_count);

  const reason = document.createElement("p");
  reason.className = "reason-box";
  reason.textContent = `Neden sana yakışır? ${perfume.why_it_fits}`;

  const pyramid = document.createElement("div");
  pyramid.className = "pyramid-box";
  pyramid.append(
    createNoteRow("Üst Notalar", perfume.top_notes),
    createNoteRow("Orta Notalar", perfume.heart_notes),
    createNoteRow("Alt Notalar", perfume.base_notes)
  );

  const scores = document.createElement("div");
  scores.className = "scores-row";
  const lonSpan = document.createElement("span");
  lonSpan.textContent = `Kalıcılık: ${perfume.longevity_score}/5`;
  const silSpan = document.createElement("span");
  silSpan.textContent = `Yayılım: ${perfume.sillage_score}/5`;
  const tierSpan = document.createElement("span");
  tierSpan.textContent = TIER_LABELS[perfume.price_tier] || perfume.price_tier;
  scores.append(lonSpan, silSpan, tierSpan);

  const seasonsRow = document.createElement("div");
  seasonsRow.className = "tag-row";
  (perfume.seasons || []).forEach((season) => {
    const tag = document.createElement("span");
    tag.className = "tag-pill";
    tag.textContent = season;
    seasonsRow.appendChild(tag);
  });

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const tryBtn = document.createElement("button");
  tryBtn.type = "button";
  tryBtn.className = "btn btn-primary btn-sm";
  tryBtn.textContent = "Bu Kokuyu Yakınımda Dene";
  tryBtn.addEventListener("click", () => handlers.onTryNearby(perfume));

  const reviewBtn = document.createElement("button");
  reviewBtn.type = "button";
  reviewBtn.className = "btn btn-secondary btn-sm";
  reviewBtn.textContent = "Yorumları Gör";
  reviewBtn.addEventListener("click", () => handlers.onViewReviews(perfume));

  const favBtn = document.createElement("button");
  favBtn.type = "button";
  favBtn.className = "btn btn-secondary btn-sm btn-fav";
  favBtn.dataset.favButtonId = String(perfume.id);
  const syncFavState = (active) => {
    favBtn.classList.toggle("is-active", active);
    favBtn.setAttribute("aria-pressed", String(active));
    favBtn.textContent = active ? "♥ Favorilerde" : "♡ Favorilere Ekle";
  };
  syncFavState(isFavorite(perfume.id));

  favBtn.addEventListener("click", () => {
    const nowFav = toggleFavorite(perfume);
    syncFavState(nowFav);
    handlers.onFavoriteToggled(perfume, nowFav);
  });

  const qrBtn = document.createElement("button");
  qrBtn.type = "button";
  qrBtn.className = "btn btn-secondary btn-sm";
  qrBtn.textContent = "📱 Parfümcüye Göster (QR)";
  qrBtn.addEventListener("click", () => {
    openQrRecipeModal(perfume, {
      skin: handlers.skinType || "",
      intensity: handlers.intensity || "",
      onNotify: handlers.onNotify,
    });
  });

  actions.append(tryBtn, qrBtn, reviewBtn, favBtn);
  card.append(topBar, img, title, ratingChip, reason, pyramid, scores, seasonsRow, actions);
  return card;
}

export function renderRecommendations(container, data, handlers) {
  if (!container) return;
  container.replaceChildren();

  const primaryCard = buildPerfumeResultCard(data.primary, "Ana Öneri", true, handlers);
  container.appendChild(primaryCard);

  const altHeading = document.createElement("h3");
  altHeading.className = "subsection-title";
  altHeading.textContent = "Sana Yakışan Diğer Seçenekler";
  container.appendChild(altHeading);

  const altGrid = document.createElement("div");
  const showDupe = data.dupe_option && data.dupe_option.id !== data.primary.id;
  altGrid.className = showDupe ? "alt-grid has-three" : "alt-grid";

  (data.alternatives || []).forEach((perfume, idx) => {
    altGrid.appendChild(
      buildPerfumeResultCard(perfume, `Alternatif ${idx + 1}`, false, handlers)
    );
  });

  if (showDupe) {
    altGrid.appendChild(
      buildPerfumeResultCard(data.dupe_option, "Muadil / Ekonomik", false, handlers)
    );
  }

  container.appendChild(altGrid);
}
