const STORAGE_KEY = "kokunu_bul_favorites_v1";

export function getFavorites() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_error) {
    return [];
  }
}

function saveFavorites(list) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (_error) {
    // Storage quota or private mode fallback
  }
}

export function isFavorite(perfumeId) {
  return getFavorites().some((item) => item.id === perfumeId);
}

export function toggleFavorite(perfume) {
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
        },
      ];

  saveFavorites(updated);
  updateFavoriteBadges();
  return !exists;
}

export function removeFavorite(perfumeId) {
  const updated = getFavorites().filter((item) => item.id !== perfumeId);
  saveFavorites(updated);
  updateFavoriteBadges();
  return updated;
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

  if (!list.length) {
    const empty = document.createElement("p");
    empty.className = "perfume-desc";
    empty.textContent = "Henüz favori parfüm eklemedin. Test sonuçlarından kalp ikonuna tıklayarak kaydedebilirsin.";
    container.appendChild(empty);
    return;
  }

  list.forEach((item) => {
    const row = document.createElement("div");
    row.className = "fav-item";

    const info = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = item.name;
    const sub = document.createElement("div");
    sub.className = "perfume-desc";
    sub.textContent = `${item.brand} • ${item.price_tier}`;
    info.append(title, sub);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn btn-secondary btn-sm";
    removeBtn.setAttribute("aria-label", `${item.name} parfümünü favorilerden kaldır`);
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
