/**
 * Çok markalı mağazalar; parfüm çeşidi şubeye göre değişir, şube şube doğrulanmadı. Adresler Sephora ve Boyner'in kendi sitelerinden (29.12.2026).
 * Boyner'in outlet ve spor mağazaları parfüm bölümü kesin olmadığı için alınmadı. Sıra: mağaza, şube, adres, telefon.
 */
import { PROVINCES, distanceKm } from "./province-shops.js?v=32";

export const ORIGINAL_SHOPS = {
  "Adana": [
    ["Boyner", "01 Burda AVM", "Ahmet Remzi Yüreğir Mah. Turhan Cemal Beriker Blv. No:1, Seyhan", ""],
  ],
  "Afyonkarahisar": [
    ["Boyner", "Park Afyon AVM", "Güvenevler Mah. Mareşal Fevzi Çakmak 5. Sk. No:2", ""],
  ],
  "Ankara": [
    ["Sephora", "Ankamall", "Gazi Mah. Mevlana Blv. No:2, Yenimahalle", ""],
    ["Sephora", "Panora", "Oran Mah. Kudüs Cd. No:3/317, Çankaya", ""],
    ["Boyner", "Cepa AVM", "Mustafa Kemal Mah. 2123 Sk. No:2, Çankaya", ""],
  ],
  "Antalya": [
    ["Sephora", "TerraCity", "Fener Mah. Tekelioğlu Cd. No:55, Muratpaşa", ""],
    ["Sephora", "Migros AVM", "Arapsuyu Mah. Atatürk Blv. No:3, Konyaaltı", ""],
    ["Boyner", "Alanya", "Şekerhane Mah. Hacet Cd. No:11, Alanya", ""],
  ],
  "Aydın": [
    ["Boyner", "Forum Aydın", "Orta Mah. Müze Blv. No:1", ""],
  ],
  "Balıkesir": [
    ["Boyner", "10 Burda AVM", "Plevne Mah. 226. Sk. No:1/A", ""],
  ],
  "Batman": [
    ["Boyner", "Petrol City AVM", "Gültepe Mah. Demokrasi Blv. No:24/A", ""],
  ],
  "Bolu": [
    ["Boyner", "Highway Outlet", "Ankara-İstanbul Otoyolu 227. Km, Elmalık Köyü No:5", ""],
  ],
  "Bursa": [
    ["Sephora", "Korupark", "Adnan Menderes Mah. Turgut Özal Cd. No:2, Osmangazi", ""],
    ["Boyner", "Sur Yapı Marka AVM", "Odunluk Mah. Mihraplı Cd. No:6/A, Nilüfer", ""],
  ],
  "Çanakkale": [
    ["Boyner", "17 Burda AVM", "Barbaros Mah. Atatürk Cd. No:207", ""],
  ],
  "Denizli": [
    ["Boyner", "Forum Çamlık", "Çamlık Mah. Doğan Demircioğlu Cd. No:2", ""],
  ],
  "Diyarbakır": [
    ["Boyner", "Forum Diyarbakır", "Fabrika Mah. Elazığ Cd. No:165, Zemin Kat", ""],
  ],
  "Düzce": [
    ["Boyner", "Dmall AVM", "Akıncılar Mah. 2580. Cad. No:46", ""],
  ],
  "Edirne": [
    ["Boyner", "Erasta AVM", "Kirişhane Mah. No:F01-128/129", ""],
  ],
  "Elazığ": [
    ["Boyner", "Elysium Park AVM", "Cumhuriyet Mah. Malatya Cd. No:10/2", ""],
  ],
  "Erzurum": [
    ["Boyner", "MNG AVM", "Lalapaşa Mah. Somunoğlu Cd. No:45", ""],
  ],
  "Eskişehir": [
    ["Boyner", "Kanatlı AVM", "Hoşnudiye Mah. İsmet İnönü-1 Cd. No:57", ""],
  ],
  "Gaziantep": [
    ["Boyner", "Sanko Park", "Sarıgüllük Mah. Mareşal Fevzi Çakmak Blv. No:201", ""],
    ["Boyner", "Prime Mall", "15 Temmuz Mah. Prof. Dr. Necmettin Erbakan Cd. No:71, Şehitkamil", ""],
  ],
  "Hatay": [
    ["Boyner", "Prime Mall İskenderun", "Numune Mah. Eyüp Sultan Cd. No:3, İskenderun", ""],
    ["Boyner", "Park Forbes İskenderun", "Süleymaniye Mah. Atatürk Blv. No:93, İskenderun", ""],
  ],
  "Iğdır": [
    ["Boyner", "Iğdır Cadde", "İrfan Cd. No:39", ""],
  ],
  "Isparta": [
    ["Boyner", "Meydan AVM", "Yayla Mah. 118. Cd. C Blok No:27", ""],
  ],
  "İstanbul": [
    ["Sephora", "İstiklal", "Hüseyinağa Mah. İstiklal Cd. No:50-54, Beyoğlu", ""],
    ["Sephora", "Bağdat Caddesi", "Suadiye Mah. Bağdat Cd. No:389, Kadıköy", ""],
    ["Sephora", "Marmara Forum", "Osmaniye Mah. Çobançeşme Koşuyolu Blv. No:3, Bakırköy", ""],
    ["Boyner", "Capitol AVM", "Altunizade Mah. Mahir İz Cd. No:4/1, Üsküdar", ""],
  ],
  "İzmir": [
    ["Sephora", "Forum Bornova", "Kazımdirik Mah. 372 Sk. No:38/G, Bornova", ""],
    ["Sephora", "Hilltown Karşıyaka", "Yalı Mah. 6522 Sk. No:3, Karşıyaka", ""],
    ["Boyner", "Westpark AVM", "R. Şevket İnce Mah. 2148/9 Sk. No:1, Bayraklı", ""],
  ],
  "Kahramanmaraş": [
    ["Boyner", "Piazza AVM", "Şazibey Mah. Haydar Aliyev Blv. No:3", ""],
  ],
  "Kars": [
    ["Boyner", "Kars", "Ortakapı Mah. Seyit Yusuf Bey Cd. No:75", ""],
  ],
  "Kayseri": [
    ["Boyner", "Forum Kayseri", "Hunat Mah. Sivas Blv. No:24/1", ""],
  ],
  "Kocaeli": [
    ["Boyner", "41 Burda AVM", "Ömer Türkçakal Blv. No:7, İzmit", ""],
    ["Boyner", "Gebze Center", "Tatlıkuyu Mah. 1319/1 Sk. No:107/5, Gebze", ""],
  ],
  "Konya": [
    ["Boyner", "Kulesite AVM", "Musalla Bağları Mah. Kule Cd. No:8, Selçuklu", ""],
  ],
  "Kütahya": [
    ["Boyner", "Sera AVM", "Akkent Mah. Eskişehir Yolu 1. Km", ""],
  ],
  "Malatya": [
    ["Boyner", "Malatya Park AVM", "İnönü Mah. İnönü Cd. No:192", ""],
  ],
  "Manisa": [
    ["Boyner", "Meydan AVM", "Uncubozköy Mah. 5515 Sk. No:41", ""],
  ],
  "Mersin": [
    ["Sephora", "Forum Mersin", "Güvenevler Mah. 1. Cd. No:120-133, Yenişehir", ""],
    ["Boyner", "Mersin Marina", "Eğriçam Mah. Adnan Menderes Blv. No:33, Yenişehir", ""],
  ],
  "Muğla": [
    ["Boyner", "Midtown Bodrum", "Cumhuriyet Cad. Kemer Mevkii No:6, Ortakent, Bodrum", ""],
  ],
  "Niğde": [
    ["Boyner", "Temapark AVM", "Sarıköprü Mah. Atatürk Blv. No:3", ""],
  ],
  "Ordu": [
    ["Boyner", "Ordu Cadde", "Şarkiye Mah. Sırrı Paşa Cd. No:120, Altınordu", ""],
  ],
  "Rize": [
    ["Boyner", "Şimal AVM", "Müftü Mah. Atatürk Cad. No:548", ""],
  ],
  "Sakarya": [
    ["Boyner", "Serdivan AVM", "Arabacıalanı Mah. Mehmet Akif Ersoy Cd. No:62, Serdivan", ""],
  ],
  "Samsun": [
    ["Boyner", "Piazza AVM", "Eski Otogar Mevkii Çarşamba Cd. No:1", ""],
  ],
  "Siirt": [
    ["Boyner", "Siirt Park AVM", "Kurtalan Yolu Cd. No:88/1", ""],
  ],
  "Şanlıurfa": [
    ["Boyner", "Piazza AVM", "Karakoyunlu Mah. 11 Nisan Fuar Cd. No:42", ""],
  ],
  "Tekirdağ": [
    ["Boyner", "Orion AVM Çorlu", "Alipaşa Mah. Salih Omurtak Cd. No:9, Çorlu", ""],
  ],
  "Trabzon": [
    ["Sephora", "Forum Trabzon", "Kalkınma Mah. Devlet Karayolu Cd. No:111, Ortahisar", ""],
    ["Boyner", "Forum Trabzon", "Kalkınma Mah. Devlet Sahil Yolu Cd. No:101, Ortahisar", ""],
  ],
  "Van": [
    ["Boyner", "Van", "Bahçıvan Mah. Mustafa Cohaz Blv. No:115, İpekyolu", ""],
  ],
};

/** İlde yoksa en yakın ildeki mağazaları döndürür; hangi il olduğu kullanıcıya yazılır. */
export function originalShopsFor(province) {
  if (ORIGINAL_SHOPS[province.name]) return { province, shops: ORIGINAL_SHOPS[province.name], km: 0 };
  const nearest = PROVINCES.filter((item) => ORIGINAL_SHOPS[item.name])
    .map((item) => ({ item, km: distanceKm(province, item) }))
    .sort((a, b) => a.km - b.km)[0];
  return { province: nearest.item, shops: ORIGINAL_SHOPS[nearest.item.name], km: Math.round(nearest.km / 10) * 10 };
}
