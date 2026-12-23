# Kokunu Bul — 3 Haftalık Ana TODO Listesi

> Her faz için Antigravity'de **yeni bir sohbet** aç ve yalnızca o fazın dosyasını referans ver.

---

## Faz 1: Mimari, Modern Şablon ve Güvenlik Temeli (Hafta 1 | Gün 1–3)
Detay: `fazlar/faz-1-mimari-ve-guvenlik.md`

- [x] Proje klasör yapısının oluşturulması (`backend/`, `frontend/`, `data/`)
- [x] Teknoloji kurulumu (Python FastAPI/Flask + SQLite + Modern Responsive Frontend)
- [x] `.env`, `.env.example` ve `.gitignore` güvenlik dosyalarının hazırlanması
- [x] Temel güvenlik başlıkları (CORS, CSP, rate-limit altyapısı)
- [x] Modern parfümeri tasarım sistemi (renk paleti, tipografi, mobil uyumlu header/footer)
- [x] Ana sayfa (Hero bölümü, "Kokunu Bul Testine Başla" CTA, nasıl çalışır kartları)
- [x] Örnek parfüm veri tabanı şeması ve başlangıç veri seti (en az 20 parfüm, nota piramidi ile)

---

## Faz 2: Kişiye Özel Koku Testi ve Öneri Motoru (Hafta 1 | Gün 4–6)
Detay: `fazlar/faz-2-koku-testi-ve-eslestirme.md`

- [x] Adım adım ilerleyen (stepper) ve ilerleme çubuklu modern koku testi arayüzü
- [x] Test soruları: favori çiçek/nota, mevsim, kullanım zamanı (gündüz/gece), tarz/ruh hali, cilt tipi, bütçe/muadil tercihi
- [x] Geri dönme ve seçimi değiştirme desteği
- [x] Ağırlıklı koku eşleştirme algoritması (yüzdelik uyum skoru: örn. `%92 Uyum`)
- [x] Kişiselleştirilmiş sonuç sayfası (Ana öneri + 2 alternatif + muadil seçeneği)
- [x] Parfüm detay kartı (Üst / Orta / Alt notalar, kalıcılık, yayılım, mevsim etiketleri)
- [x] "Favorilere Ekle" özelliği (LocalStorage ile girişsiz kullanım)

---

## Faz 3: Konum Bazlı En Yakın Parfümcüler (Hafta 2 | Gün 7–10)
Detay: `fazlar/faz-3-konum-ve-parfumculer.md`

- [x] KVKK uyumlu konum izni bilgilendirme penceresi (verinin kaydedilmediği vurgusu)
- [x] Tarayıcı Geolocation API entegrasyonu
- [x] Konum izni reddedilirse çalışan **manuel şehir/ilçe seçici** yedeği
- [x] Ücretsiz ve hızlı harita entegrasyonu (**Leaflet.js + OpenStreetMap / Overpass API** veya yerel mağaza verisi)
- [x] En yakın parfümcülerin mesafeye göre sıralı listesi (km bilgisi, adres, yol tarifi linki)
- [x] Harita pinlerine tıklayınca mağaza bilgi kartı ve "Google Haritalar'da Yol Tarifi Al" butonu
- [x] Konum sorguları için kısa süreli önbellekleme (cache) ve hız sınırı

---

## Faz 4: Kullanıcı Yorumları, Puanlama ve Güvenlik (Hafta 2 | Gün 11–13)
Detay: `fazlar/faz-4-yorumlar-ve-topluluk.md`

- [x] Parfüm bazlı yorum ve puanlama veritabanı tablosu (`reviews`)
- [x] Zengin değerlendirme formu: Genel yıldız (1–5), Kalıcılık (1–5), Yayılım (1–5), Cilt tipi etiketi, Yorum metni
- [x] Yorumları sıralama ve filtreleme (En yeni, En yüksek puan, Cilt tipine göre)
- [x] Güvenlik: XSS temizliği (`textContent`/escape), parametreli SQL, uzunluk ve içerik doğrulama
- [x] Spam önleme: IP/oturum bazlı rate limiting ve basit honeypot alanı
- [x] Ortalama puanların dinamik hesaplanması ve parfüm kartında gösterilmesi

---

## Faz 5: Performans, Güvenlik Denetimi ve İlk Yayın (Hafta 2–3 | Gün 14–15)
Detay: `fazlar/faz-5-performans-test-ve-yayin.md`

- [x] Görsel optimizasyonu (`WebP`, `loading="lazy"`) ve CSS/JS küçültme
- [x] Mobil, tablet ve masaüstü ekranlarda tam responsive test
- [x] Güvenlik kontrol listesi (XSS, SQLi, `.env` sızıntısı, CORS, rate-limit testi)
- [x] Hata sayfaları (404, sunucu hatası, internet yok durumu) ve yükleme animasyonları
- [x] Lighthouse hız/erişilebilirlik/SEO ölçümü (Hedef: Performance ≥ 85)
- [x] Temel SEO meta etiketleri ve OpenGraph paylaşım kartı
- [x] Canlıya alma (Deploy: Render / Railway / Vercel) ve son kontrol

---

## Faz 6: Kapsamlı Parfüm Görselleri, Zengin Katalog ve Nota Kaşifi (Hafta 3 | Gün 16–17)
Detay: `fazlar/faz-6-gorseller-katalog-ve-kasif.md`

- [x] 16–24+ özgün, optimize edilmiş `WebP` parfüm şişesi ve nota atmosfer fotoğrafı
- [x] Parfüm kataloğunun 40+ parfüme genişletilmesi ve örnek yorumların zenginleştirilmesi
- [x] Katalog & Nota Kaşifi sayfası (`catalog.html`): 300ms debounce'lu arama, nota/mevsim/tarz/bütçe/puan filtresi
- [x] Yan yana parfüm karşılaştırma (2–3 parfümde nota piramidi, kalıcılık, yayılım ve puan kıyaslama)

---

## Faz 7: Paylaşılabilir Koku Kimliği Kartı, Katmanlama ve PWA (Hafta 3 | Gün 18–19)
Detay: `fazlar/faz-7-koku-kimligi-katmanlama-ve-pwa.md`

- [x] Kişiye özel Koku Arketipi ve görsel **Paylaşılabilir Koku Kimliği Kartı**
- [x] Tek tıkla PNG kart indirme (Hikaye/Kare) ve paylaşım / bağlantı kopyalama
- [x] Koku Katmanlama (Layering) ve "Bunu Sevdiysen Şunu Dene" (benzer/muadil) öneri motoru
- [x] Koku Gardırobum (Günlük/Gece/Yaz/Kış rafları) ve tarayıcıda son test sonucu hatırlama
- [x] PWA desteği (`manifest.json`, Service Worker ile çevrimdışı favori/son öneri) ve final yayın kontrolü

---

## Faz 8: QR Koku Reçetesi ve Parfümcü Asistanı (Hafta 3 | Gün 20)
Detay: `fazlar/faz-8-qr-koku-recetesi-ve-parfumcu.md`

- [x] Parfümlere nota yoğunluk yüzdeleri ve önerilen konsantrasyon (`EDT / EDP / Extrait`) verisi eklenmesi
- [x] KVKK uyumlu `GET /api/perfumes/{id}/recipe` uç noktası (cilt tipi & yoğunluk tercihine göre parfümcü özeti + en yakın 3 alternatif)
- [x] Harici servissiz yerel **SVG QR Kod** üretimi ve "Parfümcüye Göster" modalı (çevrimdışı özet + PNG indir)
- [x] Mobil öncelikli `recipe.html` Parfümcü Reçete sayfası (görsel nota yoğunluk çubukları + tek tıkla yorum bağlantısı)
- [x] Parametre doğrulama, XSS/SQLi testleri ve uçtan uca doğrulama

---

## Faz 9: Çiçeksi Lüks Karşılama Tasarımı ve Koku Geçmişi (Hafta 3 | Gün 21)
Detay: `fazlar/faz-9-ciceksi-tasarim-ve-koku-gecmisi.md`

- [ ] Çiçeksi ve botanik editöryal karşılama (Isparta gülü, yasemin, lavanta SVG dokuları, gül-pudra vurgular, `prefers-reduced-motion` uyumlu zarif hareketler)
- [ ] Girişte **"Daha Önce Hangi Parfümleri Kullandın?"** seçici (`♥ Bayıldım`, `👍 Beğendim`, `✕ Bana Uymadı`)
- [ ] Koku geçmişine göre öneri motoru kalibrasyonu (beğenilen notalara artı, beğenilmeyenlere eksi puan, kullanılanları tekrar önermeme)
- [ ] Ana sayfada anlık kişiselleştirilmiş "Beğendiklerine Göre Keşifler" şeridi ve LocalStorage tabanlı KVKK dostu saklama
- [ ] Girdi doğrulama, XSS/SQLi kontrolü ve Faz 1–9 uçtan uca test doğrulaması
