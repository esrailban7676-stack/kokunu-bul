import { fillBuyLinks } from "./buy-links.js?v=42";
import { logToday } from "./diary-log.js?v=42";
import { isFavorite, toggleFavorite } from "./favorites.js?v=42";
import { openQrRecipeModal } from "./qr-modal.js?v=42";
import { createReviewsSection } from "./reviews-section.js?v=42";
import { shareLink } from "./share.js?v=42";
import { initShell, showToast } from "./ui-shell.js?v=42";

const perfume = JSON.parse(document.body.dataset.perfume);
const el = (id) => document.getElementById(id);
const fullName = `${perfume.brand} ${perfume.name}`;

function syncFavorite() {
  const active = isFavorite(perfume.id);
  el("pfFavorite").textContent = active ? "Favorilerinde" : "Favorilere Ekle";
  el("pfFavorite").setAttribute("aria-pressed", String(active));
}

el("pfFavorite").addEventListener("click", () => {
  const added = toggleFavorite(perfume);
  syncFavorite();
  showToast(added ? `${perfume.name} favorilerine eklendi.` : `${perfume.name} favorilerinden çıkarıldı.`);
});
el("pfShare").addEventListener("click", () => {
  shareLink({ title: fullName, url: window.location.origin + window.location.pathname }, showToast);
});
el("pfDiary").addEventListener("click", () => logToday(perfume, showToast));
el("pfQr").addEventListener("click", () => openQrRecipeModal(perfume, { onNotify: showToast }));
el("pfTry").href = `/stores.html?perfume=${encodeURIComponent(fullName)}`;
fillBuyLinks(el("pfBuy"), perfume);
el("pfReviews").append(...createReviewsSection(perfume, { onNotify: showToast }));

initShell({ onFavoriteRemoved: syncFavorite });
window.addEventListener("kokunu:synced", syncFavorite);
syncFavorite();
