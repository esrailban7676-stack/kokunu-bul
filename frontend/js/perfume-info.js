/** Kurgusal parfümler için "Bilinen benzeri" satırı. Gerçek parfümlerde null döner. */
export function createKnownAs(perfume) {
  if (!perfume.known_as) return null;
  const line = document.createElement("p");
  line.className = "known-as";
  const name = document.createElement("strong");
  name.textContent = perfume.known_as;
  line.append("Bilinen benzeri: ", name);
  return line;
}

/** Parfümün içindekileri üst, kalp ve dip notalarıyla listeler. */
export function createNoteList(perfume) {
  const list = document.createElement("dl");
  list.className = "note-list";
  [
    ["Üst", perfume.top_notes],
    ["Kalp", perfume.heart_notes],
    ["Dip", perfume.base_notes],
  ].forEach(([label, notes]) => {
    const term = document.createElement("dt");
    term.textContent = label;
    const value = document.createElement("dd");
    value.textContent = notes;
    list.append(term, value);
  });
  return list;
}
