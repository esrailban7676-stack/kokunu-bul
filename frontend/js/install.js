import { initShell } from "./ui-shell.js?v=37";

const button = document.getElementById("installBtn");
const status = document.getElementById("installStatus");
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(navigator.userAgent);
const isInstalled = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const steps = document.getElementById(isIos ? "iosSteps" : "androidSteps");
let installPrompt = null;

function markInstalled() {
  button.hidden = true;
  status.textContent = "Kokunu Bul bu cihazda yüklü. Ana ekranından açabilirsin.";
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener("appinstalled", markInstalled);

/** Tarayıcı kendi yükleme penceresini sunuyorsa onu açar; sunmuyorsa ilgili adımları gösterir. */
button.addEventListener("click", async () => {
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = null;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome !== "accepted") status.textContent = "Yükleme iptal edildi. İstediğin zaman yeniden deneyebilirsin.";
    return;
  }
  status.textContent = isIos
    ? "iPhone'da yükleme Safari'nin Paylaş menüsünden yapılır. Adımlar aşağıda."
    : "Tarayıcın yükleme penceresini açmadı. Aşağıdaki adımları izle.";
  steps.scrollIntoView({ behavior: "smooth", block: "center" });
});

if (isIos || isAndroid) {
  steps.classList.add("is-mine");
  steps.parentElement.prepend(steps);
}
if (isInstalled) markInstalled();
initShell();
