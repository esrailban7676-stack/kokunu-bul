import { QUIZ_STEPS } from "./quiz-data.js?v=40";

/** Test cevapları adreste sıra numarası olarak taşınır; ad, konum, ten rengi veya koku geçmişi yazılmaz. */
const STEPS = QUIZ_STEPS.filter((step) => step.options && !step.private);

/** Cevabın sıra numaraları: tek cevap "2", birden fazla cevap "02". */
function encode(step, value) {
  const indexes = [].concat(value ?? []).map((item) => step.options.findIndex((opt) => opt.value === item));
  return indexes.length && indexes.every((index) => index >= 0) ? indexes.join("") : "";
}

function decode(step, part) {
  if (!/^\d+$/.test(part) || part.length > (step.max || 1)) return null;
  const values = [...new Set(part)].map((digit) => step.options[Number(digit)]?.value);
  if (values.includes(undefined)) return null;
  return step.max ? values : values[0];
}

export function buildShareUrl(data) {
  const answers = STEPS.map((step) => encode(step, data.criteria?.[step.key]));
  const url = new URL("/quiz.html", window.location.origin);
  if (answers.every(Boolean)) {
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
    const value = decode(step, parts[index]);
    if (!value) return null;
    answers[step.key] = value;
  }
  const ids = (params.get("p") || "").split("-").filter((id) => /^\d{1,6}$/.test(id)).map(Number).filter(Boolean);
  return { ...answers, pinned_ids: [...new Set(ids)].slice(0, 3) };
}
