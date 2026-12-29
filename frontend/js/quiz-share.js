import { QUIZ_STEPS } from "./quiz-data.js?v=32";

/** Test cevapları adreste sıra numarası olarak taşınır; ad, konum veya koku geçmişi yazılmaz. */
const STEPS = QUIZ_STEPS.filter((step) => step.options);

export function buildShareUrl(data) {
  const answers = STEPS.map((step) => step.options.findIndex((opt) => opt.value === data.criteria?.[step.key]));
  const url = new URL("/quiz.html", window.location.origin);
  if (answers.every((index) => index >= 0)) {
    url.searchParams.set("sonuc", answers.join("-"));
    url.searchParams.set("p", [data.primary, ...(data.alternatives || [])].map((item) => item.id).join("-"));
  }
  return url.toString();
}

/** Paylaşılan adresi test cevaplarına çevirir. Geçersizse null döner. */
export function readSharedAnswers(search = window.location.search) {
  const params = new URLSearchParams(search);
  const parts = (params.get("sonuc") || "").split("-");
  if (parts.length !== STEPS.length) return null;
  const answers = {};
  for (const [index, step] of STEPS.entries()) {
    const option = /^\d$/.test(parts[index]) ? step.options[Number(parts[index])] : null;
    if (!option) return null;
    answers[step.key] = option.value;
  }
  const ids = (params.get("p") || "").split("-").filter((id) => /^\d{1,6}$/.test(id)).map(Number).filter(Boolean);
  return { ...answers, pinned_ids: [...new Set(ids)].slice(0, 3) };
}
