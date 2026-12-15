import { requestRecommendation } from "./api.js";
import { renderFavoritesDrawer, updateFavoriteBadges } from "./favorites.js";
import { QUIZ_STEPS } from "./quiz-data.js";
import { renderRecommendations } from "./results.js";

const stepLabel = document.getElementById("stepLabel");
const progressPercent = document.getElementById("progressPercent");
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
const toastEl = document.getElementById("toast");
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
const drawerBackdrop = document.getElementById("favoritesDrawer");
const drawerList = document.getElementById("favoritesList");
const closeDrawerBtn = document.getElementById("closeFavoritesBtn");

let currentStep = 0;
let answers = {};
let toastTimer = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("is-visible"), 3200);
}

function renderStep() {
  const step = QUIZ_STEPS[currentStep];
  const pct = Math.round(((currentStep + 1) / QUIZ_STEPS.length) * 100);

  stepLabel.textContent = `Adım ${currentStep + 1} / ${QUIZ_STEPS.length}`;
  progressPercent.textContent = `%${pct}`;
  progressFill.style.width = `${pct}%`;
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

async function submitQuiz() {
  quizSection.classList.add("is-hidden");
  resultsSection.classList.remove("is-hidden");
  resultsContainer.replaceChildren();

  const loading = document.createElement("div");
  loading.className = "skeleton-card";
  resultsContainer.appendChild(loading);

  try {
    const data = await requestRecommendation(answers);
    renderRecommendations(resultsContainer, data, {
      onTryNearby: (p) => showToast(`${p.name} için yakındaki parfümcüler haritası Faz 3'te açılacak.`),
      onViewReviews: (p) => showToast(`${p.name} kullanıcı yorumları Faz 4'te eklenecek.`),
      onFavoriteToggled: (p, added) => {
        showToast(added ? `${p.name} favorilere eklendi.` : `${p.name} favorilerden çıkarıldı.`);
      },
    });
  } catch (_error) {
    resultsContainer.replaceChildren();
    const box = document.createElement("div");
    box.className = "state-box";
    const msg = document.createElement("p");
    msg.textContent = "Öneriler hesaplanırken bir sorun oluştu. Lütfen tekrar dene.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn btn-secondary";
    retry.textContent = "Tekrar Dene";
    retry.addEventListener("click", submitQuiz);
    box.append(msg, retry);
    resultsContainer.appendChild(box);
  }
}

function openFavorites() {
  renderFavoritesDrawer(drawerList, (removedId) => {
    document.querySelectorAll(`[data-fav-button-id="${removedId}"]`).forEach((btn) => {
      btn.classList.remove("is-active");
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = "♡ Favorilere Ekle";
    });
  });
  drawerBackdrop?.classList.add("is-open");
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

  menuToggle?.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  document.querySelectorAll("[data-open-favorites]").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.preventDefault();
      openFavorites();
    });
  });

  document.querySelectorAll("[data-nav-soon]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      showToast("Yakındaki parfümcüler haritası Faz 3 kapsamında eklenecek.");
    });
  });

  closeDrawerBtn?.addEventListener("click", () => drawerBackdrop?.classList.remove("is-open"));
  drawerBackdrop?.addEventListener("click", (event) => {
    if (event.target === drawerBackdrop) drawerBackdrop.classList.remove("is-open");
  });
}

updateFavoriteBadges();
setupControls();
renderStep();
