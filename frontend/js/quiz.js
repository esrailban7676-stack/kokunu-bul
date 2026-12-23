import { requestRecommendation } from "./api.js";
import { QUIZ_STEPS } from "./quiz-data.js";
import { renderRecommendations } from "./results.js";
import { openReviewsModal } from "./reviews-modal.js";
import { renderScentIdentityCard } from "./scent-card.js";
import { getHistoryPayload } from "./scent-history.js";
import { initShell, showToast } from "./ui-shell.js";

const LAST_QUIZ_KEY = "kokunu_bul_last_quiz_v1";

const stepLabel = document.getElementById("stepLabel");
const progressPercent = document.getElementById("progressPercent");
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

function renderStep() {
  const step = QUIZ_STEPS[currentStep];
  const pct = Math.round(((currentStep + 1) / QUIZ_STEPS.length) * 100);

  stepLabel.textContent = `Adım ${currentStep + 1} / ${QUIZ_STEPS.length}`;
  progressPercent.textContent = `%${pct}`;
  progressFill.style.width = `${pct}%`;
  progressTrack?.setAttribute("aria-valuenow", String(pct));
  questionTitle.textContent = step.title;
  questionHint.textContent = step.hint;

  optionsGrid.replaceChildren();
  const selectedVal = answers[step.key];

  step.options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const isSelected = selectedVal === opt.value;
    btn.className = isSelected ? "option-card is-selected" : "option-card";
    btn.setAttribute("aria-pressed", String(isSelected));

    const title = document.createElement("span");
    title.className = "option-title";
    title.textContent = opt.label;

    const sub = document.createElement("span");
    sub.className = "option-sub";
    sub.textContent = opt.sub;

    btn.append(title, sub);
    btn.addEventListener("click", () => {
      answers[step.key] = opt.value;
      renderStep();
    });
    optionsGrid.appendChild(btn);
  });

  prevBtn.disabled = currentStep === 0;
  nextBtn.disabled = !answers[step.key];
  nextBtn.textContent = currentStep === QUIZ_STEPS.length - 1 ? "Kokumu Bul" : "İleri";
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
    return parsed?.data?.primary ? parsed.data : null;
  } catch (_err) {
    return null;
  }
}

function displayResults(data) {
  quizSection.classList.add("is-hidden");
  resultsSection.classList.remove("is-hidden");
  renderRecommendations(resultsContainer, data, {
    skinType: answers.skin_type || "",
    onNotify: showToast,
    onTryNearby: (p) => {
      const query = encodeURIComponent(`${p.brand} ${p.name}`);
      window.location.href = `/stores.html?perfume=${query}`;
    },
    onViewReviews: (p) => openReviewsModal(p, { onNotify: showToast }),
    onFavoriteToggled: (p, added) => {
      showToast(added ? `${p.name} gardırobuna eklendi.` : `${p.name} gardırobundan çıkarıldı.`);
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
  quizSection.prepend(banner);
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
      currentStep -= 1;
      renderStep();
    }
  });

  nextBtn?.addEventListener("click", () => {
    if (!answers[QUIZ_STEPS[currentStep].key]) return;
    if (currentStep < QUIZ_STEPS.length - 1) {
      currentStep += 1;
      renderStep();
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

initShell({
  onFavoriteRemoved: (removedId) => {
    document.querySelectorAll(`[data-fav-button-id="${removedId}"]`).forEach((btn) => {
      btn.classList.remove("is-active");
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = "♡ Favorilere Ekle";
    });
  },
});
setupControls();
renderLastQuizShortcut();
renderStep();
