# Bookly'yi internette yayınlama

İki parça ayrı ayrı yayınlanır: **backend** (Express API) ve **uygulama** (web derlemesi). İkisi de ücretsiz planlarla yapılabilir. Hesap açma ve giriş adımlarını senin yapman gerekir.

## 1. Backend: Render

1. Projeyi GitHub'a yükle (bookly-v3 klasörü). `.env` dosyası `.gitignore` içinde, yüklenmez.
2. [render.com](https://render.com) → **New → Web Service** → GitHub deposunu seç.
3. Ayarlar:
   - **Root Directory:** `bookly-backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. **Environment** sekmesine ekle:
   - `JWT_SECRET` = uzun rastgele bir metin
   - `ANTHROPIC_API_KEY` = (isteğe bağlı) AI için anahtar
   - `GOOGLE_CLIENT_ID` = Google ile giriş için istemci kimliği (….apps.googleusercontent.com)
5. Yayınlanınca bir adres verir, örneğin `https://bookly-api.onrender.com`. Tarayıcıda `…/api/health` açınca `{"status":"OK"}` görmelisin.

Bilmen gerekenler:
- Ücretsiz planda sunucu 15 dakika kullanılmazsa uyur; ilk istek 30–60 saniye sürebilir. Sunumdan birkaç dakika önce `/api/health` adresini bir kez aç.
- Ücretsiz planda disk kalıcı değildir: sunucu yeniden başlayınca `db.json` başlangıç verisine döner (README'deki hazır hesaplar yeniden oluşur). Kalıcı veri için sonraki adım PostgreSQL.

## 2. Uygulama: Netlify

1. Proje klasöründe, backend ve site adresini vererek web derlemesini al (PowerShell):

   ```powershell
   $env:EXPO_PUBLIC_API_URL="https://bookly-api.onrender.com"
   $env:EXPO_PUBLIC_SITE_URL="https://bookly-demo.netlify.app"
   npm run build:web
   ```

   Bu, `dist` klasörünü oluşturur ve her sayfa (407 sayfa: işletmeler, kategoriler, kurumsal sayfalar) için arama motorlarına uygun hazır HTML, `sitemap.xml` ve `robots.txt` üretir. `public/_redirects` sayesinde diğer adresler de yenilenince açılır. Site adresini ilk yayından sonra öğrenirsen bu adımı adresle bir kez daha yap.
2. [app.netlify.com/drop](https://app.netlify.com/drop) adresine `dist` klasörünü sürükle bırak.
3. Netlify bir adres verir (ör. `https://bookly-demo.netlify.app`). Bu bağlantıyı arkadaşlarına gönderebilirsin; telefonda da açılır.

Uygulamada her değişiklikten sonra 1. ve 2. adımı tekrarla.

## 3. Google ayarları (yayın adresi belli olunca)

1. **Harita anahtarını kilitle:** Google Cloud > APIs & Services > Credentials > harita anahtarı > *Application restrictions: Websites* → `https://bookly-demo.netlify.app/*` ve `http://localhost:8081/*`. Böylece anahtar başka sitelerde çalışmaz.
2. **Google ile giriş:** Google Auth Platform > Clients > Bookly web > *Authorized JavaScript origins* listesine yayın adresini ekle (`https://bookly-demo.netlify.app`).
3. **Herkes giriş yapabilsin:** Google Auth Platform > Branding'e ana sayfa adresini ve gizlilik sayfasını (`…/legal/privacy`) gir, sonra Audience > **Publish app**. O zamana kadar yalnızca test listesindeki Gmail hesapları Google ile girebilir; diğerleri e-posta ile kayıt olur.
4. **Arama motoru:** [search.google.com/search-console](https://search.google.com/search-console) → mülk ekle → `…/sitemap.xml` adresini gönder.

## Paylaşmadan önce

- README'deki hazır hesapların şifreleri herkese açıktır. İnternete açık bir kurulumda sunucuyu `BOOKLY_SEED_ACCOUNTS=0` ile başlat ya da bu hesapları yönetim sayfasından sil. Gerçek kişisel veri girilmemesini söyle.
- AI anahtarı yalnızca Render'da durur; uygulamaya gömülmez. Yine de kullanım ücretini sınırlamak için Anthropic konsolunda harcama limiti koy.
