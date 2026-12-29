const IMG = "/assets/perfumes/";

/** Girişteki koku aileleri. Renkler css/home.css içinde `key` ile eşleşir. */
export const SCENT_FAMILIES = [
  { key: "floral", label: "Çiçeksi", color: "#F5B5C4", image: `${IMG}floral-rose.webp`, example: "Chloé Eau de Parfum", query: "Chloé", notes: "Gül, şakayık, yasemin" },
  { key: "citrus", label: "Narenciye", color: "#F9D84E", image: `${IMG}citrus-fresh.webp`, example: "Acqua di Parma Colonia", query: "Colonia", notes: "Limon, bergamot, neroli" },
  { key: "marine", label: "Deniz", color: "#93CBEA", image: `${IMG}marine-blue.webp`, example: "Giorgio Armani Acqua di Giò", query: "Acqua di Giò", notes: "Deniz tuzu, greyfurt, sedir" },
  { key: "aromatic", label: "Aromatik", color: "#CDB3EE", image: `${IMG}lavender-mist.webp`, example: "Caron Pour Un Homme", query: "Pour Un Homme de Caron", notes: "Lavanta, adaçayı, biberiye" },
  { key: "spicy", label: "Baharatlı", color: "#F59A70", image: `${IMG}spiced-amber.webp`, example: "Viktor&Rolf Spicebomb", query: "Spicebomb", notes: "Tarçın, biber, amber" },
  { key: "gourmand", label: "Gurme", color: "#BCDB9B", image: `${IMG}pistachio-cream.webp`, example: "Kayali Yum Pistachio Gelato", query: "Yum Pistachio", notes: "Vanilya, fıstık, karamel" },
];

export const SEASON_TITLES = {
  "": "Her mevsimin kokuları",
  kış: "Kışın kokuları",
  ilkbahar: "İlkbaharın kokuları",
  yaz: "Yazın kokuları",
  sonbahar: "Sonbaharın kokuları",
};

export function getCurrentSeason(date = new Date()) {
  return ["kış", "ilkbahar", "yaz", "sonbahar"][Math.floor(((date.getMonth() + 1) % 12) / 3)];
}

/** Aynı görseli paylaşan parfümlerden yalnızca ilkini alır; vitrin tekrara düşmez. */
export function pickDistinctImages(items, count) {
  const seen = new Set();
  return items
    .filter((item) => !seen.has(item.image_url) && seen.add(item.image_url))
    .slice(0, count);
}

/** Kadın, erkek ve unisex parfümleri sırayla alır; "Herkes" seçiminde vitrin dengeli olur. */
export function pickMixed(items, count) {
  const groups = ["kadın", "erkek", "unisex"].map((style) =>
    pickDistinctImages(items.filter((item) => item.gender_style === style), count)
  );
  const mixed = [];
  for (let i = 0; i < count; i += 1) {
    groups.forEach((group) => group[i] && mixed.push(group[i]));
  }
  return mixed.slice(0, count);
}
