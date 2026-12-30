import { initShell } from "./ui-shell.js?v=39";

const APK = "/kokunu-bul.apk";
const button = document.getElementById("installBtn");
const status = document.getElementById("installStatus");
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(navigator.userAgent);
const isInstalled = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true || Boolean(window.KokunuBulApp);
const steps = document.getElementById(isIos ? "iosSteps" : "androidSteps");
const openedInChrome = new URLSearchParams(window.location.search).has("chrome");
let installPrompt = null;
let hasApk = false;

function markInstalled() {
  button.hidden = true;
  status.textContent = "Kokunu Bul bu cihazda yüklü. Ana ekranından açabilirsin.";
}

function showSteps() {
  status.textContent = isIos
    ? "iPhone'da yükleme Safari'nin Paylaş menüsünden yapılır. Adımlar aşağıda."
    : "Tarayıcın yükleme penceresini açmadı. Aşağıdaki adımları izle.";
  steps.scrollIntoView({ behavior: "smooth", block: "center" });
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener("appinstalled", markInstalled);

/** Yükleme penceresi sayfa açıldıktan biraz sonra hazır olabilir; kısa süre beklenir. */
async function waitForPrompt() {
  for (let i = 0; i < 12 && !installPrompt; i += 1) await new Promise((done) => { setTimeout(done, 250); });
  return installPrompt;
}

/** WhatsApp gibi uygulamaların içinde yükleme çalışmaz; sayfa Chrome'da yeniden açılır. */
function openInChrome() {
  status.textContent = "Sayfa Chrome'da açılıyor. Orada Uygulamayı İndir'e tekrar bas.";
  window.location.href = `intent://${window.location.host}/indir.html?chrome=1#Intent;scheme=https;package=com.android.chrome;end`;
}

button.addEventListener("click", async (event) => {
  if (hasApk) {
    status.textContent = "İndirme başladı. Bitince dosyayı aç ve Yükle'ye bas.";
    return;
  }
  event.preventDefault();
  const prompt = isIos ? null : await waitForPrompt();
  if (prompt) {
    installPrompt = null;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome !== "accepted") status.textContent = "Yükleme iptal edildi. İstediğin zaman yeniden deneyebilirsin.";
  } else if (isAndroid && !openedInChrome) {
    openInChrome();
  } else {
    showSteps();
  }
});

/** Android dosyası siteye eklendiyse düğme doğrudan onu indirir. */
async function useApkIfReady() {
  try {
    const { ok } = await fetch(APK, { method: "HEAD", cache: "no-store" });
    if (!ok) return;
    hasApk = true;
    button.href = APK;
    button.setAttribute("download", "kokunu-bul.apk");
    const lines = [
      "Uygulamayı İndir düğmesine bas. Chrome uyarırsa Yine de indir'i seç.",
      "İnen kokunu-bul.apk dosyasını aç.",
      "Telefonun sorarsa bu kaynağa izin ver, sonra Yükle'ye bas.",
    ];
    steps.querySelectorAll("li").forEach((item, index) => { item.textContent = lines[index]; });
  } catch (_err) {
    // Dosya denetlenemezse tarayıcının kendi yüklemesi kullanılır
  }
}

if (isIos || isAndroid) {
  steps.classList.add("is-mine");
  steps.parentElement.prepend(steps);
}
if (isInstalled) markInstalled();
else if (isAndroid) useApkIfReady();
initShell();
