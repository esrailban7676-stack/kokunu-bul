import { requestPasswordLink, resetPassword, sendVerifyLink, verifyEmail } from "./api-member.js?v=30";
import { loadDiary } from "./diary.js?v=30";
import { getFavorites } from "./favorites.js?v=30";
import { loadMyReviews } from "./my-reviews.js?v=30";
import { getHistoryCounts } from "./scent-history.js?v=30";
import { canVerifyEmail, changePassword, deleteAccount, getUser, login, logout, register, reloadUser } from "./session.js?v=30";
import { initShell, showToast } from "./ui-shell.js?v=30";

const guestView = document.getElementById("guestView");
const memberView = document.getElementById("memberView");
const tabs = [...document.querySelectorAll("[data-tab]")];
const forms = {
  login: document.getElementById("loginForm"),
  register: document.getElementById("registerForm"),
  forgot: document.getElementById("forgotForm"),
  reset: document.getElementById("resetForm"),
};
// Anahtar # işaretinden sonra gelir; sunucu kayıtlarına düşmez ve adres çubuğundan hemen silinir
const hashParams = new URLSearchParams(window.location.hash.slice(1));
const resetToken = hashParams.get("sifirla");
const verifyToken = hashParams.get("dogrula");
let loadedFor = null;

function selectTab(name) {
  tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.tab === name)));
  Object.entries(forms).forEach(([key, form]) => form.classList.toggle("is-hidden", key !== name));
}

function render() {
  const user = getUser();
  guestView.classList.toggle("is-hidden", Boolean(user));
  memberView.classList.toggle("is-hidden", !user);
  document.getElementById("memberPanels").classList.toggle("is-hidden", !user);
  if (!user) {
    loadedFor = null;
    return;
  }
  document.getElementById("verifyBox").classList.toggle("is-hidden", user.email_verified || !canVerifyEmail());
  document.getElementById("adminLink").classList.toggle("is-hidden", !user.is_admin);
  if (loadedFor !== user.id) {
    loadedFor = user.id;
    loadDiary(document.getElementById("diaryContent"), showToast);
    loadMyReviews(document.getElementById("myReviewsContent"), showToast);
  }
  document.getElementById("memberName").textContent = `Merhaba, ${user.name}`;
  document.getElementById("memberEmail").textContent = user.email;
  document.getElementById("memberFavorites").textContent = String(getFavorites().length);
  document.getElementById("memberHistory").textContent = String(getHistoryCounts().total);
}

/** Formu gönderirken düğmeyi kilitler, hatayı formun içinde gösterir. */
function bindForm(form, action) {
  const errorEl = form.querySelector("[data-error]");
  const button = form.querySelector('button[type="submit"]');
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorEl.textContent = "";
    button.disabled = true;
    try {
      await action(new FormData(form));
      form.reset();
    } catch (error) {
      errorEl.textContent = error?.message || "İşlem tamamlanamadı. Lütfen tekrar dene.";
    } finally {
      button.disabled = false;
    }
  });
}

tabs.forEach((tab) => tab.addEventListener("click", () => selectTab(tab.dataset.tab)));

bindForm(forms.login, async (data) => {
  await login({ email: data.get("email"), password: data.get("password") });
  render();
  showToast(`Hoş geldin, ${getUser().name}.`);
});

document.getElementById("forgotBtn").addEventListener("click", () => selectTab("forgot"));

bindForm(forms.forgot, async (data) => {
  await requestPasswordLink(data.get("email"));
  selectTab("login");
  showToast("Bu e-postayla bir hesap varsa bağlantıyı gönderdik.");
});

bindForm(forms.reset, async (data) => {
  await resetPassword(resetToken, data.get("next"));
  selectTab("login");
  showToast("Şifren yenilendi. Yeni şifrenle giriş yap.");
});

bindForm(forms.register, async (data) => {
  await register({
    name: data.get("name"),
    email: data.get("email"),
    password: data.get("password"),
    acceptStorage: data.get("accept") === "on",
  });
  render();
  showToast("Hesabın açıldı. Favorilerin artık hesabında.");
});

bindForm(document.getElementById("passwordForm"), async (data) => {
  await changePassword(data.get("current"), data.get("next"));
  showToast("Şifren değişti. Diğer cihazlardaki oturumların kapatıldı.");
});

bindForm(document.getElementById("deleteForm"), async (data) => {
  await deleteAccount(data.get("password"));
  render();
  showToast("Hesabın ve kayıtlı bilgilerin silindi.");
});

document.getElementById("logoutBtn").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await logout();
    selectTab("login");
    render();
    showToast("Çıkış yaptın.");
  } catch (error) {
    showToast(error?.message || "Çıkış yapılamadı. Lütfen tekrar dene.");
  } finally {
    button.disabled = false;
  }
});

document.getElementById("verifySendBtn").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await sendVerifyLink();
    showToast("Bağlantıyı gönderdik. Gelen kutunu ve gereksiz klasörünü kontrol et.");
  } catch (error) {
    showToast(error?.message || "Bağlantı gönderilemedi. Lütfen tekrar dene.");
    button.disabled = false;
  }
});

async function confirmEmail() {
  window.history.replaceState(null, "", "/account.html?sekme=giris");
  try {
    await verifyEmail(verifyToken);
    showToast("E-posta adresin doğrulandı.");
    await reloadUser();
  } catch (error) {
    showToast(error?.message || "E-posta doğrulanamadı.");
  }
}

window.addEventListener("kokunu:session", render);
window.addEventListener("kokunu:synced", render);
window.addEventListener("kokunu:local-change", render);

if (resetToken) {
  window.history.replaceState(null, "", "/account.html");
  selectTab("reset");
} else {
  selectTab(verifyToken || new URLSearchParams(window.location.search).get("sekme") === "giris" ? "login" : "register");
}
initShell({ onFavoriteRemoved: render });
if (verifyToken) confirmEmail();
