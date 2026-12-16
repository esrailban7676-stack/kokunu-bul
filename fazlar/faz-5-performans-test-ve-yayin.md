# Faz 5: Hız/Performans, Güvenlik Denetimi ve Canlıya Alma

**Süre:** Hafta 2–3 (Gün 14–15)  
**Hedef:** Uygulamayı üretim (production) kalitesine getirmek, hızlandırmak, güvenlik açıklarını kapatmak ve yayına almak.

---

## Antigravity Sohbet Başlatma İstemi (Kopyala-Yapıştır)
> Önce `.agent/rules/kokunu-bul-rules.md` ve sadece `fazlar/faz-5-performans-test-ve-yayin.md` dosyasını oku. Performans, güvenlik ve son UI cilasını tamamla, canlıya alma adımlarını hazırla.

---

## Yapılacaklar (TODO)

### 5.1 Hız ve Performans Optimizasyonu
- [ ] Tüm parfüm görsellerini `WebP` formatına uygun hafif boyutlara getir ve `loading="lazy"` ekle.
- [ ] Gereksiz veya kullanılmayan CSS/JS kodlarını temizle.
- [ ] Statik dosyalar için tarayıcı önbellekleme (`Cache-Control`) başlıklarını ayarla.
- [ ] Sık kullanılan parfüm listesi sorgusuna hafif bellek içi önbellek ekle.
- [ ] Tarayıcıda **Lighthouse** testi çalıştır ve temel darboğazları düzelt (Hedef: Performance ≥ 85, Accessibility ≥ 90).

### 5.2 Son Güvenlik Denetimi
- [ ] Kod tabanında unutulmuş API anahtarı, şifre veya `debug=True` kalmadığını doğrula.
- [ ] Hata durumlarında kullanıcıya teknik stack trace (kod hatası detayı) yerine sade Türkçe mesaj döndüğünü kontrol et.
- [ ] `requirements.txt` içindeki kütüphanelerin güncel ve temiz olduğundan emin ol.
- [ ] CORS ayarının canlı alan adına (production domain) göre yapılandırılabilir olduğunu doğrula.

### 5.3 UI/UX Cilası ve Erişilebilirlik
- [ ] Özel `404` sayfası ve internet/sunucu hatası durumunda **"Tekrar Dene"** ekranı ekle.
- [ ] Mobil (`375px`), tablet (`768px`) ve masaüstü (`1440px`) boyutlarında tüm sayfaları (Ana Sayfa, Test, Sonuç, Harita, Yorumlar) tek tek kontrol et.
- [ ] SEO için `<title>`, `<meta name="description">`, favicon ve OpenGraph etiketlerini ekle.

### 5.4 Canlıya Alma (Deploy) Hazırlığı
- [ ] Tek komutla çalıştırma talimatlarını ana `README.md` dosyasına ekle.
- [ ] Ücretsiz/öğrenci dostu yayın platformu için yapılandırma dosyası ekle (Örn: Render / Railway için `Procfile` veya başlatma komutu).
- [ ] Canlı ortamda uçtan uca son testi yap: **Testi çöz -> Öneriyi gör -> Yakındaki parfümcüye bak -> Yorum yaz.**

---

## Faz 5 Tamamlanma Kriteri (Test)
- Tüm 5 fazın özellikleri hatasız ve birbirine bağlı çalışıyor.
- Güvenlik ve hız kontrol listesinin tamamı işaretlendi.
- Uygulama canlı link üzerinden mobilde ve bilgisayarda sorunsuz açılıyor.
