import { fetchPerfumes } from "./api.js?v=30";

const PER_BRAND = 4;
const GENDER_LABELS = { "kadın": "Kadın", erkek: "Erkek", unisex: "Unisex" };
let catalogRequest = null;
let renderSeq = 0;

/** Katalog bir kez istenir; istek başarısızsa sonraki il seçiminde yeniden denenir. */
function loadCatalog() {
  catalogRequest ||= fetchPerfumes(0).catch((error) => {
    catalogRequest = null;
    throw error;
  });
  return catalogRequest;
}

/** Kadın ve erkek kokuları dönüşümlü sıralanır ki ilk dört kartta ikisi de görünsün. */
export function pickMixed(items, limit = PER_BRAND) {
  const women = items.filter((item) => item.gender_style === "kadın");
  const others = items.filter((item) => item.gender_style !== "kadın");
  const mixed = [];
  while (women.length || others.length) mixed.push(...women.splice(0, 1), ...others.splice(0, 1));
  return mixed.slice(0, limit);
}

function createPerfumeLink(perfume) {
  const link = document.createElement("a");
  link.className = "try-card";
  link.href = `/parfum/p-${perfume.id}`;
  const image = document.createElement("img");
  Object.assign(image, { src: perfume.image_url, alt: "", loading: "lazy", width: 72, height: 72 });
  const text = document.createElement("span");
  const name = document.createElement("strong");
  name.textContent = perfume.name;
  const kind = document.createElement("small");
  kind.textContent = `${GENDER_LABELS[perfume.gender_style]}: ${perfume.heart_notes.split(", ").slice(0, 2).join(", ")}`;
  text.append(name, kind);
  link.append(image, text);
  return link;
}

function createBrandGroup(brand, perfumes) {
  const group = document.createElement("div");
  group.className = "try-brand";
  const head = document.createElement("div");
  head.className = "try-brand-head";
  const title = document.createElement("h4");
  title.textContent = brand;
  const all = document.createElement("a");
  all.href = `/catalog.html?q=${encodeURIComponent(brand)}`;
  all.textContent = `Hepsini gör (${perfumes.length})`;
  all.setAttribute("aria-label", `${brand} parfümlerinin hepsini katalogda gör`);
  head.append(title, all);
  const grid = document.createElement("div");
  grid.className = "try-grid";
  grid.append(...pickMixed(perfumes).map(createPerfumeLink));
  group.append(head, grid);
  return group;
}

/** Seçilen ilde mağazası olan markaların katalogdaki parfümlerini gösterir. */
export async function renderProvincePerfumes(section, province) {
  const seq = ++renderSeq;
  const block = section.querySelector("[data-try]");
  const list = section.querySelector("[data-try-list]");
  try {
    const { items } = await loadCatalog();
    if (seq !== renderSeq) return;
    const brands = [...new Set(province.shops.map(([brand]) => brand))];
    const groups = brands
      .map((brand) => [brand, items.filter((item) => item.brand === brand)])
      .filter(([, perfumes]) => perfumes.length)
      .map(([brand, perfumes]) => createBrandGroup(brand, perfumes));
    list.replaceChildren(...groups);
    block.classList.toggle("is-hidden", !groups.length);
  } catch (_err) {
    if (seq === renderSeq) block.classList.add("is-hidden");
  }
}
