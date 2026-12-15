import { formatDistance } from "./map.js";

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
    category.className = "tag-pill";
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

export function renderEmptyShopsState(container, currentRadius, onExpandRadius) {
  if (!container) return;
  container.replaceChildren();
  const box = document.createElement("div");
  box.className = "state-box";

  const msg = document.createElement("p");
  msg.textContent = `${Math.round(currentRadius / 1000)} km yarıçap içinde kayıtlı parfümcü bulunamadı.`;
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
