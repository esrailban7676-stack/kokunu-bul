const DEFAULT_TIMEOUT_MS = 8000;

function resolveApiBase() {
  if (window.location.protocol === "file:") {
    return "http://127.0.0.1:8000";
  }
  return "";
}

const API_BASE = resolveApiBase();

async function requestJson(path, options = {}) {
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
      throw new Error(`Sunucu yanıtı başarısız (${response.status}).`);
    }

    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("İstek zaman aşımına uğradı. Lütfen bağlantını kontrol et.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function fetchHealth() {
  return requestJson("/api/health");
}

export function fetchPerfumes(limit = 6) {
  const params = new URLSearchParams();
  if (limit) {
    params.set("limit", String(limit));
  }
  return requestJson(`/api/perfumes?${params.toString()}`);
}

export function requestRecommendation(answers) {
  return requestJson("/api/recommend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(answers),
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
