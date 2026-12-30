import { formatDistance } from "./map.js?v=39";
import { originalShopsFor } from "./original-shops.js?v=39";

function createShopCards(province, shops) {
  return shops.map(([brand, branch, address, phone]) => {
    const card = document.createElement("article");
    card.className = "shop-card";
    const title = document.createElement("h3");
    title.className = "shop-name";
    title.textContent = `${brand} ${branch}`;
    const place = document.createElement("p");
    place.className = "shop-address";
    place.textContent = `${address}, ${province.name}`;
    const actions = document.createElement("div");
    actions.className = "shop-actions";
    if (phone) {
      const call = document.createElement("a");
      Object.assign(call, { className: "btn btn-secondary btn-sm", href: `tel:${phone.replace(/\s/g, "")}`, textContent: "Telefon Et" });
      call.setAttribute("aria-label", `${brand} ${branch} mağazasını ara: ${phone}`);
      actions.append(call);
    }
    const query = encodeURIComponent(`${brand} ${address} ${province.name}`);
    const map = document.createElement("a");
    Object.assign(map, {
      className: "btn btn-primary btn-sm", target: "_blank", rel: "noopener noreferrer", textContent: "Haritada Aç",
      href: `https://www.google.com/maps/search/?api=1&query=${query}`,
    });
    map.setAttribute("aria-label", `${brand} ${branch} mağazasını haritada aç`);
    actions.append(map);
    card.append(title, place, actions);
    return card;
  });
}

/** Önce orijinal marka satanlar, sonra kendi parfümünü satan markalar gösterilir. */
export function renderProvinceShops(section, province) {
  const original = originalShopsFor(province);
  const note = section.querySelector("[data-original-note]");
  note.textContent = original.km
    ? `${province.name} ilinde Sephora veya Boyner kaydı bulamadık. En yakını ${original.province.name}, yaklaşık ${original.km} km (kuş uçuşu). Aradığın parfümü gitmeden sor.`
    : "Birçok parfüm markasını bir arada satan mağazalar. Çeşit şubeye göre değişir, aradığın parfümü gitmeden sor.";
  section.querySelector("[data-original]").replaceChildren(...createShopCards(original.province, original.shops));
  section.querySelector("h2").textContent = `${province.name} ilinde parfüm dene`;
  section.querySelector("[data-list]").replaceChildren(...createShopCards(province, province.shops));
  section.querySelector("[data-more]").href =
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`parfümeri ${province.name}`)}`;
  section.classList.remove("is-hidden");
}

export function renderShopSkeletons(container, count = 4) {
  if (!container) return;
  container.replaceChildren();
  for (let i = 0; i < count; i += 1) {
    const sk = document.createElement("div");
    sk.className = "skeleton-card shop-skeleton";
    sk.setAttribute("aria-hidden", "true");
    container.appendChild(sk);
  }
}

export function renderShopCards(container, shops, activeShopId, onFocusShop) {
  if (!container) return;
  container.replaceChildren();

  shops.forEach((shop) => {
    const card = document.createElement("article");
    card.className = shop.id === activeShopId ? "shop-card is-active" : "shop-card";
    card.dataset.shopId = shop.id;

    const head = document.createElement("div");
    head.className = "shop-card-head";

    const title = document.createElement("h3");
    title.className = "shop-name";
    title.textContent = shop.name;

    const badge = document.createElement("span");
    badge.className = "distance-badge";
    badge.textContent = formatDistance(shop.distance_m);
    head.append(title, badge);

    const category = document.createElement("span");
    category.className = shop.category === "Parfümeri" ? "tag-pill is-perfumery" : "tag-pill";
    category.textContent = shop.category;

    const address = document.createElement("p");
    address.className = "shop-address";
    address.textContent = shop.address;

    const actions = document.createElement("div");
    actions.className = "shop-actions";

    const mapBtn = document.createElement("button");
    mapBtn.type = "button";
    mapBtn.className = "btn btn-secondary btn-sm";
    mapBtn.textContent = "Haritada Göster";
    mapBtn.setAttribute("aria-label", `${shop.name} mağazasını haritada göster`);
    mapBtn.addEventListener("click", () => onFocusShop(shop.id));

    const dirLink = document.createElement("a");
    dirLink.className = "btn btn-primary btn-sm";
    dirLink.href = shop.directions_url;
    dirLink.target = "_blank";
    dirLink.rel = "noopener noreferrer";
    dirLink.textContent = "Yol Tarifi Al";
    dirLink.setAttribute("aria-label", `${shop.name} için yol tarifi al`);

    actions.append(mapBtn, dirLink);
    card.append(head, category, address, actions);
    container.appendChild(card);
  });
}

function createMapSearchLink(url) {
  const link = document.createElement("a");
  link.className = "btn btn-secondary btn-sm";
  Object.assign(link, { href: url, target: "_blank", rel: "noopener noreferrer", textContent: "Google Haritalar'da Ara" });
  return link;
}

/** Harita servisi yanıt vermediğinde: tahminî adres göstermek yerine hazır arama sunar. */
export function renderUnavailableState(container, searchUrl, onRetry) {
  if (!container) return;
  const box = document.createElement("div");
  box.className = "state-box";
  const text = document.createElement("p");
  text.textContent = "Harita servisi şu an yanıt vermiyor. Biraz sonra tekrar dene ya da aramayı Google Haritalar'da aç.";
  const retry = document.createElement("button");
  Object.assign(retry, { type: "button", className: "btn btn-primary btn-sm", textContent: "Tekrar Dene" });
  retry.addEventListener("click", onRetry);
  box.append(text, retry, " ", createMapSearchLink(searchUrl));
  container.replaceChildren(box);
}

export function renderEmptyShopsState(container, currentRadius, onExpandRadius, searchUrl) {
  if (!container) return;
  container.replaceChildren();
  const box = document.createElement("div");
  box.className = "state-box";

  const msg = document.createElement("p");
  msg.textContent = `${Math.round(currentRadius / 1000)} km içinde açık haritada kayıtlı başka mağaza yok. Yukarıdaki il listesine bakabilirsin.`;
  box.appendChild(msg);

  const nextRadius = currentRadius < 15000 ? 15000 : currentRadius < 25000 ? 25000 : null;
  if (nextRadius) {
    const expandBtn = document.createElement("button");
    expandBtn.type = "button";
    expandBtn.className = "btn btn-primary btn-sm";
    expandBtn.textContent = `Arama Yarıçapını ${nextRadius / 1000} km'ye Çıkar`;
    expandBtn.addEventListener("click", () => onExpandRadius(nextRadius));
    box.appendChild(expandBtn);
  }
  if (searchUrl) box.append(" ", createMapSearchLink(searchUrl));
  container.appendChild(box);
}

export function renderErrorShopsState(container, onRetry) {
  if (!container) return;
  container.replaceChildren();
  const box = document.createElement("div");
  box.className = "state-box";

  const text = document.createElement("p");
  text.textContent = "Yakındaki mağazalar alınırken bir sorun oluştu. Lütfen tekrar dene.";

  const retryBtn = document.createElement("button");
  retryBtn.type = "button";
  retryBtn.className = "btn btn-secondary btn-sm";
  retryBtn.textContent = "Tekrar Dene";
  retryBtn.addEventListener("click", onRetry);

  box.append(text, retryBtn);
  container.appendChild(box);
}
