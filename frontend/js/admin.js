import {
  deleteAdminMessage, fetchAdminImages, fetchAdminMessages, fetchAdminPerfumes, fetchAdminReviews, fetchAdminStats,
  savePerfume, setReviewHidden, uploadPerfumePhoto,
} from "./api-member.js?v=41";
import { formatDay, make, makeButton, makeConfirmButton } from "./dom.js?v=41";
import { preparePhoto } from "./photo-upload.js?v=41";
import { renderStarsText } from "./reviews-render.js?v=41";
import { getUser } from "./session.js?v=41";
import { initShell, showToast } from "./ui-shell.js?v=41";

const statusEl = document.getElementById("adminStatus");
const panels = document.getElementById("adminPanels");
const picker = document.getElementById("adminPerfume");
const form = document.getElementById("adminForm");
const reviewList = document.getElementById("adminReviews");
const pager = document.getElementById("adminPager");

const SCORES = ["1", "2", "3", "4", "5"];
const TAGS = ["gül", "yasemin", "lavanta", "vanilya", "narenciye", "odunsu", "pudralı", "amber", "deniz", "misk", "baharatlı", "meyveli"];
const FIELDS = [
  { key: "name", label: "Parfüm adı", max: 80 },
  { key: "brand", label: "Marka", max: 80 },
  { key: "known_as", label: "Bilinen benzeri (isteğe bağlı)", max: 120 },
  { key: "gender_style", label: "Kimin için", options: ["kadın", "erkek", "unisex"] },
  { key: "price_tier", label: "Fiyat düzeyi", options: ["ekonomik", "orta", "lüks"] },
  { key: "concentration", label: "Yoğunluk türü", options: ["EDT", "EDP", "Extrait"], initial: "EDP" },
  { key: "longevity_score", label: "Kalıcılık (1-5)", options: SCORES, number: true, initial: "3" },
  { key: "sillage_score", label: "Yayılım (1-5)", options: SCORES, number: true, initial: "3" },
  { key: "top_notes", label: "Üst notalar", max: 200 },
  { key: "heart_notes", label: "Kalp notaları", max: 200 },
  { key: "base_notes", label: "Dip notalar", max: 200 },
  { key: "top_pct", label: "Üst nota yüzdesi", number: true, input: "number", initial: "25" },
  { key: "heart_pct", label: "Kalp notası yüzdesi", number: true, input: "number", initial: "40" },
  { key: "base_pct", label: "Dip nota yüzdesi", number: true, input: "number", initial: "35" },
  { key: "floral_tags", label: "Koku karakteri (en fazla 5)", checks: TAGS },
  { key: "seasons", label: "Mevsimler", checks: ["ilkbahar", "yaz", "sonbahar", "kış"] },
  { key: "occasions", label: "Kullanım yerleri", checks: ["günlük", "ofis", "özel", "gece"] },
  { key: "skin_types", label: "Cilt tipleri", checks: ["kuru", "karma", "yağlı"] },
  { key: "description", label: "Kısa açıklama", max: 400, long: true },
];

let perfumes = [];
let started = false;
let errorEl;
let uploadEl;

const hasRealPhoto = (item) => item.image_url.includes("/gercek/");
const imageName = (url) => `${url.split("/").pop().replace(".webp", "")}${url.includes("/gercek/") ? " (gerçek)" : ""}`;

function buildField(field) {
  if (field.checks) {
    const set = make("fieldset");
    set.append(make("legend", "", field.label));
    field.checks.forEach((value) => {
      const label = make("label");
      label.append(make("input", "", "", { type: "checkbox", name: field.key, value }), value);
      set.append(label);
    });
    return set;
  }
  const label = make("label", field.long ? "ad-wide" : "", field.label);
  let input;
  if (field.options) {
    input = make("select", "", "", { name: field.key });
    field.options.forEach((value) => input.add(new Option(value, value)));
  } else if (field.long) {
    input = make("textarea", "", "", { name: field.key, maxLength: field.max });
  } else {
    input = make("input", "", "", { name: field.key, type: field.input || "text" });
    if (field.max) input.maxLength = field.max;
    if (field.input === "number") Object.assign(input, { min: 5, max: 80 });
  }
  label.append(input);
  return label;
}

function buildForm(images) {
  form.replaceChildren(...FIELDS.map(buildField));
  const label = make("label", "ad-wide", "Görsel");
  const select = make("select", "", "", { name: "image_url" });
  images.forEach((url) => select.add(new Option(imageName(url), url)));
  const preview = make("img", "ad-preview", "", { alt: "Seçilen görsel", width: 640, height: 480 });
  select.addEventListener("change", () => { preview.src = select.value; });
  label.append(select, preview);
  uploadEl = make("label", "ad-wide", "Gerçek fotoğraf yükle");
  const file = make("input", "", "", { type: "file", accept: "image/*" });
  uploadEl.append(file, make("span", "ac-hint", "Kendi çektiğin ya da kullanma iznin olan bir fotoğraf seç. Seçtiğin an kaydedilir."));
  file.addEventListener("change", () => sendPhoto(file, select));
  errorEl = make("p", "ac-error ad-wide");
  errorEl.setAttribute("role", "alert");
  form.append(uploadEl, label, errorEl, make("button", "hm-btn", "Kaydet", { type: "submit" }));
}

async function sendPhoto(file, select) {
  const perfume = perfumes.find((item) => item.id === Number(picker.value));
  if (!perfume || !file.files[0]) return;
  errorEl.textContent = "";
  file.disabled = true;
  try {
    const { image_url: url } = await uploadPerfumePhoto(perfume.id, await preparePhoto(file.files[0]));
    perfume.image_url = url;
    select.add(new Option(imageName(url), url));
    select.value = url;
    select.dispatchEvent(new Event("change"));
    renderPhotoCount();
    showToast("Fotoğraf yüklendi.");
  } catch (error) {
    errorEl.textContent = error?.message || "Fotoğraf yüklenemedi.";
  } finally {
    file.disabled = false;
    file.value = "";
  }
}

function renderPhotoCount() {
  const real = perfumes.filter(hasRealPhoto).length;
  document.getElementById("adminPhotoCount").textContent =
    `${perfumes.length} parfümün ${real} tanesinde gerçek şişe fotoğrafı var. Listede “fotoğraf bekliyor” yazanlara yükleyebilirsin.`;
  perfumes.forEach((item) => {
    const option = picker.querySelector(`option[value="${item.id}"]`);
    option.textContent = `${item.brand} ${item.name}${hasRealPhoto(item) ? "" : ", fotoğraf bekliyor"}`;
  });
}

function fillForm(perfume) {
  errorEl.textContent = "";
  uploadEl.hidden = !perfume;
  FIELDS.forEach((field) => {
    if (field.checks) {
      const chosen = new Set(perfume ? perfume[field.key] : []);
      form.querySelectorAll(`input[name="${field.key}"]`).forEach((box) => { box.checked = chosen.has(box.value); });
    } else {
      form.elements[field.key].value = perfume ? perfume[field.key] : field.initial || field.options?.[0] || "";
    }
  });
  const image = form.elements.image_url;
  if (perfume) image.value = perfume.image_url;
  else image.selectedIndex = 0;
  image.dispatchEvent(new Event("change"));
}

function readForm() {
  const data = new FormData(form);
  const payload = { image_url: data.get("image_url") };
  for (const field of FIELDS) {
    if (field.checks) {
      payload[field.key] = data.getAll(field.key);
      if (!payload[field.key].length) throw new Error(`“${field.label}” için en az bir seçim yap.`);
    } else {
      const value = String(data.get(field.key)).trim();
      if (value.length < 2 && field.max && field.key !== "known_as") throw new Error(`“${field.label}” alanını doldur.`);
      payload[field.key] = field.number ? Number(value) : value;
    }
  }
  if (payload.floral_tags.length > 5) throw new Error("En fazla 5 koku karakteri seç.");
  const parts = [payload.top_pct, payload.heart_pct, payload.base_pct];
  if (parts.some((part) => !Number.isInteger(part) || part < 5 || part > 80) || parts[0] + parts[1] + parts[2] !== 100) {
    throw new Error("Nota yüzdeleri 5 ile 80 arasında olmalı ve toplamı 100 etmeli.");
  }
  return payload;
}

async function loadPerfumes(selectedId = "") {
  perfumes = (await fetchAdminPerfumes()).items;
  picker.replaceChildren(new Option("Yeni parfüm ekle", ""));
  perfumes.sort((a, b) => hasRealPhoto(a) - hasRealPhoto(b) || a.brand.localeCompare(b.brand, "tr") || a.name.localeCompare(b.name, "tr"));
  perfumes.forEach((item) => picker.add(new Option("", String(item.id))));
  renderPhotoCount();
  picker.value = String(selectedId);
  fillForm(perfumes.find((item) => item.id === Number(selectedId)));
}

function createReviewItem(review) {
  const item = make("li", review.hidden ? "ac-item is-off" : "ac-item");
  const text = make("div", "ac-item-main");
  text.append(
    make("strong", "", review.perfume_name),
    make("span", "", `${review.author_name}, ${renderStarsText(review.rating)}, ${formatDay(review.created_at)}`),
    make("p", "", review.comment)
  );
  const button = makeButton(review.hidden ? "Yayına Geri Al" : "Yayından Kaldır", async () => {
    button.disabled = true;
    try {
      const { hidden } = await setReviewHidden(review.id, !review.hidden);
      item.replaceWith(createReviewItem({ ...review, hidden }));
    } catch (error) {
      button.disabled = false;
      showToast(error?.message || "İşlem tamamlanamadı.");
    }
  });
  item.append(text, button);
  return item;
}

async function loadReviews(page = 1) {
  try {
    const data = await fetchAdminReviews(page);
    reviewList.replaceChildren(...data.items.map(createReviewItem));
    const previous = makeButton("Önceki", () => loadReviews(page - 1));
    const next = makeButton("Sonraki", () => loadReviews(page + 1));
    previous.disabled = page === 1;
    next.disabled = !data.has_next;
    pager.replaceChildren(previous, next);
  } catch (error) {
    showToast(error?.message || "Yorumlar yüklenemedi.");
  }
}

const EVENT_LABELS = {
  sayfa_ana: "Ana sayfa", sayfa_test: "Test sayfası", sayfa_katalog: "Katalog", sayfa_parfum: "Parfüm sayfası",
  sayfa_magaza: "Mağazalar", sayfa_hediye: "Hediye Seç", sayfa_hesap: "Hesap", test_basladi: "Teste başlayan",
  test_bitti: "Testi bitiren", sonuc_paylasildi: "Paylaşılan sonuç", fiyat_tiklandi: "Fiyat tıklaması",
};

function renderMessages({ items }) {
  const list = document.getElementById("adminMessages");
  if (!items.length) {
    list.replaceChildren(make("li", "ac-empty", "Henüz mesaj yok."));
    return;
  }
  list.replaceChildren(...items.map((message) => {
    const item = make("li", "ac-item");
    const text = make("div", "ac-item-main");
    text.append(
      make("strong", "", message.name),
      make("span", "", `${message.email}, ${formatDay(message.created_at)}`),
      make("p", "", message.message)
    );
    item.append(text, makeConfirmButton("Sil", "Silinsin mi?", async () => {
      try {
        renderMessages(await deleteAdminMessage(message.id));
      } catch (error) {
        showToast(error?.message || "Mesaj silinemedi.");
      }
    }));
    return item;
  }));
}

async function loadOverview() {
  const stats = await fetchAdminStats();
  const rows = [["Üye", stats.members], ["Yorum", stats.reviews], ...stats.events.map((row) => [EVENT_LABELS[row.event] || row.event, row.total])];
  document.getElementById("adminStats").replaceChildren(...rows.map(([label, value]) => {
    const box = make("div");
    box.append(make("dt", "", label), make("dd", "", String(value)));
    return box;
  }));
  document.getElementById("adminErrors").replaceChildren(
    ...(stats.errors.length
      ? stats.errors.map((error) => {
          const item = make("li", "ac-item");
          const text = make("div", "ac-item-main");
          text.append(make("strong", "", error.message), make("span", "", `${error.page}, ${error.times} kez, son: ${formatDay(error.last_seen)}`));
          item.append(text);
          return item;
        })
      : [make("li", "ac-empty", "Kayıtlı hata yok.")])
  );
  renderMessages(await fetchAdminMessages());
}

async function start() {
  if (started) return;
  const user = getUser();
  if (!user?.is_admin) {
    statusEl.textContent = user ? "Bu sayfa yalnızca yöneticiye açık." : "Bu sayfa için yönetici hesabıyla giriş yap.";
    return;
  }
  started = true;
  try {
    buildForm((await fetchAdminImages()).items);
    await loadPerfumes();
    await loadReviews();
    await loadOverview();
    statusEl.textContent = "";
    panels.hidden = false;
  } catch (error) {
    started = false;
    statusEl.textContent = error?.message || "Panel yüklenemedi.";
  }
}

picker.addEventListener("change", () => fillForm(perfumes.find((item) => item.id === Number(picker.value))));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorEl.textContent = "";
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const { id } = await savePerfume(readForm(), picker.value);
    await loadPerfumes(id);
    showToast("Parfüm kaydedildi.");
  } catch (error) {
    errorEl.textContent = error?.message || "Parfüm kaydedilemedi.";
  } finally {
    button.disabled = false;
  }
});

window.addEventListener("kokunu:session", start);
initShell();
