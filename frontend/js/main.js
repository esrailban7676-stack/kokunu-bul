import { fetchHealth, fetchPerfumes } from "./api.js";
import { applyImageFallback } from "./image-fallback.js";
import { openQrRecipeModal } from "./qr-modal.js";
import { openReviewsModal } from "./reviews-modal.js";
import { formatRatingText } from "./reviews-render.js";
import { initTasteOnboarding } from "./taste-onboarding.js";
import { initShell, showToast } from "./ui-shell.js";

const perfumeGrid = document.getElementById("perfumeGrid");
const perfumeCountValue = document.getElementById("perfumeCountValue");
const apiStatusText = document.getElementById("apiStatusText");

function renderSkeletons(count = 6) {
  if (!perfumeGrid) return;
  perfumeGrid.replaceChildren();
  for (let i = 0; i < count; i += 1) {
    const skeleton = document.createElement("div");
    skeleton.className = "skeleton-card";
    skeleton.setAttribute("aria-hidden", "true");
    perfumeGrid.appendChild(skeleton);
  }
}

function createPerfumeCard(perfume) {
  const card = document.createElement("article");
  card.className = "perfume-card";

  const img = document.createElement("img");
  img.className = "perfume-img";
  img.src = perfume.image_url;
  img.alt = `${perfume.brand} ${perfume.name} parfüm görseli`;
  img.loading = "lazy";
  img.decoding = "async";
  img.width = 480;
  img.height = 360;
  applyImageFallback(img, perfume);

  const meta = document.createElement("div");
  meta.className = "perfume-meta";
  const brandSpan = document.createElement("span");
  brandSpan.textContent = perfume.brand;
  const styleSpan = document.createElement("span");
  styleSpan.textContent = perfume.gender_style;
  meta.append(brandSpan, styleSpan);

  const title = document.createElement("h3");
  title.textContent = perfume.name;

  const desc = document.createElement("p");
  desc.className = "perfume-desc";
  desc.textContent = perfume.description;

  const tagRow = document.createElement("div");
  tagRow.className = "tag-row";
  (perfume.floral_tags || []).slice(0, 3).forEach((tag) => {
    const pill = document.createElement("span");
    pill.className = "tag-pill";
    pill.textContent = tag;
    tagRow.appendChild(pill);
  });

  const footer = document.createElement("div");
  footer.className = "perfume-card-footer";

  const ratingChip = document.createElement("span");
  ratingChip.className = "perfume-rating-chip";
  ratingChip.style.marginTop = "0";
  ratingChip.dataset.ratingBadgeId = String(perfume.id);
  ratingChip.textContent = formatRatingText(perfume.average_rating, perfume.review_count);

  const reviewBtn = document.createElement("button");
  reviewBtn.type = "button";
  reviewBtn.className = "btn btn-secondary btn-sm";
  reviewBtn.textContent = "Detay & Yorumlar";
  reviewBtn.setAttribute("aria-label", `${perfume.name} detaylarını ve yorumlarını aç`);
  reviewBtn.addEventListener("click", () => {
    openReviewsModal(perfume, { onNotify: showToast });
  });

  const qrBtn = document.createElement("button");
  qrBtn.type = "button";
  qrBtn.className = "btn btn-secondary btn-sm";
  qrBtn.textContent = "📱 QR Reçete";
  qrBtn.setAttribute("aria-label", `${perfume.name} QR reçetesini aç`);
  qrBtn.addEventListener("click", () => {
    openQrRecipeModal(perfume, { onNotify: showToast });
  });

  footer.append(ratingChip, qrBtn, reviewBtn);
  card.append(img, meta, title, desc, tagRow, footer);
  return card;
}

function renderErrorState(message) {
  if (!perfumeGrid) return;
  perfumeGrid.replaceChildren();

  const box = document.createElement("div");
  box.className = "state-box";
  const text = document.createElement("p");
  text.textContent = message;

  const retryBtn = document.createElement("button");
  retryBtn.type = "button";
  retryBtn.className = "btn btn-secondary";
  retryBtn.textContent = "Tekrar Dene";
  retryBtn.addEventListener("click", loadCatalogPreview);

  box.append(text, retryBtn);
  perfumeGrid.appendChild(box);
}

async function loadCatalogPreview() {
  renderSkeletons(6);
  try {
    const data = await fetchPerfumes(6);
    const items = data.items || [];
    if (!items.length) {
      renderErrorState("Henüz listelenecek parfüm bulunamadı.");
      return;
    }

    perfumeGrid.replaceChildren(...items.map(createPerfumeCard));
  } catch (error) {
    renderErrorState(
      error?.message || "Parfümler şu anda yüklenemedi. Sunucunun çalıştığından emin olup tekrar dene."
    );
  }
}

async function loadHealthStatus() {
  try {
    const health = await fetchHealth();
    if (perfumeCountValue && typeof health.perfume_count === "number") {
      perfumeCountValue.textContent = `${health.perfume_count}+`;
    }
    if (apiStatusText) {
      apiStatusText.textContent = "API bağlantısı aktif";
    }
  } catch (_error) {
    if (apiStatusText) {
      apiStatusText.textContent = "API bağlantısı bekleniyor";
    }
  }
}

initShell({
  onReconnect: () => {
    loadHealthStatus();
    loadCatalogPreview();
  },
});
loadHealthStatus();
loadCatalogPreview();
initTasteOnboarding();
