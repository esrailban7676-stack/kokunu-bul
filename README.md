<div align="center">

# ✨ Kokunu Bul

**Kişiye Özel Parfüm Keşif, Eşleştirme ve Topluluk Platformu**

*Sevdiğin notaları, mevsimi, cilt tipini ve bütçeni analiz ederek sana en çok yakışan imza kokuyu 1 dakikada bul; yakınındaki parfümcülerde dene, gerçek kullanıcı yorumlarını incele.*

<p>
  <img src="https://img.shields.io/badge/Backend-FastAPI%20%2B%20SQLite-1E1E24?style=for-the-badge&logo=fastapi&logoColor=C59D5F" alt="FastAPI + SQLite" />
  <img src="https://img.shields.io/badge/Frontend-HTML5%20%2B%20CSS3%20%2B%20Vanilla%20JS-C59D5F?style=for-the-badge&logo=javascript&logoColor=1E1E24" alt="Vanilla JS" />
  <img src="https://img.shields.io/badge/İlerleme-4%20%2F%209%20Faz%20Tamamlandı-2E7D32?style=for-the-badge" alt="4/9 Faz Tamamlandı" />
  <img src="https://img.shields.io/badge/Güvenlik-XSS%20%7C%20SQLi%20%7C%20KVKK-A67E41?style=for-the-badge" alt="Güvenlik Odaklı" />
</p>

[Özellikler](#-öne-çıkan-özellikler) • [3 Haftalık Yol Haritası](#-3-haftalık-yol-haritası-9-faz) • [Hızlı Başlangıç](#-hızlı-başlangıç) • [Güvenlik](#-güvenlik-ve-gizlilik) • [Proje Yapısı](#-proje-yapısı)

</div>

---

## 🌸 Öne Çıkan Özellikler

### ✅ Yayında Olan Özellikler (Faz 1 – Faz 4)
| Özellik | Açıklama |
| :--- | :--- |
| **🎯 6 Adımlı Koku Testi** | Nota ailesi, mevsim, kullanım zamanı, yoğunluk, cilt tipi ve bütçe tercihine göre adım adım akıcı test deneyimi. |
| **🧪 Ağırlıklı Öneri Motoru** | Yüzdelik uyum skoru (`%92 Uyum`), **Ana Öneri + 2 Alternatif + Ekonomik Muadil** kartları ve tam nota piramidi. |
| **📍 En Yakın Parfümcüler** | KVKK uyumlu konum izni, **Leaflet.js + OpenStreetMap** haritası, mesafe sıralaması, Google Haritalar yol tarifi ve manuel şehir/ilçe yedeği. |
| **💬 Yorumlar & Puanlama** | Genel yıldız, **Kalıcılık** ve **Yayılım** barları, cilt tipine göre filtreleme (`Kuru / Karma / Yağlı`), anlık ortalama güncellemesi. |
| **♥ Üyeliksiz Favoriler** | `LocalStorage` tabanlı favori çekmecesi — hesap açmadan hızlı kullanım. |

### 🚀 Sıradaki ve Yeni Eklenen Fazlar (Faz 5 – Faz 9)
- ⚡ **Faz 5 — Performans, Güvenlik Denetimi & İlk Yayın:** Lighthouse optimizasyonu (hedef ≥ 85), özel 404/hata ekranları, SEO/OpenGraph ve canlıya alma.
- 🖼️ **Faz 6 (Yeni) — Kapsamlı Parfüm Görselleri, 40+ Katalog, Nota Kaşifi & Karşılaştırma:** 16–24+ özgün optimize `WebP` parfüm şişesi fotoğrafı, genişletilmiş koleksiyon, `300ms` debounce'lu arama/filtreleme sayfası (`catalog.html`) ve 2–3 parfümü yan yana kıyaslama ekranı.
- 🪪 **Faz 7 (Yeni) — Paylaşılabilir Koku Kimliği Kartı, Katmanlama & PWA:** Kişiye özel Koku Arketipi ve tek tıkla **PNG indirilebilir** sosyal medya kartı, *Koku Katmanlama (Layering)* & *"Bunu Sevdiysen Şunu Dene"* önerileri, mevsim raflı **Koku Gardırobum** ve telefona kurulabilir **PWA** desteği.
- 📱 **Faz 8 (Yeni) — QR Koku Reçetesi & Parfümcü Asistanı:** Önerilen parfüm mağazada yoksa parfümcüye okutulabilen yerel SVG QR kod; nota yoğunluk yüzdeleri (`%`), konsantrasyon (`EDT/EDP/Extrait`), müşterinin cilt tipi/yoğunluk tercihi, en yakın 3 alternatif ve çevrimdışı reçete kartı (`recipe.html`).
- 🌸 **Faz 9 (Yeni) — Çiçeksi Lüks Karşılama & Koku Geçmişi:** Botanik/çiçeksi (Isparta gülü, yasemin, lavanta) özgün giriş tasarımı + girişte *"Daha önce hangi parfümleri kullandın / beğendin?"* seçicisiyle koku geçmişine göre akıllı öneri kalibrasyonu.

---

## 🗓️ 3 Haftalık Yol Haritası (9 Faz)

Tüm görev kutularını [TODO.md](TODO.md) dosyasından takip edebilirsin.

| Faz | Durum | Süre | Odak Alanı | Plan Dosyası |
| :--- | :---: | :--- | :--- | :--- |
| **Faz 1** | ✅ | Hafta 1 (Gün 1–3) | Mimari, lüks parfümeri tasarım sistemi, `.env` ve güvenlik temeli | [faz-1-mimari-ve-guvenlik.md](fazlar/faz-1-mimari-ve-guvenlik.md) |
| **Faz 2** | ✅ | Hafta 1 (Gün 4–6) | 6 adımlı koku testi (quiz), ağırlıklı öneri motoru, favoriler | [faz-2-koku-testi-ve-eslestirme.md](fazlar/faz-2-koku-testi-ve-eslestirme.md) |
| **Faz 3** | ✅ | Hafta 2 (Gün 7–10) | KVKK uyumlu konum, yakındaki parfümcüler haritası, şehir yedeği | [faz-3-konum-ve-parfumculer.md](fazlar/faz-3-konum-ve-parfumculer.md) |
| **Faz 4** | ✅ | Hafta 2 (Gün 11–13) | Yorumlar, kalıcılık/yayılım puanı, XSS/SQLi ve spam koruması | [faz-4-yorumlar-ve-topluluk.md](fazlar/faz-4-yorumlar-ve-topluluk.md) |
| **Faz 5** | ⏳ | Hafta 2–3 (Gün 14–15) | Lighthouse hız optimizasyonu, güvenlik denetimi, SEO ve ilk yayın | [faz-5-performans-test-ve-yayin.md](fazlar/faz-5-performans-test-ve-yayin.md) |
| **Faz 6** | 🆕 | Hafta 3 (Gün 16–17) | Özgün parfüm fotoğrafları, 40+ katalog, Nota Kaşifi ve karşılaştırma | [faz-6-gorseller-katalog-ve-kasif.md](fazlar/faz-6-gorseller-katalog-ve-kasif.md) |
| **Faz 7** | 🆕 | Hafta 3 (Gün 18–19) | Paylaşılabilir Koku Kimliği Kartı, katmanlama, Koku Gardırobu ve PWA | [faz-7-koku-kimligi-katmanlama-ve-pwa.md](fazlar/faz-7-koku-kimligi-katmanlama-ve-pwa.md) |
| **Faz 8** | 🆕 | Hafta 3 (Gün 20) | QR Koku Reçetesi, nota yoğunluk dağılımı ve Parfümcü Asistanı | [faz-8-qr-koku-recetesi-ve-parfumcu.md](fazlar/faz-8-qr-koku-recetesi-ve-parfumcu.md) |
| **Faz 9** | 🆕 | Hafta 3 (Gün 21) | Çiçeksi lüks karşılama tasarımı ve "Kullandığın Parfümler" koku geçmişi | [faz-9-ciceksi-tasarim-ve-koku-gecmisi.md](fazlar/faz-9-ciceksi-tasarim-ve-koku-gecmisi.md) |

---

## ⚡ Hızlı Başlangıç

### 1. Ortam ve Bağımlılıkları Kur
```bash
cp .env.example .env
pip install -r backend/requirements.txt
```

### 2. Uygulamayı Başlat
```bash
uvicorn backend.app:app --reload
```
Uygulama açılışta SQLite veritabanını otomatik hazırlar, parfüm kataloğunu ve başlangıç yorumlarını yükler:
👉 **http://127.0.0.1:8000**

### 3. Otomatik Testleri Çalıştır
```bash
python -m unittest discover -s backend/tests -v
```

---

## 🔒 Güvenlik ve Gizlilik

- **XSS Koruması:** Backend'de HTML kaçışlama (`sanitize_text`), frontend'de yalnızca güvenli `textContent` render kullanımı (`innerHTML` yasak).
- **SQL Injection Koruması:** Tüm veritabanı sorguları parametreli (`?`) çalışır; sıralama parametreleri beyaz listeden seçilir.
- **Spam & Hız Sınırı:** Yorum gönderiminde IP başına dakikada en fazla **3 istek** (`429`) ve botları sessizce reddeden görünmez `honeypot` alanı.
- **KVKK Konum Gizliliği:** Kullanıcının GPS enlem/boylam verileri veritabanına asla kaydedilmez; konum izni reddedilse bile manuel şehir/ilçe seçici sorunsuz çalışır.
- **Güvenlik Başlıkları & İzolasyon:** `CSP`, `X-Content-Type-Options`, `X-Frame-Options`, kısıtlı CORS ve `.gitignore` ile korunan `.env` yapılandırması.

---

## 📁 Proje Yapısı

```text
kokunu-bul/
├── .agent/rules/          # Proje kuralları (güvenlik, hız, UI/UX, token tasarrufu)
├── backend/               # FastAPI servisleri, SQLite katmanı, öneri/harita/yorum modülleri
│   └── tests/             # Faz 1–4 otomatik birim ve entegrasyon testleri
├── data/                  # Parfüm kataloğu (perfumes.json) ve örnek yorumlar (reviews_seed.json)
├── frontend/              # Modüler HTML5, lüks parfümeri CSS sistemi ve Vanilla JS
│   ├── assets/perfumes/   # Optimize edilmiş WebP parfüm görselleri
│   ├── css/               # tokens, layout, styles, quiz, map, reviews
│   └── js/                # api, main, quiz, results, stores, map, favorites, reviews-*
├── fazlar/                # Faz 1 – Faz 9 detaylı geliştirme planları
├── .env.example           # Örnek ortam değişkenleri
├── TODO.md                # 3 haftalık ana görev kontrol listesi
└── README.md              # Proje tanıtımı ve kurulum rehberi
```

---

<details>
<summary><strong>🤖 Antigravity ile Faz Çalıştırma Şablonu</strong></summary>

Her faz için yeni bir sohbet açıp yalnızca ilgili faz dosyasını referans göstermek bağlamı temiz ve hızlı tutar:

```text
Önce .agent/rules/kokunu-bul-rules.md dosyasını ve sadece fazlar/faz-5-performans-test-ve-yayin.md dosyasını oku.
Diğer faz dosyalarını okuma.
İlgili faz maddelerini adım adım uygula; bitince TODO.md içindeki kutuları işaretle ve benden onay al.
```

*(Faz 5–9 için dosya adını değiştirmen yeterlidir.)*

</details>
