/**
 * 81 ilin parfüm mağazaları. Adresler Loris, D&P Perfumum ve Bargello'nun kendi mağaza listelerinden (29.12.2026).
 * MAD Parfüm adresleri, markanın resmî listesini kaynak gösteren yerelatlas.com.tr'den alındı (Bartın yerel haberden,
 * Nevşehir AVM sitesinden). Her ilden birkaç şube seçildi. Sıra: marka, şube, adres, telefon.
 */
export const PROVINCES = [
  { name: "Adana", lat: 37.0, lng: 35.32, shops: [
    ["Loris", "01 Burda AVM", "Turhan Cemal Beriker Blv. No:162, Seyhan", ""],
    ["Bargello", "Gazipaşa", "Gazipaşa Bulvarı, 63001 Sk. No:2/C, Seyhan", ""],
    ["D&P Perfumum", "Gazipaşa", "Cemalpaşa Mah. Gazipaşa Blv. No:34/B, Seyhan", "0322 454 62 70"],
    ["MAD Parfüm", "Turgut Özal", "Güzelyalı Mah. Turgut Özal Blv., Aksa Gaz karşısı", ""],
  ] },
  { name: "Adıyaman", lat: 37.76, lng: 38.28, shops: [
    ["D&P Perfumum", "Merkez", "Ulucami Mah. Gölbaşı Cd. No:1", "0416 214 72 72"],
    ["Loris", "Kahta", "Yavuz Selim Mah. Filistin Cad. No:65/A, Kahta", ""],
    ["Bargello", "Gölbaşı Caddesi", "Hoca Ömer Mah. Gölbaşı Cad. No:34/A", ""],
    ["MAD Parfüm", "Park AVM", "Yeni Sanayi Mah. 2819. Sok. No:44, Adıyaman Park AVM", ""],
  ] },
  { name: "Afyonkarahisar", lat: 38.76, lng: 30.54, shops: [
    ["Loris", "Dumlupınar", "Dumlupınar Mah. 2. Dumlupınar Cad.", ""],
    ["D&P Perfumum", "Merkez", "2. Dumlupınar Cad. Dilek Apt. No:17/C", "0272 215 20 62"],
    ["Bargello", "Sevgi Yolu", "Dumlupınar Mah. 2. Cad. No:10", ""],
    ["MAD Parfüm", "Dumlupınar", "Dumlupınar Mah. 2. Cad. No:20/B", ""],
  ] },
  { name: "Ağrı", lat: 39.72, lng: 43.05, shops: [
    ["Loris", "Cumhuriyet Caddesi", "Kazım Karabekir Mah. Cumhuriyet Cad. No:87", ""],
    ["Bargello", "Cumhuriyet Caddesi", "Cumhuriyet Cad. No:124", ""],
  ] },
  { name: "Aksaray", lat: 38.37, lng: 34.03, shops: [
    ["Loris", "Ankara Caddesi", "Muhsin Çelebi Mah. Ankara Cad. No:29/E", ""],
    ["D&P Perfumum", "Merkez", "Taşpazar Mah. Ankara Cad. No:15/D", "0382 212 99 22"],
    ["Bargello", "Çarşı", "Muhsin Çelebi Mah. 45 Ankara Cad., Ziraat Katılım Bankası yanı", ""],
    ["MAD Parfüm", "Bankalar Caddesi", "Bankalar Cad. 44. Sok. No:37", ""],
  ] },
  { name: "Amasya", lat: 40.65, lng: 35.83, shops: [
    ["D&P Perfumum", "Merkez", "Dere Mah. Mustafa Kemal Paşa Cad. No:33/A", "0358 218 03 01"],
    ["Loris", "Merzifon", "Harmanlar Mah. Hacı Rahat Cd., Merzifon", ""],
    ["Bargello", "Merkez", "Yüzevler Mah. Mustafa Kemal Paşa Cad. No:37/F", ""],
    ["MAD Parfüm", "Merkez", "Gökmedrese Mah. Mustafa Kemal Paşa Cad. No:135-1/B", ""],
  ] },
  { name: "Ankara", lat: 39.92, lng: 32.85, shops: [
    ["Loris", "Kızılay", "Atatürk Bulvarı, Kocabeyoğlu Pasajı, Kızılay", ""],
    ["Loris", "Tunalı", "Tunalı Hilmi Cad. No:96/46, Çankaya", ""],
    ["D&P Perfumum", "Tunalı", "Tunalı Hilmi Cad. No:90/C, Çankaya", "0312 466 78 06"],
    ["D&P Perfumum", "Kızılay", "Bayındır Sok. No:27/23, Kızılay", "0312 435 82 14"],
    ["Bargello", "Kızılay Meydan", "Meşrutiyet Mah. Atatürk Blv. No:95/B, Çankaya", ""],
    ["MAD Parfüm", "365 AVM", "Birlik Mah. 428. Cad. No:41, Çankaya", ""],
  ] },
  { name: "Antalya", lat: 36.89, lng: 30.7, shops: [
    ["Loris", "Kazım Özalp Caddesi", "Balbey Mah. Kazım Özalp Cad. No:34/B, Muratpaşa", ""],
    ["D&P Perfumum", "Atatürk Caddesi", "Haşim İşcan Mah. Atatürk Cad. No:67/C", "0242 247 64 72"],
    ["Loris", "Alanya", "Şekerhane Mah. Atatürk Cad. No:32, Alanya", ""],
    ["D&P Perfumum", "Manavgat", "Yukarı Hisar Mah. Antalya Cad. No:22/A, Manavgat", "0242 746 03 06"],
    ["Bargello", "Cumhuriyet", "Elmalı Mah. Şehit Binbaşı Cengiz Toytunç Cad. No:62/C", ""],
    ["MAD Parfüm", "Alanya Mahmutlar", "Mahmutlar Mah. Menderes Blv. No:8/C, Alanya", ""],
  ] },
  { name: "Ardahan", lat: 41.11, lng: 42.7, shops: [
    ["Loris", "Merkez", "Kaptanpaşa Mah. Kazım Karabekir Cd. No:47/3", ""],
    ["Bargello", "Merkez", "Kaptanpaşa Mah. Kongre Cad. No:27/B", ""],
  ] },
  { name: "Artvin", lat: 41.18, lng: 41.82, shops: [
    ["Bargello", "Artrium AVM", "Çarşı Mah. Miralay Şükrü Bey Cad. No:106/A", ""],
    ["Bargello", "Hopa", "Kuledibi Mah. İnönü Cd. No:63, Hopa", ""],
  ] },
  { name: "Aydın", lat: 37.85, lng: 27.84, shops: [
    ["Loris", "Adnan Menderes Bulvarı", "Kurtuluş Mah. Adnan Menderes Blv. No:30/A", ""],
    ["Loris", "Nazilli", "Altıntaş Mah. 129 Sok. No:4, Nazilli", ""],
    ["D&P Perfumum", "Kuşadası", "Türkmen Mah. İnönü Blv. Pancar Apt. No:7/A, Kuşadası", "0256 612 03 05"],
    ["Bargello", "Bulvar", "Kurtuluş Mah. Adnan Menderes Blv. No:40/B", ""],
    ["MAD Parfüm", "Merkez", "Kurtuluş Mah. Adnan Menderes Blv. No:52/C", ""],
  ] },
  { name: "Balıkesir", lat: 39.65, lng: 27.88, shops: [
    ["Loris", "Kızılay Caddesi", "6 Eylül Mah. Kızılay Cad. No:12/A", ""],
    ["D&P Perfumum", "Kızılay Caddesi", "Kızılay Cd. Güneş Pasajı Girişi No:30/2F", "0266 245 78 39"],
    ["D&P Perfumum", "Milli Kuvvetler", "Yıldırım Mah. Milli Kuvvetler Cad. No:59/A", "0266 243 78 38"],
    ["Bargello", "Milli Kuvvetler", "Milli Kuvvetler Cad. No:63/1, Karesi", ""],
    ["MAD Parfüm", "10 Burda AVM", "Gaziosmanpaşa Mah. 381. Sok. No:3", ""],
  ] },
  { name: "Bartın", lat: 41.63, lng: 32.34, shops: [
    ["Loris", "Hükümet Caddesi", "Kırtepe Mah. Hükümet Cad. No:22/C", ""],
    ["Bargello", "Hükümet Caddesi", "Kırtepe Mah. Hükümet Cad. No:9/A", ""],
    ["Bargello", "Şadırvan Caddesi", "Kemerköprü Mah. Şadırvan Cd. No:21/1", ""],
    ["D&P Perfumum", "Merkez", "Kırtepe Mah. Cumhuriyet Sok. No:29/C", "0378 227 87 40"],
    ["MAD Parfüm", "Hükümet Caddesi", "Kırtepe Mah. Hükümet Cad., İş Bankası yanı", ""],
  ] },
  { name: "Batman", lat: 37.88, lng: 41.13, shops: [
    ["Loris", "Diyarbakır Caddesi", "Pınarbaşı Mah. Diyarbakır Cad. No:228", ""],
    ["D&P Perfumum", "Merkez", "Meydan Mah. Gülistan Cad. No:21/B", "0488 212 46 23"],
    ["Bargello", "Ziya Gökalp", "Ziya Gökalp Mah. Diyarbakır Cad. No:63", ""],
    ["MAD Parfüm", "Batman Park AVM", "Kültür Mah. Turgut Özal Blv. No:315", ""],
  ] },
  { name: "Bayburt", lat: 40.26, lng: 40.23, shops: [
    ["Bargello", "Merkez", "Şeyh Hayran Mah. Turan Cad. No:2/B", ""],
  ] },
  { name: "Bilecik", lat: 40.14, lng: 29.98, shops: [
    ["Loris", "Atatürk Bulvarı", "İsmetpaşa Mah. Atatürk Blv. No:27", ""],
    ["Bargello", "Merkez", "Gazipaşa Mah. Tevfikbey Cad. No:8", ""],
    ["Bargello", "Bozüyük", "Yeni Mah. İsmet İnönü Cad. No:44/C, Bozüyük", ""],
  ] },
  { name: "Bingöl", lat: 38.88, lng: 40.5, shops: [
    ["Loris", "Gülkaya İş Hanı", "Yenişehir Mah. Genç Cad. Gülkaya İş Hanı No:1", ""],
    ["Bargello", "Kalium AVM", "Şehit Mustafa Gündoğdu Mah. Akdeniz Cad. No:1", ""],
    ["Bargello", "Miliamall AVM", "İnönü Mah. Genç Cd. No:78", ""],
    ["MAD Parfüm", "Miliamall AVM", "İnönü Mah. Genç Cad. No:78", ""],
  ] },
  { name: "Bitlis", lat: 38.5, lng: 42.28, shops: [
    ["Loris", "Tatvan Yaşam AVM", "Sahil Mah. Cumhuriyet Cad. No:2, Tatvan", ""],
    ["Bargello", "Tatvan", "Sahil Mah. Cumhuriyet Cad. No:315, Tatvan", ""],
    ["MAD Parfüm", "Tatvan", "Tuğ Mah. Cumhuriyet Blv. No:220, Tatvan", ""],
  ] },
  { name: "Bolu", lat: 40.73, lng: 31.61, shops: [
    ["Loris", "İzzet Baysal Caddesi", "Tabaklar Mah. İzzet Baysal Cad. No:35", ""],
    ["D&P Perfumum", "Merkez", "Tabaklar Mah. İzzet Baysal Cad. No:39/44", "0374 215 07 67"],
    ["Bargello", "İzzet Baysal", "Tabaklar Mah. İzzet Baysal Cad. No:46/A", ""],
    ["MAD Parfüm", "İzzet Baysal", "Tabaklar Mah. İzzet Baysal Cad. No:19", ""],
  ] },
  { name: "Burdur", lat: 37.72, lng: 30.29, shops: [
    ["D&P Perfumum", "Merkez", "Konak Mah. Gazi Cad. No:13B/3", ""],
    ["Bargello", "Merkez", "Çeşmedamı Mah. Gazi Cad. No:20", ""],
    ["Bargello", "Bucak", "Oğuzhan Mah. Cumhuriyet Cad. No:68/A, Bucak", ""],
    ["MAD Parfüm", "Cumhuriyet Meydanı", "Çeşmedamı Mah. Gazi Cad. No:2/A", ""],
  ] },
  { name: "Bursa", lat: 40.19, lng: 29.06, shops: [
    ["Loris", "Heykel", "Nalbantoğlu Mah. Atatürk Cad. No:59/3, Osmangazi", ""],
    ["Loris", "Sur Yapı Marka AVM", "Odunluk Mah. Akademi Cad. No:6/A, Nilüfer", ""],
    ["D&P Perfumum", "Atatürk Caddesi", "Atatürk Cad. Koruyucu İşhanı No:39/J, Osmangazi", "0224 222 66 81"],
    ["D&P Perfumum", "Podyumpark AVM", "Cumhuriyet Mah. Nilüfer Hatun Cad. No:114, Nilüfer", ""],
    ["Bargello", "Çekirge", "Çekirge Mah. Çekirge Cad. No:181/A, Osmangazi", ""],
    ["MAD Parfüm", "Sur Yapı AVM", "Odunluk Mah. Akademi Cad. No:6/A", ""],
  ] },
  { name: "Çanakkale", lat: 40.15, lng: 26.41, shops: [
    ["Loris", "Çarşı Caddesi", "Kemalpaşa Mah. Çarşı Cad. No:47", ""],
    ["D&P Perfumum", "Çarşı Caddesi", "Kemalpaşa Mah. Çarşı Cad. No:37", "0532 569 60 81"],
    ["Loris", "17 Burda AVM", "Barbaros Mah. Atatürk Cad. No:207", ""],
    ["Bargello", "Çarşı", "Kemalpaşa Mah. Çarşı Cad. No:41", ""],
    ["MAD Parfüm", "Çarşı", "Kemalpaşa Mah. Çarşı Cad. No:67", ""],
  ] },
  { name: "Çankırı", lat: 40.6, lng: 33.62, shops: [
    ["Bargello", "Merkez", "Cumhuriyet Mah. Necip Fazıl Kısakürek Sok. No:5", ""],
  ] },
  { name: "Çorum", lat: 40.55, lng: 34.95, shops: [
    ["Loris", "Gazi Caddesi", "Yeniyol Mah. Gazi Cad. No:46/E", ""],
    ["D&P Perfumum", "Merkez", "Çepni Mah. İnönü Cad. No:6/A", "0364 225 04 55"],
    ["Bargello", "Yeniyol", "Yeni Yol Mah. Gazi Cad. No:34/B", ""],
    ["MAD Parfüm", "Gazi Caddesi", "Yeni Yol Mah. Gazi Cad. No:42/B", ""],
  ] },
  { name: "Denizli", lat: 37.78, lng: 29.09, shops: [
    ["Loris", "Gazi Mustafa Kemal Bulvarı", "Altıntop Mah. Gazi Mustafa Kemal Blv. No:102/F", ""],
    ["D&P Perfumum", "Merkez", "15 Mayıs Mah. Halil Çavuş İşhanı No:173/23", "0258 242 78 11"],
    ["Loris", "Çivril", "Aşağı Mah. Cumhuriyet 6. Cad. No:263B, Çivril", ""],
    ["Bargello", "Çınar", "Yücebağ Mah. 834 Sok. No:3/B", ""],
    ["MAD Parfüm", "Bayramyeri", "Saraylar Mah. 468. Sok. No:17/2", ""],
  ] },
  { name: "Diyarbakır", lat: 37.92, lng: 40.22, shops: [
    ["Loris", "Yaşar Kemal Caddesi", "Kooperatifler Mah. Yaşar Kemal Cad. No:12B", ""],
    ["Loris", "Suriçi", "Camikebir Mah. Gazi Cad. No:76, Sur", ""],
    ["Bargello", "Ekinciler", "Ekinciler Cad. No:30/A", ""],
    ["MAD Parfüm", "Ninova Park AVM", "Selahattin Eyyübi Mah. Şanlıurfa Yolu 1. km No:21", ""],
  ] },
  { name: "Düzce", lat: 40.84, lng: 31.16, shops: [
    ["Loris", "Kültür Mahallesi", "Kültür Mah. Spor Sok. No:21/C", ""],
    ["D&P Perfumum", "Kültür Mahallesi", "Kültür Mah. Spor Sk. No:6/21", "0380 512 21 01"],
    ["Bargello", "Krempark AVM", "Kültür Mah. İstanbul Cad. No:116, 1. Kat", ""],
    ["MAD Parfüm", "Bolu Caddesi", "Fevzi Çakmak Mah. Bolu Cad. No:33 E Blok 114/B", ""],
  ] },
  { name: "Edirne", lat: 41.68, lng: 26.56, shops: [
    ["Loris", "Saraçlar Caddesi", "Sabuni Mah. Saraçlar Cad. No:35", ""],
    ["D&P Perfumum", "Saraçlar Caddesi", "Mithatpaşa Mah. Saraçlar Cd. No:80", "0284 214 21 46"],
    ["Bargello", "Saraçlar", "Saraçlar Cad. No:72", ""],
    ["MAD Parfüm", "Saraçlar", "Mithatpaşa Mah. Saraçlar Cad. No:110", ""],
  ] },
  { name: "Elazığ", lat: 38.67, lng: 39.22, shops: [
    ["Loris", "Gazi Caddesi", "Nailbey Mah. Gazi Cad. No:41/B", ""],
    ["D&P Perfumum", "Gazi Caddesi", "Gazi Cad. No:45/E", "0424 218 35 80"],
    ["Bargello", "Vali Fahribey Caddesi", "Nailbey Mah. Vali Fahribey Cd. No:42/C", ""],
    ["Bargello", "Elysium Park AVM", "Cumhuriyet Mah. Malatya Cad. No:10/2, 1. Kat", ""],
    ["MAD Parfüm", "Hürriyet Caddesi", "İcadiye Mah. Hürriyet Cad. No:21", ""],
    ["MAD Parfüm", "Elysium AVM", "Cumhuriyet Mah. Malatya Cad. No:88, Giriş Kat", ""],
  ] },
  { name: "Erzincan", lat: 39.75, lng: 39.49, shops: [
    ["Loris", "Meydan24 AVM", "Karaağaç Mah. 13 Şubat Cd. No:9", ""],
    ["D&P Perfumum", "Merkez", "Atatürk Mah. Nerim Tombul Cd. Roma İş Mrk. No:14", "0446 223 14 53"],
    ["Bargello", "Ermerkez AVM", "Karaağaç Mah. Fevzipaşa Cad., Ermerkez AVM", ""],
    ["MAD Parfüm", "Ordu Caddesi", "İnönü Mah. Ordu Cad. Selimoğlu İş Hanı No:3", ""],
  ] },
  { name: "Erzurum", lat: 39.91, lng: 41.27, shops: [
    ["Loris", "Gemalmaz Çarşısı", "Cumhuriyet Cad. Gemalmaz Çarşısı No:41", ""],
    ["D&P Perfumum", "Palerium AVM", "Yukarı Mumcu Mah. Cumhuriyet Cd. No:44, Yakutiye", "0533 036 70 45"],
    ["Bargello", "Cumhuriyet Caddesi", "Cumhuriyet Cad. Yurtaşlar İş Merkezi No:1", ""],
    ["MAD Parfüm", "Forum AVM", "Müftü Solakzade Mah. Yavuz Sultan Selim Blv. No:43, 1. Kat", ""],
  ] },
  { name: "Eskişehir", lat: 39.77, lng: 30.52, shops: [
    ["Loris", "Köprübaşı Caddesi", "Deliklitaş Mah. Köprübaşı Cad. No:19/B", ""],
    ["D&P Perfumum", "İnönü Caddesi", "Hoşnudiye Mah. İnönü Cd. No:17-13", "0222 234 76 56"],
    ["D&P Perfumum", "Çarşı", "Arifiye Mah. Yalbı Sk. No:13/E", "0222 220 58 16"],
    ["Bargello", "Doktorlar", "Hoşnudiye Mah. İsmet İnönü Cad. No:56/A, Tepebaşı", ""],
    ["MAD Parfüm", "Espark AVM", "Eskibağlar Mah. Yılmaz Büyükerşen Blv. No:21, 1. Kat", ""],
  ] },
  { name: "Gaziantep", lat: 37.06, lng: 37.38, shops: [
    ["Loris", "Mütercim Asım Caddesi", "Çukur Mah. Mütercim Asım Cad. No:12/D, Şahinbey", ""],
    ["D&P Perfumum", "Gaziler Caddesi", "Alaybey Mah. Gaziler Cd. No:59/44, Şahinbey", "0342 231 45 48"],
    ["D&P Perfumum", "Şehitkamil", "Bey Mah. Muammer Aksoy Blv. No:49/B, Şehitkamil", "0342 215 05 14"],
    ["Bargello", "İbrahimli", "Batıkent Mah. Adnan İnanıcı Cad. No:23/A, Şehitkamil", ""],
    ["MAD Parfüm", "Sankopark AVM", "Sarıgüllük Mah. Mareşal Fevzi Çakmak Cad. No:23", ""],
  ] },
  { name: "Giresun", lat: 40.91, lng: 38.39, shops: [
    ["Loris", "Gazi Caddesi", "Şeyh Keramettin Mah. Gazi Cad. No:36/B", ""],
    ["D&P Perfumum", "Gazi Caddesi", "Gazi Cad. No:74", "0454 214 19 53"],
    ["Bargello", "Gazi Caddesi", "Kapu Mah. Gazi Cad. No:91/A", ""],
    ["MAD Parfüm", "Gazi Caddesi", "Kapu Mah. Gazi Cad. No:89/B", ""],
  ] },
  { name: "Gümüşhane", lat: 40.46, lng: 39.48, shops: [
    ["Loris", "Cumhuriyet Caddesi", "Hasanbey Mah. Cumhuriyet Cad. No:12", ""],
    ["Bargello", "Merkez", "Hasanbey Mah. Cumhuriyet Cad. Cengiz Apt. No:28", ""],
    ["Bargello", "Kelkit", "Cumhuriyet Mah. Aydın Doğan Cad. No:82, Kelkit", ""],
  ] },
  { name: "Hakkari", lat: 37.57, lng: 43.74, shops: [
    ["Loris", "Bulvar Caddesi", "Bulak Mah. Bulvar Cad. Ertunç İş Hanı No:2", ""],
    ["D&P Perfumum", "Bulvar Caddesi", "Bulvar Cad. Kaya Plaza karşısı, Akbaş Apt. No:1", ""],
    ["Loris", "Yüksekova", "Güngör Mah. Cengiz Topel Cad. No:72, Yüksekova", ""],
    ["Bargello", "Merkez", "Bulak Mah. Cumhuriyet Cad. No:22/A", ""],
    ["MAD Parfüm", "Yüksekova", "Güngör Mah. Cengiz Topel Cad. No:84, Yüksekova", ""],
  ] },
  { name: "Hatay", lat: 36.2, lng: 36.16, shops: [
    ["Loris", "Antakya", "Yeni Yüzyıl Çarşısı No:D11, Antakya", ""],
    ["Loris", "İskenderun", "Çay Mah. Ulucami Cad. No:90/A, İskenderun", ""],
    ["D&P Perfumum", "İskenderun", "Savaş Mah. Kanatlı Cad. No:43/B, İskenderun", "0326 614 35 35"],
    ["Bargello", "Prefabrik Uzun Çarşı", "Kuzeytepe Mah. Çevreyolu Honda Kavşağı No:39, Antakya", ""],
    ["MAD Parfüm", "İskenderun Primemall AVM", "Numune Mah. İbrahim Karaoğlanoğlu Cad., 1. Kat, İskenderun", ""],
  ] },
  { name: "Iğdır", lat: 39.92, lng: 44.04, shops: [
    ["Loris", "Av. İbrahim Bozyel Caddesi", "Cumhuriyet Mah. Av. İbrahim Bozyel Cad. No:45", ""],
    ["Bargello", "Zübeyde Hanım Bulvarı", "Cumhuriyet Mah. Zübeyde Hanım Blv. No:8", ""],
    ["MAD Parfüm", "Av. İbrahim Bozyel Caddesi", "Topçular Mah. Av. İbrahim Bozyel Cad. No:4", ""],
  ] },
  { name: "Isparta", lat: 37.76, lng: 30.55, shops: [
    ["Loris", "Buğday Caddesi", "Kutlubey Mah. 1002 Sok. No:15/A", ""],
    ["D&P Perfumum", "Merkez", "Mimar Sinan Cd. No:28", "0246 232 33 66"],
    ["Bargello", "Merkez", "Kutlubey Mah. Buğday Cad. 1002 Sok. No:10", ""],
    ["MAD Parfüm", "Mimar Sinan Caddesi", "Kutlubey Mah. Mimar Sinan Cad. No:30", ""],
  ] },
  { name: "İstanbul", lat: 41.01, lng: 28.98, shops: [
    ["Loris", "Kadıköy", "Osmanağa Mah. Söğütlüçeşme Cad. No:82/1D, Kadıköy", ""],
    ["Loris", "Beyoğlu", "Asmalı Mescit Mah. İstiklal Cad. No:130/A, Beyoğlu", ""],
    ["D&P Perfumum", "Bakırköy", "Ebuziya Cad. No:19, Bakırköy", "0212 543 35 34"],
    ["D&P Perfumum", "Üsküdar", "Hakimiyeti Milliye Cad. No:47/G, Üsküdar", "0216 492 36 71"],
    ["Bargello", "Kadıköy Mühürdar", "Caferağa Mah. Mühürdar Cad. No:24/A, Kadıköy", ""],
    ["MAD Parfüm", "Palladium AVM", "Barbaros Mah. Halk Cad. No:8/B, Zemin Kat, Ataşehir", ""],
  ] },
  { name: "İzmir", lat: 38.42, lng: 27.14, shops: [
    ["Loris", "Alsancak", "Kıbrıs Şehitleri Cad. No:43/A, Konak", ""],
    ["D&P Perfumum", "Alsancak", "Kıbrıs Şehitleri Cad. Nuray Apt. No:28/A, Konak", "0232 463 13 72"],
    ["Loris", "Karşıyaka", "1717 Sok. No:82/E, Karşıyaka", ""],
    ["D&P Perfumum", "Bornova", "Kazımdirik Mah. Fevzi Çakmak Cd. No:8, Bornova", "0232 373 90 63"],
    ["Bargello", "Bornova Küçükpark", "Kazım Dirik Mah. 166. Sok. No:2, Bornova", ""],
    ["MAD Parfüm", "Agora AVM", "Bahçelerarası Mah. Mithatpaşa Cad. No:28, Balçova", ""],
  ] },
  { name: "Kahramanmaraş", lat: 37.58, lng: 36.93, shops: [
    ["D&P Perfumum", "Merkez", "Yeni Hükümet Cad. Elit Han No:19/6, Dulkadiroğlu", "0344 223 21 17"],
    ["Loris", "Elbistan", "Güneşli Mah. Cumhuriyet Cad. No:4, Elbistan", ""],
    ["Bargello", "Onikişubat", "Necip Fazıl Mah. Alparslan Türkeş Blv. No:20, Onikişubat", ""],
    ["MAD Parfüm", "Piazza AVM", "Şazibey Mah. Aliyev Blv., Piazza AVM", ""],
  ] },
  { name: "Karabük", lat: 41.2, lng: 32.63, shops: [
    ["Loris", "Kemal Güneş Caddesi", "Bayır Mah. Kemal Güneş Cad. No:100/A", ""],
    ["D&P Perfumum", "Merkez", "Bayır Mah. Kıbrıs Şehitleri Cad. No:18C", ""],
    ["Bargello", "Merkez", "Bayır Mah. Kıbrıs Şehitleri Cad. No:2/B", ""],
    ["MAD Parfüm", "Kemal Güneş Caddesi", "Bayır Mah. Kemal Güneş Cad. No:139/D", ""],
  ] },
  { name: "Karaman", lat: 37.18, lng: 33.22, shops: [
    ["Loris", "Tahsin Ünal", "Tahsin Ünal Mah. 7 Nolu Sok. No:27", ""],
    ["D&P Perfumum", "Merkez", "Tahsin Ünal Mah. İsmetpaşa Cad. No:21/A", "0506 992 45 49"],
    ["Bargello", "Merkez", "Külhan Mah. 28. Sok. No:10/A", ""],
    ["MAD Parfüm", "Park Karaman AVM", "Fatih Mah. 1979. Sok. No:3, Zemin Kat", ""],
  ] },
  { name: "Kars", lat: 40.6, lng: 43.1, shops: [
    ["Loris", "Kazım Paşa Caddesi", "Merkez Mah. Kazım Paşa Cad. No:54", ""],
    ["Bargello", "Faikbey Caddesi", "Ortakapı Mah. Faikbey Cad. No:33/A", ""],
    ["Bargello", "Çarşı", "Ortakapı Mah. Kazım Paşa Cad. No:180", ""],
    ["MAD Parfüm", "Faikbey Caddesi", "Ortakapı Mah. Faikbey Cad. No:53/A", ""],
  ] },
  { name: "Kastamonu", lat: 41.38, lng: 33.78, shops: [
    ["Loris", "Plevne Caddesi", "Cebrail Mah. Plevne Cad. No:32/B", ""],
    ["Loris", "Kastamall AVM", "Saraçlar Mah. Merkez Yol Sk. No:40A", ""],
    ["Bargello", "Merkez", "İsmailbey Mah. Kışla Cad. No:25", ""],
    ["MAD Parfüm", "Cumhuriyet Caddesi", "Topçuoğlu Mah. Cumhuriyet Cad. No:12/C", ""],
  ] },
  { name: "Kayseri", lat: 38.72, lng: 35.49, shops: [
    ["Loris", "Sivas Caddesi", "Hunat Mah. Sivas Cad. No:14/D", ""],
    ["D&P Perfumum", "Millet Caddesi", "Cumhuriyet Mah. Millet Cad. No:4B, Melikgazi", "0352 231 00 89"],
    ["Bargello", "Kayseri Park AVM", "Alpaslan Mah. Org. Eşref Bitlis Blv. No:10, Melikgazi", ""],
    ["MAD Parfüm", "Millet Caddesi", "Cumhuriyet Mah. Millet Cad. No:2", ""],
  ] },
  { name: "Kilis", lat: 36.72, lng: 37.12, shops: [
    ["Bargello", "Merkez", "Büyük Kütah Mah. Cumhuriyet Cad. No:51", ""],
  ] },
  { name: "Kırıkkale", lat: 39.84, lng: 33.51, shops: [
    ["Loris", "Zafer Caddesi", "Yenidoğan Mah. Zafer Cad. No:54/C", ""],
    ["Loris", "Yahşihan", "Yenişehir Mah. Mora Rezidans No:205, Yahşihan", ""],
    ["Bargello", "Çarşı", "Yenidoğan Mah. Zafer Cad. No:42/A", ""],
    ["MAD Parfüm", "Zafer Caddesi", "Yenidoğan Mah. Zafer Cad. No:42/B", ""],
  ] },
  { name: "Kırklareli", lat: 41.73, lng: 27.22, shops: [
    ["Loris", "Cumhuriyet Caddesi", "Karakaş Mah. Cumhuriyet Cd. No:35", ""],
    ["D&P Perfumum", "Merkez", "Karakaş Mah. Fevzi Çakmak Blv. No:44", "0542 715 65 49"],
    ["Loris", "Lüleburgaz", "Kocasinan Mah. İstanbul Cad. No:6/1B, Lüleburgaz", ""],
    ["Bargello", "Lüleburgaz", "Yeni Mah. İstanbul Cad. No:65/C, Lüleburgaz", ""],
    ["MAD Parfüm", "Fevzi Çakmak Caddesi", "Karacaibrahim Mah. Fevzi Çakmak Cad. No:10/A", ""],
  ] },
  { name: "Kırşehir", lat: 39.15, lng: 34.16, shops: [
    ["Loris", "Terme Caddesi", "Kuşdili Mah. Terme Cad. No:22/A", ""],
    ["D&P Perfumum", "Merkez", "Ahi Evran Mah. Ankara Cd. No:12/D", "0386 213 86 12"],
    ["Bargello", "Terme Caddesi", "Kuşdili Mah. Terme Cad.", ""],
  ] },
  { name: "Kocaeli", lat: 40.77, lng: 29.94, shops: [
    ["Loris", "İzmit", "Ömerağa Mah. Fethiye Cad. No:37, İzmit", ""],
    ["D&P Perfumum", "İzmit", "Tepecik Mah. Fethiye Cad. No:15, İzmit", "0262 323 86 69"],
    ["D&P Perfumum", "Gebze", "Hacı Halil Mah. İsmetpaşa Cd. No:3, Gebze", "0262 646 53 62"],
    ["Bargello", "Fethiye", "Ömerağa Mah. Fethiye Cad. No:20/B", ""],
    ["MAD Parfüm", "Symbol AVM", "Ovacık Mah. D-100 Karayolu üzeri No:34", ""],
  ] },
  { name: "Konya", lat: 37.87, lng: 32.49, shops: [
    ["Loris", "Meram", "Sahip Ata Mah. Çıkrıkçılar Cd. No:6, Meram", ""],
    ["Loris", "Selçuklu", "Hamidiye Mah. Kazım Karabekir Cad. No:2/B, Selçuklu", ""],
    ["D&P Perfumum", "Alaaddin", "Hamidiye Mah. Alaaddin Blv. No:25/A", "0332 353 40 72"],
    ["Bargello", "Enntepe AVM", "Ankara Cad. No:72, Enntepe AVM", ""],
    ["MAD Parfüm", "Ereğli", "Sümer Mah. Atatürk Cad. No:21/A, Ereğli", ""],
  ] },
  { name: "Kütahya", lat: 39.42, lng: 29.98, shops: [
    ["Loris", "Cumhuriyet Caddesi", "Cumhuriyet Cad. Sevgi Yolu No:24", ""],
    ["Loris", "Sera AVM", "Akkent Mah. Eskişehir Yolu 1. Km", ""],
    ["Bargello", "Sevgi Yolu", "Alipaşa Mah. Cumhuriyet Cad. No:28/D", ""],
    ["MAD Parfüm", "Sevgi Yolu", "Alipaşa Mah. Cumhuriyet Cad. No:28/A", ""],
  ] },
  { name: "Malatya", lat: 38.35, lng: 38.31, shops: [
    ["Loris", "İnönü Caddesi", "İnönü Cad. No:23/B", ""],
    ["D&P Perfumum", "İnönü Caddesi", "Hamidiye Mah. İnönü Cad. No:21/A", "0422 323 88 33"],
    ["Bargello", "Kışla", "Küçük Hüseyin Bey Mah. Sivas Cad. Cumhuriyet Çarşısı No:2, Battalgazi", ""],
    ["MAD Parfüm", "Malatya Park AVM", "İnönü Mah. İnönü Cad. No:178, 1. Kat, Yeşilyurt", ""],
  ] },
  { name: "Manisa", lat: 38.62, lng: 27.43, shops: [
    ["Loris", "Doğu Caddesi", "Yarhasanlar Mah. Doğu Cad. No:18/A", ""],
    ["D&P Perfumum", "Merkez", "1. Anafartalar Mah. Mustafa Kemal Paşa Cad. No:29-A", "0236 234 29 38"],
    ["Loris", "Akhisar", "Tahir Ün Cad. 14 Sok. No:115/A, Akhisar", ""],
    ["Bargello", "Salihli", "Eski Cami Mah. Kurudere Cad. No:45/A, Salihli", ""],
    ["MAD Parfüm", "Akhisar", "Ragıp Bey Mah. Tahir Ün Cad. No:133/C, Akhisar", ""],
  ] },
  { name: "Mardin", lat: 37.31, lng: 40.74, shops: [
    ["Loris", "Mardian Mall AVM", "Yenişehir Mah. Vali Ozan Cad. No:1/1", ""],
    ["D&P Perfumum", "Artuklu", "13 Mart Mah. Hürriyet Cad. No:7, Artuklu", "0482 213 44 45"],
    ["Bargello", "Kızıltepe", "Tepebaşı Mah. Kilise Cad. No:8, Kızıltepe", ""],
    ["MAD Parfüm", "Mardian Mall AVM", "Yenişehir Mah. Vali Ozan Cad. No:1", ""],
  ] },
  { name: "Mersin", lat: 36.81, lng: 34.64, shops: [
    ["Loris", "Akdeniz", "Cami Şerif Mah. Kuvayi Milliye Cad. No:26/3, Akdeniz", ""],
    ["D&P Perfumum", "Kuvayi Milliye", "Mahmudiye Mah. Kuvayi Milliye Cad. No:73/B", "0324 336 00 25"],
    ["Loris", "Tarsus", "Şehit Mustafa Mah. Atatürk Cad. No:33/B, Tarsus", ""],
    ["Bargello", "Enteller", "Çankaya Mah. Atatürk Cad. No:22", ""],
    ["MAD Parfüm", "Kuvayı Milliye Caddesi", "Çankaya Mah. Kuvayı Milliye Cad. No:69/A, Akdeniz", ""],
  ] },
  { name: "Muğla", lat: 37.22, lng: 28.36, shops: [
    ["Loris", "Turgut Reis Caddesi", "Emirbeyazıt Mah. Turgut Reis Cad. No:11/A", ""],
    ["Loris", "Bodrum", "Çarşı Mah. Cevat Şakir Cad. No:20/C, Bodrum", ""],
    ["D&P Perfumum", "Fethiye", "Ölüdeniz Mah. Cumhuriyet Cd. No:13/B, Fethiye", "0252 616 71 06"],
    ["Bargello", "Merkez", "Emir Beyazıt Mah. Turgut Reis Cad. No:10/A", ""],
    ["MAD Parfüm", "Bodrum Çarşı", "Kumbahçe Mah. Cumhuriyet Cad. No:18/B, Bodrum", ""],
  ] },
  { name: "Muş", lat: 38.73, lng: 41.49, shops: [
    ["Loris", "Atatürk Bulvarı", "Kültür Mah. Atatürk Blv. No:78/3", ""],
    ["Bargello", "İstasyon Caddesi", "Atatürk Blv. İstasyon Cd. No:85/C", ""],
    ["MAD Parfüm", "Beyaz Saray AVM", "Kültür Mah. Atatürk Blv. No:98", ""],
  ] },
  { name: "Nevşehir", lat: 38.62, lng: 34.71, shops: [
    ["Bargello", "Merkez", "Yeni Mah. Milli İrade Cad. No:36/Z7", ""],
    ["Bargello", "Forum Kapadokya AVM", "Bahçelievler Mah. Mustafa Parmaksız Cd. No:56", ""],
    ["MAD Parfüm", "Forum Kapadokya AVM", "Bahçelievler Mah. Mustafa Parmaksız Cd. No:56", ""],
  ] },
  { name: "Niğde", lat: 37.97, lng: 34.68, shops: [
    ["Loris", "Sami Yağız Caddesi", "Saruhan Mah. Dr. Sami Yağız Cad. No:13", ""],
    ["D&P Perfumum", "Bankalar Caddesi", "Yenice Mah. Bankalar Cd. No:5/A", "0388 233 03 33"],
    ["Bargello", "Merkez", "Yukarı Kayabaşı Mah. Çocuk Hakları Sok. No:1/33", ""],
    ["MAD Parfüm", "Merkez", "Dr. Sami Yağız Cad. No:58/E", ""],
  ] },
  { name: "Ordu", lat: 40.98, lng: 37.88, shops: [
    ["Loris", "Altınordu", "Yeni Mah. İsmet Paşa Cad. No:39/A, Altınordu", ""],
    ["D&P Perfumum", "Altınordu", "Düz Mah. Sırrı Paşa Cad. No:7/D, Altınordu", "0452 223 46 19"],
    ["Bargello", "Merkez", "Düz Mah. Sırrıpaşa Cad. No:33", ""],
    ["MAD Parfüm", "Fidangör", "Düz Mah. Sırrı Paşa Cad. No:74, Altınordu", ""],
  ] },
  { name: "Osmaniye", lat: 37.07, lng: 36.25, shops: [
    ["Loris", "Atatürk Caddesi", "Alibeyli Mah. Atatürk Cad. No:220", ""],
    ["Bargello", "Merkez", "Alibeyli Mah. Dr. Ahmet Alkan Cd. No:16", ""],
    ["Bargello", "Kadirli", "Savrun Mah. Atatürk Cad. No:39, Kadirli", ""],
    ["MAD Parfüm", "Kadirli", "Savrun Mah. Atatürk Cad. No:57, Kadirli", ""],
  ] },
  { name: "Rize", lat: 41.02, lng: 40.52, shops: [
    ["Loris", "Atatürk Caddesi", "Yeniköy Mah. Atatürk Cad. No:416", ""],
    ["Bargello", "Merkez", "Çarşı Mah. Atatürk Cad. No:384", ""],
    ["MAD Parfüm", "Şimal AVM", "Atatürk Cad. No:548", ""],
  ] },
  { name: "Sakarya", lat: 40.77, lng: 30.4, shops: [
    ["Loris", "Çark Caddesi", "Cumhuriyet Mah. Çark Cad. No:54/C, Adapazarı", ""],
    ["D&P Perfumum", "Çark Caddesi", "Çark Cd. No:52/D, Adapazarı", "0264 277 67 57"],
    ["Bargello", "Agora AVM", "Arabacı Alanı Mah. Eski Kazım Paşa Cad. No:10, Serdivan", ""],
    ["MAD Parfüm", "Çark Caddesi", "Semerciler Mah. Çark Cad. No:45", ""],
  ] },
  { name: "Samsun", lat: 41.29, lng: 36.33, shops: [
    ["Loris", "İstiklal Caddesi", "19 Mayıs Mah. İstiklal Cad. No:63, İlkadım", ""],
    ["D&P Perfumum", "Çiftlik", "Hürriyet Mah. İstiklal Cad. No:72/B, İlkadım", "0362 431 61 19"],
    ["Bargello", "Atakent", "Yenimahalle Mah. Ali Gaffar Okkan Cad. No:6/9, Atakum", ""],
    ["MAD Parfüm", "City Mall AVM", "Mimar Sinan Mah. Alparslan Blv., Giriş Kat", ""],
  ] },
  { name: "Siirt", lat: 37.93, lng: 41.94, shops: [
    ["Loris", "Nuri Bayam Caddesi", "Bahçelievler Mah. Nuri Bayam Cd. No:14F", ""],
    ["Bargello", "Güres Caddesi", "Yeni Mah. Hz. Fakirullah Cad. No:38/C", ""],
    ["MAD Parfüm", "Siirt Park AVM", "Kooperatif Mah. Hükümet Cad. No:881, Zemin Kat", ""],
  ] },
  { name: "Sinop", lat: 42.03, lng: 35.15, shops: [
    ["Loris", "Sakarya Caddesi", "Camikebir Mah. Sakarya Cd. No:35", ""],
    ["Bargello", "Merkez", "Meydankapı Mah. Sakarya Cad. No:23/C", ""],
  ] },
  { name: "Sivas", lat: 39.75, lng: 37.02, shops: [
    ["Loris", "İnönü Bulvarı", "Örtülüpınar Mah. İnönü Blv. No:20F", ""],
    ["D&P Perfumum", "İnönü Bulvarı", "Örtülüpınar Mah. İnönü Blv. 50. Yıl Sitesi No:11", "0346 222 09 29"],
    ["Bargello", "Atatürk Caddesi", "Çarşıbaşı Mah. Atatürk Cad. No:17", ""],
    ["MAD Parfüm", "İstasyon Caddesi", "İnönü Blv. İstasyon Cad. 50. Yıl Sitesi altı No:9", ""],
  ] },
  { name: "Şanlıurfa", lat: 37.16, lng: 38.79, shops: [
    ["Loris", "Atatürk Caddesi", "Mimar Sinan Mah. Atatürk Cad. No:40, Haliliye", ""],
    ["D&P Perfumum", "Merkez", "Atatürk Blv. Salihoğlu Apt. No:5, Haliliye", "0414 313 14 38"],
    ["Bargello", "Atatürk Bulvarı", "Mimar Sinan Mah. Atatürk Blv. No:44/8", ""],
    ["MAD Parfüm", "Piazza AVM", "Karakoyunlu Mah. 11 Nisan Fuar Cad. No:42", ""],
  ] },
  { name: "Şırnak", lat: 37.52, lng: 42.46, shops: [
    ["Loris", "Cizre", "Şah Mah. Sanayi Cad. No:4B, Cizre", ""],
    ["Loris", "Silopi", "Yeşiltepe Mah. 2. Cad. No:62/B, Silopi", ""],
    ["Bargello", "Merkez", "Gazipaşa Mah. Cumhuriyet Blv. No:15/D", ""],
  ] },
  { name: "Tekirdağ", lat: 40.98, lng: 27.51, shops: [
    ["Loris", "Tekira AVM", "Aydoğdu Mah. Hükümet Cad. No:304", ""],
    ["D&P Perfumum", "Merkez", "Orta Cami Mah. Hükümet Cad. No:28", "0282 263 26 28"],
    ["Loris", "Çorlu", "Reşadiye Mah. Yunus Emre Cad. No:2/B, Çorlu", ""],
    ["Bargello", "Hükümet Caddesi", "Aydoğdu Mah. Hükümet Cad. No:86", ""],
    ["MAD Parfüm", "Çorlu Orion AVM", "Alipaşa Mah. Salih Omurtak Cad. No:93, Çorlu", ""],
  ] },
  { name: "Tokat", lat: 40.31, lng: 36.55, shops: [
    ["Loris", "Erbaa", "Cumhuriyet Mah. Recep Yazıcıoğlu Cad. No:28/C, Erbaa", ""],
    ["Loris", "Niksar", "Gazi Osman Paşa Mah. Cumhuriyet Cad. No:126, Niksar", ""],
    ["Bargello", "Merkez", "Gülbahar Hatun Mah. G.O.P. Blv. No:117/A", ""],
    ["MAD Parfüm", "Novada AVM", "Yeşilırmak Mah. Vali Zekai Gümüşdiş Blv. No:3", ""],
  ] },
  { name: "Trabzon", lat: 41.0, lng: 39.72, shops: [
    ["Loris", "Uzun Sokak", "Gazipaşa Mah. Uzun Sok. No:39", ""],
    ["D&P Perfumum", "Uzun Sokak", "Gazipaşa Mah. Uzun Sok. No:41", "0462 322 42 06"],
    ["Bargello", "Uzun Sokak", "Kemerkaya Mah. Uzun Sok. No:10/B", ""],
    ["MAD Parfüm", "Uzun Sokak", "Kemerkaya Mah. Uzun Sok. No:28", ""],
  ] },
  { name: "Tunceli", lat: 39.11, lng: 39.55, shops: [
    ["Bargello", "Merkez", "Atatürk Mah. 15 Temmuz Şehitler Blv. Anayurt Sitesi No:1", ""],
  ] },
  { name: "Uşak", lat: 38.67, lng: 29.41, shops: [
    ["Loris", "İsmetpaşa Caddesi", "İslice Mah. İsmetpaşa Cad. No:35/A", ""],
    ["D&P Perfumum", "İsmetpaşa Caddesi", "İslice Mah. İsmetpaşa Cad. No:31/A", "0532 377 80 56"],
    ["Bargello", "Merkez", "Durak Mah. İsmetpaşa Cad. No:73", ""],
    ["MAD Parfüm", "İsmetpaşa Caddesi", "Kurtuluş Mah. İsmetpaşa Cad. No:72/A", ""],
  ] },
  { name: "Van", lat: 38.5, lng: 43.38, shops: [
    ["Loris", "İpekyolu", "Bahçıvan Mah. Cumhuriyet Blv. No:100, İpekyolu", ""],
    ["Loris", "Ordu Caddesi", "Şerefiye Mah. Ordu Cad. No:22, İpekyolu", ""],
    ["Loris", "Erciş", "Van Yolu Cad. Sönmezler İşhanı No:24, Erciş", ""],
    ["Bargello", "Maraş Caddesi", "Bahçıvan Mah. Kazım Karabekir Cad. No:13/E", ""],
    ["MAD Parfüm", "Cumhuriyet Caddesi", "Bahçıvan Mah. Cumhuriyet Cad. No:44", ""],
  ] },
  { name: "Yalova", lat: 40.65, lng: 29.27, shops: [
    ["Loris", "Sefa Bey Caddesi", "Süleymanbey Mah. Sefa Bey Cad. No:21/B", ""],
    ["D&P Perfumum", "Cumhuriyet Caddesi", "Rüstempaşa Mah. Cumhuriyet Cad. No:10/B", "0533 632 25 92"],
    ["Bargello", "Cumhuriyet", "Süleyman Bey Mah. Cumhuriyet Cad. No:29/C", ""],
    ["MAD Parfüm", "Gazipaşa Caddesi", "Rüstempaşa Mah. Gazipaşa Cad. No:1/1B", ""],
  ] },
  { name: "Yozgat", lat: 39.82, lng: 34.81, shops: [
    ["Loris", "Lise Caddesi", "Lise Cad. No:19/A", ""],
    ["Loris", "Sorgun", "Bahçelievler Mah. Atatürk Blv. No:1/C, Sorgun", ""],
    ["Bargello", "Lise Caddesi", "Aşağı Nohutlu Mah. Lise Cad. No:33/B", ""],
    ["MAD Parfüm", "Lise Caddesi", "Aşağı Nohutlu Mah. Lise Cad. No:27/A", ""],
  ] },
  { name: "Zonguldak", lat: 41.45, lng: 31.79, shops: [
    ["Loris", "Gazipaşa Caddesi", "Mithatpaşa Mah. Gazipaşa Cad. No:72/A", ""],
    ["D&P Perfumum", "Gazipaşa Caddesi", "Mithatpaşa Mah. Gazipaşa Cad. No:73/A", "0372 252 46 73"],
    ["D&P Perfumum", "Karadeniz Ereğli", "Murtaza Mah. Hamam Üstü Sok. No:3, Ereğli", "0372 316 18 89"],
    ["Bargello", "Esas 67 Burda AVM", "İncivez Mah. Milli Egemenlik Cad. No:130/117", ""],
    ["MAD Parfüm", "Esas 67 Burda AVM", "İncivez Mah. Milli Egemenlik Cad. No:130", ""],
  ] },
];

const RADIANS = Math.PI / 180;

/** İki nokta arası kuş uçuşu uzaklık. */
export function distanceKm(from, to) {
  const x = (to.lng - from.lng) * Math.cos(((from.lat + to.lat) / 2) * RADIANS);
  return Math.hypot(x, to.lat - from.lat) * 111.2;
}

/** Verilen noktaya en yakın il merkezi. İl sınırına yakın yerlerde komşu il çıkabilir. */
export function nearestProvince({ lat, lng }) {
  const gap = (item) => ((item.lng - lng) * Math.cos(lat * RADIANS)) ** 2 + (item.lat - lat) ** 2;
  return PROVINCES.reduce((best, item) => (gap(item) < gap(best) ? item : best));
}

/** "Moda, Kadıköy, İstanbul" gibi bir adresin sonundaki ili bulur. */
export function provinceFromLabel(label = "") {
  const parts = label.split(/[,/]/).map((part) => part.trim().toLocaleLowerCase("tr")).reverse();
  for (const part of parts) {
    const found = PROVINCES.find((item) => item.name.toLocaleLowerCase("tr") === part);
    if (found) return found;
  }
  return null;
}
