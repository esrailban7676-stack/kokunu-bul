# Canlı site ayarları

Bu bilgiler gizlidir. Yalnızca Render paneline yaz; koda, GitHub'a veya sohbete yazma.

**Render'da nereye?** [dashboard.render.com](https://dashboard.render.com) → **kokunu-bul** → **Environment** → **Add Environment Variable** → **Save**. Site birkaç dakikada kendini yeniler.

## 0. Yapay zekâ koku danışmanı çalışsın (Gemini, ücretsiz kota)

1. [aistudio.google.com/apikey](https://aistudio.google.com/apikey) adresinde Google hesabınla giriş yap ve **Create API key** ile anahtar oluştur.
2. Render'a ekle: `GEMINI_API_KEY`: anahtar

Kontrol: https://kokunu-bul.onrender.com/api/health adresinde `"ai": true` yazmalı, danışmanın cevabının altında "Yapay zekâ cevabı" görünmeli. "yapay zekâ şu an devrede değil" yazıyorsa Render'daki **Logs** bölümünde "Yapay zekâ" ile başlayan satıra bak.

## 1. Kayıtlar silinmesin (Upstash, ücretsiz)

1. [console.upstash.com](https://console.upstash.com) adresinde hesap aç.
2. **Redis → Create Database**: ad `kokunu-bul`, bölge **Frankfurt (eu-central-1)**, plan **Free**.
3. Açılan sayfadaki **REST** bölümünden iki değeri kopyalayıp Render'a ekle:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`

Kontrol: https://kokunu-bul.onrender.com/api/health adresinde `"persistent": true` yazmalı.

## 2. E-postalar gitsin (Brevo, ücretsiz)

1. [brevo.com](https://www.brevo.com) adresinde hesap aç.
2. **Senders** bölümünde gönderen e-posta adresini ekle ve gelen kodla doğrula.
3. **SMTP & API → API Keys** bölümünden anahtar oluştur ve Render'a ekle:
   - `BREVO_API_KEY`: anahtar
   - `MAIL_FROM`: doğruladığın adres, örneğin `Kokunu Bul <adresin@gmail.com>`

E-posta gitmezse Brevo'da **Security → Authorized IPs** bölümünde bilinmeyen adreslerin engellenmediğini kontrol et.

## 3. Site kime ait?

- `SITE_OWNER`: adın veya şirketinin adı. Gizlilik sayfasında **herkese görünür**.
- `CONTACT_EMAIL`: iletişim adresi. **Herkese görünür**, form mesajları buraya gelir.
