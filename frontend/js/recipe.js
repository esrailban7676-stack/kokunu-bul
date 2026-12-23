import { fetchPerfumeRecipe } from "./js/api.js";
import { applyImageFallback } from "./js/image-fallback.js";
import { openReviewsModal } from "./js/reviews-modal.js";
import { initShell, showToast } from "./js/ui-shell.js";

const VALID_SKINS = new Set(["kuru", "karma", "yağlı"]);
const VALID_INTENSITIES = new Set(["hafif", "dengeli", "yoğun"]);
const recipeContainer = document.getElementById("recipeContainer");

function parseParams() {
  const params = new URLSearchParams(window.location.search);
  const rawId = params.get("id") || "";
  const id = /^\d+$/.test(rawId) ? Number(rawId) : 0;
  const rawSkin = params.get("skin") || "";
  const rawIntensity = params.get("intensity") || "";
  return {
    id,
    skin: VALID_SKINS.has(rawSkin) ? rawSkin : "",
    intensity: VALID_INTENSITIES.has(rawIntensity) ? rawIntensity : "",
    invalidSkin: Boolean(rawSkin && !VALID_SKINS.has(rawSkin)),
    invalidIntensity: Boolean(rawIntensity && !VALID_INTENSITIES.has(rawIntensity)),
  };
}

function renderState(message, showHome = true) {
  recipeContainer.replaceChildren();
  const box = document.createElement("div");
  box.className = "state-box";
  const text = document.createElement("p");
  text.textContent = message;
  box.appendChild(text);

  if (showHome) {
    const link = document.createElement("a");
    link.className = "btn btn-primary btn-sm";
    link.href = "/catalog.html";
    link.textContent = "Kataloğa Dön";
    box.appendChild(link);
  }
  recipeContainer.appendChild(box);
}

function buildIntensityBar(label, pct, notesText, toneClass) {
  const row = document.createElement("div");
  row.className = "note-pct-row";

  const header = document.createElement("div");
  header.className = "note-pct-head";
  const lbl = document.createElement("span");
  lbl.textContent = `${label}: ${notesText}`;
  const val = document.createElement("strong");
  val.textContent = `%${pct}`;
  header.append(lbl, val);

  const track = document.createElement("div");
  track.className = "note-pct-track";
  const fill = document.createElement("div");
  fill.className = `note-pct-fill ${toneClass}`;
  fill.style.width = `${pct}%`;
  track.appendChild(fill);

  row.append(header, track);
  return row;
}

function renderRecipe(data, prefs) {
  recipeContainer.replaceChildren();
  const card = document.createElement("article");
  card.className = "recipe-card";

  const hero = document.createElement("div");
  hero.className = "recipe-hero";

  const img = document.createElement("img");
  img.src = data.image_url;
  img.alt = `${data.brand} ${data.name}`;
  img.width = 92;
  img.height = 92;
  applyImageFallback(img, data);

  const info = document.createElement("div");
  const brand = document.createElement("div");
  brand.className = "recipe-brand";
  brand.textContent = `${data.brand} • ${data.gender_style}`;

  const titleRow = document.createElement("div");
  titleRow.className = "recipe-title-row";
  const title = document.createElement("h1");
  title.textContent = data.name;
  const badge = document.createElement("span");
  badge.className = "recipe-conc-badge";
  badge.textContent = data.recommended_concentration || data.concentration;
  titleRow.append(title, badge);

  const summary = document.createElement("p");
  summary.style.margin = "0";
  summary.style.fontSize = "0.9rem";
  summary.style.color = "var(--text-muted)";
  summary.textContent = data.perfumer_summary;

  info.append(brand, titleRow, summary);
  hero.append(img, info);

  const adviceBox = document.createElement("div");
  adviceBox.className = "recipe-advice-box";
  const adviceTitle = document.createElement("strong");
  adviceTitle.textContent = "Parfümcüye Özel Eşleştirme ve Yoğunluk Notu";
  const adviceText = document.createElement("span");
  adviceText.textContent = data.concentration_advice;
  adviceBox.append(adviceTitle, adviceText);

  const barsSection = document.createElement("section");
  const barsTitle = document.createElement("h2");
  barsTitle.style.fontSize = "1.05rem";
  barsTitle.style.margin = "0 0 0.65rem";
  barsTitle.textContent = "Nota Yoğunluk Dağılımı";
  const bars = document.createElement("div");
  bars.className = "note-pct-bars";
  bars.append(
    buildIntensityBar("Üst Nota", data.notes.top_pct, data.notes.top, "is-top"),
    buildIntensityBar("Kalp Nota", data.notes.heart_pct, data.notes.heart, "is-heart"),
    buildIntensityBar("Dip Nota", data.notes.base_pct, data.notes.base, "is-base")
  );
  barsSection.append(barsTitle, bars);

  const altSection = document.createElement("section");
  const altTitle = document.createElement("h2");
  altTitle.style.fontSize = "1.05rem";
  altTitle.style.margin = "0 0 0.65rem";
  altTitle.textContent = "Mağazada Yoksa: En Yakın 3 Alternatif / Muadil";
  const altGrid = document.createElement("div");
  altGrid.className = "recipe-alt-grid";

  (data.alternatives || []).forEach((alt) => {
    const link = document.createElement("a");
    link.className = "recipe-alt-card";
    const nextParams = new URLSearchParams({ id: String(alt.id) });
    if (prefs.skin) nextParams.set("skin", prefs.skin);
    if (prefs.intensity) nextParams.set("intensity", prefs.intensity);
    link.href = `/recipe.html?${nextParams.toString()}`;

    const altBrand = document.createElement("span");
    altBrand.className = "recipe-alt-brand";
    altBrand.textContent = `${alt.brand} • ${alt.price_tier}`;
    const altName = document.createElement("span");
    altName.className = "recipe-alt-name";
    altName.textContent = alt.name;
    const altReason = document.createElement("span");
    altReason.className = "recipe-alt-reason";
    altReason.textContent = alt.pairing_reason;
    link.append(altBrand, altName, altReason);
    altGrid.appendChild(link);
  });
  altSection.append(altTitle, altGrid);

  const cta = document.createElement("div");
  cta.className = "recipe-review-cta";
  const ctaText = document.createElement("span");
  ctaText.style.fontSize = "0.9rem";
  ctaText.textContent = "Bu kokuyu mağazada denedin mi?";
  const reviewBtn = document.createElement("button");
  reviewBtn.type = "button";
  reviewBtn.className = "btn btn-primary btn-sm";
  reviewBtn.textContent = "Bu kokuyu denedim, yorum yaz";
  reviewBtn.addEventListener("click", () => {
    openReviewsModal(
      {
        id: data.perfume_id,
        name: data.name,
        brand: data.brand,
        image_url: data.image_url,
        top_notes: data.notes.top,
        heart_notes: data.notes.heart,
        base_notes: data.notes.base,
        longevity_score: data.longevity_score,
        sillage_score: data.sillage_score,
        seasons: [],
      },
      { onNotify: showToast }
    );
  });
  cta.append(ctaText, reviewBtn);

  card.append(hero, adviceBox, barsSection, altSection, cta);
  recipeContainer.appendChild(card);
}

async function initRecipePage() {
  initShell();
  const prefs = parseParams();
  if (!prefs.id || prefs.invalidSkin || prefs.invalidIntensity) {
    renderState("Geçersiz reçete bağlantısı. Lütfen geçerli bir parfüm seçin.");
    return;
  }

  renderState("Parfümcü reçetesi hazırlanıyor...", false);
  try {
    const data = await fetchPerfumeRecipe(prefs.id, prefs);
    renderRecipe(data, prefs);
  } catch (error) {
    renderState(error?.message || "Reçete yüklenemedi.");
  }
}

initRecipePage();
