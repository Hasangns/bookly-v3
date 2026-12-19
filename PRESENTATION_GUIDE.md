# Bookly v3: Sunum ve Soru-Cevap Kılavuzu

> 5 dakikalık canlı gösterim akışı, slayt taslağı ve olası sorulara cevaplar. Cevaplar kodda gerçekten olanı anlatır; hoca kodu açıp baksa da her cümle doğrulanabilir.

## Sunumdan önce (10 dakika)

1. `baslat.bat` ile sunucuyu ve siteyi açın. Sunucu penceresinde **"Bookly API çalışıyor"** yazısını görün.
2. Tarayıcıda iki pencere hazırlayın: normal pencerede bir müşteri hesabı, **gizli pencerede** `selinkuafor@bookly.app` (şifresi README'de). Böylece iki rol arasında çıkış yapmadan geçersiniz.
3. Müşteri hesabıyla Selin Kuaför'den bir randevu alıp işletmeye bir mesaj yazın; gösterimde panelde hazır görünsün.
4. Sınıfta internet zayıfsa işletme fotoğrafları gelmez, kartlarda kategori ikonu görünür. Site yine çalışır.
5. Çerez bandında **"Haritaya da izin ver"** seç. Seçmezsen Google haritası ve "Bookly'de olmayan işletmeler" listesi gelmez (bu bilinçli: KVKK gereği Google ancak izinle yüklenir).
6. Tarayıcıyı **tam ekran** aç (F11). 1024 pikselden dar pencerede site mobil düzene geçer; o düzende de "Soru sor" düğmesi başlığın altında durur ama ekran daha kalabalık görünür.
7. Prova sırasında bildirimler okunduysa, sunumdan hemen önce müşteri hesabıyla yeni bir mesaj atıp işletme hesabıyla cevaplayın; böylece zil üzerinde sayı görünür.

---

## 5 dakikalık gösterim akışı

### 1. dakika: Problem ve keşif
**Söylenecek:** *"Yerel işletmelerde randevu hâlâ telefonla alınıyor: saat çakışıyor, mesai dışında ulaşılamıyor, hangi yoruma güveneceğini bilmiyorsun. Bookly 81 ilde işletmeleri tek yerde topluyor."*
**Ekranda:** Ana sayfadaki arama kutusuna **"Çankaya kuaför"** yaz (kelimeler hangi sırayla, Türkçe karakterli ya da karaktersiz yazılırsa yazılsın bulur) ya da sayfanın altındaki **Kuaför · Çankaya** bağlantısına tıkla → "Bookly'de olmayan işletmeler" bölümü (Google Haritalar'dan canlı gelir).

### 2. dakika: Randevu
**Söylenecek:** *"Saatler işletmenin çalışma saatinden üretiliyor; dolu saatleri sunucu söylüyor ama kimin aldığını söylemiyor. Randevu önce sunucuya yazılıyor; aynı saate ikinci istek 409 hatası alıyor. Ödeme işletmede yapılıyor."*
**Ekranda:** İşletme sayfası → Saat seç ve randevu al → hizmet, uzman, gün, saat → Onayla → Randevu belgesi. Aynı sayfayı yenileyince o saatin listeden kalktığını gösterin.

### 3. dakika: İşletme sahibi
**Söylenecek:** *"İşletme sahibi randevularını müşteri adıyla görüyor, mesajlara cevap veriyor ve kendi sayfasının düzenini seçiyor."*
**Ekranda:** Gizli pencere → İşletme paneli (yeni randevu, "Mesajlar (1)") → mesaja cevap → **Vitrini düzenle** → "Yorumlar önde" düzenini seçip kaydet → **Sayfamı gör**: bölümlerin sırası değişmiş.

### 4. dakika: Müşteri tarafında sonuç
**Söylenecek:** *"Bildirimler sunucuda randevu, mesaj ve yorum kayıtlarından üretiliyor. Yorumu yalnızca o işletmeye gerçekten gitmiş kişi yazabiliyor, her randevuya bir kez."*
**Ekranda:** Normal pencere → zildeki sayı → "İşletme sana cevap yazdı" → Mesajlar.

### 5. dakika: Yönetim ve kapanış
**Söylenecek:** *"Yeni işletmeler yönetici onayından sonra yayına çıkıyor. Yönetici e-posta yazarak birini yönetici yapabiliyor; hesabı yoksa davet olarak kaydediliyor."*
**Ekranda:** `ekip@bookly.app` ile giriş → Yönetim → İşletmeler (onay bekleyenler) → Kullanıcılar → e-postayla yönetici yap.

---

## 10 slaytlık taslak

1. **Kapak:** Bookly, ekip, OSTİM Teknik Üniversitesi
2. **Problem:** Telefonla randevu, çakışmalar, güvenilmeyen yorumlar
3. **Çözüm ve roller:** Müşteri, işletme sahibi, yönetici
4. **Mimari:** Expo / React Native Web ↔ Express REST API ↔ db.json; Google Haritalar ve Google ile giriş
5. **Güvenlik:** bcrypt, JWT, rol ve sahiplik kontrolleri sunucuda, hatalı giriş sınırı, gizli belge klasörü
6. **Randevu motoru:** Çalışma saatinden saat üretimi, dolu saatler, çakışma (409), 2 saat kuralı
7. **İşletme tarafı:** Panel, vitrin düzenleyici (hazır düzenler, sıralama, gizleme, fotoğraf), mesajlar, belgeler
8. **Güven:** Yalnızca gerçekleşen randevuya yorum, yönetici onayı, yorum moderasyonu
9. **Sınırlar (dürüstlük slaytı):** Başlangıç işletmeleri ve ilk yorumları kurgusal; e-posta doğrulaması yok; db.json tek sunucu için
10. **Gelecek:** PostgreSQL, e-posta doğrulama, gerçek işletmelerle pilot

---

## Olası sorular ve cevaplar

**"11:00'e 1 saatlik randevu varken biri 10:30'a 45 dakikalık hizmet alabilir mi?"**
> Hayır. Her randevu hizmet süresiyle birlikte kaydediliyor ve işletmenin takvimi o süre boyunca dolu sayılıyor. Saat listesi seçilen hizmetin süresine göre hesaplanıyor; 10:30'da başlayan 45 dakikalık hizmet 11:15'e uzandığı için listede çıkmıyor. Sunucu da aynı kontrolü ayrıca yapıp üst üste binen randevuyu 409 ile reddediyor (testi var). Şu an işletme aynı anda tek randevu alıyor; uzman başına ayrı takvim sonraki adım.

**"İki kişi aynı saate aynı anda basarsa ne olur?"**
> `POST /api/appointments` kaydetmeden önce aynı işletme, tarih ve saatte iptal edilmemiş randevu var mı diye bakıyor. Varsa `409 Conflict` dönüyor ve ekranda "saat doldu" yazıyor. Node.js tek iş parçacıklı ve kontrol ile yazma arasında bekleme yok, bu yüzden tek sunucuda yarış durumu oluşmuyor. Birden fazla sunucuya geçersek veritabanında benzersizlik kısıtı gerekir.

**"Yorumlar sahte olabilir mi?"**
> Yeni yorumlar olamaz: `POST /api/reviews` yalnızca yazan kişinin kendi, iptal edilmemiş ve saati geçmiş (ya da işletmenin tamamlandı dediği) randevusu için ve bir kez kabul ediliyor. Başlangıçta listelenen işletmeler ve ilk yorumları ise kurgusal; sitede bunu açıkça yazıyoruz.

**"İşletme sahibi başka bir işletmeyi değiştirebilir mi?"**
> Hayır. `PUT /api/businesses/:id` sahibin hesabına bağlı işletmeyi kontrol ediyor ve yalnızca izin verilen alanları (ad, saatler, hizmetler, fotoğraflar, vitrin düzeni…) kabul ediyor. Bunun testi var.

**"Belgeler nerede duruyor?"**
> Herkese açık fotoğraf klasöründe değil, ayrı bir klasörde. Dosyayı yalnızca işletmenin sahibi ve yöneticiler, oturum açarak indirebiliyor; başkası denerse 404 alıyor.

**"Veriler kalıcı mı?"**
> Kullanıcılar, randevular, mesajlar ve yorumlar sunucuda `db.json` dosyasına yazılıyor; sunucu yeniden başlasa da duruyor. Parolalar bcrypt ile özetlenmiş saklanıyor. Ölçeklenebilir sürüm için sonraki adım PostgreSQL.

**"Sunucu kapanırsa ne olur?"**
> Site açılır ve işletmeler gezilebilir, üstte "sunucuya ulaşılamıyor" şeridi çıkar. Giriş, randevu, mesaj gibi işlemler sunucu olmadan yapılmaz; sahte başarı göstermiyoruz.

**"Google ile giriş güvenli mi?"**
> Tarayıcı yalnızca Google'ın imzaladığı kimlik kartını sunucuya iletir; sunucu kartın bizim uygulamamız için (aud), Google tarafından (iss), süresi dolmadan verildiğini ve e-postanın doğrulandığını kontrol eder. Testler yanlış uygulamaya ait kartın reddedildiğini gösteriyor.

**"Tasarımı nasıl seçtiniz?"**
> 60/30/10 renk kuralı: kum rengi yüzeyler, sıcak siyah, kiremit yalnızca ana eylemlerde. Sekiz paleti arkadaşlarımıza oylattık, kiremit seçildi. Kiremit düğmeler beyaz yazıyla 5,18:1 kontrast verir (WCAG AA). Yazı tipleri siteyle birlikte gelir.

**"SEO'yu nasıl yaptınız?"**
> Her işletme ve "Yer + Kategori" sayfası (ör. *Kadıköy Berber Randevusu*) ayrı adrese sahip; başlık, açıklama ve schema.org verisi sayfaya yazılıyor. Yayın derlemesinde 7768 sayfa için hazır HTML üretiliyor.
