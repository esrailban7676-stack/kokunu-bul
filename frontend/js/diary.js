import { deleteDiaryEntry, fetchDiary, updateDiaryEntry } from "./api-member.js?v=35";
import { t } from "./i18n.js?v=35";
import { formatDay, make, makeButton, makeConfirmButton } from "./dom.js?v=35";

function hoursText(hours) {
  if (hours === null) return "Süre yazılmadı";
  return hours === 0 ? "1 saatten az kaldı" : `${hours} saat kaldı`;
}

function createEditor(entry, { onSaved, onCancel, onNotify }) {
  const form = make("form", "ac-form ac-inline");
  const hoursLabel = make("label", "", "Kaç saat kaldı?");
  const hours = make("select");
  hours.add(new Option("Yazma", ""));
  hours.add(new Option("1 saatten az", "0"));
  for (let h = 1; h <= 24; h += 1) hours.add(new Option(`${h} saat`, String(h)));
  hours.value = entry.hours === null ? "" : String(entry.hours);
  hoursLabel.append(hours);
  const noteLabel = make("label", "", "Kısa not");
  const note = make("input", "", "", { type: "text", maxLength: 200, value: entry.note });
  noteLabel.append(note);
  const actions = make("div", "ac-actions");
  const save = make("button", "btn btn-primary btn-sm", "Kaydet", { type: "submit" });
  actions.append(save, makeButton("Vazgeç", onCancel));
  form.append(hoursLabel, noteLabel, actions);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    save.disabled = true;
    try {
      onSaved(await updateDiaryEntry(entry.id, {
        hours: hours.value === "" ? null : Number(hours.value),
        note: note.value.trim(),
      }));
    } catch (error) {
      onNotify(error?.message || "Kaydedilemedi.");
      save.disabled = false;
    }
  });
  return form;
}

function createEntry(entry, render, onNotify) {
  const item = make("li", "ac-item");
  const show = () => {
    const text = make("div", "ac-item-main");
    text.append(make("strong", "", entry.name), make("span", "", `${formatDay(entry.day)}, ${t(hoursText(entry.hours))}`));
    if (entry.note) text.append(make("p", "", entry.note, { translate: false, dir: "auto" }));
    const actions = make("div", "ac-actions");
    const edit = makeButton("Düzenle", () => {
      item.replaceChildren(make("strong", "", entry.name), createEditor(entry, { onSaved: render, onCancel: show, onNotify }));
    });
    edit.setAttribute("aria-label", `${entry.name} kaydını düzenle`);
    actions.append(edit, makeConfirmButton("Sil", "Silinsin mi?", async () => {
      try {
        render(await deleteDiaryEntry(entry.id));
      } catch (error) {
        onNotify(error?.message || "Silinemedi.");
      }
    }));
    item.replaceChildren(text, actions);
  };
  show();
  return item;
}

export async function loadDiary(container, onNotify) {
  const render = (data) => {
    if (!data.items.length) {
      container.replaceChildren(make("p", "ac-empty", "Günlüğün boş. Bir parfümün detayını açıp “Bugün Bunu Sıktım” düğmesine bas."));
      return;
    }
    const top = make("ol", "ac-top");
    data.most_used.forEach((row) => {
      const li = make("li");
      const average = row.average_hours === null ? "" : `, ortalama ${String(row.average_hours).replace(".", ",")} saat`;
      li.append(make("strong", "", row.name), make("span", "", `${row.times} gün${average}`));
      top.append(li);
    });
    const list = make("ul", "ac-list");
    list.append(...data.items.map((entry) => createEntry(entry, render, onNotify)));
    container.replaceChildren(make("h3", "", "En çok sıktıkların"), top, make("h3", "", "Son kayıtlar"), list);
  };
  try {
    render(await fetchDiary());
  } catch (error) {
    container.replaceChildren(make("p", "ac-empty", error?.message || "Günlük yüklenemedi."));
  }
}
