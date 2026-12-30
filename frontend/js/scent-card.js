import { mirrorForRtl, t } from "./i18n.js?v=40";
import { buildShareUrl } from "./quiz-share.js?v=40";
import { shareLink } from "./share.js?v=40";
import { track } from "./telemetry.js?v=40";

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

const SEASON_PHRASES = { ilkbahar: "İlkbaharda", yaz: "Yazın", sonbahar: "Sonbaharda", kış: "Kışın" };
const AXIS_BY_TAG = {
  gül: 0, yasemin: 0, pudralı: 0, narenciye: 1, deniz: 1, lavanta: 1,
  vanilya: 2, amber: 2, meyveli: 2, odunsu: 3, baharatlı: 3, misk: 3,
};
const AXIS_LABELS = ["Çiçeksi", "Ferah", "Sıcak ve tatlı", "Odunsu ve derin"];
const TAG_POINTS = [4, 3, 2, 1, 1];
const CHOICE_POINTS = 5;

/** Seçilen koku ailesi ve parfümün karakterleri puanlanır; dört eksenin toplamı %100 eder. */
export function computeAxes(tags, family) {
  const points = [0, 0, 0, 0];
  const families = [].concat(family);
  families.forEach((item) => { points[AXIS_BY_TAG[item]] += CHOICE_POINTS / families.length; });
  tags.forEach((tag, order) => {
    if (tag in AXIS_BY_TAG) points[AXIS_BY_TAG[tag]] += TAG_POINTS[order] ?? 1;
  });
  const total = points.reduce((sum, value) => sum + value, 0);
  const exact = points.map((value) => (value * 100) / total);
  const values = exact.map(Math.floor);
  const missing = 100 - values.reduce((sum, value) => sum + value, 0);
  exact
    .map((value, index) => [value - values[index], index])
    .sort((x, y) => y[0] - x[0])
    .slice(0, missing)
    .forEach(([, index]) => { values[index] += 1; });
  return AXIS_LABELS.map((label, index) => ({ label, value: values[index] }));
}

/** Birden fazla cevap seçildiyse önerilen parfüme uyanı öne alır. */
function mainChoice(value, fits = []) {
  const values = [].concat(value ?? []);
  return values.find((item) => fits.includes(item)) || values[0];
}

export function buildScentIdentity(data) {
  const criteria = data?.criteria || {};
  const primary = data?.primary || {};
  const tags = primary.floral_tags || [];
  const chosen = [].concat(criteria.scent_family || "gül");
  const family = tags.find((tag) => chosen.includes(tag)) || chosen[0];
  const occasion = mainChoice(criteria.occasion, primary.occasions);
  const oneSeason = [].concat(criteria.season ?? []).length === 1 ? mainChoice(criteria.season) : "";
  const group = ARCHETYPE_MAP[family] || ARCHETYPE_MAP.gül;
  const archetype =
    group[occasion] || group[oneSeason] || group.default;

  const axes = computeAxes(tags, chosen);

  const season = SEASON_PHRASES[oneSeason] || "Yılın her günü";
  const summary = `${season} ${criteria.intensity || "dengeli"} bir iz bırakıyorsun. İmza kokun ${primary.brand || ""} ${primary.name || ""}.`;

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
  mirrorForRtl(ctx, width);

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
  ctx.fillText(t("KOKUNU BUL • KİŞİSEL KOKU KİMLİĞİ"), padX, y);
  y += 72;

  ctx.fillStyle = "#1E1E24";
  ctx.font = "700 62px Georgia, serif";
  y = wrapText(ctx, t(identity.archetype), padX, y, width - padX * 2, 74) + 20;

  ctx.fillStyle = "#5C5C66";
  ctx.font = "400 30px sans-serif";
  y = wrapText(ctx, t(identity.summary), padX, y, width - padX * 2, 42) + 40;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(padX, y, width - padX * 2, isStory ? 240 : 190);
  ctx.strokeStyle = "#E7DFD3";
  ctx.lineWidth = 2;
  ctx.strokeRect(padX, y, width - padX * 2, isStory ? 240 : 190);

  ctx.fillStyle = "#9C7840";
  ctx.font = "700 26px sans-serif";
  ctx.fillText(t(`İMZA PARFÜMÜN • %${primary.match_score} UYUM`), padX + 36, y + 54);
  ctx.fillStyle = "#1E1E24";
  ctx.font = "700 44px Georgia, serif";
  ctx.fillText(`${primary.brand || ""} ${primary.name || ""}`, padX + 36, y + 112);
  ctx.fillStyle = "#5C5C66";
  ctx.font = "400 26px sans-serif";
  ctx.fillText(t(`Kalp Notalar: ${primary.heart_notes || "-"}`), padX + 36, y + 160);

  y += (isStory ? 290 : 240);
  ctx.fillStyle = "#1E1E24";
  ctx.font = "700 28px sans-serif";
  ctx.fillText(t("KOKU KARAKTERİN"), padX, y);
  y += 42;

  identity.axes.forEach((axis) => {
    ctx.fillStyle = "#1E1E24";
    ctx.font = "600 26px sans-serif";
    ctx.fillText(t(`${axis.label}`), padX, y);
    ctx.fillStyle = "#9C7840";
    ctx.fillText(t(`%${axis.value}`), width - padX - 70, y);

    ctx.fillStyle = "#E7DFD3";
    ctx.fillRect(padX, y + 14, width - padX * 2, 16);
    ctx.fillStyle = "#C59D5F";
    ctx.fillRect(padX, y + 14, ((width - padX * 2) * axis.value) / 100, 16);
    y += 66;
  });

  ctx.fillStyle = "#5C5C66";
  ctx.font = "500 24px sans-serif";
  ctx.fillText(t("kokunubul • Sana en çok yakışan kokuyu keşfet"), padX, height - 88);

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
  const eyebrow = document.createElement("strong");
  eyebrow.textContent = "Koku kimliğin";
  const badge = document.createElement("span");
  badge.className = "match-badge";
  badge.textContent = `%${data.primary.match_score} uyum`;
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
  squareBtn.className = "btn btn-secondary btn-sm";
  squareBtn.textContent = "Kare Görsel İndir";
  squareBtn.addEventListener("click", () => {
    exportScentCardPng(identity, data, "square");
    onNotify?.("Kare Koku Kimliği kartın PNG olarak indirildi.");
  });

  const storyBtn = document.createElement("button");
  storyBtn.type = "button";
  storyBtn.className = "btn btn-secondary btn-sm";
  storyBtn.textContent = "Hikâye Görseli İndir";
  storyBtn.addEventListener("click", () => {
    exportScentCardPng(identity, data, "story");
    onNotify?.("Hikaye formatlı Koku Kimliği kartın indirildi.");
  });

  const shareBtn = document.createElement("button");
  shareBtn.type = "button";
  shareBtn.className = "btn btn-primary btn-sm";
  shareBtn.textContent = "Sonucumu Paylaş";
  shareBtn.addEventListener("click", async () => {
    track("sonuc_paylasildi");
    await shareLink({
      title: "Kokunu Bul, koku kimliğim",
      text: `Koku kimliğim: ${identity.archetype}. İmza kokum ${data.primary.brand} ${data.primary.name}.`,
      url: buildShareUrl(data),
    }, onNotify);
  });

  actions.append(shareBtn, squareBtn, storyBtn);
  card.append(header, title, summary, axesGrid, actions);
  container.prepend(card);
}
