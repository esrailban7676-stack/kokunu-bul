const DEFAULT_TIMEOUT_MS = 8000;

function resolveApiBase() {
  if (window.location.protocol === "file:") {
    return "http://127.0.0.1:8000";
  }
  return "";
}

const API_BASE = resolveApiBase();

async function requestJson(path, options = {}) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new Error("İnternet bağlantın kesilmiş görünüyor. Bağlantını kontrol edip tekrar dene.");
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      let detailMessage = `Sunucu yanıtı başarısız (${response.status}).`;
      try {
        const errBody = await response.json();
        if (typeof errBody?.detail === "string") {
          detailMessage = errBody.detail;
        } else if (Array.isArray(errBody?.detail) && errBody.detail.length > 0) {
          detailMessage = errBody.detail[0]?.msg || detailMessage;
        }
      } catch (_parseError) {
        // Keep fallback message when response is not JSON.
      }
      const err = new Error(detailMessage);
      err.status = response.status;
      throw err;
    }

    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("İstek zaman aşımına uğradı. Lütfen bağlantını kontrol et.");
    }
    if (error instanceof TypeError) {
      throw new Error("Sunucuya ulaşılamıyor. İnternet bağlantını kontrol edip tekrar dene.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function fetchHealth() {
  return requestJson("/api/health");
}

export function fetchPerfumes(options = 6) {
  const params = new URLSearchParams();
  if (typeof options === "number") {
    if (options > 0) params.set("limit", String(options));
  } else if (options && typeof options === "object") {
    const {
      limit,
      q,
      season,
      note,
      genderStyle,
      priceTier,
      minRating,
      sort,
    } = options;
    if (limit) params.set("limit", String(limit));
    if (q && q.trim()) params.set("q", q.trim().slice(0, 80));
    if (season) params.set("season", season);
    if (note) params.set("note", note);
    if (genderStyle) params.set("gender_style", genderStyle);
    if (priceTier) params.set("price_tier", priceTier);
    if (minRating) params.set("min_rating", String(minRating));
    if (sort && sort !== "default") params.set("sort", sort);
  }
  const qs = params.toString();
  return requestJson(qs ? `/api/perfumes?${qs}` : "/api/perfumes");
}

export function requestRecommendation(answers) {
  return requestJson("/api/recommend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(answers),
  });
}

export function requestTasteProfile(payload) {
  return requestJson("/api/taste-profile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function fetchNearbyShops(lat, lng, radius = 5000) {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radius: String(radius),
  });
  return requestJson(`/api/nearby-shops?${params.toString()}`);
}

export function fetchPerfumeReviews(
  perfumeId,
  { page = 1, limit = 6, sort = "newest", skinType = "" } = {}
) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    sort: String(sort),
  });
  if (skinType) {
    params.set("skin_type", skinType);
  }
  return requestJson(`/api/perfumes/${encodeURIComponent(perfumeId)}/reviews?${params.toString()}`);
}

export function submitPerfumeReview(perfumeId, payload) {
  return requestJson(`/api/perfumes/${encodeURIComponent(perfumeId)}/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function fetchPerfumePairings(perfumeId) {
  return requestJson(`/api/perfumes/${encodeURIComponent(perfumeId)}/pairings`);
}

export function fetchPerfumeRecipe(perfumeId, { skin = "", intensity = "" } = {}) {
  const params = new URLSearchParams();
  if (skin) params.set("skin", skin);
  if (intensity) params.set("intensity", intensity);
  const qs = params.toString();
  return requestJson(
    `/api/perfumes/${encodeURIComponent(perfumeId)}/recipe${qs ? `?${qs}` : ""}`
  );
}
