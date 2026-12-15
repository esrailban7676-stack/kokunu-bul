import { fetchHealth, fetchPerfumes } from "./api.js";

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
const startQuizBtn = document.getElementById("startQuizBtn");
const perfumeGrid = document.getElementById("perfumeGrid");
const perfumeCountValue = document.getElementById("perfumeCountValue");
const apiStatusText = document.getElementById("apiStatusText");
const toastEl = document.getElementById("toast");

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

  document.querySelectorAll("[data-nav-action]").forEach((link) => {
    link.addEventListener("click", (event) => {
      const action = link.getAttribute("data-nav-action");
      if (mainNav && mainNav.classList.contains("is-open")) {
        mainNav.classList.remove("is-open");
        menuToggle?.setAttribute("aria-expanded", "false");
      }

      const messages = {
        quiz: "Kişiye özel koku testi Faz 2 kapsamında eklenecek.",
        stores: "Konum bazlı yakındaki parfümcüler haritası Faz 3 kapsamında eklenecek.",
        favorites: "Favorilerim listesi Faz 2 kapsamında aktif olacak.",
      };

      if (messages[action]) {
        event.preventDefault();
        showToast(messages[action]);
      }
    });
  });

  startQuizBtn?.addEventListener("click", () => {
    showToast("Koku testi motoru Faz 2 ile açılacak. Önce öne çıkan kokuları inceleyebilirsin.");
    document.getElementById("koleksiyon")?.scrollIntoView({ behavior: "smooth" });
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

  card.append(img, meta, title, desc, tagRow);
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

setupNavigation();
loadHealthStatus();
loadCatalogPreview();
