# Faz 8: QR Koku Reçetesi ve Parfümcü Asistanı

**Süre:** Hafta 3 (Gün 20)  
**Hedef:** Önerilen parfüm mağazada bulunamadığında parfümcüye okutulabilen, nota yoğunluk dağılımını, esans konsantrasyonunu, cilt tipi uyumunu ve en yakın alternatifleri gösteren güvenli ve hızlı bir QR Koku Reçetesi sistemi kurmak.

---

## Antigravity Sohbet Başlatma İstemi (Kopyala-Yapıştır)
> Önce `.agent/rules/kokunu-bul-rules.md` ve sadece `fazlar/faz-8-qr-koku-recetesi-ve-parfumcu.md` dosyasını oku. Harici API'ye veri sızdırmadan, XSS/SQLi ve KVKK kurallarına tam uyarak Faz 8'i uygula, bitince onay iste.

---

## Yapılacaklar (TODO)

### 8.1 Reçete Verisi ve Backend API
- [x] Parfüm verisine nota yoğunluk dağılımı (`top_pct`, `heart_pct`, `base_pct` veya nota ağırlıkları) ve önerilen konsantrasyon (`EDT / EDP / Extrait`) bilgilerini ekle.
- [x] `GET /api/perfumes/{id}/recipe` uç noktasını oluştur:
  - İsteğe bağlı `skin` (`kuru`/`karma`/`yağlı`) ve `intensity` (`hafif`/`dengeli`/`yoğun`) sorgu parametrelerini beyaz listeyle doğrula (KVKK uyumlu — veritabanına kişisel veri kaydetme).
  - Nota yoğunluk yüzdelerini, parfümcü için tek satırlık eşleştirme rehberini, cilt tipine özel esans oranı notunu ve aynı nota DNA'sından en yakın 3 alternatifi döndür.
- [x] Yerel ve hafif **SVG QR kod üretici** uç noktası veya istemci tarafı modül oluştur (3. parti QR servisine veri göndermeden, hızlı ve güvenli).

### 8.2 "Parfümcüye Göster (QR Reçete)" Kartı ve Modalı
- [x] Test sonuç kartlarına, ana sayfa kartlarına ve parfüm detay modalına **"Parfümcüye Göster"** butonu ekle. *(Ana sayfa kartları yerine parfümün kendi sayfasına kondu.)*
- [x] QR penceresinde:
  - Yüksek kontrastlı, kolay okunabilir SVG QR kod
  - İnternetin zayıf olduğu dükkânlar için QR altında anında okunabilen **Mini Nota Yoğunluk Özeti**
  - Tek tıkla **Reçete Kartını PNG İndir** ve **Bağlantıyı Kopyala** butonları

### 8.3 Mobil Parfümcü Reçete Sayfası (`recipe.html`)
- [x] QR kod okutulduğunda uygulama indirmeden açılan mobil öncelikli `frontend/recipe.html` ekranını tasarla.
- [x] Üst / Kalp / Dip nota yüzdelerini görsel yoğunluk çubuklarıyla göster.
- [x] Müşterinin cilt tipi ve yoğunluk tercihine göre parfümcüye özel öneri kutusunu (ör. *"Kuru cilt — EDP/Extrait yoğunluğu önerilir"*) göster.
- [x] Ana parfüm mağazada yoksa parfümcünün hemen yönlendirebileceği **En Yakın 3 Alternatif / Muadil** listesini ve altta **"Bu kokuyu denedim, yorum yaz"** kısayolunu ekle.

### 8.4 Güvenlik ve Uçtan Uca Test
- [x] URL parametrelerinde (`id`, `skin`, `intensity`) geçersiz veya XSS/SQLi girişimlerinin güvenli şekilde reddedildiğini doğrula (`textContent` ile render).
- [x] `backend/tests/test_phase8.py` ile reçete API'si, SVG QR üretimi, parametre doğrulama ve sayfa erişim testlerini yaz ve çalıştır.

### 8.5 Reçete Sayfasının Yeni Görünümü (Genişletme)
- [x] "Parfümcüye göster" sayfası sitenin ortak tasarımına geçti, telefonda tek sütun

---

## Faz 8 Tamamlanma Kriteri (Test)
- Her parfüm için QR kod 3. parti servise bağlı kalmadan anında üretiliyor ve telefon kamerasıyla okunabiliyor.
- `/recipe.html?id=1&skin=kuru&intensity=yoğun` sayfası mobilde net, okunaklı ve nota yoğunluk barlarıyla açılıyor.
- İnternet olmasa bile kullanıcı QR modalındaki özet reçete kartını parfümcüye gösterebiliyor veya görsel olarak kaydedebiliyor.
