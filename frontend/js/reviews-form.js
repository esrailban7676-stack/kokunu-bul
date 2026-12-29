import { submitPerfumeReview } from "./api.js?v=31";
import { getUser } from "./session.js?v=31";

const RATING_LABELS = { 1: "Zayıf", 2: "Orta Altı", 3: "Dengeli", 4: "Çok İyi", 5: "Mükemmel" };

export function createStarPicker(labelText, fieldName, initialValue, onChange) {
  let current = initialValue;
  const wrapper = document.createElement("div");
  wrapper.className = "form-field";

  const labelRow = document.createElement("div");
  labelRow.className = "form-label-row";
  labelRow.textContent = labelText;

  const picker = document.createElement("div");
  picker.className = "star-picker";
  picker.setAttribute("role", "radiogroup");
  picker.setAttribute("aria-label", labelText);

  const valueText = document.createElement("span");
  valueText.className = "star-value-text";

  const buttons = [];
  const paint = (previewValue) => {
    const activeVal = previewValue || current;
    buttons.forEach((btn, idx) => {
      const score = idx + 1;
      btn.classList.toggle("is-filled", score <= activeVal);
      btn.setAttribute("aria-pressed", String(score === current));
    });
    valueText.textContent = `${activeVal}/5 • ${RATING_LABELS[activeVal] || ""}`;
  };

  for (let score = 1; score <= 5; score += 1) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "star-btn";
    btn.dataset.field = fieldName;
    btn.dataset.score = String(score);
    btn.setAttribute("aria-label", `${labelText}: ${score} yıldız`);
    btn.textContent = "★";
    btn.addEventListener("mouseenter", () => paint(score));
    btn.addEventListener("mouseleave", () => paint(0));
    btn.addEventListener("click", () => { current = score; onChange(score); paint(0); });
    buttons.push(btn);
    picker.appendChild(btn);
  }

  picker.appendChild(valueText);
  paint(0);
  wrapper.append(labelRow, picker);
  return {
    element: wrapper,
    reset(nextVal = initialValue) { current = nextVal; onChange(nextVal); paint(0); },
  };
}

function makeField(labelText, inputEl, htmlFor) {
  const field = document.createElement("div");
  field.className = "form-field";
  const label = document.createElement("label");
  label.className = "form-label-row";
  label.htmlFor = htmlFor;
  label.textContent = labelText;
  field.append(label, inputEl);
  return field;
}

export function createReviewForm(perfumeId, { onCreated, onNotify } = {}) {
  const state = { rating: 5, longevity_rating: 4, sillage_rating: 4 };
  const form = document.createElement("form");
  form.className = "review-form-card";
  form.noValidate = true;

  const heading = document.createElement("h3");
  heading.className = "review-form-title";
  heading.textContent = "Deneyimini Paylaş";

  const authorInput = document.createElement("input");
  Object.assign(authorInput, {
    id: "reviewAuthorInput", type: "text", className: "review-input",
    minLength: 2, maxLength: 40, required: true, placeholder: "Örn. Selin K.", value: getUser()?.name || "",
  });

  const skinSelect = document.createElement("select");
  Object.assign(skinSelect, { id: "reviewSkinSelect", className: "review-input" });
  [["kuru", "Kuru Cilt"], ["karma", "Karma Cilt"], ["yağlı", "Yağlı Cilt"]].forEach(([v, t]) => {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = t;
    skinSelect.appendChild(opt);
  });

  const grid = document.createElement("div");
  grid.className = "review-form-grid";
  grid.append(
    makeField("Adın veya Rumuzun", authorInput, "reviewAuthorInput"),
    makeField("Cilt Tipin", skinSelect, "reviewSkinSelect")
  );

  const overallPicker = createStarPicker("Genel Puan", "rating", 5, (v) => { state.rating = v; });
  const longevityPicker = createStarPicker("Kalıcılık", "longevity_rating", 4, (v) => { state.longevity_rating = v; });
  const sillagePicker = createStarPicker("Yayılım", "sillage_rating", 4, (v) => { state.sillage_rating = v; });

  const commentField = document.createElement("div");
  commentField.className = "form-field";
  const commentLabelRow = document.createElement("div");
  commentLabelRow.className = "form-label-row";
  const commentLabel = document.createElement("label");
  commentLabel.htmlFor = "reviewCommentInput";
  commentLabel.textContent = "Yorumun (en az 10 karakter)";
  const counterEl = document.createElement("span");
  counterEl.className = "char-counter";
  counterEl.textContent = "0 / 500";
  commentLabelRow.append(commentLabel, counterEl);

  const commentInput = document.createElement("textarea");
  Object.assign(commentInput, {
    id: "reviewCommentInput", className: "review-textarea", minLength: 10, maxLength: 500,
    required: true, placeholder: "Kalıcılığı, yayılımı ve tenindeki hissini kısaca anlat...",
  });
  commentInput.addEventListener("input", () => {
    const len = commentInput.value.length;
    counterEl.textContent = `${len} / 500`;
    counterEl.classList.toggle("is-warn", len > 460);
  });
  commentField.append(commentLabelRow, commentInput);

  const honeypot = document.createElement("input");
  Object.assign(honeypot, {
    type: "text", name: "website", className: "hp-field", tabIndex: -1, autocomplete: "off",
  });
  honeypot.setAttribute("aria-hidden", "true");

  const feedback = document.createElement("div");
  feedback.className = "form-feedback";
  feedback.setAttribute("role", "alert");

  const submitBtn = document.createElement("button");
  submitBtn.type = "submit";
  submitBtn.className = "btn btn-primary";
  submitBtn.textContent = "Yorumu Gönder";

  const showFeedback = (type, msg) => {
    feedback.className = `form-feedback is-${type}`;
    feedback.textContent = msg;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    feedback.className = "form-feedback";
    feedback.textContent = "";
    const author = authorInput.value.trim();
    const comment = commentInput.value.trim();

    if (author.length < 2 || author.length > 40) {
      showFeedback("error", "Ad veya rumuz 2 ile 40 karakter arasında olmalıdır.");
      return authorInput.focus();
    }
    if (comment.length < 10 || comment.length > 500) {
      showFeedback("error", "Yorum metni 10 ile 500 karakter arasında olmalıdır.");
      return commentInput.focus();
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Gönderiliyor...";
    try {
      const result = await submitPerfumeReview(perfumeId, {
        author_name: author, rating: state.rating, longevity_rating: state.longevity_rating,
        sillage_rating: state.sillage_rating, skin_type: skinSelect.value,
        comment, website: honeypot.value,
      });
      authorInput.value = getUser()?.name || "";
      commentInput.value = "";
      honeypot.value = "";
      counterEl.textContent = "0 / 500";
      overallPicker.reset(5);
      longevityPicker.reset(4);
      sillagePicker.reset(4);
      showFeedback("success", "Yorumun başarıyla eklendi. Katkın için teşekkürler!");
      onNotify?.("Yorumun yayınlandı.");
      onCreated?.(result);
    } catch (error) {
      showFeedback("error", error.message || "Yorum gönderilirken bir hata oluştu.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Yorumu Gönder";
    }
  });

  form.append(
    heading, grid, overallPicker.element, longevityPicker.element, sillagePicker.element,
    commentField, honeypot, feedback, submitBtn
  );
  return form;
}
