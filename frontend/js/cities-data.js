import { PROVINCES } from "./province-shops.js?v=31";

export const TURKISH_LOCATIONS = [
  { id: "ist-kadikoy", label: "İstanbul / Kadıköy", lat: 40.9884, lng: 29.0296 },
  { id: "ist-besiktas", label: "İstanbul / Beşiktaş", lat: 41.0430, lng: 29.0074 },
  { id: "ist-sisli", label: "İstanbul / Şişli (Nişantaşı)", lat: 41.0522, lng: 28.9905 },
  { id: "ist-beyoglu", label: "İstanbul / Beyoğlu", lat: 41.0338, lng: 28.9779 },
  { id: "ist-bakirkoy", label: "İstanbul / Bakırköy", lat: 40.9780, lng: 28.8721 },
  { id: "ist-uskudar", label: "İstanbul / Üsküdar", lat: 41.0235, lng: 29.0156 },
  { id: "ank-cankaya", label: "Ankara / Çankaya", lat: 39.9035, lng: 32.8597 },
  { id: "ank-kizilay", label: "Ankara / Kızılay", lat: 39.9208, lng: 32.8541 },
  { id: "ank-yenimahalle", label: "Ankara / Yenimahalle", lat: 39.9511, lng: 32.8315 },
  { id: "izm-konak", label: "İzmir / Konak (Alsancak)", lat: 38.4362, lng: 27.1436 },
  { id: "izm-karsiyaka", label: "İzmir / Karşıyaka", lat: 38.4602, lng: 27.1100 },
  { id: "izm-bornova", label: "İzmir / Bornova", lat: 38.4561, lng: 27.2134 },
  { id: "brs-nilufer", label: "Bursa / Nilüfer", lat: 40.2130, lng: 28.9850 },
  { id: "brs-osmangazi", label: "Bursa / Osmangazi", lat: 40.2000, lng: 29.0550 },
  { id: "ant-muratpasa", label: "Antalya / Muratpaşa", lat: 36.8841, lng: 30.7056 },
  { id: "ant-konyaalti", label: "Antalya / Konyaaltı", lat: 36.8794, lng: 30.6632 },
  { id: "esk-tepebasi", label: "Eskişehir / Tepebaşı", lat: 39.7824, lng: 30.5113 },
  { id: "ada-seyhan", label: "Adana / Seyhan", lat: 37.0017, lng: 35.3289 },
  { id: "gaz-sehitkamil", label: "Gaziantep / Şehitkamil", lat: 37.0699, lng: 37.3679 },
  { id: "kon-selcuklu", label: "Konya / Selçuklu", lat: 37.9017, lng: 32.4959 },
  { id: "trb-ortahisar", label: "Trabzon / Ortahisar", lat: 41.0027, lng: 39.7168 },
  { id: "mer-yenisehir", label: "Mersin / Yenişehir", lat: 36.7875, lng: 34.5882 },
  { id: "sam-atakum", label: "Samsun / Atakum", lat: 41.3263, lng: 36.2775 },
];

/** Listede ilçesi bulunmayan iller de günlük öneride seçilebilsin diye il merkezleri eklenir. */
const listed = new Set(TURKISH_LOCATIONS.map((item) => item.label.split(" / ")[0]));
PROVINCES.filter((item) => !listed.has(item.name)).forEach(({ name, lat, lng }) => {
  TURKISH_LOCATIONS.push({ id: `il-${name}`, label: name, lat, lng });
});

export function filterLocations(query) {
  const normalized = (query || "").trim().toLocaleLowerCase("tr-TR");
  if (!normalized) {
    return TURKISH_LOCATIONS.slice(0, 12);
  }
  return TURKISH_LOCATIONS.filter((loc) =>
    loc.label.toLocaleLowerCase("tr-TR").includes(normalized)
  );
}
