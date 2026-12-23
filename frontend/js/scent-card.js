const ARCHETYPE_MAP = {
  gül: {
    gece: "Kadife Gül & Gece Zarafeti",
    default: "Zarif Çiçeksi İmza",
  },
  yasemin: {
    gece: "Büyülü Yasemin & İpek Dokunuş",
    default: "Işıltılı Beyaz Çiçek Ruhu",
  },
  lavanta: {
    ofis: "Aromatik Denge & Modern Klasik",
    default: "Dingin Lavanta & Doğal Şıklık",
  },
  vanilya: {
    kış: "Sıcak Amber & Gurme İmza",
    default: "Tatlı Vanilya & Sıcak Cazibe",
  },
  narenciye: {
    yaz: "Ferah Akdeniz Minimalisti",
    default: "Enerjik Narenciye & Gün Işığı",
  },
  odunsu: {
    gece: "Derin Sedir & Gece Karizması",
    default: "Sofistike Odunsu Karakter",
  },
};

export function buildScentIdentity(data) {
  const criteria = data?.criteria || {};
  const primary = data?.primary || {};
  const family = criteria.scent_family || "gül";
  const group = ARCHETYPE_MAP[family] || ARCHETYPE_MAP.gül;
  const archetype =
    group[criteria.occasion] || group[criteria.season] || group.default;

  const tags = primary.floral_tags || [];
  const has = (...keys) => keys.some((k) => tags.includes(k));
  const axes = [
    { label: "Çiçeksi", value: has("gül", "yasemin", "pudralı") ? 90 : 48 },
    { label: "Ferah", value: has("narenciye", "deniz", "lavanta") ? 88 : 42 },
    { label: "Sıcak & Tatlı", value: has("vanilya", "amber", "meyveli") ? 86 : 44 },
    { label: "Odunsu & Derin", value: has("odunsu", "baharatlı", "misk") ? 84 : 46 },
  ];

  const summary = `${criteria.season || "dört mevsim"} ruhunu ${
    criteria.intensity || "dengeli"
  } bir izle taşıyan, ${primary.brand || ""} ${primary.name || ""} odaklı kişisel koku imzan.`;

  return { archetype, axes, summary };
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(/\s+/);
  let line = "";
  let currentY = y;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = word;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, currentY);
  return currentY + lineHeight;
}

export function exportScentCardPng(identity, data, format = "square") {
  const isStory = format === "story";
  const width = 1080;
  const height = isStory ? 1920 : 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#FAF8F5");
  grad.addColorStop(1, "#EFE6D8");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#C59D5F";
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  const primary = data.primary || {};
  const padX = 96;
  let y = isStory ? 220 : 130;

  ctx.fillStyle = "#9C7840";
  ctx.font = "600 28px sans-serif";
  ctx.fillText("KOKUNU BUL • KİŞİSEL KOKU KİMLİĞİ", padX, y);
  y += 72;

  ctx.fillStyle = "#1E1E24";
  ctx.font = "700 62px Georgia, serif";
  y = wrapText(ctx, identity.archetype, padX, y, width - padX * 2, 74) + 20;

  ctx.fillStyle = "#5C5C66";
  ctx.font = "400 30px sans-serif";
  y = wrapText(ctx, identity.summary, padX, y, width - padX * 2, 42) + 40;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(padX, y, width - padX * 2, isStory ? 240 : 190);
  ctx.strokeStyle = "#E7DFD3";
  ctx.lineWidth = 2;
  ctx.strokeRect(padX, y, width - padX * 2, isStory ? 240 : 190);

  ctx.fillStyle = "#9C7840";
  ctx.font = "700 26px sans-serif";
  ctx.fillText(`İMZA PARFÜMÜN • %${primary.match_score || 90} UYUM`, padX + 36, y + 54);
  ctx.fillStyle = "#1E1E24";
  ctx.font = "700 44px Georgia, serif";
  ctx.fillText(`${primary.brand || ""} — ${primary.name || ""}`, padX + 36, y + 112);
  ctx.fillStyle = "#5C5C66";
  ctx.font = "400 26px sans-serif";
  ctx.fillText(`Kalp Notalar: ${primary.heart_notes || "-"}`, padX + 36, y + 160);

  y += (isStory ? 290 : 240);
  ctx.fillStyle = "#1E1E24";
  ctx.font = "700 28px sans-serif";
  ctx.fillText("BASKIN NOTA EKSENLERİ", padX, y);
  y += 42;

  identity.axes.forEach((axis) => {
    ctx.fillStyle = "#1E1E24";
    ctx.font = "600 26px sans-serif";
    ctx.fillText(`${axis.label}`, padX, y);
    ctx.fillStyle = "#9C7840";
    ctx.fillText(`%${axis.value}`, width - padX - 70, y);

    ctx.fillStyle = "#E7DFD3";
    ctx.fillRect(padX, y + 14, width - padX * 2, 16);
    ctx.fillStyle = "#C59D5F";
    ctx.fillRect(padX, y + 14, ((width - padX * 2) * axis.value) / 100, 16);
    y += 66;
  });

  ctx.fillStyle = "#5C5C66";
  ctx.font = "500 24px sans-serif";
  ctx.fillText("kokunubul • Sana en çok yakışan kokuyu keşfet", padX, height - 88);

  const link = document.createElement("a");
  link.download = `kokunu-bul-kimlik-${format}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  return true;
}

export function renderScentIdentityCard(container, data, onNotify) {
  if (!container || !data?.primary) return;
  const identity = buildScentIdentity(data);

  const card = document.createElement("section");
  card.className = "scent-identity-card";
  card.setAttribute("aria-label", "Paylaşılabilir Koku Kimliği Kartı");

  const header = document.createElement("div");
  header.className = "identity-head";
  const eyebrow = document.createElement("span");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = "Koku Arketipin";
  const badge = document.createElement("span");
  badge.className = "match-badge";
  badge.textContent = `%${data.primary.match_score} İmza Uyum`;
  header.append(eyebrow, badge);

  const title = document.createElement("h3");
  title.className = "identity-title";
  title.textContent = identity.archetype;

  const summary = document.createElement("p");
  summary.className = "perfume-desc";
  summary.textContent = identity.summary;

  const axesGrid = document.createElement("div");
  axesGrid.className = "identity-axes";
  identity.axes.forEach((axis) => {
    const row = document.createElement("div");
    row.className = "axis-row";
    const meta = document.createElement("div");
    meta.className = "axis-meta";
    const lbl = document.createElement("span");
    lbl.textContent = axis.label;
    const val = document.createElement("strong");
    val.textContent = `%${axis.value}`;
    meta.append(lbl, val);

    const track = document.createElement("div");
    track.className = "axis-track";
    const fill = document.createElement("div");
    fill.className = "axis-fill";
    fill.style.width = `${axis.value}%`;
    track.appendChild(fill);
    row.append(meta, track);
    axesGrid.appendChild(row);
  });

  const actions = document.createElement("div");
  actions.className = "identity-actions";

  const squareBtn = document.createElement("button");
  squareBtn.type = "button";
  squareBtn.className = "btn btn-primary btn-sm";
  squareBtn.textContent = "PNG İndir (Kare 1:1)";
  squareBtn.addEventListener("click", () => {
    exportScentCardPng(identity, data, "square");
    onNotify?.("Kare Koku Kimliği kartın PNG olarak indirildi.");
  });

  const storyBtn = document.createElement("button");
  storyBtn.type = "button";
  storyBtn.className = "btn btn-secondary btn-sm";
  storyBtn.textContent = "Hikaye İndir (9:16)";
  storyBtn.addEventListener("click", () => {
    exportScentCardPng(identity, data, "story");
    onNotify?.("Hikaye formatlı Koku Kimliği kartın indirildi.");
  });

  const shareBtn = document.createElement("button");
  shareBtn.type = "button";
  shareBtn.className = "btn btn-secondary btn-sm";
  shareBtn.textContent = "Paylaş / Bağlantı Kopyala";
  shareBtn.addEventListener("click", async () => {
    const shareText = `Koku Arketipim: ${identity.archetype} — İmza parfümüm ${data.primary.brand} ${data.primary.name} (%${data.primary.match_score} uyum)!`;
    const shareUrl = `${window.location.origin}/quiz.html`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Kokunu Bul — Koku Kimliğim", text: shareText, url: shareUrl });
        return;
      }
      await navigator.clipboard?.writeText(`${shareText} ${shareUrl}`);
      onNotify?.("Koku kimliği metni ve bağlantısı panoya kopyalandı.");
    } catch (_err) {
      onNotify?.("Paylaşım iptal edildi veya pano erişimi sağlanamadı.");
    }
  });

  actions.append(squareBtn, storyBtn, shareBtn);
  card.append(header, title, summary, axesGrid, actions);
  container.prepend(card);
}
