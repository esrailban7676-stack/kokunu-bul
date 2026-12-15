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

## Faz 2: Kişiye Özel Koku Testi ve Öneri Motoru (Hafta 1 | Gün 4–7)
Detay: `fazlar/faz-2-koku-testi-ve-eslestirme.md`

- [x] Adım adım ilerleyen (stepper) ve ilerleme çubuklu modern koku testi arayüzü
- [x] Test soruları: favori çiçek/nota, mevsim, kullanım zamanı (gündüz/gece), tarz/ruh hali, cilt tipi, bütçe/muadil tercihi
- [x] Geri dönme ve seçimi değiştirme desteği
- [x] Ağırlıklı koku eşleştirme algoritması (yüzdelik uyum skoru: örn. `%92 Uyum`)
- [x] Kişiselleştirilmiş sonuç sayfası (Ana öneri + 2 alternatif + muadil seçeneği)
- [x] Parfüm detay kartı (Üst / Orta / Alt notalar, kalıcılık, yayılım, mevsim etiketleri)
- [x] "Favorilere Ekle" özelliği (LocalStorage ile girişsiz kullanım)

---

## Faz 3: Konum Bazlı En Yakın Parfümcüler (Hafta 2 | Gün 8–11)
Detay: `fazlar/faz-3-konum-ve-parfumculer.md`

- [x] KVKK uyumlu konum izni bilgilendirme penceresi (verinin kaydedilmediği vurgusu)
- [x] Tarayıcı Geolocation API entegrasyonu
- [x] Konum izni reddedilirse çalışan **manuel şehir/ilçe seçici** yedeği
- [x] Ücretsiz ve hızlı harita entegrasyonu (**Leaflet.js + OpenStreetMap / Overpass API** veya yerel mağaza verisi)
- [x] En yakın parfümcülerin mesafeye göre sıralı listesi (km bilgisi, adres, yol tarifi linki)
- [x] Harita pinlerine tıklayınca mağaza bilgi kartı ve "Google Haritalar'da Yol Tarifi Al" butonu
- [x] Konum sorguları için kısa süreli önbellekleme (cache) ve hız sınırı

---

## Faz 4: Kullanıcı Yorumları, Puanlama ve Güvenlik (Hafta 2–3 | Gün 12–16)
Detay: `fazlar/faz-4-yorumlar-ve-topluluk.md`

- [ ] Parfüm bazlı yorum ve puanlama veritabanı tablosu (`reviews`)
- [ ] Zengin değerlendirme formu: Genel yıldız (1–5), Kalıcılık (1–5), Yayılım (1–5), Cilt tipi etiketi, Yorum metni
- [ ] Yorumları sıralama ve filtreleme (En yeni, En yüksek puan, Cilt tipine göre)
- [ ] Güvenlik: XSS temizliği (`textContent`/escape), parametreli SQL, uzunluk ve içerik doğrulama
- [ ] Spam önleme: IP/oturum bazlı rate limiting ve basit honeypot alanı
- [ ] Ortalama puanların dinamik hesaplanması ve parfüm kartında gösterilmesi

---

## Faz 5: Performans, Güvenlik Denetimi ve Yayın (Hafta 3 | Gün 17–21)
Detay: `fazlar/faz-5-performans-test-ve-yayin.md`

- [ ] Görsel optimizasyonu (`WebP`, `loading="lazy"`) ve CSS/JS küçültme
- [ ] Mobil, tablet ve masaüstü ekranlarda tam responsive test
- [ ] Güvenlik kontrol listesi (XSS, SQLi, `.env` sızıntısı, CORS, rate-limit testi)
- [ ] Hata sayfaları (404, sunucu hatası, internet yok durumu) ve yükleme animasyonları
- [ ] Lighthouse hız/erişilebilirlik/SEO ölçümü (Hedef: Performance ≥ 85)
- [ ] Temel SEO meta etiketleri ve OpenGraph paylaşım kartı
- [ ] Canlıya alma (Deploy: Render / Railway / Vercel) ve son kontrol
