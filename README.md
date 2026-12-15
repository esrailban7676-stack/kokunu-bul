# Kokunu Bul — 3 Haftalık Geliştirme Paketi (Antigravity Uyumlu)

Bu paket, **Kokunu Bul** web uygulamasını **Google Antigravity** üzerinde güvenli, hızlı, modern ve **token dostu** biçimde 3 haftada geliştirmen için hazırlanmıştır.

## Paket İçeriği

```text
kokunu-bul/
├── .agent/
│   └── rules/
│       └── kokunu-bul-rules.md   # Antigravity otomatik kuralları (güvenlik, hız, UI, token tasarrufu)
├── fazlar/
│   ├── faz-1-mimari-ve-guvenlik.md
│   ├── faz-2-koku-testi-ve-eslestirme.md
│   ├── faz-3-konum-ve-parfumculer.md
│   ├── faz-4-yorumlar-ve-topluluk.md
│   └── faz-5-performans-test-ve-yayin.md
├── .env.example                  # Örnek ortam değişkenleri
├── .gitignore                    # Güvenlik için gizli/geçici dosya filtresi
├── TODO.md                       # 3 haftalık ana görev listesi (checkbox)
└── README.md                     # Kurulum ve faz başlatma rehberi
```

## 3 Haftalık Zaman Planı

| Faz | Dosya | Süre | Odak Alanı |
| :--- | :--- | :--- | :--- |
| **Faz 1** | `fazlar/faz-1-mimari-ve-guvenlik.md` | Hafta 1 (Gün 1–3) | Proje iskeleti, modern tasarım sistemi, `.env` ve güvenlik temeli |
| **Faz 2** | `fazlar/faz-2-koku-testi-ve-eslestirme.md` | Hafta 1 (Gün 4–7) | Kişiye özel koku testi (quiz), koku nota/puanlama motoru, sonuç ekranı |
| **Faz 3** | `fazlar/faz-3-konum-ve-parfumculer.md` | Hafta 2 (Gün 8–11) | Konum izni (KVKK), en yakın parfümcüler haritası, manuel şehir yedeği |
| **Faz 4** | `fazlar/faz-4-yorumlar-ve-topluluk.md` | Hafta 2–3 (Gün 12–16) | Parfüm yorumları, kalıcılık/yayılım puanı, XSS ve spam koruması |
| **Faz 5** | `fazlar/faz-5-performans-test-ve-yayin.md` | Hafta 3 (Gün 17–21) | Hız/Lighthouse optimizasyonu, güvenlik kontrolü, test ve canlıya alma |

## Antigravity'de Nasıl Kullanılır?

1. Bu ZIP dosyasını bilgisayarına indir ve bir klasöre çıkar (örneğin `kokunu-bul`).
2. Antigravity'yi aç -> **File > Open Folder** diyerek bu klasörü seç.
3. `.agent/rules/kokunu-bul-rules.md` dosyası proje kurallarını barındırır.
4. **Her faz için mutlaka yeni bir sohbet (New Conversation) aç.** Bu sayede bağlam şişmez ve token tüketimi minimumda kalır.
5. Yeni sohbete aşağıdaki şablon istemi yapıştır:

```text
Önce .agent/rules/kokunu-bul-rules.md dosyasını ve sadece fazlar/faz-1-mimari-ve-guvenlik.md dosyasını oku.
Diğer faz dosyalarını okuma.
Faz 1 maddelerini adım adım uygula; her büyük adımdan sonra kısa özet ver, bitince TODO.md içindeki ilgili kutuları işaretle ve benden onay al.
```

*(Faz 2, 3, 4 ve 5 için yalnızca dosya adını değiştirmen yeterlidir.)*
