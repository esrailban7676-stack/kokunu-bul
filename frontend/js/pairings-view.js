import { fetchPerfumePairings } from "./api.js";
import { applyImageFallback } from "./image-fallback.js";

function createPairingCard(item, onSelectPerfume) {
  const card = document.createElement("article");
  card.className = "pairing-card";

  const head = document.createElement("div");
  head.className = "pairing-card-head";

  const thumb = document.createElement("img");
  thumb.className = "pairing-thumb";
  thumb.src = item.image_url;
  thumb.alt = `${item.brand} ${item.name}`;
  thumb.loading = "lazy";
  thumb.width = 48;
  thumb.height = 48;
  applyImageFallback(thumb, item);

  const info = document.createElement("div");
  const badge = document.createElement("span");
  badge.className = "tag-pill";
  badge.textContent = item.relation_label || "Öneri";

  const nameEl = document.createElement("strong");
  nameEl.className = "pairing-name";
  nameEl.textContent = `${item.brand} — ${item.name}`;
  info.append(badge, nameEl);

  head.append(thumb, info);

  const reason = document.createElement("p");
  reason.className = "perfume-desc";
  reason.textContent = item.pairing_reason || "";

  card.append(head, reason);

  if (typeof onSelectPerfume === "function") {
    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "btn btn-secondary btn-sm";
    openBtn.textContent = "Detayı Gör";
    openBtn.addEventListener("click", () => onSelectPerfume(item));
    card.appendChild(openBtn);
  }

  return card;
}

function createPairingGroup(titleText, items, onSelectPerfume) {
  const group = document.createElement("div");
  group.className = "pairing-group";

  const heading = document.createElement("h3");
  heading.className = "pairing-group-title";
  heading.textContent = titleText;

  const grid = document.createElement("div");
  grid.className = "pairing-grid";
  items.forEach((item) => grid.appendChild(createPairingCard(item, onSelectPerfume)));

  group.append(heading, grid);
  return group;
}

export function createPairingsSection(perfumeId, { onSelectPerfume } = {}) {
  const section = document.createElement("section");
  section.className = "pairings-section";
  section.setAttribute("aria-label", "Katmanlama ve benzer koku önerileri");

  const status = document.createElement("p");
  status.className = "perfume-desc";
  status.textContent = "Katmanlama ve benzer koku önerileri hazırlanıyor...";
  section.appendChild(status);

  fetchPerfumePairings(perfumeId)
    .then((data) => {
      section.replaceChildren();
      if (data.layering?.length) {
        section.appendChild(
          createPairingGroup("Bununla Harika Katmanlanır", data.layering, onSelectPerfume)
        );
      }
      if (data.similar?.length) {
        section.appendChild(
          createPairingGroup("Bunu Sevdiysen Şunları Dene", data.similar, onSelectPerfume)
        );
      }
      if (!section.children.length) {
        section.remove();
      }
    })
    .catch(() => {
      section.replaceChildren();
      const msg = document.createElement("p");
      msg.className = "perfume-desc";
      msg.textContent = "Katmanlama önerileri şu an yüklenemedi.";
      section.appendChild(msg);
    });

  return section;
}
