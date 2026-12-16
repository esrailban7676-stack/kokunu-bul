import { fetchHealth, fetchPerfumes } from "./api.js";
import { renderFavoritesDrawer, updateFavoriteBadges } from "./favorites.js";
import { openReviewsModal } from "./reviews-modal.js";
import { formatRatingText } from "./reviews-render.js";

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
const perfumeGrid = document.getElementById("perfumeGrid");
const perfumeCountValue = document.getElementById("perfumeCountValue");
const apiStatusText = document.getElementById("apiStatusText");
const toastEl = document.getElementById("toast");
const drawerBackdrop = document.getElementById("favoritesDrawer");
const drawerList = document.getElementById("favoritesList");
const closeDrawerBtn = document.getElementById("closeFavoritesBtn");

let toastTimer = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove("is-visible");
  }, 3200);
}

function setupNavigation() {
  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  document.querySelectorAll("[data-open-favorites]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      if (mainNav && mainNav.classList.contains("is-open")) {
        mainNav.classList.remove("is-open");
        menuToggle?.setAttribute("aria-expanded", "false");
      }
      renderFavoritesDrawer(drawerList);
      drawerBackdrop?.classList.add("is-open");
    });
  });

  closeDrawerBtn?.addEventListener("click", () => drawerBackdrop?.classList.remove("is-open"));
  drawerBackdrop?.addEventListener("click", (event) => {
    if (event.target === drawerBackdrop) drawerBackdrop.classList.remove("is-open");
  });
}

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
  img.width = 480;
  img.height = 360;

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
  reviewBtn.textContent = "Yorumlar";
  reviewBtn.setAttribute("aria-label", `${perfume.name} yorumlarını aç`);
  reviewBtn.addEventListener("click", () => {
    openReviewsModal(perfume, { onNotify: showToast });
  });

  footer.append(ratingChip, reviewBtn);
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
  } catch (_error) {
    renderErrorState("Parfümler şu anda yüklenemedi. Sunucunun çalıştığından emin olup tekrar dene.");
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

updateFavoriteBadges();
setupNavigation();
loadHealthStatus();
loadCatalogPreview();
