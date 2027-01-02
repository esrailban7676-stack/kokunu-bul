# Kokunu Bul — 3 Haftalık Ana TODO Listesi (9 Faz)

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

**Genişletme: Ortak Tasarım ve Yasal Sayfalar**

- [x] Bütün sayfalarda tek tasarım dili (`frontend/css/theme.css`)
- [x] Gizlilik, kullanım koşulları ve iletişim sayfaları
- [x] 360 px telefonda taşmayan menü, kısa sayfalarda dipte duran alt bölüm
- [x] Bütün sayfalarda Ana Sayfa ve Hediye Seç bağlantısı, dokuz özelliği gösteren "Tüm Özellikler" menüsü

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

**Genişletme: Test, Günün Kokusu ve Hediye Seç**

- [x] Teste "Parfüm kimin için?", "Sevdiğin parfümü yaz" ve "Her mevsim" seçenekleri (6 sorudan 8 soruya)
- [x] Öneride bütçe, mevsim, erkek/kadın önceliği ve çeşitlilik dengesi (`backend/recommender.py`)
- [x] Her parfüme özel "neden sana yakışır" açıklaması (`backend/recommend_reason.py`)
- [x] Günün Kokusu: havaya ve koku geçmişine göre günlük öneri (`backend/daily_scent.py`, `backend/weather.py`)
- [x] Hediye Seç: dört soruluk test ve paylaşılabilir bağlantı (`frontend/gift.html`)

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

**Genişletme: 81 İl**

- [x] 81 ilin parfüm mağazaları ve il seçimi (`frontend/js/province-shops.js`)
- [x] Loris, Bargello, MAD Parfüm ve D&P Perfumum'un kendi parfümleri, seçilen ildeki mağazalara göre (`frontend/js/province-perfumes.js`)
- [x] Birçok markayı bir arada satan mağazalar, ilde yoksa en yakın il (`frontend/js/original-shops.js`)
- [x] Yazılan yer adıyla mağaza arama (`backend/osm_search.py`)

---

## Faz 4: Kullanıcı Yorumları, Puanlama ve Güvenlik (Hafta 2 | Gün 11–13)
Detay: `fazlar/faz-4-yorumlar-ve-topluluk.md`

- [x] Parfüm bazlı yorum ve puanlama veritabanı tablosu (`reviews`)
- [x] Zengin değerlendirme formu: Genel yıldız (1–5), Kalıcılık (1–5), Yayılım (1–5), Cilt tipi etiketi, Yorum metni
- [x] Yorumları sıralama ve filtreleme (En yeni, En yüksek puan, Cilt tipine göre)
- [x] Güvenlik: XSS temizliği (`textContent`/escape), parametreli SQL, uzunluk ve içerik doğrulama
- [x] Spam önleme: IP/oturum bazlı rate limiting ve basit honeypot alanı
- [x] Ortalama puanların dinamik hesaplanması ve parfüm kartında gösterilmesi

**Genişletme: Üyelik, Koku Günlüğü ve Yönetici Paneli**

- [x] Kayıt, giriş, şifre değiştirme, hesap silme (`backend/auth.py`)
- [x] E-posta doğrulama ve tek kullanımlık şifre yenileme bağlantısı (`backend/verification.py`, `backend/password_reset.py`)
- [x] Yorumlarım: kendi yorumunu düzenleme ve silme (`backend/my_reviews.py`)
- [x] Koku Günlüğü: "Bugün Bunu Sıktım", kaç saat kaldığı ve en çok sıkılanlar (`backend/diary.py`)
- [x] Yönetici Paneli: parfüm ekleme ve düzenleme, fotoğraf yükleme, yorum gizleme, mesajlar (`backend/admin.py`, `backend/admin_photos.py`)

---

## Faz 5: Performans, Güvenlik Denetimi ve İlk Yayın (Hafta 2–3 | Gün 14–15)
Detay: `fazlar/faz-5-performans-test-ve-yayin.md`

- [x] Görsel optimizasyonu (`WebP`, `loading="lazy"`) ve CSS/JS küçültme
- [x] Mobil, tablet ve masaüstü ekranlarda tam responsive test
- [x] Güvenlik kontrol listesi (XSS, SQLi, `.env` sızıntısı, CORS, rate-limit testi)
- [x] Güvenlik testleri ve güçlendirme: istek boyutu sınırı, kolay şifre reddi, dar CSP, imzalı harita dosyası (`backend/tests/test_security.py`)
- [x] Hata sayfaları (404, sunucu hatası, internet yok durumu) ve yükleme animasyonları
- [x] Lighthouse hız/erişilebilirlik/SEO ölçümü (Hedef: Performance ≥ 85)
- [x] Temel SEO meta etiketleri ve OpenGraph paylaşım kartı
- [x] Canlıya alma (Deploy: Render / Railway / Vercel) ve son kontrol

**Genişletme: Testler ve Ölçüm**

- [x] 125 otomatik testin tamamı geçti (30.12.2026, `testler.bat`)
- [x] Kişisel veri içermeyen ziyaret sayaçları ve hata kaydı (`backend/telemetry.py`)
- [x] `sitemap.xml` ve `robots.txt` (`backend/pages.py`)
- [x] Tek tıkla başlatma: `baslat.bat`

---

## Faz 6: Kapsamlı Parfüm Görselleri, Zengin Katalog ve Nota Kaşifi (Hafta 3 | Gün 16–17)
Detay: `fazlar/faz-6-gorseller-katalog-ve-kasif.md`

- [x] 16–24+ özgün, optimize edilmiş `WebP` parfüm şişesi ve nota atmosfer fotoğrafı
- [x] Parfüm kataloğunun 40+ parfüme genişletilmesi ve örnek yorumların zenginleştirilmesi
- [x] Katalog & Nota Kaşifi sayfası (`catalog.html`): 300ms debounce'lu arama, nota/mevsim/tarz/bütçe/puan filtresi
- [x] Yan yana parfüm karşılaştırma (2–3 parfümde nota piramidi, kalıcılık, yayılım ve puan kıyaslama)

**Genişletme: Gerçek Parfümler ve Gerçek Şişeler**

- [x] Kurgusal parfümler yerine 159 gerçek parfüm (`data/perfumes.json`)
- [x] Çok satanlardan başlayarak 36 gerçek şişe fotoğrafı, kaynakları ve lisanslarıyla (`data/photo_sources.json`)
- [x] Her parfüme ayrı sayfa (`backend/templates/perfume.html`)
- [x] Katalogda sayfalama ve çok satanların önde olduğu sıra

---

## Faz 7: Paylaşılabilir Koku Kimliği Kartı, Katmanlama ve PWA (Hafta 3 | Gün 18–19)
Detay: `fazlar/faz-7-koku-kimligi-katmanlama-ve-pwa.md`

- [x] Kişiye özel Koku Arketipi ve görsel **Paylaşılabilir Koku Kimliği Kartı**
- [x] Tek tıkla PNG kart indirme (Hikaye/Kare) ve paylaşım / bağlantı kopyalama
- [x] Koku Katmanlama (Layering) ve "Bunu Sevdiysen Şunu Dene" (benzer/muadil) öneri motoru
- [x] Koku Gardırobum (Günlük/Gece/Yaz/Kış rafları) ve tarayıcıda son test sonucu hatırlama
- [x] PWA desteği (`manifest.json`, Service Worker ile çevrimdışı favori/son öneri) ve final yayın kontrolü

**Genişletme: Paylaşım ve Eşitleme**

- [x] Test sonucunun bağlantıyla paylaşılması (`frontend/js/quiz-share.js`)
- [x] Favorilerin ve koku geçmişinin üyelikle cihazlar arasında eşitlenmesi

---

## Faz 8: QR Koku Reçetesi ve Parfümcü Asistanı (Hafta 3 | Gün 20)
Detay: `fazlar/faz-8-qr-koku-recetesi-ve-parfumcu.md`

- [x] Parfümlere nota yoğunluk yüzdeleri ve önerilen konsantrasyon (`EDT / EDP / Extrait`) verisi eklenmesi
- [x] KVKK uyumlu `GET /api/perfumes/{id}/recipe` uç noktası (cilt tipi & yoğunluk tercihine göre parfümcü özeti + en yakın 3 alternatif)
- [x] Harici servissiz yerel **SVG QR Kod** üretimi ve "Parfümcüye Göster" modalı (çevrimdışı özet + PNG indir)
- [x] Mobil öncelikli `recipe.html` Parfümcü Reçete sayfası (görsel nota yoğunluk çubukları + tek tıkla yorum bağlantısı)
- [x] Parametre doğrulama, XSS/SQLi testleri ve uçtan uca doğrulama

**Genişletme: Reçete Sayfasının Yeni Görünümü**

- [x] "Parfümcüye göster" sayfası sitenin ortak tasarımına geçti, telefonda tek sütun

---

## Faz 9: Çiçeksi Lüks Karşılama Tasarımı ve Koku Geçmişi (Hafta 3 | Gün 21)
Detay: `fazlar/faz-9-ciceksi-tasarim-ve-koku-gecmisi.md`

- [x] Çiçeksi ve botanik editöryal karşılama (Isparta gülü, yasemin, lavanta SVG dokuları, gül-pudra vurgular, `prefers-reduced-motion` uyumlu zarif hareketler)
- [x] Girişte **"Daha Önce Hangi Parfümleri Kullandın?"** seçici (`♥ Bayıldım`, `👍 Beğendim`, `✕ Bana Uymadı`)
- [x] Koku geçmişine göre öneri motoru kalibrasyonu (beğenilen notalara artı, beğenilmeyenlere eksi puan, kullanılanları tekrar önermeme)
- [x] Ana sayfada anlık kişiselleştirilmiş "Beğendiklerine Göre Keşifler" şeridi ve LocalStorage tabanlı KVKK dostu saklama
- [x] Girdi doğrulama, XSS/SQLi kontrolü ve Faz 1–9 uçtan uca test doğrulaması

**Genişletme: Canlı Parfümeri Ana Ekranı**

- [x] Koku ailesine göre şişesi, zemini ve notaları değişen giriş
- [x] Ruh hali kartları ve mevsime göre değişen koku vitrini
- [x] Şişeye dokunarak işaretlenen koku geçmişi

---

## Yayın Sonrası Eklenenler

- [x] Testte birden fazla koku ailesi, mevsim, kullanım yeri ve bütçe seçimi
- [x] İsteğe bağlı ten rengi sorusu (öneriye etkisi küçüktür, kaydedilmez)
- [x] Nota ansiklopedisi: 90 nota sayfası (`backend/notes.py`, `data/ceviriler/nota-ansiklopedisi.txt`)
- [x] İngilizce, Almanca, Arapça ve Rusça (`frontend/js/i18n-boot.js`, metinler `data/ceviriler/`, sözlükleri `python backend/build_i18n.py` üretir)
- [x] Yapay zekâ ile "Merak Ettiklerini Sor" (`backend/advisor.py`, `backend/ai_client.py`, `data/koku_bilgileri.txt`, `data/site_rehberi.txt`, `frontend/danisman.html`)
- [x] Canlı yayın: https://kokunu-bul.onrender.com
- [x] Kullanım kılavuzu (`KULLANIM_KILAVUZU.md`)
- [x] Kalıcı kayıt (`backend/cloud_backup.py`), Brevo ile e-posta (`backend/mailer.py`) ve telefona indirme sayfası (`frontend/indir.html`)

---

## Kalan İşler

- [ ] Çevirilerin o dilleri bilen birine okutulması
- [ ] Kalan 123 parfümün gerçek şişe fotoğrafı (yönetici panelinden yüklenebilir)
- [ ] Nota bilgilerinin marka sayfalarından kontrol edilmesi
- [x] Çankırı ve Kilis için ikinci mağaza (MAD Parfüm)
- [ ] Bayburt ve Tunceli için ikinci mağaza (31.12.2026: katalogdaki markaların açık ikinci şubesi bulunamadı)
- [x] Render paneline Upstash bilgilerinin girilmesi (31.12.2026, `persistent: true`)
- [ ] Render paneline `GEMINI_API_KEY` girilmesi (`CANLI_AYARLAR.md`)
- [ ] Render paneline Brevo, `SITE_OWNER` ve `CONTACT_EMAIL` bilgilerinin girilmesi (`CANLI_AYARLAR.md`)
- [ ] Yasal metinlerin bir hukukçuya gösterilmesi
