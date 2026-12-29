# Faz 4: Kullanıcı Yorumları, Puanlama ve Güvenlik

**Süre:** Hafta 2 (Gün 11–13)  
**Hedef:** Kullanıcıların gerçek deneyimlere (kalıcılık, yayılım, cilt tipi uyumu) bakarak parfüm seçmesini sağlayan güvenli bir yorum sistemi kurmak.

---

## Antigravity Sohbet Başlatma İstemi (Kopyala-Yapıştır)
> Önce `.agent/rules/kokunu-bul-rules.md` ve sadece `fazlar/faz-4-yorumlar-ve-topluluk.md` dosyasını oku. XSS, SQLi ve spam korumasına özel dikkat ederek Faz 4'ü uygula, bitince onay iste.

---

## Yapılacaklar (TODO)

### 4.1 Yorum Veritabanı ve API Uç Noktaları
- [x] `reviews` tablosunu oluştur (`perfume_id` sütununa indeks ekle):
  - `id`, `perfume_id`, `author_name`, `rating` (1–5)
  - `longevity_rating` (1–5), `sillage_rating` (1–5)
  - `skin_type` (kuru/karma/yağlı), `comment`, `created_at`
- [x] `GET /api/perfumes/{id}/reviews` uç noktasını oluştur:
  - Sayfalama (`page`, `limit`) ve sıralama (`newest`, `highest`) desteği ekle.
  - Ortalama genel puan, ortalama kalıcılık ve ortalama yayılım özetini döndür.
- [x] `POST /api/perfumes/{id}/reviews` uç noktasını oluştur.

### 4.2 Güvenlik ve Spam Koruması (Kritik)
- [x] **Girdi Doğrulama:**
  - `author_name`: 2–40 karakter
  - `comment`: 10–500 karakter
  - `rating`, `longevity_rating`, `sillage_rating`: sadece `1..5` arası tam sayı
- [x] **XSS Koruması:** Backend'de HTML etiketlerini temizle/kaçışla; frontend'de yorumları kesinlikle `textContent` ile render et (`innerHTML` yasak).
- [x] **SQL Injection Koruması:** Tüm sorguları parametreli yaz.
- [x] **Spam / Hız Sınırı:** Aynı IP adresinden dakikada en fazla 3 yorum gönderimine izin ver; forma görünmez bir `honeypot` alanı ekle (botlar doldurursa isteği sessizce reddet).

### 4.3 Yorum Arayüzü (UI/UX)
- [x] Parfüm detay ekranına/modalına **Özet Puan Paneli** ekle (Ortalama yıldız, Kalıcılık barı, Yayılım barı).
- [x] Yorumları **cilt tipine göre filtreleme** (Örn: *"Kuru ciltlilerin yorumları"*) ekle.
- [x] Temiz ve hızlı **Yorum Ekle Formu** yap:
  - Tıklanabilir yıldız seçici
  - Kalan karakter sayacı (`0 / 500`)
  - Başarılı gönderimde sayfa yenilenmeden yorumun listeye eklenmesi
- [x] Örnek başlangıç yorumları (`seed_reviews`) ekleyerek uygulamanın dolu ve gerçekçi görünmesini sağla.

### 4.4 Üyelik, Koku Günlüğü ve Yönetici Paneli (Genişletme)
- [x] Kayıt, giriş, şifre değiştirme, hesap silme (`backend/auth.py`)
- [x] E-posta doğrulama ve tek kullanımlık şifre yenileme bağlantısı (`backend/verification.py`, `backend/password_reset.py`)
- [x] Yorumlarım: kendi yorumunu düzenleme ve silme (`backend/my_reviews.py`)
- [x] Koku Günlüğü: "Bugün Bunu Sıktım", kaç saat kaldığı ve en çok sıkılanlar (`backend/diary.py`)
- [x] Yönetici Paneli: parfüm ekleme ve düzenleme, fotoğraf yükleme, yorum gizleme, mesajlar (`backend/admin.py`, `backend/admin_photos.py`)

---

## Faz 4 Tamamlanma Kriteri (Test)
- Yorum içine `<script>alert(1)</script>` yazıldığında kod çalışmıyor, düz metin olarak görünüyor.
- Aynı kullanıcı art arda hızlı yorum göndermeye çalıştığında rate-limit devreye giriyor.
- Yeni yorum eklendiğinde ortalama puanlar anlık güncelleniyor.
