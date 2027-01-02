import { askAdvisor } from "./api.js?v=42";
import { make, makeButton } from "./dom.js?v=42";
import { takePendingQuestion } from "./home-ask.js?v=42";
import { t } from "./i18n.js?v=42";
import { applyImageFallback } from "./image-fallback.js?v=42";
import { createKnownAs, createNoteList } from "./perfume-info.js?v=42";
import { openReviewsModal } from "./reviews-modal.js?v=42";
import { initShell, showToast } from "./ui-shell.js?v=42";

const MAX_HISTORY = 5;
const MAX_SHOWN = 30;
const byId = (id) => document.getElementById(id);
const form = byId("advisorForm");
const textEl = byId("advisorText");
const moreForm = byId("advisorMore");
const moreText = byId("advisorMoreText");
const results = byId("advisorResults");
const replyEl = byId("advisorReply");
const detailEl = byId("advisorDetail");
const linksEl = byId("advisorLinks");
const modeEl = byId("advisorMode");
const cards = byId("advisorCards");
const ideas = byId("advisorIdeas");
const wishesEl = byId("advisorWishes");
const errorEl = byId("advisorError");

/** Sohbet yalnızca bu sayfada durur; sayfa kapanınca silinir. */
let wishes = [];
let shownIds = [];
let busy = false;

function createCard(perfume, isAi) {
  const card = make("article", "hm-card");
  const img = make("img", "", "", { alt: "", width: 640, height: 480, decoding: "async" });
  applyImageFallback(img, perfume);
  img.src = perfume.image_url;
  // Yapay zekânın metni zaten ziyaretçinin dilinde gelir, yeniden çevrilmez
  const reason = make("p", "ad-reason", perfume.why_it_fits, { translate: !isAi });
  const known = createKnownAs(perfume);
  card.append(
    img, make("h3", "", perfume.name), make("p", "ad-brand", perfume.brand), reason,
    ...(known ? [known] : []), createNoteList(perfume),
    makeButton("Detay ve yorumlar", () => openReviewsModal(perfume, { onNotify: showToast }), "hm-card-btn")
  );
  return card;
}

/** Cevabı paragraflara ve "- " ile başlayan satırları listeye çevirir; metin HTML olarak yorumlanmaz. */
function createDetail(text) {
  const nodes = [];
  text.split("\n").filter(Boolean).forEach((line) => {
    if (!line.startsWith("- ")) {
      nodes.push(make("p", "", line));
      return;
    }
    if (nodes.at(-1)?.tagName !== "UL") nodes.push(make("ul"));
    nodes.at(-1).append(make("li", "", line.slice(2)));
  });
  return nodes;
}

function setBusy(value) {
  busy = value;
  results.setAttribute("aria-busy", String(value));
  document.querySelectorAll(".ad-form button, .ad-chips button, .ad-more button, .ad-reset").forEach((button) => {
    button.disabled = value;
  });
}

function showWishes(list) {
  wishesEl.replaceChildren(...list.map((text) => make("li", "", text)));
}

function showLoading(list) {
  results.hidden = false;
  showWishes(list);
  moreForm.hidden = true;
  modeEl.textContent = "";
  detailEl.replaceChildren();
  linksEl.replaceChildren();
  replyEl.translate = true;
  replyEl.textContent = "Cevabını hazırlıyorum…";
  cards.replaceChildren(...[0, 1, 2].map(() => make("div", "skeleton-card")));
  results.scrollIntoView({ behavior: "smooth", block: "start" });
}

function showAnswer(answer) {
  const isAi = answer.mode === "ai";
  replyEl.translate = !isAi;
  replyEl.textContent = answer.reply;
  detailEl.translate = !isAi;
  detailEl.replaceChildren(...createDetail(answer.answer));
  linksEl.replaceChildren(...answer.links.map((link) => make("a", "", link.title, { href: link.path })));
  modeEl.textContent = isAi
    ? "Yapay zekâ cevabı. Hata yapabilir, önemli bilgileri doğrula."
    : "Sitemizin hazır bilgilerinden cevaplandı; yapay zekâ şu an devrede değil.";
  cards.replaceChildren(...answer.items.map((item) => createCard(item, isAi)));
  ideas.replaceChildren(...answer.followups.map((text) => {
    const button = makeButton(text, () => ask(button.textContent), "");
    button.translate = !isAi;
    return button;
  }));
  moreForm.hidden = false;
  replyEl.focus({ preventScroll: true });
}

async function ask(raw) {
  const message = raw.trim();
  if (busy) return;
  errorEl.textContent = "";
  if (message.length < 3) {
    errorEl.textContent = "Sorunu birkaç kelimeyle yaz.";
    return;
  }
  const next = [...wishes, message];
  showLoading(next);
  setBusy(true);
  try {
    const lang = window.kokunuI18n?.lang || "tr";
    const answer = await askAdvisor({ message, history: wishes.slice(-MAX_HISTORY), shown_ids: shownIds, lang });
    wishes = next;
    shownIds = [...new Set([...shownIds, ...answer.items.map((item) => item.id)])].slice(-MAX_SHOWN);
    showAnswer(answer);
    moreText.value = "";
  } catch (error) {
    // Önceki cevap artık ekranda değil; istek metni kutuda kalır, kullanıcı yeniden gönderebilir
    results.hidden = true;
    textEl.value = message;
    errorEl.textContent = error?.message || "Cevap hazırlanamadı. Lütfen tekrar dene.";
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  } finally {
    setBusy(false);
  }
}

function reset() {
  wishes = [];
  shownIds = [];
  results.hidden = true;
  errorEl.textContent = "";
  textEl.value = "";
  textEl.focus();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (busy) return;
  // Üstteki kutu yeni bir konu açar, alttaki kutu aynı konuyu sürdürür
  wishes = [];
  shownIds = [];
  ask(textEl.value);
});
moreForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (moreText.value.trim()) ask(moreText.value);
});
textEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    form.requestSubmit();
  }
});
document.querySelectorAll("[data-example]").forEach((button) => {
  button.addEventListener("click", () => {
    textEl.value = button.textContent;
    form.requestSubmit();
  });
});
byId("advisorReset").addEventListener("click", reset);

// Çok satırlı kutular otomatik çeviriye girmez; örnek metin burada çevrilir
const translatePlaceholder = () => { textEl.placeholder = t(textEl.placeholder); };
window.addEventListener("kokunu:language", translatePlaceholder);
translatePlaceholder();

initShell();

const pending = takePendingQuestion();
if (pending) {
  textEl.value = pending;
  ask(pending);
}
