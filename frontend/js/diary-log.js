import { addDiaryEntry } from "./api-member.js?v=38";
import { getUser } from "./session.js?v=38";

/** "Bugün bunu sıktım": parfümü bugünün günlüğüne ekler. */
export async function logToday(perfume, onNotify = () => {}) {
  if (!getUser()) {
    onNotify("Koku günlüğü tutmak için önce giriş yap.");
    return;
  }
  try {
    const { created } = await addDiaryEntry(perfume.id);
    onNotify(created ? `${perfume.name} bugünün günlüğüne eklendi.` : `${perfume.name} bugünün günlüğünde zaten var.`);
  } catch (error) {
    onNotify(error?.message || "Günlüğe eklenemedi. Lütfen tekrar dene.");
  }
}
