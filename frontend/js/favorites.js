const STORAGE_KEY = "kokunu_bul_favorites_v1";

const CATALOG_KEY = "kokunu_bul_catalog_version";
const CATALOG_VERSION = "2";

export const WARDROBE_SHELVES = [
  { key: "all", label: "Tümü" },
  { key: "gunluk", label: "Günlük" },
  { key: "gece", label: "Gece" },
  { key: "yaz", label: "Yaz" },
  { key: "kis", label: "Kış" },
];

const SHELF_LABELS = {
  gunluk: "Günlük",
  gece: "Gece",
  yaz: "Yaz",
  kis: "Kış",
};

let activeShelfFilter = "all";

export function getFavorites() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_error) {
    return [];
  }
}

/** Hesaptan gelen listeyi yazar; değişiklik bildirimi göndermez. */
export function replaceFavorites(list) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (_error) {
    // Storage quota or private mode fallback
  }
}

function saveFavorites(list) {
  replaceFavorites(list);
  window.dispatchEvent(new CustomEvent("kokunu:local-change"));
}

export function isFavorite(perfumeId) {
  return getFavorites().some((item) => item.id === perfumeId);
}

export function toggleFavorite(perfume, shelf = "gunluk") {
  const list = getFavorites();
  const exists = list.some((item) => item.id === perfume.id);
  const updated = exists
    ? list.filter((item) => item.id !== perfume.id)
    : [
        ...list,
        {
          id: perfume.id,
          name: perfume.name,
          brand: perfume.brand,
          price_tier: perfume.price_tier,
          shelf,
        },
      ];

  saveFavorites(updated);
  updateFavoriteBadges();
  return !exists;
}

export function setFavoriteShelf(perfumeId, shelf) {
  const list = getFavorites().map((item) =>
    item.id === perfumeId ? { ...item, shelf } : item
  );
  saveFavorites(list);
}

export function removeFavorite(perfumeId) {
  const updated = getFavorites().filter((item) => item.id !== perfumeId);
  saveFavorites(updated);
  updateFavoriteBadges();
  return updated;
}

/** Katalog yenilenince tarayıcıdaki eski ad ve markaları düzeltir, kalkmış kayıtları çıkarır. */
export async function refreshStoredFavorites(loadCatalog) {
  const list = getFavorites();
  const fresh = () => window.localStorage.getItem(CATALOG_KEY) === CATALOG_VERSION;
  try {
    if (fresh()) return;
    if (list.length) {
      const byId = new Map((await loadCatalog()).map((item) => [item.id, item]));
      replaceFavorites(
        list.filter((item) => byId.has(item.id)).map((item) => {
          const { name, brand, price_tier: tier } = byId.get(item.id);
          return { ...item, name, brand, price_tier: tier };
        })
      );
      updateFavoriteBadges();
    }
    window.localStorage.setItem(CATALOG_KEY, CATALOG_VERSION);
  } catch (_err) {
    // Çevrimdışıysa bir sonraki açılışta denenir
  }
}

export function updateFavoriteBadges() {
  const count = getFavorites().length;
  document.querySelectorAll("[data-fav-count]").forEach((el) => {
    el.textContent = String(count);
  });
}

export function renderFavoritesDrawer(container, onRemove) {
  if (!container) return;
  const list = getFavorites();
  container.replaceChildren();

  const drawerTitle = container.closest(".drawer-panel")?.querySelector(".section-title");
  if (drawerTitle) drawerTitle.textContent = "Favorilerim";

  if (!list.length) {
    const empty = document.createElement("p");
    empty.className = "perfume-desc";
    empty.textContent =
      "Henüz favorin yok. Beğendiğin parfümün sayfasında Favorilere Ekle düğmesine bas, burada dursun.";
    container.appendChild(empty);
    return;
  }

  const tabs = document.createElement("div");
  tabs.className = "wardrobe-tabs";
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Favori rafları");
  WARDROBE_SHELVES.forEach((shelf) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = activeShelfFilter === shelf.key ? "filter-pill is-active" : "filter-pill";
    tab.textContent = shelf.label;
    tab.addEventListener("click", () => {
      activeShelfFilter = shelf.key;
      renderFavoritesDrawer(container, onRemove);
    });
    tabs.appendChild(tab);
  });
  container.appendChild(tabs);

  const filtered =
    activeShelfFilter === "all"
      ? list
      : list.filter((item) => (item.shelf || "gunluk") === activeShelfFilter);

  if (!filtered.length) {
    const none = document.createElement("p");
    none.className = "perfume-desc";
    none.textContent = `${SHELF_LABELS[activeShelfFilter] || "Bu"} rafında henüz parfüm yok.`;
    container.appendChild(none);
    return;
  }

  filtered.forEach((item) => {
    const row = document.createElement("div");
    row.className = "fav-item wardrobe-item";

    const info = document.createElement("div");
    const title = document.createElement("strong");
    const titleLink = document.createElement("a");
    titleLink.href = `/parfum/p-${item.id}`;
    titleLink.textContent = item.name;
    title.append(titleLink);
    const sub = document.createElement("div");
    sub.className = "perfume-desc";
    sub.textContent = `${item.brand}, ${item.price_tier}`;

    const shelfSelect = document.createElement("select");
    shelfSelect.className = "wardrobe-shelf-select";
    shelfSelect.setAttribute("aria-label", `${item.name} raf seçimi`);
    Object.entries(SHELF_LABELS).forEach(([key, label]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = `${label} Rafı`;
      opt.selected = (item.shelf || "gunluk") === key;
      shelfSelect.appendChild(opt);
    });
    shelfSelect.addEventListener("change", () => {
      setFavoriteShelf(item.id, shelfSelect.value);
      renderFavoritesDrawer(container, onRemove);
    });

    info.append(title, sub, shelfSelect);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn btn-secondary btn-sm";
    removeBtn.setAttribute("aria-label", `${item.name} parfümünü gardıroptan kaldır`);
    removeBtn.textContent = "Kaldır";
    removeBtn.addEventListener("click", () => {
      removeFavorite(item.id);
      renderFavoritesDrawer(container, onRemove);
      if (onRemove) onRemove(item.id);
    });

    row.append(info, removeBtn);
    container.appendChild(row);
  });
}
