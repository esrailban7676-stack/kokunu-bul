import { sendJson } from "./api.js?v=38";
import "./static-page.js?v=38";
import { getUser } from "./session.js?v=38";

const form = document.getElementById("contactForm");
const statusEl = document.getElementById("contactStatus");
const button = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusEl.textContent = "";
  statusEl.classList.remove("is-ok");
  button.disabled = true;
  try {
    await sendJson("/api/iletisim", Object.fromEntries(new FormData(form)));
    form.reset();
    statusEl.classList.add("is-ok");
    statusEl.textContent = "Mesajın bize ulaştı. Cevabı yazdığın e-postaya göndereceğiz.";
  } catch (error) {
    statusEl.textContent = error?.message || "Mesaj gönderilemedi. Lütfen tekrar dene.";
  } finally {
    button.disabled = false;
  }
});

window.addEventListener("kokunu:session", () => {
  const user = getUser();
  if (!user) return;
  form.elements.name.value ||= user.name;
  form.elements.email.value ||= user.email;
});
