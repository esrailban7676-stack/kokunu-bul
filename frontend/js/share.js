/** Telefonda paylaşım menüsünü açar, desteklenmiyorsa bağlantıyı kopyalar. */
export async function shareLink({ title, text = "", url }, notify) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return true;
    }
    await navigator.clipboard.writeText(text ? `${text} ${url}` : url);
    notify?.("Bağlantı kopyalandı.");
    return true;
  } catch (error) {
    if (error?.name !== "AbortError") notify?.("Bağlantı kopyalanamadı. Adres çubuğundan kopyalayabilirsin.");
    return false;
  }
}
