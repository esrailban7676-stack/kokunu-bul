import { fetchPerfumes } from "./api.js?v=42";
import { initDailyScent, loadDailyScent } from "./daily-scent.js?v=42";
import { getCurrentSeason, pickMixed, SCENT_FAMILIES, SEASON_TITLES } from "./home-data.js?v=42";
import { loadHomeReviews } from "./home-reviews.js?v=42";
import { initHomeAsk } from "./home-ask.js?v=42";
import { applyImageFallback } from "./image-fallback.js?v=42";
import { keepHashTarget } from "./hash-scroll.js?v=42";
import { createKnownAs, createNoteList } from "./perfume-info.js?v=42";
import { openReviewsModal } from "./reviews-modal.js?v=42";
import { initTasteOnboarding } from "./taste-onboarding.js?v=42";
import { initShell, showToast } from "./ui-shell.js?v=42";

const SHELF_SIZE = 8;
const GENDER_LABELS = { kadın: "Kadın", erkek: "Erkek", unisex: "Unisex" };

const familyRow = document.getElementById("familyRow");
const heroImage = document.getElementById("heroImage");
const heroName = document.getElementById("heroName");
const heroNotes = document.getElementById("heroNotes");
const heroKnown = document.getElementById("heroKnown");
const themeMeta = document.querySelector('meta[name="theme-color"]');
const seasonSection = document.getElementById("mevsim");
const seasonTitle = document.getElementById("seasonTitle");
const seasonLink = document.getElementById("seasonLink");
const seasonShelf = document.getElementById("seasonShelf");
const seasonRow = document.getElementById("seasonRow");
const genderRow = document.getElementById("genderRow");
const seasonStatus = document.getElementById("seasonStatus");

const shelf = { season: getCurrentSeason(), gender: "" };
let shelfSeq = 0;

function selectFamily(family) {
  document.body.dataset.scent = family.key;
  themeMeta?.setAttribute("content", family.color);
  familyRow.querySelectorAll("[data-family]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.family === family.key));
  });

  heroImage.src = family.image;
  heroImage.alt = `${family.label} kokuları anlatan parfüm şişesi`;
  heroImage.classList.remove("is-entering");
  void heroImage.offsetWidth; // Animasyonu her seçimde yeniden başlat
  heroImage.classList.add("is-entering");

  heroName.textContent = family.label;
  heroNotes.textContent = family.notes;
  heroKnown.textContent = `Örneğin ${family.example}`;
  heroKnown.href = `/catalog.html?q=${encodeURIComponent(family.query)}`;
}

function initFamilies() {
  if (!familyRow || !heroImage) return;
  familyRow.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-family]");
    const family = SCENT_FAMILIES.find((item) => item.key === btn?.dataset.family);
    if (family) selectFamily(family);
  });
  // Renk geçişi sırasında şişe beklemesin diye diğer görselleri sayfa yüklendikten sonra hazırla
  window.addEventListener("load", () => {
    SCENT_FAMILIES.slice(1).forEach((family) => {
      new Image().src = family.image;
    });
  });
}

function createShelfItem(perfume) {
  const card = document.createElement("article");
  card.className = "hm-card";

  const img = document.createElement("img");
  img.src = perfume.image_url;
  img.alt = "";
  img.loading = "lazy";
  img.decoding = "async";
  img.width = 960;
  img.height = 720;

  const meta = document.createElement("div");
  meta.className = "hm-card-meta";
  const brand = document.createElement("span");
  brand.textContent = perfume.brand;
  const gender = document.createElement("span");
  gender.textContent = GENDER_LABELS[perfume.gender_style] || perfume.gender_style;
  meta.append(brand, gender);

  const title = document.createElement("h3");
  const titleLink = document.createElement("a");
  titleLink.href = perfume.page_url;
  titleLink.textContent = perfume.name;
  title.append(titleLink);
  const knownAs = createKnownAs(perfume);

  const detailBtn = document.createElement("button");
  detailBtn.type = "button";
  detailBtn.className = "hm-card-btn";
  detailBtn.textContent = "Detay ve yorumlar";
  detailBtn.setAttribute("aria-label", `${perfume.name} detaylarını ve yorumlarını aç`);
  detailBtn.addEventListener("click", () => openReviewsModal(perfume, { onNotify: showToast }));

  card.append(img, meta, title, ...(knownAs ? [knownAs] : []), createNoteList(perfume), detailBtn);
  applyImageFallback(img, perfume);
  return card;
}

function renderShelfSkeletons() {
  const cards = Array.from({ length: 4 }, () => {
    const card = document.createElement("div");
    card.className = "skeleton-card";
    card.setAttribute("aria-hidden", "true");
    return card;
  });
  seasonShelf.replaceChildren(...cards);
}

function renderShelfError(message) {
  const box = document.createElement("div");
  box.className = "state-box";
  const text = document.createElement("p");
  text.textContent = message;
  const retryBtn = document.createElement("button");
  retryBtn.type = "button";
  retryBtn.className = "btn btn-secondary";
  retryBtn.textContent = "Tekrar Dene";
  retryBtn.addEventListener("click", loadShelf);
  box.append(text, retryBtn);
  seasonShelf.replaceChildren(box);
  seasonStatus.textContent = "";
}

function syncShelfControls() {
  seasonSection.dataset.season = shelf.season;
  seasonTitle.textContent = SEASON_TITLES[shelf.season];
  seasonRow.querySelectorAll("button").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.seasonValue === shelf.season));
  });
  genderRow.querySelectorAll("button").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.genderValue === shelf.gender));
  });
  const params = new URLSearchParams();
  if (shelf.season) params.set("season", shelf.season);
  if (shelf.gender) params.set("gender", shelf.gender);
  seasonLink.href = `/catalog.html${params.size ? `?${params}` : ""}`;
}

async function loadShelf() {
  if (!seasonShelf) return;
  const seq = ++shelfSeq;
  syncShelfControls();
  if (!seasonShelf.children.length) renderShelfSkeletons();
  try {
    const data = await fetchPerfumes({
      season: shelf.season,
      genderStyle: shelf.gender,
      limit: 300,
    });
    if (seq !== shelfSeq) return;
    const all = data.items || [];
    if (!all.length) {
      renderShelfError("Bu seçime uyan parfüm bulunamadı.");
      return;
    }
    const items = shelf.gender ? all.slice(0, SHELF_SIZE) : pickMixed(all, SHELF_SIZE);
    seasonShelf.replaceChildren(...items.map(createShelfItem));
    seasonStatus.textContent = `${all.length} parfümden ${items.length} tanesi gösteriliyor. Bazı görseller temsilîdir.`;
  } catch (error) {
    if (seq === shelfSeq) {
      renderShelfError(error?.message || "Parfümler şu anda yüklenemedi. Lütfen tekrar dene.");
    }
  }
}

function initShelf() {
  seasonRow?.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;
    shelf.season = btn.dataset.seasonValue;
    loadShelf();
  });
  genderRow?.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;
    shelf.gender = btn.dataset.genderValue;
    loadShelf();
  });
}

initShell({
  onReconnect: () => {
    loadShelf();
    loadDailyScent();
  },
});
initHomeAsk();
initFamilies();
initDailyScent({ onNotify: showToast });
initShelf();
loadShelf();
loadHomeReviews();
initTasteOnboarding({ onNotify: showToast });
keepHashTarget();
