const DEFAULT_CENTER = [39.0, 35.2];
const DEFAULT_ZOOM = 6;
const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION = "&copy; OpenStreetMap katkıcıları";

export function formatDistance(distanceM) {
  if (typeof distanceM !== "number" || Number.isNaN(distanceM)) {
    return "";
  }
  if (distanceM < 1000) {
    return `${Math.round(distanceM)} m`;
  }
  return `${(distanceM / 1000).toFixed(1)} km`;
}

function buildPopupContent(shop) {
  const box = document.createElement("div");
  box.className = "popup-card";

  const title = document.createElement("h4");
  title.className = "popup-title";
  title.textContent = shop.name;

  const meta = document.createElement("p");
  meta.className = "popup-meta";
  meta.textContent = `${shop.category} • ${formatDistance(shop.distance_m)}`;

  const address = document.createElement("p");
  address.className = "popup-address";
  address.textContent = shop.address;

  const link = document.createElement("a");
  link.className = "popup-link";
  link.href = shop.directions_url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Google Haritalar'da Yol Tarifi Al";

  box.append(title, meta, address, link);
  return box;
}

export class PerfumeryMap {
  constructor(containerId, onSelectShop = null) {
    this.containerId = containerId;
    this.onSelectShop = onSelectShop;
    this.map = null;
    this.userMarker = null;
    this.radiusCircle = null;
    this.shopLayer = null;
    this.markersById = new Map();
  }

  init() {
    const container = document.getElementById(this.containerId);
    if (!container) return false;
    if (typeof window.L === "undefined") {
      container.textContent = "Harita kütüphanesi yüklenemedi; mağazaları listeden inceleyebilirsin.";
      return false;
    }

    this.map = window.L.map(this.containerId, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      scrollWheelZoom: true,
    });

    window.L.tileLayer(OSM_TILE_URL, {
      maxZoom: 19,
      attribution: OSM_ATTRIBUTION,
    }).addTo(this.map);

    this.shopLayer = window.L.layerGroup().addTo(this.map);
    return true;
  }

  updateView(origin, shops, radiusM) {
    if (!this.map || typeof window.L === "undefined") return;

    if (this.userMarker) {
      this.map.removeLayer(this.userMarker);
    }
    if (this.radiusCircle) {
      this.map.removeLayer(this.radiusCircle);
    }
    this.shopLayer.clearLayers();
    this.markersById.clear();

    const originLatLng = [origin.lat, origin.lng];
    this.radiusCircle = window.L.circle(originLatLng, {
      radius: radiusM,
      color: "#C59D5F",
      fillColor: "#C59D5F",
      fillOpacity: 0.08,
      weight: 1.5,
    }).addTo(this.map);

    this.userMarker = window.L.circleMarker(originLatLng, {
      radius: 9,
      color: "#FFFFFF",
      weight: 3,
      fillColor: "#1E1E24",
      fillOpacity: 1,
    }).addTo(this.map);

    const originPopup = document.createElement("strong");
    originPopup.textContent = origin.label || "Seçilen Konum";
    this.userMarker.bindPopup(originPopup);

    const bounds = window.L.latLngBounds([originLatLng]);

    shops.forEach((shop) => {
      const marker = window.L.marker([shop.lat, shop.lng]);
      marker.bindPopup(buildPopupContent(shop));
      marker.on("click", () => {
        if (typeof this.onSelectShop === "function") {
          this.onSelectShop(shop.id);
        }
      });
      marker.addTo(this.shopLayer);
      this.markersById.set(shop.id, marker);
      bounds.extend([shop.lat, shop.lng]);
    });

    if (shops.length > 0) {
      this.map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    } else {
      this.map.setView(originLatLng, radiusM >= 15000 ? 11 : 13);
    }
  }

  focusShop(shopId) {
    const marker = this.markersById.get(shopId);
    if (!marker || !this.map) return;
    this.map.flyTo(marker.getLatLng(), Math.max(this.map.getZoom(), 15), { duration: 0.45 });
    marker.openPopup();
  }
}
