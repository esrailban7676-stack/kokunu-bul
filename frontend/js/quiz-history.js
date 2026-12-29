import { fetchPerfumes } from "./api.js?v=31";
import { searchPerfumes } from "./perfume-search.js?v=31";
import { getScentHistory, setPerfumeReaction } from "./scent-history.js?v=31";

const RESULT_COUNT = 5;
const SEARCH_DEBOUNCE_MS = 200;

let catalogPromise = null;

function loadCatalog() {
  catalogPromise ||= fetchPerfumes({ limit: 300 })
    .then((res) => res.items || [])
    .catch((error) => {
      catalogPromise = null;
      throw error;
    });
  return catalogPromise;
}

export function countLovedPerfumes() {
  return Object.values(getScentHistory()).filter((reaction) => reaction !== "disliked").length;
}

function perfumeTitle(perfume) {
  return perfume.known_as ? perfume.name : `${perfume.brand} ${perfume.name}`;
}

/** "Daha önce kullanıp sevdiğin parfüm" adımını çizer. */
export function renderHistoryStep(container, onChange) {
  const label = document.createElement("label");
  label.className = "qz-label";
  label.htmlFor = "historySearch";
  label.textContent = "Parfümün adı";
  const input = document.createElement("input");
  Object.assign(input, {
    id: "historySearch",
    className: "qz-input",
    type: "search",
    maxLength: 80,
    autocomplete: "off",
    placeholder: "Örneğin Sauvage, Black Opium",
  });
  const results = document.createElement("div");
  results.className = "qz-found is-hidden";
  const message = document.createElement("p");
  message.className = "qz-message is-hidden";
  message.setAttribute("role", "status");
  const pickedWrap = document.createElement("div");
  pickedWrap.className = "qz-picked";
  container.replaceChildren(label, input, results, message, pickedWrap);

  let timer = null;

  function showMessage(text) {
    message.textContent = text;
    message.classList.toggle("is-hidden", !text);
  }

  function renderPicked(catalog) {
    const history = getScentHistory();
    const picked = catalog.filter((p) => history[p.id] && history[p.id] !== "disliked");
    pickedWrap.replaceChildren();
    onChange();
    if (!picked.length) return;
    const title = document.createElement("h2");
    title.textContent = "Sevdiklerin";
    const row = document.createElement("div");
    row.className = "qz-chips";
    picked.forEach((perfume) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "qz-chip";
      chip.textContent = `${perfumeTitle(perfume)} ×`;
      chip.setAttribute("aria-label", `${perfumeTitle(perfume)} seçimini kaldır`);
      chip.addEventListener("click", () => {
        setPerfumeReaction(perfume.id, "");
        renderPicked(catalog);
        input.focus();
      });
      row.appendChild(chip);
    });
    pickedWrap.append(title, row);
  }

  function renderResults(catalog) {
    const query = input.value.trim();
    const history = getScentHistory();
    const found = searchPerfumes(catalog, query, RESULT_COUNT + 5)
      .filter((p) => !history[p.id] || history[p.id] === "disliked")
      .slice(0, RESULT_COUNT);
    results.classList.toggle("is-hidden", !found.length);
    showMessage(
      query.length > 1 && !found.length
        ? "Bu parfüm listemizde yok. Sevdiğin bir notasını yaz, örneğin vanilya ya da lavanta."
        : ""
    );
    results.replaceChildren(
      ...found.map((perfume) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "qz-result";
        const img = document.createElement("img");
        Object.assign(img, { src: perfume.image_url, alt: "", width: 56, height: 64, loading: "lazy" });
        const text = document.createElement("span");
        const name = document.createElement("strong");
        name.textContent = perfumeTitle(perfume);
        const sub = document.createElement("span");
        sub.textContent = perfume.known_as
          ? `Bilinen benzeri: ${perfume.known_as}`
          : `${perfume.top_notes.split(",")[0]}, ${perfume.heart_notes.split(",")[0]}, ${perfume.base_notes.split(",")[0]}`;
        text.append(name, sub);
        const add = document.createElement("span");
        add.className = "qz-add";
        add.textContent = "Ekle";
        btn.append(img, text, add);
        btn.addEventListener("click", () => {
          setPerfumeReaction(perfume.id, "loved");
          input.value = "";
          renderResults(catalog);
          renderPicked(catalog);
          input.focus();
        });
        return btn;
      })
    );
  }

  input.addEventListener("input", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      loadCatalog()
        .then(renderResults)
        .catch((error) => showMessage(error.message));
    }, SEARCH_DEBOUNCE_MS);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      results.querySelector("button")?.click();
    }
  });

  loadCatalog()
    .then((catalog) => input.isConnected && renderPicked(catalog))
    .catch((error) => showMessage(error.message));
}
