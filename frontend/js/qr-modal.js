import { buildRecipeUrl, createQrSvgElement } from "./qr.js";

let qrBackdropEl = null;
let qrBodyEl = null;

function ensureQrModalShell() {
  if (qrBackdropEl) return;
  qrBackdropEl = document.createElement("div");
  qrBackdropEl.id = "qrRecipeModal";
  qrBackdropEl.className = "review-modal-backdrop";
  qrBackdropEl.setAttribute("role", "dialog");
  qrBackdropEl.setAttribute("aria-modal", "true");
  qrBackdropEl.setAttribute("aria-labelledby", "qrModalTitle");

  const panel = document.createElement("div");
  panel.className = "review-modal qr-modal";

  const head = document.createElement("div");
  head.className = "review-modal-head";

  const titleWrap = document.createElement("div");
  const title = document.createElement("h2");
  title.id = "qrModalTitle";
  title.className = "review-modal-title";
  title.textContent = "Parfümcüye Göster — QR Koku Reçetesi";
  titleWrap.appendChild(title);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "btn btn-secondary btn-sm";
  closeBtn.setAttribute("aria-label", "QR reçete penceresini kapat");
  closeBtn.textContent = "Kapat";
  closeBtn.addEventListener("click", closeQrRecipeModal);

  head.append(titleWrap, closeBtn);
  qrBodyEl = document.createElement("div");
  qrBodyEl.className = "review-modal-body";
  panel.append(head, qrBodyEl);
  qrBackdropEl.appendChild(panel);
  document.body.appendChild(qrBackdropEl);

  qrBackdropEl.addEventListener("click", (e) => {
    if (e.target === qrBackdropEl) closeQrRecipeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && qrBackdropEl?.classList.contains("is-open")) {
      closeQrRecipeModal();
    }
  });
}

export function closeQrRecipeModal() {
  qrBackdropEl?.classList.remove("is-open");
  document.body.style.overflow = "";
}

function buildMiniPctBar(label, pct, notesText, toneClass) {
  const row = document.createElement("div");
  row.className = "note-pct-row";

  const header = document.createElement("div");
  header.className = "note-pct-head";
  const lbl = document.createElement("span");
  lbl.textContent = `${label} (${notesText})`;
  const val = document.createElement("strong");
  val.textContent = `%${pct}`;
  header.append(lbl, val);

  const track = document.createElement("div");
  track.className = "note-pct-track";
  const fill = document.createElement("div");
  fill.className = `note-pct-fill ${toneClass}`;
  fill.style.width = `${pct}%`;
  track.appendChild(fill);

  row.append(header, track);
  return row;
}

async function downloadRecipePng(perfume, svgEl, prefs, onNotify) {
  const canvas = document.createElement("canvas");
  canvas.width = 760;
  canvas.height = 920;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#FAF8F5";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#C59D5F";
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.fillStyle = "#C59D5F";
  ctx.font = "bold 20px Georgia, serif";
  ctx.fillText("KOKUNU BUL • PARFÜMCÜ REÇETESİ", 48, 68);

  ctx.fillStyle = "#1E1E24";
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillText(`${perfume.brand} — ${perfume.name}`.slice(0, 38), 48, 114);

  const conc = perfume.concentration || "EDP";
  ctx.fillStyle = "#5F5F6E";
  ctx.font = "18px sans-serif";
  ctx.fillText(`Önerilen Yoğunluk: ${conc} • Kalıcılık ${perfume.longevity_score}/5`, 48, 148);

  const svgData = new XMLSerializer().serializeToString(svgEl);
  const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = svgUrl;
    });
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(210, 175, 340, 340);
    ctx.drawImage(img, 225, 190, 310, 310);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }

  const topPct = perfume.top_pct ?? 25;
  const heartPct = perfume.heart_pct ?? 40;
  const basePct = perfume.base_pct ?? 35;

  ctx.fillStyle = "#1E1E24";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("Nota Yoğunluk Dağılımı", 48, 565);

  const lines = [
    `Üst (%${topPct}): ${perfume.top_notes}`,
    `Kalp (%${heartPct}): ${perfume.heart_notes}`,
    `Dip (%${basePct}): ${perfume.base_notes}`,
  ];
  ctx.font = "17px sans-serif";
  lines.forEach((line, idx) => {
    ctx.fillText(line.slice(0, 68), 48, 605 + idx * 34);
  });

  if (prefs?.skin) {
    ctx.fillStyle = "#8B6930";
    ctx.font = "bold 17px sans-serif";
    ctx.fillText(`Cilt Tercihi: ${prefs.skin.toUpperCase()}`, 48, 735);
  }

  ctx.fillStyle = "#5F5F6E";
  ctx.font = "15px sans-serif";
  ctx.fillText("Mağazada bu kokuyu veya muadilini bulmak için QR kodu okutun.", 48, 865);

  const link = document.createElement("a");
  link.download = `kokunu-bul-recete-${perfume.id}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  onNotify?.("Reçete kartı PNG olarak indirildi.");
}

export function openQrRecipeModal(perfume, { skin = "", intensity = "", onNotify } = {}) {
  ensureQrModalShell();

  const recipeUrl = buildRecipeUrl(perfume.id, { skin, intensity });
  const svgEl = createQrSvgElement(recipeUrl, 5, 4);

  const headCard = document.createElement("div");
  headCard.className = "qr-perfume-head";
  const nameEl = document.createElement("h3");
  nameEl.textContent = `${perfume.brand} — ${perfume.name}`;
  const concBadge = document.createElement("span");
  concBadge.className = "recipe-conc-badge";
  concBadge.textContent = perfume.concentration || "EDP";
  headCard.append(nameEl, concBadge);

  const qrBox = document.createElement("div");
  qrBox.className = "qr-code-box";
  qrBox.appendChild(svgEl);

  const scanHint = document.createElement("p");
  scanHint.className = "qr-scan-hint";
  scanHint.textContent =
    "Telefon kamerası ile okutulduğunda uygulama indirmeden parfümcü reçete sayfasını açar. İnternet zayıfsa aşağıdaki özeti doğrudan gösterebilirsiniz.";

  const miniSummary = document.createElement("div");
  miniSummary.className = "qr-mini-summary";
  const miniTitle = document.createElement("h4");
  miniTitle.textContent = "Çevrimdışı Mini Nota Yoğunluk Özeti";

  const bars = document.createElement("div");
  bars.className = "note-pct-bars";
  bars.append(
    buildMiniPctBar("Üst Nota", perfume.top_pct ?? 25, perfume.top_notes, "is-top"),
    buildMiniPctBar("Kalp Nota", perfume.heart_pct ?? 40, perfume.heart_notes, "is-heart"),
    buildMiniPctBar("Dip Nota", perfume.base_pct ?? 35, perfume.base_notes, "is-base")
  );
  miniSummary.append(miniTitle, bars);

  const actions = document.createElement("div");
  actions.className = "qr-modal-actions";

  const pngBtn = document.createElement("button");
  pngBtn.type = "button";
  pngBtn.className = "btn btn-primary btn-sm";
  pngBtn.textContent = "Reçete Kartını PNG İndir";
  pngBtn.addEventListener("click", () =>
    downloadRecipePng(perfume, svgEl, { skin, intensity }, onNotify)
  );

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "btn btn-secondary btn-sm";
  copyBtn.textContent = "Bağlantıyı Kopyala";
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(recipeUrl);
      onNotify?.("Reçete bağlantısı kopyalandı.");
    } catch (_err) {
      onNotify?.("Bağlantı kopyalanamadı, adres çubuğundan paylaşabilirsiniz.");
    }
  });

  const openLink = document.createElement("a");
  openLink.className = "btn btn-secondary btn-sm";
  openLink.href = recipeUrl;
  openLink.textContent = "Reçete Sayfasını Aç";

  actions.append(pngBtn, copyBtn, openLink);
  qrBodyEl.replaceChildren(headCard, qrBox, scanHint, miniSummary, actions);

  qrBackdropEl.classList.add("is-open");
  document.body.style.overflow = "hidden";
}
