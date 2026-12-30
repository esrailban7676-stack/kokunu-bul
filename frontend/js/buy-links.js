import { track } from "./telemetry.js?v=39";

/** Canlı fiyat tutulmaz; mağazalarda bu parfümü arayan bağlantılar verilir. */
const SHOPS = [
  ["Google Alışveriş", (q) => `https://www.google.com/search?udm=28&q=${q}`],
  ["Trendyol", (q) => `https://www.trendyol.com/sr?q=${q}`],
  ["Hepsiburada", (q) => `https://www.hepsiburada.com/ara?q=${q}`],
];

export function fillBuyLinks(container, perfume) {
  const query = encodeURIComponent(`${perfume.brand} ${perfume.name} parfüm`);
  container.replaceChildren(
    ...SHOPS.map(([label, build]) => {
      const link = document.createElement("a");
      Object.assign(link, { href: build(query), target: "_blank", rel: "noopener nofollow", textContent: label });
      link.setAttribute("aria-label", `${perfume.brand} ${perfume.name} için ${label} sonuçlarını yeni sekmede aç`);
      link.addEventListener("click", () => track("fiyat_tiklandi"));
      return link;
    })
  );
}

export function createBuyLinks(perfume) {
  const row = document.createElement("div");
  row.className = "buy-links";
  fillBuyLinks(row, perfume);
  return row;
}
