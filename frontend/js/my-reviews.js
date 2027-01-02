import { deleteMyReview, fetchMyReviews, updateMyReview } from "./api-member.js?v=42";
import { formatDay, make, makeButton, makeConfirmButton } from "./dom.js?v=42";
import { createStarPicker } from "./reviews-form.js?v=42";
import { renderStarsText } from "./reviews-render.js?v=42";

const PICKERS = [["Genel Puan", "rating"], ["Kalıcılık", "longevity_rating"], ["Yayılım", "sillage_rating"]];

function createEditor(review, { onSaved, onCancel }) {
  const form = make("form", "ac-form ac-inline");
  const state = { rating: review.rating, longevity_rating: review.longevity_rating, sillage_rating: review.sillage_rating };
  PICKERS.forEach(([label, key]) => {
    form.append(createStarPicker(label, key, state[key], (value) => { state[key] = value; }).element);
  });
  const label = make("label", "", "Yorumun");
  const comment = make("textarea", "review-textarea", "", { maxLength: 500, value: review.comment });
  label.append(comment);
  const error = make("p", "ac-error");
  error.setAttribute("role", "alert");
  const actions = make("div", "ac-actions");
  const save = make("button", "btn btn-primary btn-sm", "Kaydet", { type: "submit" });
  actions.append(save, makeButton("Vazgeç", onCancel));
  form.append(label, error, actions);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = comment.value.trim();
    if (text.length < 10) {
      error.textContent = "Yorumun en az 10 karakter olmalı.";
      comment.focus();
      return;
    }
    save.disabled = true;
    try {
      onSaved(await updateMyReview(review.id, { ...state, skin_type: review.skin_type, comment: text }));
    } catch (err) {
      error.textContent = err?.message || "Yorum kaydedilemedi.";
      save.disabled = false;
    }
  });
  return form;
}

function createItem(review, render, onNotify) {
  const item = make("li", "ac-item");
  const title = () => make("strong", "", `${review.perfume_name}, ${review.perfume_brand}`);
  const show = () => {
    const text = make("div", "ac-item-main");
    text.append(title(), make("span", "", `${renderStarsText(review.rating)}  ${formatDay(review.created_at)}`));
    if (review.hidden) text.append(make("span", "ac-flag", "Yönetici tarafından yayından kaldırıldı"));
    text.append(make("p", "", review.comment, { translate: false, dir: "auto" }));
    const actions = make("div", "ac-actions");
    const edit = makeButton("Düzenle", () => {
      item.replaceChildren(title(), createEditor(review, {
        onSaved: (data) => { render(data); onNotify("Yorumun güncellendi."); },
        onCancel: show,
      }));
    });
    edit.setAttribute("aria-label", `${review.perfume_name} yorumunu düzenle`);
    actions.append(edit, makeConfirmButton("Sil", "Silinsin mi?", async () => {
      try {
        render(await deleteMyReview(review.id));
        onNotify("Yorumun silindi.");
      } catch (error) {
        onNotify(error?.message || "Yorum silinemedi.");
      }
    }));
    item.replaceChildren(text, actions);
  };
  show();
  return item;
}

export async function loadMyReviews(container, onNotify) {
  const render = (data) => {
    if (!data.items.length) {
      container.replaceChildren(make("p", "ac-empty", "Henüz yorumun yok. Giriş yapmışken yazdığın yorumlar burada görünür."));
      return;
    }
    const list = make("ul", "ac-list");
    list.append(...data.items.map((review) => createItem(review, render, onNotify)));
    container.replaceChildren(list);
  };
  try {
    render(await fetchMyReviews());
  } catch (error) {
    container.replaceChildren(make("p", "ac-empty", error?.message || "Yorumların yüklenemedi."));
  }
}
