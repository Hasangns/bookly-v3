# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any code.

---

# Bookly: yapay zekâ asistanları için proje rehberi

Bu dosya, projeyi değiştirecek ya da anlatacak bir yapay zekâ asistanı (Claude, ChatGPT, Copilot…) içindir. Önce bunu, sonra `README.md`'yi oku.

## Proje ne?

Bookly, OSTİM Teknik Üniversitesi öğrencilerinin dönem projesi: yerel işletmeler (kuaför, berber, spa, diş kliniği, halı saha…) için keşif ve randevu sitesi. Üç rol var: müşteri, işletme sahibi, yönetici. Arayüz dili Türkçe; kullanıcıya görünen her metin Türkçe ve "sen" diye hitap eder.

## Teknoloji

- **Site / uygulama:** Expo SDK 57 + Expo Router (dosya tabanlı yönlendirme), React Native Web, React 19, TypeScript (strict), NativeWind v4 (Tailwind sınıfları, `darkMode: 'class'`).
- **Sunucu:** `bookly-backend/server.js` tek dosya Express 5 uygulaması. Veritabanı `bookly-backend/db.json` (JSON dosyası). Oturum JWT, şifreler bcrypt.
- **Google:** Haritalar ve Places (yalnızca çerez izniyle yüklenir), Google ile giriş (ID token sunucuda doğrulanır).
- **Yapay zekâ (isteğe bağlı):** `ANTHROPIC_API_KEY` varsa Asistan sayfası Claude API'yi sunucu üzerinden çağırır.

## Çalıştırma ve kontrol

```
baslat.bat                                  # Windows: her şeyi kurar ve açar
cd bookly-backend && npm start              # sunucu: http://localhost:5000
npx expo start --web                        # site:   http://localhost:8081
```

Her değişiklikten sonra ikisini de çalıştır, hata kalmasın:

```
npx tsc --noEmit                            # tür kontrolü (kök klasörde)
cd bookly-backend && npm test               # 23 sunucu testi
```

## Nerede ne var

| Konu | Dosya |
|---|---|
| Tüm uygulama durumu ve sunucu çağrıları | `context/BookingContext.tsx` |
| Sunucu istemcisi (`api()`, token, `mediaUrl`) | `utils/api.ts` |
| Sayfalar | `app/` (ör. `app/business/[id].tsx`, `app/booking/[id].tsx`) |
| İşletme paneli / vitrin / belgeler | `app/owner/dashboard.tsx`, `app/owner/vitrin.tsx`, `app/owner/verification.tsx` |
| Yönetim sayfası | `app/admin/index.tsx` |
| Mesajlar | `app/chat/index.tsx`, `app/chat/[businessId].tsx` |
| Bildirimler | `app/(tabs)/notifications.tsx` (veri sunucuda `buildNotifications`) |
| Randevu saatleri | `utils/slots.ts` (çalışma saatinden üretilir), `components/booking/SlotPicker.tsx` |
| Vitrin bölümleri ve hazır düzenler | `constants/storefront.ts` |
| Ortak sayfa iskeleti | `components/site/PageShell.tsx` (masaüstü + mobil) |
| Düğme | `components/ui/Button.tsx` (variant: primary, dark, outline, ghost, inverse) |
| Hazır (kurgusal) işletmeler | `data/mock.ts` (160 elle yazılmış), `data/generated.ts` (3280 üretilmiş, sabit tohumlu) |
| SEO metinleri | `constants/seo.ts`, `components/seo/Seo.tsx` |
| Sunucu, yetkiler, tüm uç noktalar | `bookly-backend/server.js` |
| Sunucu testleri | `bookly-backend/test/api.test.js` |

## Kurallar

1. **Önce sunucu.** Kalıcı her işlem (randevu, iptal, yorum, mesaj, vitrin, rol) önce sunucuya yazılır, sunucu kabul ederse ekran güncellenir. Sunucuya ulaşılamazsa sahte başarı gösterme; hata mesajı göster.
2. **Yetki sunucuda.** Bir işlemi kimin yapabileceğini istemci değil `server.js` belirler (`requireAuth`, `requireAdmin`, `ownsBusiness`). Yeni uç nokta eklersen yetkisini ve testini de ekle.
3. **Sahte veri yok.** "Demo", "örnek", uydurma istatistik, sahte AI puanı, sahte ödeme ekleme. Gösterilen her sayı gerçek veriden hesaplanmalı.
4. **Ödeme yok.** Ödeme randevu günü işletmede yapılır; kart bilgisi isteme.
5. **Gizli dosyalar.** `.env`, `yerel-anahtarlar.txt`, `bookly-backend/db.json`, `.jwt-secret`, `uploads/`, `documents/` GitHub'a gitmez ve kimseyle paylaşılmaz. `ekip-anahtarlari.txt` gizli depoda durur ama içeriği de paylaşılmaz. Anahtarları koda yazma.
6. **KVKK.** Yeni bir kişisel veri topluyorsan `app/legal/privacy.tsx` metnine ekle. İşletme belgeleri herkese açık klasöre konmaz.
7. **Expo Router.** Rota dosyaları yalnızca varsayılan bileşeni dışa aktarır. Yeni sayfayı `app/_layout.tsx` içindeki `Stack`'e ekle.
8. **Odak kaybı.** Bir bileşenin içinde başka bir bileşen tanımlayıp içine `TextInput` koyma (her tuşta yeniden oluşur, odak kaybolur). Ya dışarıda tanımla ya da fonksiyon olarak çağır: `{Bolum({ title, children })}`.
9. **Görünüm.** Koyu/açık tema için `useTheme().isDark` ile sınıf seç. Renkler `tailwind.config.js`'te: `ink-*` (sıcak gri), `brand-*` (kiremit, ana renk `#C2410C`).

## Git ile çalışma

- `main` dalına doğrudan commit atma. Her iş için yeni bir dal aç (ör. `ayse/yorum-filtresi`), bitince Pull Request aç; Hasan inceleyip birleştirir. Ayrıntılar `README.md` > "Değişiklik yapıp göndermek".
- Commit mesajları Türkçe ve kısa olsun: ne değişti (ör. "Yorumlara puan filtresi eklendi").
- `ekip-anahtarlari.txt` ekip için Google anahtarlarını taşır; depo gizli kaldığı sürece orada durur. İçeriğini başka yere kopyalama, değiştirme.

## Hazır hesaplar

`README.md` > "Hazır hesaplar" bölümünde. Sunucu ilk açıldığında `migrateDb` bunları bir kez oluşturur; `BOOKLY_SEED_ACCOUNTS=0` ile kapatılır. `ADMIN_EMAILS` (varsayılan `hsngnsbbh@gmail.com`) ile kayıt olan hesap otomatik yönetici olur.

## Dil desteği (Türkçe / İngilizce)

- Arayüz metinleri Türkçe yazılır ve `tt('...')` ile sarılır (`utils/i18n.ts`). İngilizceleri `utils/i18n-en.ts` dosyasındadır; anahtar Türkçe metnin kendisidir.
- Yer tutucu: `tt('{0} randevu', sayi)`. Yeni bir metin eklerken İngilizcesini de `i18n-en.ts`'e ekle; eklemezsen İngilizce modda Türkçe görünür.
- Sunucudan gelen hata mesajları `tServer()` ile çevrilir (`utils/api.ts` bunu kendisi yapar).
- İşletmelerin kendi yazdığı içerik (hizmet adları, açıklamalar, yorumlar) çevrilmez.
- Dil üst menüdeki TR/EN düğmesiyle seçilir, tarayıcıda saklanır; değişince sayfa yenilenir.
