# Faz 6: Kapsamlı Parfüm Görselleri, Zengin Katalog ve Nota Kaşifi

**Süre:** Hafta 3 (Gün 16–17)  
**Hedef:** Uygulamayı özgün parfüm şişesi fotoğrafları, genişletilmiş koleksiyon, anlık arama/filtreleme sunan Nota Kaşifi ve yan yana karşılaştırma ekranıyla görsel ve içerik olarak üst seviyeye taşımak.

---

## Antigravity Sohbet Başlatma İstemi (Kopyala-Yapıştır)
> Önce `.agent/rules/kokunu-bul-rules.md` ve sadece `fazlar/faz-6-gorseller-katalog-ve-kasif.md` dosyasını oku. Hafif WebP performansını ve güvenlik kurallarını koruyarak Faz 6'yı uygula, bitince onay iste.

---

## Yapılacaklar (TODO)

### 6.1 Kapsamlı Parfüm Fotoğrafları ve Görsel Kütüphanesi
- [ ] Mevcut 6 ortak görsel yerine parfümeri estetiğine uygun **en az 16–24 özgün parfüm şişesi ve nota atmosfer görseli** üret/ekle (`frontend/assets/perfumes/`).
- [ ] Tüm görselleri **WebP** formatında optimize et (hedef: görsel başına hafif dosya boyutu, `width`/`height` tanımlı ve `loading="lazy"`).
- [ ] Hero bölümü, koku ailesi kartları ve parfüm detay modalı için yüksek görsel tutarlılık sağla (krem/altın/amber stüdyo ışığı).
- [ ] Görsel yüklenememe durumuna karşı zarif yedek (fallback) görünüm ekle.

### 6.2 Genişletilmiş Parfüm Kataloğu (40+ Parfüm)
- [ ] `data/perfumes.json` koleksiyonunu **40+ parfüme** genişlet (farklı nota aileleri, mevsimler, kadın/erkek/unisex ve ekonomik-orta-lüks/niş dengesi).
- [ ] Yeni parfümler için gerçekçi Türkçe örnek yorumları (`data/reviews_seed.json`) genişlet.
- [ ] `GET /api/perfumes` uç noktasına parametreli SQL ile **arama (`q`), mevsim (`season`), nota (`note`) ve sıralama (`popular`, `highest_rated`, `newest`)** desteği ekle.

### 6.3 Katalog & Nota Kaşifi Sayfası (`catalog.html`)
- [ ] Tüm parfümleri keşfedilebilen yeni `frontend/catalog.html` sayfasını ve üst menü bağlantısını oluştur.
- [ ] En az **300ms debounce** ile çalışan güvenli arama kutusu ekle (XSS ve uzunluk kontrollü).
- [ ] Nota ailesi, mevsim, tarz (`kadın`/`erkek`/`unisex`), fiyat segmenti ve en yüksek puana göre çoklu filtre çipleri ekle.
- [ ] Kartlardan doğrudan **Detay & Yorumlar**, **Favorilere Ekle** ve **Karşılaştır** aksiyonlarına erişim sağla.

### 6.4 Yan Yana Parfüm Karşılaştırma
- [ ] Kullanıcının 2 veya 3 parfüm seçip yan yana kıyaslayabileceği **Karşılaştırma Çubuğu & Modalı** oluştur.
- [ ] Karşılaştırma tablosunda görsel, üst/orta/alt notalar, kalıcılık/yayılım çubukları, mevsim uyumu, fiyat segmenti ve topluluk puanını net şekilde göster.

---

## Faz 6 Tamamlanma Kriteri (Test)
- Kataloğun tüm parfümleri özgün, hızlı yüklenen `WebP` görsellerle ve kayma (CLS) olmadan görünüyor.
- Nota Kaşifi'nde arama (debounce'lu) ve çoklu filtreler hatasız, parametreli SQL ile çalışıyor.
- Kullanıcı en az 2 parfümü seçip yan yana karşılaştırabiliyor; tüm testler geçiyor.
