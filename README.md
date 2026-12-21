# Bookly v3: Yerel Hizmet ve Randevu Platformu

> **OSTİM Teknik Üniversitesi dönem projesi.** Kuaförden halı sahaya yerel işletmeleri keşfetme, boş saati görüp randevu alma ve işletmenin kendi sayfasını yönetme platformu. Web ve mobilde çalışır; müşteri, işletme sahibi ve yönetici rolleri vardır.

---

## Ekip için: 5 dakikada çalıştır

1. **Node.js kur:** [nodejs.org](https://nodejs.org) adresinden LTS sürümü (20 ya da üstü).
2. **GitHub davetini kabul et:** Depo gizli. Hasan seni eklediğinde GitHub'dan gelen e-postadaki **Accept invitation** düğmesine bas.
3. **Projeyi indir:** [GitHub Desktop](https://desktop.github.com)'u kur ve GitHub hesabınla giriş yap. **File > Clone repository > GitHub.com** sekmesinde `Hasangns/bookly-v3`'ü seç, **Clone**. (Git kullanıyorsan: `git clone https://github.com/Hasangns/bookly-v3.git`.)
   Harita ve Google girişi için anahtarlar `ekip-anahtarlari.txt` dosyasında hazır; bir şey yapman gerekmiyor. Google ile giriş yapabilmen için Hasan'ın Gmail adresini Google Cloud'da test kullanıcısı olarak eklemesi gerekir; o zamana kadar e-posta ve şifreyle gir.
4. **Başlat:** GitHub Desktop'ta **Repository > Show in Explorer** ile klasörü aç ve **`baslat.bat`** dosyasına çift tıkla. İlk seferde paketleri kurar (birkaç dakika), sonra iki pencere açar: biri sunucu (`localhost:5000`), biri site. Tarayıcı kendiliğinden **http://localhost:8081** adresini açar.
   Mac ya da Linux'ta iki terminal aç:
   ```
   cd bookly-backend && npm install && npm start      # 1. terminal: sunucu
   npm install && npx expo start --web                 # 2. terminal: site
   ```
5. **Kapat:** İki pencereyi de kapatman yeterli.
6. **Güncel kalmak:** Başkaları değişiklik gönderdikçe GitHub Desktop'ta önce **Fetch origin**, sonra **Pull origin** de. Yeni paketler geldiyse `baslat.bat` bunları kendisi kurar.

**Bilmen gerekenler**
- Her bilgisayar kendi veritabanını kullanır (`bookly-backend/db.json`). Senin açtığın hesaplar, randevular ve mesajlar yalnızca senin bilgisayarındadır; aşağıdaki hazır hesaplar ise her kurulumda otomatik oluşur.
- Aynı siteyi birlikte kullanmak istiyorsanız biriniz `baslat.bat` ile çalıştırır, diğerleri aynı Wi-Fi'dan onun IP adresiyle girer (ör. `http://192.168.1.20:8081`). Windows güvenlik duvarı izin sorarsa "İzin ver" de.
- Aynı tarayıcıda iki farklı hesabı birlikte denemek için ikinci hesabı gizli pencerede aç (oturum tarayıcı başına tutulur).
- Site sunucusuz açılırsa üstte "sunucuya ulaşılamıyor" şeridi çıkar: sunucu penceresinin açık olduğunu kontrol et.

## Hazır hesaplar

Bu hesaplar yalnızca kendi bilgisayarında denemek içindir. Depo gizli tutulmalı; herkese açık yapılırsa ya da site internete açılırsa sunucu `BOOKLY_SEED_ACCOUNTS=0` ile başlatılmalı, bu hesaplar silinmeli ve `ekip-anahtarlari.txt` kaldırılıp harita anahtarı yenilenmelidir.

**Yönetici**

| Hesap | E-posta | Şifre |
|---|---|---|
| Ekip yöneticisi | `ekip@bookly.app` | `Ekip-4eeec0` |
| Ana yönetici (Hasan) | `hsngnsbbh@gmail.com` | Bu adresle kayıt olan ya da Google ile giren hesap otomatik yönetici olur |

**İşletme sahipleri**

| İşletme | E-posta | Şifre |
|---|---|---|
| Selin Kuaför | `selinkuafor@bookly.app` | `Selin-76668b` |
| Berber Ali Usta | `berberaliusta@bookly.app` | `Berber-7537b4` |
| Nefes Yoga Stüdyosu | `nefesyoga@bookly.app` | `Nefes-1903b0` |
| Bilkent Masaj Salonu | `bilkentmasaj@bookly.app` | `Masaj-5946e7` |
| Bahçelievler Seramik Atölyesi | `seramikatolye@bookly.app` | `Seramik-841785` |
| Çankaya Ağız ve Diş Sağlığı Polikliniği | `cankayadis@bookly.app` | `Dis-52798c` |

**Müşteri:** Hazır müşteri hesabı yok; sağ üstten **Giriş > Hesap oluştur** ile kendin aç (gerçek bir e-posta olması gerekmez, ör. `ayse@ornek.com`).

## Neyi nasıl denersin

**Müşteri olarak**
1. Ana sayfadan ya da kategori sayfasından bir işletme aç, **Saat seç ve randevu al**.
2. Hizmeti, uzmanı, günü ve saati seç, **Randevuyu onayla**. Ödeme işletmede yapılır; site ödeme almaz.
3. **Randevularım** sayfasında saati değiştir, iptal et (randevuya 2 saatten az kaldıysa yapılamaz) ya da takvimine ekle.
4. İşletme sayfasında **Soru sor** ile işletmeye mesaj yaz; cevap gelince **Bildirimler** ve **Mesajlar**'da görünür.
5. Randevu saati geçince ya da işletme "Tamamlandı" deyince **Değerlendir** düğmesi açılır; her randevuya bir yorum yazılabilir.

**İşletme sahibi olarak** (yukarıdaki hesaplardan biriyle gir)
1. **İşletme paneli**: bugünün ve haftanın randevuları, müşteri adı ve telefonu, Onayla / Tamamlandı / Gelmedi / İptal, aylık gelir, son yorumlar.
2. **Vitrini düzenle**: 4 hazır düzenden birini seç ya da bölümleri okla sırala, gözle gizle; fotoğraf yükle (ilk fotoğraf kapak olur); hizmet, fiyat, ekip, çalışma saati, duyuru. Kaydedince işletme sayfası herkes için değişir.
3. **Mesajlar**: müşterilere cevap ver. **Belgeler**: vergi levhası gibi belgeleri yükle (yalnızca sen ve yöneticiler görebilir).
4. Yeni işletme açmak için çıkış yap, **Hesap oluştur > İşletmem için** ile kaydol: işletme "onay bekliyor" olarak açılır, yönetici onaylayınca aramalarda görünür.

**Yönetici olarak** (`ekip@bookly.app` ile gir, sağ üstte **Yönetim**)
- **Genel bakış**: sayılar, onay bekleyen işletmeler, son mesajlar.
- **Kullanıcılar**: e-posta yazıp **Yönetici yap** (hesabı yoksa davet olarak kaydolur), işletme sahibi ya da müşteri yap, geçici şifre üret, hesap sil.
- **İşletmeler**: onayla, yayından kaldır, sayfasını / vitrinini / belgelerini / panelini aç.
- **Randevular**, **Yorumlar** (uygunsuz yorumu kaldır), **Mesajlar** (iletişim formundan gelenler; Yanıtla e-posta programını açar).

## Dil seçimi

Üst menüdeki **TR / EN** düğmesiyle site Türkçe ya da İngilizce kullanılabilir. Menüler, düğmeler, uyarılar, yasal sayfalar ve sunucu hata mesajları çevrilir; işletmelerin kendi yazdığı içerik (hizmet adları, açıklamalar, yorumlar) olduğu gibi kalır. Yeni metin eklerken `AGENTS.md`'deki "Dil desteği" bölümüne bak.

## Değişiklik yapıp göndermek

Herkes kendi **dalında** (branch) çalışır, işi bitince **Pull Request** açar, Hasan bakıp `main`'e alır. Böylece kimse başkasının işini bozmaz; bir şey ters giderse dal silinir, `main` sağlam kalır.

1. GitHub Desktop'ta üstte **Current branch: main** yazdığından emin ol, **Fetch origin** ve **Pull origin** ile güncel hâli al.
2. **Branch > New branch**: kısa ve ne yaptığını anlatan bir ad ver, ör. `ayse/yorum-filtresi`. **Create branch**.
3. Kodu değiştir (kendin ya da yapay zekâyla). Siteyi `baslat.bat` ile açıp değişikliği dene.
4. Kontrolleri çalıştır (proje klasöründe bir terminal aç):
   ```
   npx tsc --noEmit
   cd bookly-backend && npm test
   ```
   İkisi de hatasız bitmeli.
5. GitHub Desktop'ta sol altta **Summary** kutusuna ne yaptığını yaz (ör. "Yorumlara puan filtresi eklendi"), **Commit to ayse/yorum-filtresi**.
6. Üstte **Publish branch** (sonraki seferlerde **Push origin**).
7. Çıkan **Create Pull Request** düğmesine bas. GitHub'da açılan sayfada neyi neden değiştirdiğini yaz, ekran görüntüsü ekle, **Create pull request**.
8. Hasan inceler; düzeltme isterse aynı dalda değiştirip yeniden commit ve push yapman yeterli, Pull Request kendiliğinden güncellenir.

**Göndermeden önce:**
- `.env`, `yerel-anahtarlar.txt`, `bookly-backend/db.json`, `uploads/`, `documents/` gibi dosyalar zaten gönderilmez (`.gitignore`). GitHub Desktop'ta değişen dosyalar listesinde bunları görürsen işaretini kaldır.
- Bir Pull Request'te tek bir iş olsun. Küçük ve sık göndermek, büyük ve seyrek göndermekten iyidir.
- `package.json`'a yeni paket eklediysen bunu Pull Request açıklamasında söyle.
- Yeni paket eklemediğin hâlde `package-lock.json` değişmiş görünüyorsa (npm sürüm farkından olur) işaretini kaldır, gönderme.

## Yapay zekâ ile çalışıyorsan

Kodu Claude, ChatGPT ya da başka bir asistanla değiştirecek ya da anlamaya çalışacaksan ona önce şunu söyle:

> "Bu proje Bookly. Önce kök klasördeki `AGENTS.md` ve `README.md` dosyalarını oku, sonra işe başla."

`AGENTS.md` projenin yapısını, nerede ne olduğunu, değişiklikten sonra çalıştırılacak kontrolleri ve uyulacak kuralları anlatır. Asistana `.env`, `yerel-anahtarlar.txt`, `ekip-anahtarlari.txt` ya da `bookly-backend/db.json` dosyalarını verme: bunlarda anahtarlar ve kişisel veriler olabilir.

### Yapay zekâ asistanını (sitedeki Asistan sayfası) açmak

İsteğe bağlı ve ücretlidir. [console.anthropic.com](https://console.anthropic.com) adresinde hesap açıp kredi yükle, **API Keys** bölümünden anahtar oluştur ve proje klasöründeki `.env` dosyasına `ANTHROPIC_API_KEY=...` satırını ekle, sonra `baslat.bat`'ı yeniden başlat. Anahtar yoksa Asistan anahtar kelimelere göre eşleştirir; geri kalan her şey çalışır.

### Rol kuralları

- `ADMIN_EMAILS` ortam değişkenindeki adres (varsayılan `hsngnsbbh@gmail.com`) kayıt olunca ya da Google ile girince yönetici olur ve bu rol geri alınamaz.
- İşletme sahibi kaydı yeni işletmeyi "onay bekliyor" olarak açar; var olan bir işletmeye kayıtla sahip çıkılamaz, bunu yalnızca yönetici yapar.
- Şifresini unutan kullanıcı İletişim sayfasından yazar; yönetici Kullanıcılar sekmesinden geçici şifre üretip iletir.

---

## Mimari

```
┌──────────────────────────────┐        HTTPS / JSON        ┌──────────────────────────────┐
│  Uygulama (Expo / RN Web)    │  ───────────────────────►  │  bookly-backend (Express)    │
│  Expo Router, NativeWind     │   Authorization: Bearer    │  JWT + bcrypt kimlik doğrul. │
│  Context API (durum)         │  ◄───────────────────────  │  db.json (dosya veritabanı)  │
│  utils/api.ts (istemci)      │                            │  /api/ai/* → Claude API      │
└──────────────────────────────┘                            └──────────────────────────────┘
```

- **Uygulama:** React Native 0.86, React 19, Expo SDK 57, Expo Router, NativeWind (Tailwind), TypeScript strict.
- **Backend:** Node.js + Express 5, `jsonwebtoken`, `bcryptjs`, dosya tabanlı `db.json`.
- **Yapay zekâ:** Anthropic Claude API (Messages API), yalnızca backend üzerinden çağrılır. Anahtar asla uygulamaya gömülmez.

### Sunucuya ulaşılamazsa

Site açılır ve işletmeler gezilebilir; üstte "sunucuya ulaşılamıyor" şeridi görünür. Giriş, randevu, mesaj ve yorum gibi işlemler sunucu olmadan yapılmaz (sahte başarı gösterilmez).

---

## Modüller

| Modül | Nasıl çalışıyor |
|---|---|
| **Kimlik doğrulama** | Backend'de bcrypt ile şifrelenmiş parola, 7 günlük JWT. Kayıtta rol kısıtlı: kimse kendini admin olarak kaydedemez. |
| **Randevu motoru** | Saatler işletmenin çalışma saatlerinden 14 gün için üretilir (`utils/slots.ts`); dolu saatler sunucudan gelir (`/api/businesses/:id/busy`, kimin aldığı söylenmez). Her randevu hizmet süresiyle kaydedilir ve işletmenin takvimi o süre boyunca dolu sayılır; üst üste binen istek `409` alır. Randevu önce sunucuya yazılır. Ödeme işletmede yapılır. |
| **İptal politikası** | Müşteri randevuyu başlangıcından en az 2 saat önceye kadar iptal edebilir veya erteleyebilir. Kural hem arayüzde hem sunucuda uygulanır; işletme sahibi ve admin bu sınıra tabi değildir. |
| **Yetkilendirme** | Bir randevuyu yalnızca sahibi, ilgili işletmenin sahibi ya da admin görebilir, erteleyebilir veya iptal edebilir. |
| **Asistan (AI)** | Anahtar varsa: kullanıcının cümlesi ve onaylı işletme kataloğu Claude'a gönderilir. Model yalnızca katalogdaki işletmeleri önerebilir, uydurma kimlikler sunucuda elenir. Anahtar yoksa: kategori anahtar kelimeleri, semt, bütçe ("600 TL altı") ve puana göre skorlayan kural tabanlı eşleştirici. |
| **Yorumlar** | Yalnızca gerçekleşmiş (ya da tamamlandı işaretlenmiş) kendi randevusuna, her randevu için bir kez yazılır. Puan ortalaması sunucudaki yorumlarla yeniden hesaplanır; yönetici uygunsuz yorumu kaldırabilir. |
| **Mesajlar** | Müşteri işletmeye yazar, yalnızca o işletmenin sahibi görür ve cevaplar (`/api/messages`). |
| **Bildirimler** | Randevu, iptal, saat değişikliği, yorum ve mesajlardan sunucuda üretilir (`/api/notifications`); okunmamış sayısı menüde görünür. |
| **Harita** | Google Haritalar (Maps JavaScript API, izinli yüklenir); anahtar yoksa uygulamanın kendi harita görünümü. "Yol tarifi" Google Haritalar yol tarifini açar. |
| **İşletme paneli** | `/owner/dashboard`: bugünün ve haftanın randevuları, onayla / tamamlandı / gelmedi / iptal, aylık gelir, son yorumlar, mesajlar. |
| **Vitrin** | `/owner/vitrin`: 4 hazır düzen, bölümleri sıralama ve gizleme, fotoğraf yükleme (sunucuya), hizmet, fiyat, ekip, çalışma saatleri. Değişiklik herkese görünür. |
| **Belgeler** | `/owner/verification`: vergi levhası, ruhsat gibi belgeler herkese açık olmayan ayrı bir klasöre yüklenir; yalnızca sahibi ve yönetici açabilir. |
| **Yönetim** | `/admin`: genel bakış, kullanıcılar (e-postayla yönetici / işletme sahibi yapma, davet, geçici şifre, silme), işletmeler (onay, yayından kaldırma, belgeler), tüm randevular, yorum moderasyonu, iletişim mesajları. |
| **KVKK** | Gizlilik ve aydınlatma metni, kullanım koşulları, kayıtta açık onay kutusu, profilde "Hesabımı sil" (kişisel veriler silinir, geçmiş randevular kimliksizleştirilir). |
| **Arayüz** | Masaüstünde üst menülü web düzeni, mobilde alt sekmeler. Kayan seçim göstergesi, basılı tutarak onay, düğmeden ilerlemeye geçiş, iskelet yükleme, sıvı kalp animasyonu. "Hareketi azalt" ayarına uyar. |
| **Randevu belgesi** | Randevu numarası, saat, hizmet ve tutarı gösteren yazdırılabilir sayfa; takvime ekleme. Fatura yerine geçmez. |

### Kurgusal olan kısım

- **İşletme verileri:** Toplam 3440 kurgusal işletme var: `data/mock.ts` içinde elle yazılmış 160 işletme ve `data/generated.ts` ile 81 ilin hepsine dağıtılan 3280 işletme (her il ve kategoride en az 2). İsimler, yorumlar ve puanlar uydurmadır; gerçek işletme, kişi ya da telefon numarası kullanılmaz. Fotoğraflar Unsplash lisanslıdır (`data/photos.ts`).
- **Google'daki gerçek işletmeler:** Kategori sayfalarındaki "Bookly'de olmayan işletmeler" bölümü Google Places API'den canlı gelir (kaydedilmez, Google Maps kaynağı belirtilir, randevu düğmesi yoktur). Çerez tercihinde Google hizmetlerine izin verilmeden istek atılmaz.

---

## Dizin yapısı

```
bookly-v3/
├── app/                     # Sayfalar (Expo Router, dosya tabanlı)
│   ├── (tabs)/              # Keşfet, Randevularım, Bildirimler, Hesabım
│   ├── business/[id].tsx    # İşletme sayfası (vitrin düzenine göre)
│   ├── booking/[id].tsx     # Randevu alma
│   ├── chat/                # Müşteri ↔ işletme mesajları
│   ├── owner/               # dashboard (panel), vitrin, verification (belgeler)
│   ├── admin/index.tsx      # Yönetim sayfası
│   ├── hizmet/              # Kategori ve il/ilçe sayfaları (SEO)
│   └── legal/               # Gizlilik, koşullar, çerezler
├── components/
│   ├── booking/SlotPicker.tsx  # Gün ve saat seçimi (dolu saatler sunucudan)
│   ├── home/                # Ana sayfa parçaları
│   ├── site/                # PageShell, SiteFooter, CategoryListing
│   ├── web/WebTopNav.tsx    # Masaüstü üst menü
│   └── ui/                  # Button, CoverImage, SelectField…
├── context/BookingContext.tsx  # Uygulama durumu + sunucu çağrıları
├── constants/storefront.ts  # Vitrin bölümleri ve hazır düzenler
├── utils/
│   ├── api.ts               # Sunucu istemcisi (zaman aşımı, token)
│   ├── slots.ts             # Çalışma saatinden randevu saatleri
│   └── concierge.ts         # Asistan eşleştirmesi
├── data/mock.ts             # Elle yazılmış örnek işletmeler, il/ilçe listesi
├── data/generated.ts        # 81 ile yayılan üretilmiş işletmeler (sabit tohumlu)
├── data/provinces.ts        # 81 il: koordinat ve ilçeler
├── data/photos.ts           # Kategori fotoğraf havuzları (Unsplash)
└── bookly-backend/
    ├── server.js            # REST API (tek dosya)
    ├── test/api.test.js     # Sunucu testleri
    └── .env.example         # Ortam değişkenleri şablonu
```

## API uç noktaları

| Yöntem | Yol | Yetki |
|---|---|---|
| POST | `/api/auth/register` | Herkes (rol: customer / business_owner) |
| POST | `/api/auth/login` | Herkes |
| POST | `/api/auth/google` | Herkes (Google ID token sunucuda doğrulanır) |
| POST | `/api/contact` | Herkes (IP başına 10 dakikada 5 mesaj) |
| GET | `/api/admin/contact-messages` | Admin |
| GET | `/api/auth/me` | Giriş yapmış |
| GET | `/api/appointments` | Giriş yapmış (yalnızca erişebildiği randevular) |
| POST | `/api/appointments` | Giriş yapmış |
| PUT | `/api/appointments/:id/reschedule` | Sahibi / işletme sahibi / admin |
| DELETE | `/api/appointments/:id` | Sahibi (son 2 saat hariç) / işletme sahibi / admin |
| PUT | `/api/owner/appointments/:id/status` | Yalnızca o işletmenin sahibi / admin |
| GET | `/api/businesses/verification` | Herkes |
| PUT | `/api/admin/businesses/:id/verification` | Admin |
| DELETE | `/api/auth/me` | Giriş yapmış (admin hariç) |
| GET | `/api/businesses/state` | Herkes (onaylar, vitrin değişiklikleri, yeni işletmeler, yorumlar) |
| GET | `/api/businesses/:id/busy` | Herkes (dolu saatler, kimin aldığı yok) |
| PUT | `/api/businesses/:id` | O işletmenin sahibi / admin |
| POST | `/api/owner/photos`, `/api/owner/documents` | İşletme sahibi / admin |
| POST | `/api/reviews` | Kendi geçmiş randevusu için, bir kez |
| GET, POST | `/api/messages`, `/api/messages/:businessId` | Müşteri ve o işletmenin sahibi |
| GET, POST | `/api/notifications`, `/api/notifications/seen` | Giriş yapmış |
| PUT | `/api/auth/me`, `/api/auth/password` | Giriş yapmış |
| GET, PUT, DELETE, POST | `/api/admin/*` (overview, users, roles, invites, appointments, reviews, contact-messages, reset-password) | Admin |
| POST | `/api/ai/concierge` | Herkes (AI anahtarı gerekli) |
| POST | `/api/ai/review-summary` | Herkes (AI anahtarı gerekli) |
| GET | `/api/health`, `/api/ai/status` | Herkes |

## Testler

Sunucu için 23 otomatik test vardır (ek paket gerekmez, Node'un kendi test aracı):

```powershell
cd bookly-backend
npm test
```

Kapsananlar: Google token doğrulaması, admin olarak kayıt olunamaması, yanlış şifre, çakışan ve süresi üst üste binen randevu (409), başkasının randevusuna dokunamama, 2 saat kuralı, işletme sahibinin yalnızca kendi işletmesini düzenlemesi, yorumun yalnızca geçmiş randevuya bir kez yazılması, e-postayla yönetici yapma ve davet, belgelerin gizliliği, mesajlaşma yetkileri, bildirimler, şifre değiştirme ve geçici şifre, hatalı giriş sınırı, hesap silme.

## Uzaktan paylaşım

- **Tam yayın (giriş, sunucu ve AI dahil):** `DEPLOY.md` dosyasındaki adımlar.

## v3'te neler değişti?

- **Marka:** "Kiremit" paleti: kiremit, sıcak siyah ve kum rengi (60/30/10 kuralı; arkadaş oylamasıyla seçildi), Bricolage Grotesque + Instrument Sans yazı tipleri (Latin ve Türkçe karakterlere alt kümelenmiş, siteyle birlikte gelir), yeni logo, favicon, uygulama simgeleri ve paylaşım görseli (`public/og-image.png`).
- **Sayfalar:** Hakkımızda, İşletmeler için, Yardım (SSS), İletişim (sunucuya kaydedilen form), Çerez politikası, 404, kategori ve şehir/semt sayfaları (`/hizmet/berber/kadikoy`).
- **SEO:** her sayfaya başlık, açıklama, Open Graph ve schema.org verisi (LocalBusiness, BreadcrumbList, FAQPage, ItemList); "Yer + Kategori" başlıkları; dokununca arayan telefon bağlantıları; `npm run build:web` ile her sayfa için hazır HTML ve (adres verilirse) site haritası.
- **Google:** Google Haritalar (izinli), Google ile giriş (sunucuda doğrulanır), Google Takvim'e ekle ve `.ics` dosyası.
- **KVKK:** çerez bandı (varsayılan: yalnızca zorunlu), güncellenen aydınlatma metni.

## Gelecek adımlar

- `db.json` yerine PostgreSQL (eşzamanlı yazmalarda veri kaybını önlemek için)
- Google Auth Platform'da uygulamanın "Production"a alınması (yayın adresi ve gizlilik sayfası adresi gerekir) ve bir ödeme sağlayıcısının test modu
- Kayıtta e-posta doğrulaması ve e-postayla şifre sıfırlama (şu an yönetici geçici şifre verir)
- Uçtan uca arayüz testlerinin depoya eklenmesi
