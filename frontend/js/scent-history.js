const STORAGE_KEY = "kokunu_bul_scent_history_v1";
const VALID_REACTIONS = new Set(["loved", "liked", "disliked"]);
const MAX_PER_BUCKET = 20;

export function getScentHistory() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const clean = {};
    Object.entries(parsed).forEach(([idStr, reaction]) => {
      const idNum = Number(idStr);
      if (Number.isInteger(idNum) && idNum > 0 && VALID_REACTIONS.has(reaction)) {
        clean[String(idNum)] = reaction;
      }
    });
    return clean;
  } catch (_err) {
    return {};
  }
}

/** Hesaptan gelen geçmişi yazar; değişiklik bildirimi göndermez. */
export function replaceScentHistory(map) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch (_err) {
    // Ignore storage quota errors
  }
}

function saveScentHistory(map) {
  replaceScentHistory(map);
  window.dispatchEvent(new CustomEvent("kokunu:local-change"));
}

export function setPerfumeReaction(perfumeId, reaction) {
  const idNum = Number(perfumeId);
  if (!Number.isInteger(idNum) || idNum <= 0) return getScentHistory();

  const current = getScentHistory();
  const key = String(idNum);

  if (!reaction || current[key] === reaction) {
    delete current[key];
  } else if (VALID_REACTIONS.has(reaction)) {
    const sameBucketCount = Object.values(current).filter((v) => v === reaction).length;
    if (sameBucketCount >= MAX_PER_BUCKET && current[key] !== reaction) {
      return current;
    }
    current[key] = reaction;
  }

  saveScentHistory(current);
  return current;
}

export function clearScentHistory() {
  saveScentHistory({});
  return {};
}

export function getHistoryPayload() {
  const map = getScentHistory();
  const loved_perfume_ids = [];
  const liked_perfume_ids = [];
  const disliked_perfume_ids = [];

  Object.entries(map).forEach(([idStr, reaction]) => {
    const id = Number(idStr);
    if (reaction === "loved" && loved_perfume_ids.length < MAX_PER_BUCKET) {
      loved_perfume_ids.push(id);
    } else if (reaction === "liked" && liked_perfume_ids.length < MAX_PER_BUCKET) {
      liked_perfume_ids.push(id);
    } else if (reaction === "disliked" && disliked_perfume_ids.length < MAX_PER_BUCKET) {
      disliked_perfume_ids.push(id);
    }
  });

  return { loved_perfume_ids, liked_perfume_ids, disliked_perfume_ids };
}

export function getHistoryCounts() {
  const payload = getHistoryPayload();
  const total =
    payload.loved_perfume_ids.length +
    payload.liked_perfume_ids.length +
    payload.disliked_perfume_ids.length;
  return {
    total,
    loved: payload.loved_perfume_ids.length,
    liked: payload.liked_perfume_ids.length,
    disliked: payload.disliked_perfume_ids.length,
  };
}
