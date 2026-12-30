import { requestRecommendation } from "./api.js?v=36";
import { make, makeButton } from "./dom.js?v=36";
import { applyImageFallback } from "./image-fallback.js?v=36";
import { createKnownAs, createNoteList } from "./perfume-info.js?v=36";
import { shareLink } from "./share.js?v=36";
import { openReviewsModal } from "./reviews-modal.js?v=36";
import { initShell, showToast } from "./ui-shell.js?v=36";

const form = document.getElementById("giftForm");
const results = document.getElementById("giftResults");
const cards = document.getElementById("giftCards");
const errorEl = document.getElementById("giftError");
const submitBtn = form.querySelector('button[type="submit"]');

/** Bağlantıdaki adlar: yalnızca dört cevap taşınır, kişisel bilgi yazılmaz. */
const PARAMS = { kime: "gender", koku: "scent_family", yer: "occasion", butce: "budget" };

function readAnswers() {
  const data = new FormData(form);
  return Object.fromEntries(Object.keys(PARAMS).map((key) => [key, data.get(key)]));
}

function createCard(perfume, label) {
  const card = make("article", "hm-card");
  const img = make("img", "", "", { alt: "", width: 640, height: 480, decoding: "async" });
  applyImageFallback(img, perfume);
  img.src = perfume.image_url;
  const meta = make("div", "hm-card-meta");
  meta.append(make("span", "", label), make("span", "", `%${perfume.match_score} uyum`));
  const known = createKnownAs(perfume);
  card.append(
    img, meta, make("h3", "", perfume.name), make("p", "gf-brand", perfume.brand),
    ...(known ? [known] : []), createNoteList(perfume),
    makeButton("Detay ve yorumlar", () => openReviewsModal(perfume, { onNotify: showToast }), "hm-card-btn")
  );
  return card;
}

async function showResults(answers) {
  errorEl.textContent = "";
  submitBtn.disabled = true;
  try {
    const payload = { season: "her_mevsim", intensity: "dengeli", skin_type: "bilmiyorum" };
    Object.entries(PARAMS).forEach(([key, field]) => { payload[field] = answers[key]; });
    // Kararsız seçimde çoğu kişinin rahat kullandığı taze kokulardan başlanır
    if (payload.scent_family === "emin_degilim") payload.scent_family = "narenciye";
    const data = await requestRecommendation(payload);
    cards.replaceChildren(
      createCard(data.primary, "İlk önerimiz"),
      ...data.alternatives.map((item) => createCard(item, "Alternatif"))
    );
    results.hidden = false;
    window.history.replaceState(null, "", `/gift.html?${new URLSearchParams(answers)}`);
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    errorEl.textContent = error?.message || "Öneriler hazırlanamadı. Lütfen tekrar dene.";
  } finally {
    submitBtn.disabled = false;
  }
}

function share() {
  return shareLink({ title: "Hediye parfüm önerileri", url: window.location.href }, showToast);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const answers = readAnswers();
  if (Object.values(answers).some((value) => !value)) {
    errorEl.textContent = "Dört sorunun hepsini cevapla.";
    form.querySelector("fieldset:not(:has(:checked)) input")?.focus();
    return;
  }
  showResults(answers);
});
document.getElementById("giftShare").addEventListener("click", share);

initShell();

// Paylaşılan bağlantı: cevapları forma yerleştir, hepsi geçerliyse sonucu göster
const shared = new URLSearchParams(window.location.search);
Object.keys(PARAMS).forEach((key) => {
  const input = [...form.elements[key]].find((item) => item.value === shared.get(key));
  if (input) input.checked = true;
});
const initial = readAnswers();
if (Object.values(initial).every(Boolean)) showResults(initial);
