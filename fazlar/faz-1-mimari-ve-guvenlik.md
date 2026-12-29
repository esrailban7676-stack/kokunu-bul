# Faz 1: Mimari, Modern Şablon ve Güvenlik Temeli

**Süre:** Hafta 1 (Gün 1–3)  
**Hedef:** Uygulamanın temiz, güvenli, hızlı ve modern görünen temel iskeletini çalışır hale getirmek.

---

## Antigravity Sohbet Başlatma İstemi (Kopyala-Yapıştır)
> Önce `.agent/rules/kokunu-bul-rules.md` ve sadece `fazlar/faz-1-mimari-ve-guvenlik.md` dosyasını oku. Diğer faz dosyalarına bakma. Faz 1 görevlerini adım adım uygula ve bitince durup benden onay al.

---

## Yapılacaklar (TODO)

### 1.1 Proje Yapısı ve Teknoloji Kurulumu
- [x] Aşağıdaki sade ve modüler klasör yapısını oluştur:
  ```text
  backend/
    app.py              # Ana sunucu (FastAPI veya Flask)
    database.py         # SQLite bağlantı ve tablo kurulumu
    security.py         # Güvenlik başlıkları, rate-limit ve doğrulama yardımcıları
    seed_data.py        # Başlangıç parfüm verileri (en az 20 parfüm)
    requirements.txt
  frontend/
    index.html          # Ana sayfa
    css/
      styles.css        # Modern tasarım sistemi (CSS değişkenleri ile)
    js/
      api.js            # Merkezi API istemcisi
      main.js           # Ana sayfa etkileşimleri
  ```
- [x] `.env.example` dosyasını kopyalayarak yerel `.env` dosyasını oluştur.

### 1.2 Güvenlik Temeli
- [x] CORS ayarlarını yalnızca `.env` içindeki `ALLOWED_ORIGINS` ile sınırla.
- [x] Tüm yanıtlara temel güvenlik başlıkları ekle (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`).
- [x] Sağlık kontrolü uç noktası ekle: `GET /api/health`.

### 1.3 Veritabanı Şeması ve Parfüm Veri Seti
- [x] `perfumes` tablosunu oluştur:
  - `id`, `name`, `brand`, `gender_style` (kadın/erkek/unisex)
  - `top_notes`, `heart_notes`, `base_notes` (nota piramidi)
  - `floral_tags` (gül, yasemin, lavanta, vanilya, odunsu, narenciye vb.)
  - `seasons` (ilkbahar, yaz, sonbahar, kış)
  - `occasions` (günlük, ofis, gece, özel)
  - `skin_types` (kuru, karma, yağlı)
  - `price_tier` (ekonomik/muadil, orta, lüks)
  - `longevity_score`, `sillage_score`, `description`, `image_url`
- [x] En az 20 gerçekçi ve dengeli parfüm kaydı içeren `seed_data.py` yaz.

### 1.4 Modern Şablon ve Ana Sayfa (UI/UX)
- [x] Parfümeri estetiğine uygun modern CSS tasarım sistemi kur (krem arka plan, koyu metin, altın vurgu, yumuşak kart gölgeleri, mobil uyumlu ızgara).
- [x] Ana sayfayı oluştur:
  - Sade ve şık üst menü (Logo: *Kokunu Bul*, Test, Yakındaki Parfümcüler, Favorilerim)
  - Etkileyici Hero alanı: *"Sana En Çok Yakışan Kokuyu 1 Dakikada Bul"* + **"Testi Başlat"** ana butonu
  - "Nasıl Çalışır?" 3 adımlı görsel kart bölümü (1. Testi Çöz -> 2. Kokunu Keşfet -> 3. Yakınında Dene)

### 1.5 Ortak Tasarım ve Yasal Sayfalar (Genişletme)
- [x] Bütün sayfalarda tek tasarım dili (`frontend/css/theme.css`)
- [x] Gizlilik, kullanım koşulları ve iletişim sayfaları
- [x] 360 px telefonda taşmayan menü, kısa sayfalarda dipte duran alt bölüm

---

## Faz 1 Tamamlanma Kriteri (Test)
- Sunucu hatasız ayağa kalkıyor ve `/api/health` 200 dönüyor.
- Veritabanı otomatik oluşuyor ve 20+ parfüm yükleniyor.
- Ana sayfa hem mobil (`375px`) hem masaüstü görünümde kayma olmadan açılıyor.
