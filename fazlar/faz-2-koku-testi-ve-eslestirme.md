# Faz 2: Kişiye Özel Koku Testi ve Öneri Motoru

**Süre:** Hafta 1 (Gün 4–6)  
**Hedef:** Kullanıcıyı sıkmayan, görsel ve hızlı bir koku testi ile yüksek isabetli kişiselleştirilmiş parfüm önerisi sunmak.

---

## Antigravity Sohbet Başlatma İstemi (Kopyala-Yapıştır)
> Önce `.agent/rules/kokunu-bul-rules.md` ve sadece `fazlar/faz-2-koku-testi-ve-eslestirme.md` dosyasını oku. Sadece bu faz için gereken backend ve frontend dosyalarına dokun. Adım adım ilerle, bitince durup onay al.

---

## Yapılacaklar (TODO)

### 2.1 Koku Testi Arayüzü (Stepper UI)
- [x] `frontend/quiz.html` (veya tek sayfa içinde temiz quiz bölümü) ve `frontend/js/quiz.js` oluştur.
- [x] Üstte canlı ilerleme çubuğu (Örn: `Adım 2 / 6`) ve **Geri / İleri** butonları ekle.
- [x] Her soruyu tıklanabilir modern kartlar halinde sun:
  1. **Favori Koku Ailesi / Çiçek:** Gül, Yasemin, Lavanta, Vanilya/Tatlı, Narenciye/Taze, Odunsu/Baharatlı
  2. **En Sevdiğin Mevsim:** İlkbahar, Yaz, Sonbahar, Kış
  3. **Kullanım Ortamı:** Günlük/Okul, Ofis/Resmi, Gece/Davet, Spor/Ferah
  4. **Koku Yoğunluğu ve Tarzı:** Hafif ve Temiz, Dengeli ve Zarif, Yoğun ve Kalıcı
  5. **Cilt Tipi (İsabet Artırıcı):** Kuru, Karma, Yağlı, Bilmiyorum
  6. **Bütçe / Tercih:** Fark Etmez, Ekonomik / Muadil Odaklı, Orta Segment, Lüks / Niş

### 2.2 Öneri ve Puanlama Motoru (Backend)
- [x] `POST /api/recommend` uç noktasını oluştur.
- [x] Gelen test cevaplarını sıkı şekilde doğrula (izin verilen değerler dışındaki girdileri reddet).
- [x] Ağırlıklı eşleştirme algoritması (`backend/recommender.py`) yaz:
  - Çiçek/nota uyumu: `%35`
  - Mevsim uyumu: `%25`
  - Kullanım ortamı ve yoğunluk: `%20`
  - Cilt tipi uyumu: `%10`
  - Bütçe tercihi: `%10`
- [x] En yüksek puanlı **1 ana öneri + 2 alternatif parfüm** döndür (her biri için `%XX Uyum` puanı ve kısa *"Neden sana yakışır?"* açıklamasıyla).

### 2.3 Sonuç Ekranı, Nota Piramidi ve Favoriler
- [x] Sonuç ekranında parfümün **Üst / Orta / Alt notalarını** görsel etiketlerle göster.
- [x] Her parfüm kartına:
  - **"Bu Kokuyu Yakınımda Dene"** butonu (Faz 3 harita bölümüne yönlendirir)
  - **"Yorumları Gör"** butonu (Faz 4 detay/yorum alanına yönlendirir)
  - **"Favorilere Ekle"** kalp butonu (`localStorage` ile giriş yapmadan kaydetme)
- [x] **"Testi Tekrar Çöz"** butonu ekle.

### 2.4 Test, Günün Kokusu ve Hediye Seç (Genişletme)
- [x] Teste "Parfüm kimin için?", "Sevdiğin parfümü yaz" ve "Her mevsim" seçenekleri (6 sorudan 8 soruya)
- [x] Öneride bütçe, mevsim, erkek/kadın önceliği ve çeşitlilik dengesi (`backend/recommender.py`)
- [x] Her parfüme özel "neden sana yakışır" açıklaması (`backend/recommend_reason.py`)
- [x] Günün Kokusu: havaya ve koku geçmişine göre günlük öneri (`backend/daily_scent.py`, `backend/weather.py`)
- [x] Hediye Seç: dört soruluk test ve paylaşılabilir bağlantı (`frontend/gift.html`)

---

## Faz 2 Tamamlanma Kriteri (Test)
- 8 soruluk test akıcı şekilde tamamlanıyor, geri dönülebiliyor.
- Farklı cevap kombinasyonları mantıklı ve tutarlı farklı parfümler öneriyor.
- Geçersiz API isteği gönderildiğinde sunucu 400/422 hata kodu ile güvenli yanıt dönüyor.
- Favorilere eklenen parfümler sayfa yenilense bile kaybolmuyor.
