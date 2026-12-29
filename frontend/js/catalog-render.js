import { make, makeButton } from "./dom.js?v=32";
import { applyImageFallback } from "./image-fallback.js?v=32";
import { createKnownAs, createNoteList } from "./perfume-info.js?v=32";
import { formatRatingText } from "./reviews-render.js?v=32";

export const TIER_LABELS = {
  ekonomik: "Ekonomik",
  orta: "Orta",
  lüks: "Lüks",
};

export function renderFilterChips(container, options, activeValue, onSelect) {
  if (!container) return;
  container.replaceChildren();
  options.forEach(([value, label]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const active = activeValue === value;
    btn.className = active ? "filter-pill is-active" : "filter-pill";
    btn.setAttribute("aria-pressed", String(active));
    btn.dataset.filterValue = value;
    btn.textContent = label;
    btn.addEventListener("click", () => onSelect(value));
    container.appendChild(btn);
  });
}

export function renderCatalogSkeletons(container, count = 6) {
  if (!container) return;
  container.replaceChildren();
  for (let i = 0; i < count; i += 1) {
    const skel = document.createElement("div");
    skel.className = "skeleton-card";
    skel.setAttribute("aria-hidden", "true");
    container.appendChild(skel);
  }
}

export function renderCatalogState(container, message, actionLabel, onAction) {
  if (!container) return;
  container.replaceChildren();

  const box = document.createElement("div");
  box.className = "state-box";
  box.style.gridColumn = "1 / -1";

  const text = document.createElement("p");
  text.textContent = message;
  box.appendChild(text);

  if (actionLabel && typeof onAction === "function") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-secondary btn-sm";
    btn.textContent = actionLabel;
    btn.addEventListener("click", onAction);
    box.appendChild(btn);
  }

  container.appendChild(box);
}

const GENDER_LABELS = { kadın: "Kadın", erkek: "Erkek", unisex: "Unisex" };

export function createCatalogCard(perfume, handlers) {
  const card = make("article", "hm-card ct-card");
  const img = make("img", "", "", { alt: "", loading: "lazy", decoding: "async", width: 960, height: 720 });
  applyImageFallback(img, perfume);
  img.src = perfume.image_url;

  const meta = make("div", "hm-card-meta");
  meta.append(
    make("span", "", perfume.brand),
    make("span", "", `${GENDER_LABELS[perfume.gender_style]}, ${TIER_LABELS[perfume.price_tier].toLocaleLowerCase("tr")}`)
  );
  const title = make("h3");
  title.append(make("a", "", perfume.name, { href: perfume.page_url }));

  const rating = make("p", "perfume-rating-chip", formatRatingText(perfume.average_rating, perfume.review_count));
  rating.dataset.ratingBadgeId = String(perfume.id);

  const actions = make("div", "ct-actions");
  const favBtn = makeButton("", () => handlers.onToggleFavorite(perfume), "");
  favBtn.dataset.favButtonId = String(perfume.id);
  favBtn.setAttribute("aria-label", `${perfume.name} favorilerde`);
  const cmpBtn = makeButton("", () => handlers.onToggleCompare(perfume), "");
  cmpBtn.dataset.compareButtonId = String(perfume.id);
  cmpBtn.setAttribute("aria-label", `${perfume.name} karşılaştırmada`);
  actions.append(favBtn, cmpBtn);

  const knownAs = createKnownAs(perfume);
  card.append(
    ...[img, meta, title, knownAs, createNoteList(perfume), perfume.review_count ? rating : null, actions].filter(Boolean)
  );
  return card;
}
