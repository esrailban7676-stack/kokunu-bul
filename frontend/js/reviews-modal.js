import { createBuyLinks } from "./buy-links.js?v=40";
import { logToday } from "./diary-log.js?v=40";
import { applyImageFallback } from "./image-fallback.js?v=40";
import { createPairingsSection } from "./pairings-view.js?v=40";
import { createKnownAs } from "./perfume-info.js?v=40";
import { openQrRecipeModal } from "./qr-modal.js?v=40";
import { createReviewsSection } from "./reviews-section.js?v=40";

let backdropEl = null;
let modalBodyEl = null;
let closeBtnEl = null;
let lastFocused = null;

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
  closeBtnEl = closeBtn;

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
  lastFocused?.focus?.({ preventScroll: true });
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

function buildPerfumeProfileBox(perfume, onNotify) {
  const box = document.createElement("section");
  box.className = "review-profile-panel";
  box.setAttribute("aria-label", "Parfüm notaları ve özellikleri");

  if (perfume.description) {
    const desc = document.createElement("p");
    desc.className = "perfume-desc";
    desc.textContent = perfume.description;
    box.appendChild(desc);
  }

  const knownAs = createKnownAs(perfume);
  if (knownAs) box.appendChild(knownAs);

  const notes = document.createElement("div");
  notes.className = "review-profile-notes";
  [
    ["Üst Notalar", perfume.top_notes],
    ["Kalp Notalar", perfume.heart_notes],
    ["Dip Notalar", perfume.base_notes],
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
  qrBtn.textContent = "Parfümcüye Göster";
  qrBtn.addEventListener("click", () => openQrRecipeModal(perfume));
  const diaryBtn = document.createElement("button");
  diaryBtn.type = "button";
  diaryBtn.className = "btn btn-secondary btn-sm";
  diaryBtn.textContent = "Bugün Bunu Sıktım";
  diaryBtn.addEventListener("click", () => logToday(perfume, onNotify));
  const pageLink = document.createElement("a");
  pageLink.className = "btn btn-primary btn-sm";
  pageLink.href = perfume.page_url;
  pageLink.textContent = "Parfümün Sayfasını Aç";
  metaRow.append(specs, ...(perfume.page_url ? [pageLink] : []), diaryBtn, qrBtn, tryLink);
  box.append(metaRow, createBuyLinks(perfume));
  const imageNote = document.createElement("p");
  imageNote.className = "image-note";
  imageNote.textContent = (perfume.image_url.includes("/gercek/") ? "" : "Görsel temsilîdir, ürünün gerçek şişesini göstermez. ") + "Kalıcılık ve yayılım tahminîdir. Bağlantılar mağazalarda arama yapar.";
  box.appendChild(imageNote);
  return box;
}

export function openReviewsModal(perfume, { onSummaryUpdated, onNotify } = {}) {
  ensureModalShell();
  renderModalHeader(perfume);
  modalBodyEl.replaceChildren(
    buildPerfumeProfileBox(perfume, onNotify),
    createPairingsSection(perfume.id, {
      onSelectPerfume: (selected) => openReviewsModal(selected, { onSummaryUpdated, onNotify }),
    }),
    ...createReviewsSection(perfume, { onSummaryUpdated, onNotify })
  );
  modalBodyEl.scrollTop = 0;
  if (!backdropEl.classList.contains("is-open")) lastFocused = document.activeElement;
  backdropEl.classList.add("is-open");
  document.body.style.overflow = "hidden";
  closeBtnEl.focus();
}
