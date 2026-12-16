# Faz 7: Paylaşılabilir Koku Kimliği Kartı, Katmanlama ve PWA

**Süre:** Hafta 3 (Gün 20–21)  
**Hedef:** Kullanıcıların sonuçlarını sosyal medyada paylaşmasını sağlayan Koku Kimliği Kartı, koku katmanlama önerileri, kişisel Koku Gardırobu ve telefona kurulabilir PWA deneyimi ile projeyi zirveye taşımak.

---

## Antigravity Sohbet Başlatma İstemi (Kopyala-Yapıştır)
> Önce `.agent/rules/kokunu-bul-rules.md` ve sadece `fazlar/faz-7-koku-kimligi-katmanlama-ve-pwa.md` dosyasını oku. Hafif, güvenli ve mobilde akıcı olacak şekilde Faz 7'yi uygula, bitince onay iste.

---

## Yapılacaklar (TODO)

### 7.1 Paylaşılabilir Koku Kimliği Kartı (Viral Özellik)
- [ ] Test sonucuna göre kullanıcıya özel **Koku Arketipi** üret (Örn: *"Sıcak Amber & Gece Zarafeti"*, *"Ferah Akdeniz Minimalisti"*, *"Zarif Çiçeksi İmza"*).
- [ ] Sonuç ekranında görsel **Koku Kimliği Kartı** bileşeni göster (imza parfüm, uyum yüzdesi, baskın nota eksenleri görsel grafiği, kişisel profil özeti).
- [ ] Tarayıcı tarafında (Canvas/SVG ile) tek tıkla yüksek kaliteli **PNG Görsel İndir** (Instagram Hikaye `9:16` veya Kare `1:1` format) özelliği ekle.
- [ ] **Paylaş / Bağlantı Kopyala** butonu ekle (`navigator.share` + masaüstü için pano kopyalama yedeği).

### 7.2 Koku Katmanlama (Layering) ve "Bunu Sevdiysen Şunu Dene"
- [ ] Backend'de nota uyumu ve kontrast dengesine göre çalışan **Koku Katmanlama Önerisi** ve **Benzer Koku / Muadil Eşleştirme** uç noktası (`GET /api/perfumes/{id}/pairings`) ekle.
- [ ] Parfüm detay modalında *"Bununla Harika Katmanlanır"* ve *"Bunu Sevdiysen Şunları Dene"* bölümlerini göster.

### 7.3 Koku Gardırobum (Gelişmiş Favoriler & Test Geçmişi)
- [ ] Mevcut Favoriler çekmecesini **Koku Gardırobum** deneyimine yükselt: parfümleri **Günlük / Gece / Yaz / Kış** raflarına etiketleme (LocalStorage, üyeliksiz ve KVKK dostu).
- [ ] Kullanıcının son koku testi sonucunu tarayıcıda saklayıp test sayfasına döndüğünde *"Son Sonucumu Gör"* kısayolu sun.

### 7.4 PWA Desteği ve Final Yayın Güncellemesi
- [ ] `frontend/manifest.json` ve uygulama ikonları (`192x192`, `512x512`) ekle.
- [ ] Hafif **Service Worker** ile temel arayüz dosyalarını önbelleğe al; internet yokken favorilerin ve son test sonucunun açılmasını sağla.
- [ ] Tüm fazların (Faz 1–7) uçtan uca testlerini çalıştır, Lighthouse skorunu doğrula ve canlı yayını güncelle.

---

## Faz 7 Tamamlanma Kriteri (Test)
- Test bittiğinde Koku Kimliği Kartı oluşuyor ve tek tıkla bozulmadan PNG olarak indirilebiliyor.
- Parfüm detayında katmanlama ve benzer koku/muadil önerileri tutarlı şekilde listeleniyor.
- Koku Gardırobu rafları ve son test sonucu tarayıcı yenilense de korunuyor.
- Uygulama PWA olarak kurulabilir durumda ve tüm birim/entegrasyon testleri geçiyor.
