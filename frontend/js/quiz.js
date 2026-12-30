import { requestRecommendation } from "./api.js?v=37";
import { QUIZ_STEPS } from "./quiz-data.js?v=37";
import { countLovedPerfumes, renderHistoryStep } from "./quiz-history.js?v=37";
import { readSharedAnswers } from "./quiz-share.js?v=37";
import { renderRecommendations } from "./results.js?v=37";
import { openReviewsModal } from "./reviews-modal.js?v=37";
import { renderScentIdentityCard } from "./scent-card.js?v=37";
import { getHistoryPayload } from "./scent-history.js?v=37";
import { track } from "./telemetry.js?v=37";
import { initShell, showToast } from "./ui-shell.js?v=37";

const LAST_QUIZ_KEY = "kokunu_bul_last_quiz_v1";

const stepLabel = document.getElementById("stepLabel");
const progressTrack = document.querySelector(".progress-track");
const progressFill = document.getElementById("progressFill");
const questionTitle = document.getElementById("questionTitle");
const questionHint = document.getElementById("questionHint");
const optionsGrid = document.getElementById("optionsGrid");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const quizSection = document.getElementById("quizSection");
const resultsSection = document.getElementById("resultsSection");
const resultsContainer = document.getElementById("resultsContainer");
const retakeBtn = document.getElementById("retakeBtn");

let currentStep = 0;
let answers = {};
let startTracked = false;

function hasAnswer(step) {
  return Boolean(step.max ? answers[step.key]?.length : answers[step.key]);
}

function isChosen(step, value) {
  return step.max ? Boolean(answers[step.key]?.includes(value)) : answers[step.key] === value;
}

/** Seçimi değiştirir. Üst sınır dolduysa false döner. */
function choose(step, value) {
  if (!step.max) {
    answers[step.key] = value;
    return true;
  }
  const current = answers[step.key] || [];
  if (current.includes(value)) {
    answers[step.key] = current.filter((item) => item !== value);
    return true;
  }
  if (value === step.exclusive) {
    answers[step.key] = [value];
    return true;
  }
  const others = current.filter((item) => item !== step.exclusive);
  if (others.length >= step.max) return false;
  answers[step.key] = [...others, value];
  return true;
}

function updateNextButton() {
  const step = QUIZ_STEPS[currentStep];
  const isLast = currentStep === QUIZ_STEPS.length - 1;
  if (step.type === "history") {
    nextBtn.disabled = false;
    nextBtn.textContent = countLovedPerfumes() ? "İleri" : "Yok, geç";
    return;
  }
  nextBtn.disabled = !hasAnswer(step);
  nextBtn.textContent = isLast ? "Kokumu Bul" : "İleri";
}

function renderOptions(step) {
  const buttons = step.options.map((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-card";

    const title = document.createElement("span");
    title.className = "option-title";
    title.textContent = opt.label;

    const sub = document.createElement("span");
    sub.className = "option-sub";
    sub.textContent = opt.sub;

    if (opt.swatch) {
      const swatch = document.createElement("span");
      swatch.className = "option-swatch";
      swatch.style.backgroundColor = opt.swatch;
      swatch.setAttribute("aria-hidden", "true");
      btn.appendChild(swatch);
    }
    btn.append(title, sub);
    btn.addEventListener("click", () => {
      if (!choose(step, opt.value)) {
        showToast(`En fazla ${step.max} seçenek işaretleyebilirsin.`);
        return;
      }
      paint();
      updateNextButton();
    });
    return btn;
  });
  function paint() {
    buttons.forEach((btn, index) => {
      const selected = isChosen(step, step.options[index].value);
      btn.classList.toggle("is-selected", selected);
      btn.setAttribute("aria-pressed", String(selected));
    });
  }
  paint();
  optionsGrid.replaceChildren(...buttons);
}

function renderStep() {
  const step = QUIZ_STEPS[currentStep];
  const isHistory = step.type === "history";

  stepLabel.textContent = `Adım ${currentStep + 1} / ${QUIZ_STEPS.length}`;
  progressFill.style.width = `${((currentStep + 1) / QUIZ_STEPS.length) * 100}%`;
  progressTrack?.setAttribute("aria-valuenow", String(currentStep + 1));
  questionTitle.textContent = step.title;
  questionHint.textContent = step.hint;
  optionsGrid.classList.toggle("is-history", isHistory);
  optionsGrid.classList.toggle("is-multi", Boolean(step.max));
  if (isHistory) renderHistoryStep(optionsGrid, updateNextButton);
  else renderOptions(step);

  prevBtn.classList.toggle("is-hidden", currentStep === 0);
  updateNextButton();
}

function goToStep(index) {
  currentStep = index;
  renderStep();
  window.scrollTo({ top: 0 });
  questionTitle.focus({ preventScroll: true });
}

function saveLastResult(data) {
  try {
    window.localStorage.setItem(
      LAST_QUIZ_KEY,
      JSON.stringify({ data, savedAt: new Date().toISOString() })
    );
  } catch (_err) {
    // Ignore storage errors in private mode
  }
}

function getLastResult() {
  try {
    const raw = window.localStorage.getItem(LAST_QUIZ_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    // Eski sürümün kurgusal parfümlerini içeren kayıt gösterilmez
    return parsed?.data?.primary?.page_url ? parsed.data : null;
  } catch (_err) {
    return null;
  }
}

function displayResults(data) {
  quizSection.classList.add("is-hidden");
  resultsSection.classList.remove("is-hidden");
  renderRecommendations(resultsContainer, data, {
    skinType: data.criteria?.skin_type === "bilmiyorum" ? "" : data.criteria?.skin_type || "",
    intensity: data.criteria?.intensity || "",
    onNotify: showToast,
    onTryNearby: (p) => {
      const query = encodeURIComponent(`${p.brand} ${p.name}`);
      window.location.href = `/stores.html?perfume=${query}`;
    },
    onViewReviews: (p) => openReviewsModal(p, { onNotify: showToast }),
    onFavoriteToggled: (p, added) => {
      showToast(added ? `${p.name} favorilerine eklendi.` : `${p.name} favorilerinden çıkarıldı.`);
    },
  });
  renderScentIdentityCard(resultsContainer, data, showToast);
}

function renderLastQuizShortcut() {
  const saved = getLastResult();
  if (!saved || !quizSection || document.getElementById("lastQuizBanner")) return;
  const banner = document.createElement("div");
  banner.id = "lastQuizBanner";
  banner.className = "last-quiz-banner";
  const text = document.createElement("span");
  text.textContent = `Son keşfin: ${saved.primary.brand} ${saved.primary.name} (%${saved.primary.match_score} uyum)`;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn-secondary btn-sm";
  btn.textContent = "Son Sonucumu Gör";
  btn.addEventListener("click", () => displayResults(saved));
  banner.append(text, btn);
  quizSection.querySelector(".quiz-shell").prepend(banner);
}

async function submitQuiz() {
  quizSection.classList.add("is-hidden");
  resultsSection.classList.remove("is-hidden");
  resultsContainer.replaceChildren();

  const loading = document.createElement("div");
  loading.className = "skeleton-card";
  resultsContainer.appendChild(loading);

  try {
    const history = getHistoryPayload();
    const payload = {
      ...answers,
      ...history,
    };
    const data = await requestRecommendation(payload);
    saveLastResult(data);
    track("test_bitti");
    displayResults(data);
  } catch (error) {
    resultsContainer.replaceChildren();
    const box = document.createElement("div");
    box.className = "state-box";
    const msg = document.createElement("p");
    msg.textContent = error?.message || "Öneriler hesaplanırken bir sorun oluştu. Lütfen tekrar dene.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn btn-secondary";
    retry.textContent = "Tekrar Dene";
    retry.addEventListener("click", submitQuiz);
    box.append(msg, retry);
    resultsContainer.appendChild(box);
  }
}

function setupControls() {
  prevBtn?.addEventListener("click", () => {
    if (currentStep > 0) {
      goToStep(currentStep - 1);
    }
  });

  nextBtn?.addEventListener("click", () => {
    const step = QUIZ_STEPS[currentStep];
    if (step.type !== "history" && !hasAnswer(step)) return;
    if (currentStep < QUIZ_STEPS.length - 1) {
      if (!startTracked) {
        startTracked = true;
        track("test_basladi");
      }
      goToStep(currentStep + 1);
    } else {
      submitQuiz();
    }
  });

  retakeBtn?.addEventListener("click", () => {
    currentStep = 0;
    answers = {};
    resultsSection.classList.add("is-hidden");
    quizSection.classList.remove("is-hidden");
    renderStep();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

/** Paylaşılan bağlantı: arkadaşının sonucunu gösterir, bu tarayıcıdaki kayıtlara dokunmaz. */
async function showSharedResult(shared) {
  quizSection.classList.add("is-hidden");
  resultsSection.classList.remove("is-hidden");
  const loading = document.createElement("div");
  loading.className = "skeleton-card";
  resultsContainer.replaceChildren(loading);
  try {
    displayResults(await requestRecommendation(shared));
    document.getElementById("resultsTitle").textContent = "Seninle paylaşılan sonuç";
    const notice = document.getElementById("sharedNotice");
    const text = document.createElement("span");
    text.textContent = "Bir arkadaşın koku kimliğini seninle paylaştı. Seninki hangisi?";
    const start = document.createElement("a");
    start.className = "hm-btn";
    start.href = "/quiz.html";
    start.textContent = "Kendi Kokumu Bul";
    notice.replaceChildren(text, start);
    notice.classList.remove("is-hidden");
    retakeBtn.classList.add("is-hidden");
  } catch (_err) {
    window.location.replace("/quiz.html");
  }
}

/** Ana ekrandaki ruh hali kartından gelindiyse ilk soruyu yanıtlanmış olarak başlatır. */
function applyPresetFamily() {
  const preset = new URLSearchParams(window.location.search).get("koku");
  const [firstStep] = QUIZ_STEPS;
  if (!firstStep.options.some((opt) => opt.value === preset)) return;
  answers[firstStep.key] = [preset];
  currentStep = 1;
}

initShell({
  onFavoriteRemoved: (removedId) => {
    document.querySelectorAll(`[data-fav-button-id="${removedId}"]`).forEach((btn) => {
      btn.classList.remove("is-active");
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = "Favorilere Ekle";
    });
  },
});
window.addEventListener("kokunu:synced", () => {
  if (QUIZ_STEPS[currentStep].type === "history") renderStep();
});
setupControls();
const sharedAnswers = readSharedAnswers();
if (sharedAnswers) {
  showSharedResult(sharedAnswers);
} else {
  applyPresetFamily();
  renderLastQuizShortcut();
  renderStep();
}
