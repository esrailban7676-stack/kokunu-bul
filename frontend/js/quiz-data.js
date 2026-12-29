export const QUIZ_STEPS = [
  {
    key: "scent_family",
    title: "En sevdiğin koku ailesi hangisi?",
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
    key: "gender",
    title: "Parfüm kimin için?",
    hint: "Kadın ve erkek seçiminde unisex kokuları da gösteririz.",
    options: [
      { value: "kadın", label: "Kadın", sub: "Kadın ve unisex parfümler" },
      { value: "erkek", label: "Erkek", sub: "Erkek ve unisex parfümler" },
      { value: "unisex", label: "Unisex", sub: "Yalnızca herkesin kullanabildiği kokular" },
      { value: "fark_etmez", label: "Fark Etmez", sub: "Bütün parfümler arasından seçelim" },
    ],
  },
  {
    key: "scent_history",
    type: "history",
    title: "Daha önce kullanıp sevdiğin bir parfüm var mı?",
    hint: "Adını yaz, listeden seç. Sonuçların onun notalarına göre şekillensin.",
  },
  {
    key: "season",
    title: "Bu parfümü en çok hangi mevsimde kullanacaksın?",
    hint: "Hava sıcaklığı parfümün yayılımını doğrudan etkiler.",
    options: [
      { value: "ilkbahar", label: "İlkbahar", sub: "Taze çiçekler ve dengeli bahar havası" },
      { value: "yaz", label: "Yaz", sub: "Sıcak günlerde bunaltmayan serin notalar" },
      { value: "sonbahar", label: "Sonbahar", sub: "Yumuşak odunsu ve sıcak geçiş kokuları" },
      { value: "kış", label: "Kış", sub: "Derin, kalıcı ve sıcak tutan yoğun notalar" },
      { value: "her_mevsim", label: "Her Mevsim", sub: "Yıl boyunca rahatça sıkabileceğin tek bir koku" },
    ],
  },
  {
    key: "occasion",
    title: "Parfümü en çok nerede kullanacaksın?",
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
    title: "Kokun ne kadar yoğun olsun?",
    hint: "Yakın tene yakınlık mı, güçlü bir iz bırakmak mı?",
    options: [
      { value: "hafif", label: "Hafif ve Temiz", sub: "Yormayan, taze ve sade ikinci ten hissi" },
      { value: "dengeli", label: "Dengeli ve Zarif", sub: "Gün boyu hissedilen sofistike orta yoğunluk" },
      { value: "yoğun", label: "Yoğun ve Kalıcı", sub: "Yüksek yayılımlı, saatlerce süren güçlü etki" },
    ],
  },
  {
    key: "skin_type",
    title: "Cilt tipin nasıl?",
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
    title: "Bütçen ne kadar?",
    hint: "Sana ayrıca her zaman bütçe dostu bir muadil alternatifi de göstereceğiz.",
    options: [
      { value: "fark_etmez", label: "Fark Etmez", sub: "Tüm segmentlerden en yüksek uyumlu kokular" },
      { value: "ekonomik", label: "Ekonomik / Muadil Odaklı", sub: "Ulaşılabilir fiyatlı yüksek performans" },
      { value: "orta", label: "Orta Segment", sub: "Fiyat ve kalite dengesi yüksek seçkiler" },
      { value: "lüks", label: "Lüks / Niş", sub: "Seçkin nota bileşenleri ve imza tasarımlar" },
    ],
  },
];
