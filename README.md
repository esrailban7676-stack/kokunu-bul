<div align="center">

<br />

# ❀ KOKUNU BUL ❀

### *Kişisel Parfümeri, Nota Analizi ve Koku Keşif Platformu*

*Çiçeksi notalar, cilt uyumu, parfümcü QR reçeteleri ve gerçek kullanıcı deneyimleriyle imza kokunu bir dakikada keşfet.*

<br />

<p>
  <img src="https://img.shields.io/badge/FastAPI-1E1E24?style=flat-square&logo=fastapi&logoColor=C59D5F" alt="FastAPI" />
  <img src="https://img.shields.io/badge/SQLite-1E1E24?style=flat-square&logo=sqlite&logoColor=C59D5F" alt="SQLite" />
  <img src="https://img.shields.io/badge/HTML5%20%E2%80%A2%20CSS3%20%E2%80%A2%20JS-C59D5F?style=flat-square&logoColor=1E1E24" alt="Web Stack" />
  <img src="https://img.shields.io/badge/KVKK%20%E2%80%A2%20Security--First-A67E41?style=flat-square" alt="Security First" />
  <img src="https://img.shields.io/badge/İlerleme-6%20%2F%209%20Faz-2E7D32?style=flat-square" alt="İlerleme" />
</p>

<br />

<p>
  <img src="frontend/assets/perfumes/floral-rose.webp" width="180" alt="Çiçeksi Gül Koleksiyonu" />
  &nbsp;&nbsp;
  <img src="frontend/assets/perfumes/amber-gold.webp" width="180" alt="Sıcak Amber Koleksiyonu" />
  &nbsp;&nbsp;
  <img src="frontend/assets/perfumes/lavender-mist.webp" width="180" alt="Lavanta & Aromatik Koleksiyon" />
  &nbsp;&nbsp;
  <img src="frontend/assets/perfumes/citrus-fresh.webp" width="180" alt="Ferah Narenciye Koleksiyonu" />
</p>

<br />

[Deneyim](#-platform-deneyimi) &nbsp;✦&nbsp; [Akış](#-sistem-akışı) &nbsp;✦&nbsp; [3 Haftalık Plan](#-3-haftalık-yol-haritası) &nbsp;✦&nbsp; [Kurulum](#-hızlı-kurulum) &nbsp;✦&nbsp; [Güvenlik](#-güvenlik-ve-gizlilik)

</div>

---

## ✦ Platform Deneyimi

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🌸 Çiçeksi Karşılama & Koku Geçmişi</h3>
      <p>Isparta gülü, yasemin ve lavanta dokulu zarif parfümeri vitrini. Kullanıcı girişte daha önce kullandığı parfümleri <em>Bayıldım / Beğendim / Bana Uymadı</em> şeklinde işaretleyerek öneri motorunu kişiselleştirir.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🧪 6 Adımlı Test & Öneri Motoru</h3>
      <p>Nota ailesi, mevsim, ortam, yoğunluk, cilt tipi ve bütçe tercihlerine göre ağırlıklı uyum skoru (<code>%92 Uyum</code>) hesaplar; <strong>Ana Öneri, 2 Alternatif ve Ekonomik Muadil</strong> sunar.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📱 QR Koku Reçetesi (Parfümcü Asistanı)</h3>
      <p>Önerilen parfüm mağazada yoksa parfümcüye okutulan yerel SVG QR kod; üst/kalp/dip nota yoğunluk yüzdelerini, <code>EDT/EDP/Extrait</code> önerisini, cilt tipini ve en yakın 3 alternatifi gösterir.</p>
    </td>
    <td width="50%" valign="top">
      <h3>📍 Yakındaki Parfümcüler Haritası</h3>
      <p>KVKK uyumlu konum izniyle <strong>Leaflet.js + OpenStreetMap</strong> üzerinden en yakın parfümcüleri mesafeye göre sıralar, yol tarifi verir ve konum izni olmadan şehir/ilçe yedeğiyle çalışır.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔎 Nota Kaşifi & Karşılaştırma</h3>
      <p>40+ parfümlük özgün <code>WebP</code> görselli katalogda anlık arama, çoklu filtreleme ve 2–3 parfümü nota piramidi, kalıcılık, yayılım ve puan açısından yan yana kıyaslama.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🪪 Koku Kimliği, Katmanlama & Yorumlar</h3>
      <p>Cilt tipine göre filtrelenebilir güvenli yorumlar, paylaşılabilir PNG <strong>Koku Kimliği Kartı</strong>, katmanlama (layering) önerileri, <strong>Koku Gardırobum</strong> ve telefona kurulabilir PWA deneyimi.</p>
    </td>
  </tr>
</table>

---

## ✦ Sistem Akışı

```mermaid
flowchart LR
    A["🌸 Çiçeksi Giriş &<br/>Koku Geçmişi"] --> B["🧪 6 Adımlı<br/>Koku Testi"]
    B --> C["✨ Ağırlıklı<br/>Eşleştirme Motoru"]
    C --> D["🪪 Koku Kimliği<br/>Kartı (PNG)"]
    C --> E["📱 QR Koku Reçetesi<br/>(Parfümcü Ekranı)"]
    C --> F["📍 Yakındaki<br/>Parfümcüler"]
    C --> G["💬 Cilt Tipine Göre<br/>Yorumlar & Puanlar"]
```

---

## ✦ 3 Haftalık Yol Haritası

Tüm detaylar ve işaretleme kutuları [TODO.md](TODO.md) dosyasında takip edilir.

| # | Durum | Takvim | Faz | Kapsam | Plan |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **01** | ✅ | Hafta 1 • Gün 1–3 | **Mimari ve Güvenlik Temeli** | Klasör iskeleti, tasarım sistemi, `.env`, güvenlik başlıkları ve ilk katalog | [Detay](fazlar/faz-1-mimari-ve-guvenlik.md) |
| **02** | ✅ | Hafta 1 • Gün 4–6 | **Koku Testi ve Eşleştirme** | 6 adımlı stepper test, ağırlıklı uyum algoritması, nota piramidi, favoriler | [Detay](fazlar/faz-2-koku-testi-ve-eslestirme.md) |
| **03** | ✅ | Hafta 2 • Gün 7–10 | **Konum ve Parfümcüler** | KVKK konum onayı, Leaflet/OSM haritası, mesafe sıralaması, şehir yedeği | [Detay](fazlar/faz-3-konum-ve-parfumculer.md) |
| **04** | ✅ | Hafta 2 • Gün 11–13 | **Yorumlar ve Topluluk** | Yıldız, kalıcılık/yayılım barları, cilt tipi filtresi, XSS/SQLi/spam koruması | [Detay](fazlar/faz-4-yorumlar-ve-topluluk.md) |
| **05** | ✅ | Hafta 2–3 • Gün 14–15 | **Performans, Denetim ve Yayın** | Önbellek/GZip optimizasyonu, güvenlik kontrolü, 404/hata sayfaları, SEO ve yayın | [Detay](fazlar/faz-5-performans-test-ve-yayin.md) |
| **06** | ✅ | Hafta 3 • Gün 16–17 | **Görseller, Katalog ve Nota Kaşifi** | Özgün `WebP` parfüm fotoğrafları, 40+ katalog, arama/filtre ve karşılaştırma | [Detay](fazlar/faz-6-gorseller-katalog-ve-kasif.md) |
| **07** | ◷ | Hafta 3 • Gün 18–19 | **Koku Kimliği, Katmanlama ve PWA** | Paylaşılabilir PNG kart, layering & muadil önerileri, Koku Gardırobu, PWA | [Detay](fazlar/faz-7-koku-kimligi-katmanlama-ve-pwa.md) |
| **08** | ◷ | Hafta 3 • Gün 20 | **QR Koku Reçetesi ve Parfümcü Asistanı** | Yerel SVG QR, nota yoğunluk dağılımı (`%`), konsantrasyon ve mobil reçete ekranı | [Detay](fazlar/faz-8-qr-koku-recetesi-ve-parfumcu.md) |
| **09** | ◷ | Hafta 3 • Gün 21 | **Çiçeksi Tasarım ve Koku Geçmişi** | Botanik/çiçeksi vitrin tasarımı ve kullanılan/beğenilen parfümlerle akıllı kalibrasyon | [Detay](fazlar/faz-9-ciceksi-tasarim-ve-koku-gecmisi.md) |

---

## ✦ Hızlı Kurulum

```bash
# Tek komutla kurulum ve başlatma (Linux / macOS)
cp -n .env.example .env && pip install -r backend/requirements.txt && uvicorn backend.app:app --reload
```

```powershell
# Tek komutla kurulum ve başlatma (Windows PowerShell)
if (!(Test-Path .env)) { Copy-Item .env.example .env }; python -m pip install -r backend/requirements.txt; python -m uvicorn backend.app:app --reload
```

Tarayıcıda aç: **http://127.0.0.1:8000**

```bash
# Tüm otomatik testleri çalıştır (Faz 1–6)
python -m unittest discover -s backend/tests -v
```

### ☁️ Canlıya Alma (Render / Railway)

Depo kökünde hazır [`render.yaml`](render.yaml), [`Procfile`](Procfile) ve [`runtime.txt`](runtime.txt) bulunur:

- **Render (Blueprint):** Render panelinde *New → Blueprint* seçip bu GitHub reposunu bağla; `render.yaml` yapılandırması otomatik algılanır. Canlı alan adın oluştuktan sonra `ALLOWED_ORIGINS` değerini kendi alan adınla güncelle (örn. `https://kokunu-bul.onrender.com`).
- **Railway:** *New Project → Deploy from GitHub repo* seç; `Procfile` komutu (`uvicorn backend.app:app --host 0.0.0.0 --port ${PORT:-8000}`) ile otomatik başlar. Ortam değişkenleri olarak `APP_ENV=production`, `TRUST_PROXY_HEADERS=true` ve `ALLOWED_ORIGINS=https://<alan-adin>` ekle.

---

## ✦ Güvenlik ve Gizlilik

| Katman | Uygulama |
| :--- | :--- |
| **XSS Koruması** | Backend'de HTML kaçışlama (`sanitize_text`); frontend'de yalnızca `textContent` (`innerHTML` kullanılmaz). |
| **SQL Injection** | Tüm sorgular parametreli (`?`) çalışır; sıralama ve filtreler beyaz listeyle doğrulanır. |
| **Spam & Hız Sınırı** | Yorum gönderiminde IP başına dakikada en fazla **3 istek** (`429`) ve botları sessizce engelleyen `honeypot`. |
| **KVKK Gizliliği** | GPS koordinatları, favoriler ve koku geçmişi sunucuda kişisel veri olarak saklanmaz. |
| **HTTP Başlıkları** | `CSP`, `X-Content-Type-Options`, `X-Frame-Options`, kısıtlı CORS ve `.gitignore` korumalı `.env`. |

---

<details>
<summary><strong>📁 Proje Klasör Yapısı</strong></summary>

```text
kokunu-bul/
├── .agent/rules/          # Güvenlik, hız, tasarım ve çalışma kuralları
├── backend/               # FastAPI servisleri, SQLite katmanı, öneri/harita/yorum modülleri
│   └── tests/             # Faz bazlı otomatik birim ve entegrasyon testleri
├── data/                  # Parfüm kataloğu (perfumes.json) ve örnek yorumlar (reviews_seed.json)
├── frontend/              # Modüler HTML5, parfümeri CSS sistemi ve Vanilla JS
│   ├── assets/perfumes/   # Optimize edilmiş WebP parfüm görselleri
│   ├── css/               # tokens, layout, styles, quiz, map, reviews, catalog
│   └── js/                # api, main, quiz, results, catalog*, compare, stores, map, favorites, reviews-*
├── fazlar/                # Faz 01 – Faz 09 uygulama planları
├── .env.example           # Örnek ortam değişkenleri
├── TODO.md                # Ana görev kontrol listesi
└── README.md              # Proje vitrini ve kurulum rehberi
```

</details>

<details>
<summary><strong>🤖 Antigravity Faz Başlatma Şablonu</strong></summary>

```text
Önce .agent/rules/kokunu-bul-rules.md dosyasını ve sadece fazlar/faz-5-performans-test-ve-yayin.md dosyasını oku.
Diğer faz dosyalarını okuma.
İlgili faz maddelerini adım adım uygula; bitince TODO.md içindeki kutuları işaretle ve benden onay al.
```

</details>

<div align="center">
  <br />
  <sub>❀ <strong>Kokunu Bul</strong> — Zarif, hızlı ve gizlilik odaklı kişisel parfüm rehberi ❀</sub>
</div>
