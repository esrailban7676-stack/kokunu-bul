/** Ana sayfadaki soru kutusu: soruyu adres satırına yazmadan danışman sayfasına taşır. */
export const PENDING_KEY = "kokunu_bul_soru";

export function initHomeAsk() {
  const form = document.getElementById("homeAskForm");
  const input = document.getElementById("homeAskText");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) {
      input.focus();
      return;
    }
    try {
      window.sessionStorage.setItem(PENDING_KEY, question);
    } catch (_err) {
      // Gizli modda taşınamazsa soru sayfası boş açılır
    }
    window.location.assign("/danisman.html");
  });
}

/** Bekleyen soruyu bir kez verir; sayfa yenilenince tekrar sorulmaz. */
export function takePendingQuestion() {
  try {
    const question = window.sessionStorage.getItem(PENDING_KEY) || "";
    window.sessionStorage.removeItem(PENDING_KEY);
    return question;
  } catch (_err) {
    return "";
  }
}
