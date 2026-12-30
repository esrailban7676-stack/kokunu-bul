import { t } from "./i18n.js?v=41";

/** Telefonda paylaşım menüsünü açar, desteklenmiyorsa bağlantıyı kopyalar. */
export async function shareLink({ title, text = "", url }, notify) {
  try {
    if (navigator.share) {
      await navigator.share({ title: t(title), text: text && t(text), url });
      return true;
    }
    await navigator.clipboard.writeText(text ? `${t(text)} ${url}` : url);
    notify?.("Bağlantı kopyalandı.");
    return true;
  } catch (error) {
    if (error?.name !== "AbortError") notify?.("Bağlantı kopyalanamadı. Adres çubuğundan kopyalayabilirsin.");
    return false;
  }
}
