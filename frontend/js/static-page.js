import { requestJson } from "./api.js?v=38";
import { initShell } from "./ui-shell.js?v=38";

/** Künye bilgisi .env dosyasından gelir; girilmemişse sayfadaki genel ifade kalır. */
export async function fillSiteInfo() {
  const owner = document.querySelector("[data-site-owner]");
  const mail = document.querySelector("[data-site-email]");
  const contact = document.querySelector("[data-site-contact]");
  if (!owner && !mail && !contact) return;
  try {
    const info = await requestJson("/api/site-bilgisi");
    if (owner && info.owner) owner.textContent = info.owner;
    if (!info.email) return;
    const link = document.createElement("a");
    link.href = `mailto:${info.email}`;
    link.textContent = info.email;
    if (mail) mail.append(" veya ", link.cloneNode(true), " adresine yazabilirsin");
    if (contact) {
      contact.append("Doğrudan yazmak istersen: ", link);
      contact.classList.remove("is-hidden");
    }
  } catch (_err) {
    // Bilgi alınamazsa iletişim formu yine çalışır
  }
}

initShell();
fillSiteInfo();
