# Antigravity Proje Kuralları — Kokunu Bul

Bu kurallar, **Kokunu Bul** projesindeki tüm sohbetlerde ve tüm fazlarda zorunlu olarak uygulanır.

---

## 1. Token Dostu Çalışma Kuralları (Zorunlu)

1. **Sadece Aktif Fazı Oku:** Kullanıcı hangi fazı isterse yalnızca `fazlar/faz-X-*.md` dosyasını ve o fazın doğrudan değiştireceği dosyaları oku. Tüm projeyi gereksiz yere tarama.
2. **Sadece Değişen Kısmı Güncelle (Diff Odaklı):** Çalışan bir dosyayı baştan sona yeniden yazma; yalnızca değişmesi gereken fonksiyonu veya bloğu güncelle.
3. **Modüler ve Kısa Dosyalar:** Bir kod dosyası mümkünse **200 satırı** geçmesin. Büyük bileşenleri mantıksal parçalara böl (`quiz.js`, `scoring.js`, `map.js`, `reviews.js` gibi).
4. **Kısa ve Net Yanıtlar:** Kod yazarken gereksiz uzun açıklamalar yapma; ne yaptığını 3–5 maddede özetle.
5. **Faz Sınırı ve Onay:** Bir fazın tüm maddeleri bittiğinde bir sonraki faza kendiliğinden geçme. Dur, test adımlarını yaz, `TODO.md` güncellemesini yap ve kullanıcıdan onay bekle.

---

## 2. Güvenlik Kuralları (Security-First)

1. **Gizli Anahtarlar (.env):** API anahtarları (harita, veritabanı, secret key) asla kodun içine gömülmez. `.env` dosyasında tutulur ve `.gitignore` içine eklenir.
2. **Girdi Doğrulama ve Temizleme (Input Validation & Sanitization):**
   - Kullanıcı yorumları, isimler ve arama metinleri hem frontend'de hem backend'de doğrulanır (uzunluk sınırı, boş kontrolü, puan aralığı 1–5).
   - XSS saldırılarına karşı kullanıcı verisi asla `innerHTML` ile doğrudan basılmaz; `textContent` veya güvenli kaçış (escape) kullanılır.
3. **SQL Injection Koruması:** Veritabanı sorgularında kesinlikle string birleştirme yapılmaz; yalnızca parametreli sorgular (prepared statements / ORM) kullanılır.
4. **Rate Limiting ve Spam Koruması:** Yorum gönderme ve arama/konum uç noktalarına hız sınırı (rate limit) eklenir.
5. **Konum Gizliliği (KVKK):** Kullanıcının GPS enlem/boylam verisi kalıcı olarak veritabanına kaydedilmez. Konum izni istemeden önce kullanıcıya neden istendiği açıkça gösterilir.
6. **Güvenli HTTP Başlıkları ve CORS:** Yalnızca izin verilen alan adlarına CORS açılır; temel güvenlik başlıkları (`X-Content-Type-Options`, `X-Frame-Options`, `CSP`) eklenir.

---

## 3. Hız ve Performans Kuralları

1. **Hafif Teknoloji Seçimi:** Gereksiz dev kütüphaneler kurma. Temiz, hızlı açılan modern mimari kullan (Backend: **Python FastAPI** veya **Flask** + SQLite; Frontend: **HTML5 + Modern CSS + Modüler Vanilla JS**).
2. **Görsel Optimizasyonu:** Parfüm görsellerinde `WebP` formatı ve `loading="lazy"` kullan. Büyük boyutlu ham görseller ekleme.
3. **Sürüm Numarası:** CSS veya JS değişince HTML ve import adreslerindeki `?v=` sayısı ile `sw.js` içindeki `CACHE_NAME` birlikte artırılır; yoksa kullanıcılar eski dosyayı görür.
4. **Önbellekleme ve Debounce:** Arama kutularında en az `300ms` debounce uygula. Sık değişmeyen parfüm listesi ve yakındaki mağaza sonuçlarını kısa süreli önbelleğe (cache) al.
5. **Veritabanı İndeksleri:** `perfume_id`, `season`, `note_family` gibi sık filtrelenen sütunlara indeks ekle.
6. **Hedef Metrik:** Ana sayfa ve test ekranı mobilde hızlı yüklenmeli (Lighthouse Performance ≥ 85).

---

## 4. Modern Şablon ve UI/UX Kuralları

1. **Tasarım Dili:** Lüks ama sade parfümeri estetiği — ferah boşluklar, yumuşak krem/fildişi arka plan (`#FAF8F5`), koyu kömür metin (`#1E1E24`), sıcak altın/amber vurgu (`#C59D5F`), okunaklı tipografi. Bu temelin üstüne her koku ailesinin kendi rengi eklenir (`css/home.css`); her bölümde tek bir baskın renk kullanılır.
2. **Mobil Öncelikli (Mobile-First):** Tüm ekranlar önce telefon boyutuna (`360px–430px`), sonra tablet ve masaüstüne uyumlu tasarlanır.
3. **Sürtünmesiz Test Deneyimi:** Koku testi tek seferde uzun bir form gibi değil, adım adım ilerleyen (stepper) ve ilerleme çubuğu (progress bar) olan kartlar halinde sunulur.
4. **Geri Bildirim ve Boş Durumlar:** Her yüklemede skeleton/spinner göster; hata veya boş sonuç durumunda kullanıcıya anlaşılır Türkçe mesaj ve çözüm butonu sun.
5. **Erişilebilirlik (A11y):** Yeterli renk kontrastı, tüm butonlarda anlamlı `aria-label`, klavye ile gezilebilirlik.

---

## 5. Kod Kalitesi ve Dil Kuralları

- Arayüz metinleri, hata mesajları ve dokümantasyon **temiz Türkçe** yazılır.
- Değişken, dosya ve API uç noktası adları **tutarlı İngilizce** (`snake_case` Python için, `camelCase` JS için) kullanılır.
- Her faz sonunda temel çalışma kontrolü (manuel test listesi + varsa birim test) yapılır.
