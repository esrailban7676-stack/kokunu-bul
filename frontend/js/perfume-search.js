/** Büyük/küçük harf, Türkçe karakter ve aksan farklarını aramada eşitler. */
export function normalizeText(text) {
  return String(text || "")
    .replace(/[İIı]/g, "i")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "'");
}

/** Ada göre eşleşenler önce, notaya göre eşleşenler sonra gelir. */
export function searchPerfumes(catalog, rawQuery, limit) {
  const query = normalizeText(rawQuery.trim());
  if (!query) return [];
  return catalog
    .map((perfume, order) => {
      const title = normalizeText(`${perfume.brand} ${perfume.name}`);
      const known = normalizeText(perfume.known_as);
      const notes = normalizeText(
        [perfume.top_notes, perfume.heart_notes, perfume.base_notes, ...(perfume.floral_tags || [])].join(" ")
      );
      const startsWord = (text) => ` ${text}`.includes(` ${query}`);
      let rank = 9;
      if (startsWord(title)) rank = 0;
      else if (startsWord(known)) rank = 1;
      else if (title.includes(query) || known.includes(query)) rank = 2;
      else if (startsWord(notes)) rank = 3;
      else if (notes.includes(query)) rank = 4;
      return { perfume, rank, order };
    })
    .filter((item) => item.rank < 9)
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .slice(0, limit)
    .map((item) => item.perfume);
}
