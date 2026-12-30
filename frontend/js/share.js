import { t } from "./i18n.js?v=39";

/** Telefonda paylaşım menüsünü açar, desteklenmiyorsa bağlantıyı kopyalar. */
export async function shareLink({ title, text = "", url }, notify) {
  try {
    if (window.KokunuBulApp) {
      window.KokunuBulApp.share(text ? `${t(text)} ${url}` : url);
      return true;
    }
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

/** Çizilen kartı indirir; Android uygulamasında galeriye kaydeder. */
export function savePng(canvas, name) {
  const image = canvas.toDataURL("image/png");
  if (window.KokunuBulApp) {
    window.KokunuBulApp.savePng(image, name);
    return;
  }
  const link = document.createElement("a");
  link.download = name;
  link.href = image;
  link.click();
}
