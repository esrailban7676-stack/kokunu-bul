# Faz 9: Çiçeksi Lüks Karşılama Tasarımı ve Koku Geçmişi Onboarding

**Süre:** Hafta 3 (Gün 21)  
**Hedef:** Web sitesine girildiği anda zarif, çiçeksi ve benzersiz bir parfümeri atmosferi sunmak; kullanıcıdan daha önce kullandığı ve beğendiği/beğenmediği parfümleri toplayarak öneri motorunu kişisel koku geçmişiyle kalibre etmek.

---

## Antigravity Sohbet Başlatma İstemi (Kopyala-Yapıştır)
> Önce `.agent/rules/kokunu-bul-rules.md` ve sadece `fazlar/faz-9-ciceksi-tasarim-ve-koku-gecmisi.md` dosyasını oku. Hafif performans (Lighthouse ≥ 85), erişilebilirlik (`prefers-reduced-motion`) ve güvenlik/KVKK kurallarını koruyarak Faz 9'u uygula, bitince onay iste.

---

## Yapılacaklar (TODO)

### 9.1 Çiçeksi ve Özgün Karşılama (Hero) Atmosferi
- [x] Ana sayfa girişine (Hero bölümü) zarif **botanik ve çiçeksi tasarım dokunuşları** ekle: ince çizgi (line-art) ve yumuşak suluboya tonlu **Isparta gülü, yasemin, lavanta ve portakal çiçeği** SVG süslemeleri.
- [x] Mevcut krem/fildişi (`#FAF8F5`) ve altın (`#C59D5F`) paletiyle uyumlu yumuşak gül yaprağı / pudra tonlu (`#F6ECEA`, `#D9A7A0`) ikincil çiçeksi vurgular tanımla.
- [x] Hafif, GPU dostu **süzülen yaprak/çiçek ambiyansı** ve kart geçiş animasyonları ekle (`prefers-reduced-motion: reduce` açıkken animasyonları otomatik kapat).
- [x] Hero görseli etrafında şık, yüzen nota etiketleri (*"Isparta Gülü"*, *"Gece Yasemini"*, *"Sıcak Amber"*) ile editöryal parfümeri vitrini hissi ver.

> **Tasarım değişikliği:** Bu çiçek süslemeleri Faz 9'da yapıldı, genişletmede yerini koku ailesine göre renk ve şişe değiştiren girişe bıraktı (9.5).

### 9.2 Girişte "Daha Önce Hangi Parfümleri Kullandın?" Deneyimi
- [x] Ana sayfada (veya ilk girişte isteğe bağlı, tek tıkla geçilebilen şık bir karşılama modülünde) **"Koku Geçmişini Seç"** etkileşimli alanını oluştur.
- [x] Kullanıcı katalogdan (veya popüler koku profillerinden) daha önce kullandığı parfümleri arayıp seçebilsin ve her biri için tepki işaretlesin:
  - **♥ Bayıldım / İmzam**
  - **👍 Beğendim**
  - **✕ Bana Uymadı / Ağır Geldi**
- [x] Seçimleri `LocalStorage` üzerinde üyeliksiz ve KVKK uyumlu şekilde sakla; kullanıcı istediği zaman düzenleyebilsin veya sıfırlayabilsin.

### 9.3 Koku Geçmişi Destekli Akıllı Öneri Kalibrasyonu
- [x] Backend'de `POST /api/taste-profile` (ve `POST /api/recommend` isteğe bağlı `liked_perfume_ids` / `disliked_perfume_ids` parametreleri) desteğini ekle:
  - Beğenilen parfümlerin baskın nota ailelerini ve koku profillerini artı puanla ödüllendir.
  - Beğenilmeyen parfümlerdeki baskın notaları ve yoğunluk uyumsuzluklarını eksi puanla filtrele.
  - Kullanıcının zaten kullandığı parfümleri tekrar önermeden *"Beğendiklerine Göre Sana Özel 3 Yeni Keşif"* listesi döndür.
- [x] Ana sayfada koku geçmişini seçen kullanıcıya anında kişiselleştirilmiş mini öneri şeridi göster ve koku testini bu tercihlerle otomatik zenginleştir.

### 9.4 Güvenlik, Performans ve Final Doğrulama
- [x] `liked_perfume_ids` / `disliked_perfume_ids` girdilerini uzunluk ve tam sayı doğrulamasından geçir (en fazla 20 ID, geçersiz ID reddi, parametreli SQL).
- [x] Tüm yeni arayüz metinlerini `textContent` ile render et; çiçeksi SVG'lerin hafif ve hızlı açıldığını doğrula.
- [x] `backend/tests/test_phase9.py` ile koku geçmişi puanlama, beğeni/beğenmeme etkisi ve güvenlik testlerini yazıp tüm faz testlerini (Faz 1–9) birlikte çalıştır.

### 9.5 Canlı Parfümeri Ana Ekranı (Genişletme)
- [x] Koku ailesine göre şişesi, zemini ve notaları değişen giriş
- [x] Ruh hali kartları ve mevsime göre değişen koku vitrini
- [x] Şişeye dokunarak işaretlenen koku geçmişi

---

## Faz 9 Tamamlanma Kriteri (Test)
- Ana sayfa açıldığında sıradan bir şablon yerine zarif, çiçeksi ve özgün bir parfümeri vitrini hissi veriyor; mobilde ve masaüstünde akıcı açılıyor.
- Kullanıcı daha önce kullandığı parfümleri "Beğendim / Beğenmedim" olarak işaretlediğinde öneri skorları buna göre anlamlı şekilde değişiyor ve kullandığı parfümler tekrar önerilmiyor.
- Koku geçmişi giriş yapmadan tarayıcıda saklanıyor, sıfırlanabiliyor ve tüm otomatik testler geçiyor.
