import {
  changeAccountPassword,
  deleteAccount as requestDelete,
  fetchAccountData,
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
  saveAccountData,
} from "./api.js?v=36";
import { getFavorites, replaceFavorites } from "./favorites.js?v=36";
import { getHistoryPayload, getScentHistory, replaceScentHistory } from "./scent-history.js?v=36";

/**
 * Oturum ve koku verisi eşitlemesi.
 * Oturum anahtarı HttpOnly çerezde durur, JavaScript onu göremez. Üye olmayanların
 * verisi yalnızca tarayıcıda kalır; giriş yapınca hesaptakiyle birleştirilir.
 */
const OWNER_KEY = "kokunu_bul_owner_v1";
const DIRTY_KEY = "kokunu_bul_unsynced_v1";
const LAST_QUIZ_KEY = "kokunu_bul_last_quiz_v1";
const PUSH_DELAY_MS = 700;

let user = null;
let canVerify = false;
let pushTimer = null;

function readKey(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (_err) {
    return null;
  }
}

function writeKey(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch (_err) {
    // Özel gezinmede depolama kapalı olabilir
  }
}

/** E-posta gönderimi kapalıysa doğrulama kutusu gösterilmez. */
export function canVerifyEmail() {
  return canVerify;
}

export async function reloadUser() {
  user = (await fetchCurrentUser()).user;
  announce();
}

export function getUser() {
  return user;
}

function announce() {
  window.dispatchEvent(new CustomEvent("kokunu:session", { detail: { user } }));
}

function toHistoryMap(data) {
  const map = {};
  (data.disliked_perfume_ids || []).forEach((id) => { map[id] = "disliked"; });
  (data.liked_perfume_ids || []).forEach((id) => { map[id] = "liked"; });
  (data.loved_perfume_ids || []).forEach((id) => { map[id] = "loved"; });
  return map;
}

function localPayload() {
  return {
    favorites: getFavorites().map((item) => ({ id: item.id, shelf: item.shelf || "gunluk" })),
    ...getHistoryPayload(),
  };
}

function writeLocal(favorites, history) {
  replaceFavorites(favorites);
  replaceScentHistory(history);
  window.dispatchEvent(new CustomEvent("kokunu:synced"));
}

function clearLocal() {
  writeLocal([], {});
  [OWNER_KEY, DIRTY_KEY, LAST_QUIZ_KEY].forEach((key) => writeKey(key, null));
}

async function push() {
  window.clearTimeout(pushTimer);
  pushTimer = null;
  if (!user) return;
  await saveAccountData(localPayload());
  // İstek sürerken yeni bir değişiklik olduysa işaret kalır
  if (!pushTimer) writeKey(DIRTY_KEY, null);
}

async function sync() {
  const owner = readKey(OWNER_KEY);
  const mine = String(user.id);

  if (owner === mine && readKey(DIRTY_KEY)) {
    await push();
    return;
  }

  const remote = await fetchAccountData();
  if (owner === null) {
    const local = getFavorites();
    const known = new Set(remote.favorites.map((item) => item.id));
    const favorites = [...remote.favorites, ...local.filter((item) => !known.has(item.id))];
    const history = { ...toHistoryMap(remote), ...getScentHistory() };
    writeLocal(favorites, history);
    writeKey(OWNER_KEY, mine);
    await push();
    return;
  }
  writeLocal(remote.favorites, toHistoryMap(remote));
  writeKey(OWNER_KEY, mine);
}

async function startSession(nextUser) {
  user = nextUser;
  announce();
  try {
    await sync();
  } catch (_err) {
    // Bağlantı koptuysa bir sonraki açılışta yeniden denenir
  }
}

export async function initSession() {
  window.addEventListener("kokunu:local-change", () => {
    if (!user) return;
    writeKey(DIRTY_KEY, "1");
    window.clearTimeout(pushTimer);
    pushTimer = window.setTimeout(() => push().catch(() => {}), PUSH_DELAY_MS);
  });

  let current;
  try {
    const session = await fetchCurrentUser();
    current = session.user;
    canVerify = Boolean(session.can_verify_email);
  } catch (_err) {
    return; // Çevrimdışıyken yereldeki veriye dokunma
  }
  if (current) {
    await startSession(current);
    return;
  }
  // Oturum süresi dolmuşsa hesaba ait veri bu tarayıcıda kalmasın
  if (readKey(OWNER_KEY)) clearLocal();
  announce();
}

export async function register(form) {
  await startSession((await registerAccount(form)).user);
}

export async function login(form) {
  await startSession((await loginAccount(form)).user);
}

export async function logout() {
  if (readKey(DIRTY_KEY)) await push();
  await logoutAccount();
  user = null;
  clearLocal();
  announce();
}

export function changePassword(currentPassword, newPassword) {
  return changeAccountPassword(currentPassword, newPassword);
}

export async function deleteAccount(password) {
  await requestDelete(password);
  user = null;
  clearLocal();
  announce();
}
