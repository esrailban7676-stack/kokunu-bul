# Faz 3: Konum Bazlı En Yakın Parfümcüler

**Süre:** Hafta 2 (Gün 7–10)  
**Hedef:** Kullanıcının önerilen kokuyu teninde deneyebilmesi için bulunduğu konuma en yakın parfümcüleri gizlilik dostu ve hızlı biçimde göstermek.

---

## Antigravity Sohbet Başlatma İstemi (Kopyala-Yapıştır)
> Önce `.agent/rules/kokunu-bul-rules.md` ve sadece `fazlar/faz-3-konum-ve-parfumculer.md` dosyasını oku. Konum gizliliği (KVKK) ve hız kurallarına uyarak Faz 3'ü uygula, bitince onay iste.

---

## Yapılacaklar (TODO)

### 3.1 Konum Gizliliği (KVKK) ve İzin Akışı
- [x] Sayfa açılır açılmaz agresif konum izni isteme; kullanıcı **"Yakınımdaki Parfümcüleri Bul"** butonuna tıklayınca konum izni iste.
- [x] Butonun altında net bilgilendirme metni göster: *"Konumunuz yalnızca en yakın parfümcüleri listelemek için anlık kullanılır, asla kaydedilmez."*
- [x] Tarayıcı `navigator.geolocation.getCurrentPosition` ile enlem/boylam al (zaman aşımı ve hata yakalama dahil).

### 3.2 Yedek Plan: Manuel Şehir / İlçe Seçimi
- [x] Kullanıcı konum iznini reddederse veya cihazda GPS yoksa, otomatik olarak **Şehir / İlçe arama** kutusunu göster.
- [x] Seçilen şehir/ilçenin koordinatlarını kullanarak yakın mağazaları yine listele.

### 3.3 Harita ve Yakındaki Parfümcüler API'si
- [x] Ücretsiz ve API kartı gerektirmeyen **Leaflet.js + OpenStreetMap** haritasını ekle (`frontend/js/map.js`).
- [x] Backend'de `GET /api/nearby-shops?lat=...&lng=...&radius=5000` uç noktasını oluştur:
  - Koordinat aralığını doğrula (`lat: -90..90`, `lng: -180..180`).
  - OpenStreetMap **Overpass API** üzerinden yakındaki `shop=perfumery` ve `shop=cosmetics` noktalarını çek.
  - Overpass API yavaşlarsa veya erişilemezse devreye girecek **yerel yedek mağaza listesi (fallback)** ekle ki ekran asla boş kalmasın.
  - Aynı bölge için gelen sorguları bellekte **10 dakika önbelleğe (cache)** al.
  - Kuş uçuşu mesafeyi (Haversine formülü) hesapla ve en yakından uzağa sırala.

### 3.4 Mağaza Listesi ve Yol Tarifi UI
- [x] Sol/üst alanda interaktif harita, sağ/alt alanda sıralı parfümcü kartları göster:
  - Mağaza adı, tahmini mesafe (örn. `650 m` veya `1.4 km`), adres bilgisi
  - **"Yol Tarifi Al"** butonu (harita uygulamasında yeni sekmede açılır)
- [x] Yüklenirken skeleton/spinner göster; yakında mağaza bulunamazsa arama yarıçapını büyütme (örn. `5 km -> 15 km`) seçeneği sun.

### 3.5 81 İl (Genişletme)
- [x] 81 ilin parfüm mağazaları ve il seçimi (`frontend/js/province-shops.js`)
- [x] Loris, Bargello, MAD Parfüm ve D&P Perfumum'un kendi parfümleri, seçilen ildeki mağazalara göre (`frontend/js/province-perfumes.js`)
- [x] Birçok markayı bir arada satan mağazalar, ilde yoksa en yakın il (`frontend/js/original-shops.js`)
- [x] Yazılan yer adıyla mağaza arama (`backend/osm_search.py`)

---

## Faz 3 Tamamlanma Kriteri (Test)
- Konum izni verildiğinde haritada kullanıcı konumu ve yakındaki parfümcüler görünüyor.
- Konum izni reddedildiğinde manuel şehir seçimi sorunsuz çalışıyor.
- Koordinat verisi hiçbir veritabanı tablosuna veya log dosyasına yazılmıyor.
- Mesafeler yakından uzağa doğru sıralanıyor.
