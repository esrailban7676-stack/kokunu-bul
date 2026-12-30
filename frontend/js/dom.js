import { getLocale } from "./i18n.js?v=41";

/** Kısa öğe oluşturucu. Metin her zaman textContent ile yazılır, HTML olarak yorumlanmaz. */
export function make(tag, className = "", text = "", props = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return Object.assign(node, props);
}

export function makeButton(text, onClick, className = "btn btn-secondary btn-sm") {
  const button = make("button", className, text, { type: "button" });
  button.addEventListener("click", onClick);
  return button;
}

/** İlk tıklamada onay ister; ikinci tıklamada işlemi yapar. */
export function makeConfirmButton(text, confirmText, onConfirm) {
  let armed = false;
  let timer = null;
  const button = makeButton(text, async () => {
    window.clearTimeout(timer);
    if (!armed) {
      armed = true;
      button.textContent = confirmText;
      timer = window.setTimeout(() => {
        armed = false;
        button.textContent = text;
      }, 4000);
      return;
    }
    button.disabled = true;
    await onConfirm();
    armed = false;
    button.disabled = false;
    button.textContent = text;
  });
  return button;
}

export function formatDay(value) {
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(getLocale(), { day: "numeric", month: "long", year: "numeric" });
}
