import { initShell } from "./ui-shell.js?v=38";

const button = document.getElementById("installBtn");
const status = document.getElementById("installStatus");
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(navigator.userAgent);
const isInstalled = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true || Boolean(window.KokunuBulApp);
const steps = document.getElementById(isIos ? "iosSteps" : "androidSteps");
let installPrompt = null;

function markInstalled() {
  button.hidden = true;
  status.textContent = "Kokunu Bul bu cihazda yüklü. Ana ekranından açabilirsin.";
}

window.addEventListener("beforeinstallprompt", (event) => {
  if (isAndroid) return;
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener("appinstalled", markInstalled);

/** Android'de APK iner. Diğer cihazlarda yükleme penceresi, o da yoksa ilgili adımlar açılır. */
button.addEventListener("click", async (event) => {
  if (isAndroid) {
    status.textContent = "İndirme başladı. Bitince dosyayı aç ve Yükle'ye bas.";
    return;
  }
  event.preventDefault();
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
