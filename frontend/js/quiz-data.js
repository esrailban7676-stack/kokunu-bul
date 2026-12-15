export const QUIZ_STEPS = [
  {
    key: "scent_family",
    title: "Favori Koku Ailen veya Çiçeğin Hangisi?",
    hint: "İlk anda seni en çok çeken nota ailesini seç.",
    options: [
      { value: "gül", label: "Gül", sub: "Zarif, romantik ve kadifemsi çiçeksi notalar" },
      { value: "yasemin", label: "Yasemin", sub: "Işıltılı, etkileyici beyaz çiçek dokunuşu" },
      { value: "lavanta", label: "Lavanta", sub: "Dingin, temiz ve doğal aromatik ferahlık" },
      { value: "vanilya", label: "Vanilya / Tatlı", sub: "Sıcak, kremsi ve sarıcı gurme notalar" },
      { value: "narenciye", label: "Narenciye / Taze", sub: "Bergamot, limon ve canlı Akdeniz enerjisi" },
      { value: "odunsu", label: "Odunsu / Baharatlı", sub: "Sedir, sandal, vetiver ve sıcak baharatlar" },
    ],
  },
  {
    key: "season",
    title: "Bu Parfümü En Çok Hangi Mevsimde Kullanacaksın?",
    hint: "Hava sıcaklığı parfümün yayılımını doğrudan etkiler.",
    options: [
      { value: "ilkbahar", label: "İlkbahar", sub: "Taze çiçekler ve dengeli bahar havası" },
      { value: "yaz", label: "Yaz", sub: "Sıcak günlerde bunaltmayan serin notalar" },
      { value: "sonbahar", label: "Sonbahar", sub: "Yumuşak odunsu ve sıcak geçiş kokuları" },
      { value: "kış", label: "Kış", sub: "Derin, kalıcı ve sıcak tutan yoğun notalar" },
    ],
  },
  {
    key: "occasion",
    title: "Parfümü Ağırlıklı Olarak Nerede Kullanacaksın?",
    hint: "Kullanım ortamına göre koku karakterini dengeliyoruz.",
    options: [
      { value: "günlük", label: "Günlük / Okul", sub: "Her gün rahatça sıkılabilen imza koku" },
      { value: "ofis", label: "Ofis / Resmi", sub: "Temiz, profesyonel ve dengeli duruş" },
      { value: "gece", label: "Gece / Davet", sub: "Akılda kalan, çekici ve dikkat çekici iz" },
      { value: "spor", label: "Spor / Ferah", sub: "Aktif anlar için hafif ve canlandırıcı tazelik" },
    ],
  },
  {
    key: "intensity",
    title: "Nasıl Bir Koku Yoğunluğu ve Tarzı Seversin?",
    hint: "Yakın tene yakınlık mı, güçlü bir iz bırakmak mı?",
    options: [
      { value: "hafif", label: "Hafif ve Temiz", sub: "Yormayan, taze ve sade ikinci ten hissi" },
      { value: "dengeli", label: "Dengeli ve Zarif", sub: "Gün boyu hissedilen sofistike orta yoğunluk" },
      { value: "yoğun", label: "Yoğun ve Kalıcı", sub: "Yüksek yayılımlı, saatlerce süren güçlü etki" },
    ],
  },
  {
    key: "skin_type",
    title: "Cilt Tipin Nasıl?",
    hint: "Cilt yapısı parfümün kalıcılığını belirler; emin değilsen son seçeneği seçebilirsin.",
    options: [
      { value: "kuru", label: "Kuru", sub: "Daha yüksek kalıcılıklı ve zengin baz notaları seçilir" },
      { value: "karma", label: "Karma", sub: "Dengeli nota geçişleri sunan parfümler öne çıkar" },
      { value: "yağlı", label: "Yağlı", sub: "Kokuyu uzun süre tutan ciltler için ferah denge" },
      { value: "bilmiyorum", label: "Bilmiyorum", sub: "Her cilt tipine uyum sağlayan dengeli öneriler" },
    ],
  },
  {
    key: "budget",
    title: "Bütçe veya Segment Tercihin Nedir?",
    hint: "Sana ayrıca her zaman bütçe dostu bir muadil alternatifi de göstereceğiz.",
    options: [
      { value: "fark_etmez", label: "Fark Etmez", sub: "Tüm segmentlerden en yüksek uyumlu kokular" },
      { value: "ekonomik", label: "Ekonomik / Muadil Odaklı", sub: "Ulaşılabilir fiyatlı yüksek performans" },
      { value: "orta", label: "Orta Segment", sub: "Fiyat ve kalite dengesi yüksek seçkiler" },
      { value: "lüks", label: "Lüks / Niş", sub: "Seçkin nota bileşenleri ve imza tasarımlar" },
    ],
  },
];
