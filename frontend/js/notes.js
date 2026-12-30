import { normalizeText } from "./perfume-search.js?v=40";
import { initShell } from "./ui-shell.js?v=40";

const SEARCH_DEBOUNCE_MS = 300;

/** Nota listesini yazılan ada göre süzer; hem Türkçe adlara hem ekranda görünen ada bakar. */
function initNoteSearch() {
  const input = document.getElementById("noteSearch");
  if (!input) return;
  const empty = document.getElementById("noteEmpty");
  const items = [...document.querySelectorAll(".nt-family li")];
  let timer = null;

  function apply() {
    const query = normalizeText(input.value.trim());
    items.forEach((item) => {
      const names = normalizeText(`${item.dataset.names} ${item.querySelector("strong").textContent}`);
      item.hidden = Boolean(query) && !names.includes(query);
    });
    document.querySelectorAll(".nt-family").forEach((section) => {
      section.hidden = !section.querySelector("li:not([hidden])");
    });
    empty.hidden = items.some((item) => !item.hidden);
  }

  input.addEventListener("input", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(apply, SEARCH_DEBOUNCE_MS);
  });
}

initShell();
initNoteSearch();
