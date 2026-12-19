/**
 * 81 ile yayılan örnek işletmeler. Kurgusaldır: isimler kalıplardan, değerler sabit tohumlu
 * rastgele sayılardan üretilir; her açılışta aynı sonucu verir (adresler ve sayfa bağlantıları değişmez).
 * Gerçek işletme, kişi ya da telefon numarası kullanılmaz; bu yüzden üretilen işletmelerde telefon yoktur.
 */
import type { Business, BusinessService, ReviewItem, StaffMember } from '@/types';

import { DISTRICT_COORDS, PROVINCES, type Province } from './provinces';

// ---------------------------------------------------------------- yardımcılar
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed: string) {
  let a = hash(seed) || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => min + Math.floor(next() * (max - min + 1)),
    pick: <T,>(list: readonly T[]): T => list[Math.floor(next() * list.length)],
    some: <T,>(list: readonly T[], n: number): T[] => [...list].sort(() => next() - 0.5).slice(0, n),
  };
}
type Rng = ReturnType<typeof rng>;

function isoDay(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function roundPrice(v: number): number {
  return v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 50) * 50;
}

const FEMALE = ['Ayşe', 'Fatma', 'Elif', 'Zeynep', 'Merve', 'Selin', 'Büşra', 'Esra', 'Derya', 'Pınar', 'Gamze', 'Ece', 'Sena', 'İrem', 'Burcu', 'Melek', 'Hande', 'Gizem', 'Tuğba', 'Nur', 'Ebru', 'Dilek', 'Sevgi', 'Özlem', 'Aslı', 'Şeyma', 'Damla', 'Yasemin', 'Hülya', 'Canan'];
const MALE = ['Mehmet', 'Mustafa', 'Ahmet', 'Ali', 'Hüseyin', 'Hasan', 'İbrahim', 'Murat', 'Emre', 'Kemal', 'Hakan', 'Serkan', 'Yusuf', 'Burak', 'Oğuz', 'Cem', 'Tolga', 'Volkan', 'Erkan', 'Salih', 'Kadir', 'Orhan', 'Ramazan', 'Uğur', 'Onur', 'Recep', 'Halil', 'Fatih', 'Selim', 'Gökhan'];
const SURNAME = ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Yıldırım', 'Öztürk', 'Aydın', 'Özdemir', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özkan', 'Şimşek', 'Polat', 'Korkmaz', 'Erdoğan', 'Aktaş', 'Güneş', 'Bulut', 'Tekin', 'Ateş', 'Keskin', 'Avcı'];
const STREETS = ['Atatürk Cad.', 'Cumhuriyet Cad.', 'İnönü Cad.', 'Gazi Cad.', 'İstasyon Cad.', 'Hürriyet Cad.', 'Fatih Cad.', 'Mimar Sinan Cad.', 'Kazım Karabekir Cad.', 'Fevzi Çakmak Cad.', 'Okul Sok.', 'Çarşı Sok.', 'Lale Sok.', 'Gül Sok.', 'Bahçe Sok.', 'Yıldız Sok.', 'Menekşe Sok.', 'Pazar Sok.'];
const WHEN = ['2 gün önce', '4 gün önce', '1 hafta önce', '2 hafta önce', '3 hafta önce', '1 ay önce', '2 ay önce'];

type Svc = [name: string, price: number, minutes: number, description: string];
type Template = {
  names: string[];
  services: Svc[];
  summaries: string[];
  about: string[];
  amenities: string[];
  hours: [label: string, open: number, close: number][];
  step: number;
  staff?: { female?: boolean; titles: string[] };
  reviews: string[];
};

// {F} kadın adı, {M} erkek adı, {S} soyadı, {D} ilçe ya da il, {C} il, {Y} yıl
const T: Record<string, Template> = {
  hair: {
    names: ['Kuaför {F}', '{F} Kuaför', '{D} Bayan Kuaförü', '{F} Saç Tasarım', 'Saç Stüdyosu {F}', '{F} Güzellik Salonu', '{D} Saç Evi', '{F} Hanım Kuaför'],
    services: [['Saç Kesimi ve Fön', 350, 45, 'Yıkama, kesim ve fön.'], ['Dip Boya', 900, 90, 'Tek renk dip boya, bakım dahil.'], ['Röfle', 1600, 150, 'Folyo röfle ve tonlama.'], ['Keratin Bakımı', 1800, 120, 'Düzleştirici keratin bakımı.'], ['Topuz ve Özel Gün Saçı', 900, 60, 'Nişan, düğün ve davet için.']],
    summaries: ['Kesim ve fönde titiz; randevu saatine uyuyorlar.', 'Boya ve röflede deneyimli, renk danışmanlığı ücretsiz.', 'Mahallenin samimi kuaförü, fiyatlar makul.', 'Keratin ve bakım işlemlerinde memnuniyet yüksek.', 'Özel gün saçlarında tecrübeli bir ekip.'],
    about: ['{Y} yıldır {D} semtinde hizmet veren kadın kuaförü.', 'Kesim, boya ve bakımı aynı salonda sunan küçük bir ekip.', 'Randevulu çalışan, kalabalık olmayan bir salon.'],
    amenities: ['☕ Çay ikramı', '📶 Wi-Fi', '❄️ Klima', '💳 Kartla ödeme', '🅿️ Yakında otopark'],
    hours: [['Pazartesi - Cumartesi: 09:00 - 19:00', 9, 19], ['Salı - Pazar: 10:00 - 20:00', 10, 20]],
    step: 30,
    staff: { female: true, titles: ['Saç Tasarımcısı', 'Renk Uzmanı', 'Kuaför'] },
    reviews: ['Saçımı tam istediğim gibi kestiler.', 'Randevu saatinde başladılar, hiç beklemedim.', 'Boya rengi çok güzel tuttu, fiyat da makul.', 'Güler yüzlü ekip, salon tertemiz.', 'Fönü biraz aceleye getirdiler ama genel olarak iyi.'],
  },
  barber: {
    names: ['Berber {M} Usta', 'Erkek Kuaförü {M}', '{D} Berberi', '{M} Berber Salonu', 'Usta Berber {M}', '{M} Erkek Kuaförü'],
    services: [['Saç Kesimi', 250, 30, 'Yıkama ve şekillendirme dahil.'], ['Sakal Tıraşı', 150, 20, 'Ustura ve sıcak havlu.'], ['Saç ve Sakal', 350, 45, 'Kesim, sakal düzeltme ve yıkama.'], ['Cilt Bakımı', 300, 30, 'Buhar, maske ve masaj.'], ['Çocuk Saç Kesimi', 180, 25, '12 yaş altı.']],
    summaries: ['Ustura tıraşında ustalar, bekleme süresi kısa.', 'Mahallenin eski berberi; samimi ve hızlı.', 'Modern kesimlerde başarılı, randevuya sadık.', 'Sakal düzeltmede titiz, fiyatlar uygun.'],
    about: ['{Y} yıllık berber {M} ustanın dükkânı.', 'Klasik erkek berberi: kesim, tıraş, cilt bakımı.', 'Randevulu çalıştığı için sıra beklemezsin.'],
    amenities: ['☕ Çay ikramı', '📶 Wi-Fi', '📺 Maç yayını', '💳 Kartla ödeme'],
    hours: [['Her gün: 09:00 - 21:00', 9, 21], ['Pazartesi - Cumartesi: 08:30 - 20:30', 8.5, 20.5]],
    step: 30,
    staff: { titles: ['Berber', 'Usta Berber', 'Kalfa'] },
    reviews: ['Kesim tam istediğim gibi oldu.', 'Ustura tıraşı çok temiz.', 'Hızlı ve özenli, tavsiye ederim.', 'Randevulu gittiğim için hiç beklemedim.', 'Fiyat performans olarak gayet iyi.'],
  },
  nail: {
    names: ['{F} Nail Art', 'Tırnak Stüdyosu {F}', '{D} Manikür Salonu', '{F} Tırnak ve Kirpik', '{F} Güzellik Merkezi', 'Manikür Evi {F}'],
    services: [['Manikür', 350, 40, 'Kesim, törpü ve bakım.'], ['Kalıcı Oje', 450, 50, 'Uzun süre kalıcı oje.'], ['Protez Tırnak', 900, 90, 'Jel protez tırnak uygulaması.'], ['Pedikür', 450, 50, 'Ayak bakımı ve pedikür.'], ['İpek Kirpik', 800, 75, 'Doğal görünümlü ipek kirpik.']],
    summaries: ['Kalıcı ojede çok titizler, hijyene önem veriyorlar.', 'Protez tırnakta deneyimli, desenleri güzel.', 'Sakin bir salon, randevu saatine uyuluyor.', 'Fiyatlar makul, ekip güler yüzlü.'],
    about: ['Manikür, pedikür ve kirpik uygulamaları yapan küçük bir stüdyo.', '{Y} yıldır {D} bölgesinde tırnak bakımı.', 'Tek kullanımlık törpü ve sterilize aletlerle çalışıyoruz.'],
    amenities: ['☕ Kahve ikramı', '📶 Wi-Fi', '❄️ Klima', '💳 Kartla ödeme'],
    hours: [['Pazartesi - Cumartesi: 10:00 - 20:00', 10, 20]],
    step: 30,
    staff: { female: true, titles: ['Tırnak Uzmanı', 'Kirpik Uzmanı', 'Manikürist'] },
    reviews: ['Kalıcı oje üç hafta dayandı.', 'Çok temiz ve özenli çalışıyorlar.', 'Desen tam istediğim gibi oldu.', 'Biraz bekledim ama sonuç güzel.', 'Fiyatı makul, tekrar geleceğim.'],
  },
  makeup: {
    names: ['Makyaj Stüdyosu {F}', '{F} Makeup', 'Gelin Makyajı {F}', '{F} Kaş ve Kirpik', '{D} Kalıcı Makyaj', '{F} Güzellik Atölyesi'],
    services: [['Günlük Makyaj', 700, 45, 'Doğal ve hafif makyaj.'], ['Gelin Makyajı', 3500, 120, 'Deneme makyajı dahil.'], ['Kaş Tasarımı', 300, 30, 'Alım ve şekillendirme.'], ['Kirpik Lifting', 700, 60, 'Kirpik kaldırma ve boyama.'], ['Kalıcı Dudak Renklendirme', 2500, 90, 'Doğal tonlarda dudak renklendirme.']],
    summaries: ['Gelin makyajında deneyimli, makyaj gün boyu kalıyor.', 'Kaş tasarımında yüz şekline göre çalışıyorlar.', 'Doğal makyaj isteyenler için iyi bir adres.', 'Randevu saatine uyuluyor, ürünler kaliteli.'],
    about: ['Gelin, nişan ve özel gün makyajı yapan bir stüdyo.', '{Y} yıldır makyaj ve kaş tasarımı.', 'Kalıcı makyaj uygulamalarında sertifikalı ekip.'],
    amenities: ['☕ İkram', '📶 Wi-Fi', '❄️ Klima', '💳 Kartla ödeme'],
    hours: [['Salı - Pazar: 10:00 - 19:00', 10, 19]],
    step: 60,
    staff: { female: true, titles: ['Makyaj Sanatçısı', 'Kaş Tasarımcısı'] },
    reviews: ['Gelin makyajım gece sonuna kadar dayandı.', 'Kaşlarım yüzüme çok yakıştı.', 'Çok ilgililer, her şeyi anlattılar.', 'Doğal bir sonuç istedim, tam öyle oldu.'],
  },
  spa: {
    names: ['{D} Masaj Salonu', '{D} Hamamı', 'Huzur Masaj {D}', '{D} Spa ve Masaj', 'Nefes Masaj Merkezi', '{D} Termal Masaj', 'Dinlen Spa {D}'],
    services: [['Klasik Masaj (50 dk)', 1100, 50, 'Tüm vücut rahatlatıcı masaj.'], ['Kese ve Köpük', 800, 40, 'Geleneksel hamam kesesi ve köpük.'], ['Aromaterapi Masajı (60 dk)', 1400, 60, 'Esansiyel yağlarla masaj.'], ['Sıcak Taş Masajı', 1600, 60, 'Bazalt taşlarla derin rahatlama.'], ['Çift Masajı (50 dk)', 2200, 50, 'Aynı odada iki kişi.']],
    summaries: ['Masaj terapistleri deneyimli, ortam sakin.', 'Kese köpük çok iyi, havlular tertemiz.', 'Çift masajı için güzel bir yer.', 'Hijyen ve sessizlik konusunda özenliler.'],
    about: ['Masaj, kese köpük ve aromaterapi hizmetleri.', '{Y} yıldır {D} bölgesinde hizmet veren masaj salonu.', 'Kadın ve erkek bölümleri ayrı.'],
    amenities: ['🧖 Sauna', '🚿 Duş', '🍵 Bitki çayı', '💳 Kartla ödeme', '🅿️ Otopark'],
    hours: [['Her gün: 10:00 - 22:00', 10, 22]],
    step: 60,
    staff: { titles: ['Masaj Terapisti', 'Hamam Görevlisi'] },
    reviews: ['Masajdan sonra bulut gibi oldum.', 'Kese köpük gerçekten iyiydi.', 'Ortam çok sakin ve temiz.', 'Terapist baskıyı sorarak ayarladı.'],
  },
  fitness: {
    names: ['{D} Spor Salonu', '{D} Fitness Kulübü', 'Form {D}', '{D} Pilates Stüdyosu', 'Nefes Yoga {D}', '{D} Boks Kulübü', 'Güç Fitness {D}'],
    services: [['Günlük Giriş', 250, 90, 'Tüm alet ve alanları kullanma.'], ['Birebir Antrenman (60 dk)', 700, 60, 'Kişisel antrenörle program.'], ['Reformer Pilates (Grup)', 450, 50, 'En fazla 6 kişilik grup.'], ['Yoga Dersi', 350, 60, 'Her seviyeye uygun.'], ['Vücut Analizi', 200, 20, 'Ölçüm ve programlama.']],
    summaries: ['Aletler yeni, kalabalık olmuyor.', 'Hocalar ilgili, programı kişiye göre ayarlıyorlar.', 'Pilates grupları küçük, verimli.', 'Soyunma odaları temiz, fiyat makul.'],
    about: ['Ağırlık, kardiyo ve grup dersleri bir arada.', '{Y} yıldır {D} bölgesinde spor salonu.', 'Birebir antrenman ve küçük grup dersleri.'],
    amenities: ['🚿 Duş', '🔒 Dolap', '📶 Wi-Fi', '🅿️ Otopark', '💧 Su ikramı'],
    hours: [['Hafta içi: 07:00 - 23:00', 7, 23], ['Her gün: 08:00 - 22:00', 8, 22]],
    step: 60,
    staff: { titles: ['Antrenör', 'Pilates Eğitmeni', 'Yoga Eğitmeni'] },
    reviews: ['Hocalar çok ilgili.', 'Aletler temiz ve bakımlı.', 'Pilates dersleri çok verimli geçiyor.', 'Akşamları biraz kalabalık oluyor.'],
  },
  pet: {
    names: ['{D} Pet Kuaför', '{D} Veteriner Kliniği', 'Patili Dostlar {D}', 'Can Dost Pet Bakım', '{D} Hayvan Hastanesi', 'Pati Pet Kuaför {D}'],
    services: [['Köpek Tıraşı (Küçük Irk)', 600, 60, 'Yıkama, tıraş ve tırnak.'], ['Kedi Banyosu', 450, 45, 'Hassas şampuanla banyo.'], ['Genel Muayene', 500, 20, 'Veteriner hekim muayenesi.'], ['Karma Aşı', 750, 15, 'Muayene ve aşı.'], ['Tırnak Kesimi', 150, 10, 'Kedi ve köpek.']],
    summaries: ['Hayvanlara çok nazik davranıyorlar.', 'Tıraş temiz, köpeğim korkmadı.', 'Veteriner hekim her şeyi açıkça anlattı.', 'Randevu saatine uyuluyor, klinik temiz.'],
    about: ['Pet kuaför ve veteriner hizmetleri.', '{Y} yıldır {D} bölgesinde hizmet veren klinik.', 'Kedi ve köpekler için bakım ve sağlık.'],
    amenities: ['🐾 Bekleme alanı', '💳 Kartla ödeme', '🅿️ Otopark'],
    hours: [['Pazartesi - Cumartesi: 09:30 - 19:00', 9.5, 19]],
    step: 30,
    staff: { titles: ['Veteriner Hekim', 'Pet Kuaförü', 'Veteriner Teknikeri'] },
    reviews: ['Köpeğim çok rahat etti.', 'Hekim çok ilgiliydi.', 'Tıraş çok temiz olmuş.', 'Biraz bekledik ama memnun kaldık.'],
  },
  workshop: {
    names: ['{D} Seramik Atölyesi', '{D} Resim Atölyesi', 'Çamur Atölye {D}', '{F} Sanat Evi', '{D} Ahşap Atölyesi', 'Fırça Atölye {D}', '{D} Çini Atölyesi'],
    services: [['Çömlek Tanışma Dersi', 700, 120, 'Çark başında ilk deneyim, malzeme dahil.'], ['Tuval Resim Atölyesi', 600, 150, 'Boya ve tuval dahil.'], ['Çini Boyama', 650, 120, 'Hazır çini üzerine boyama.'], ['Ahşap Kesme Tahtası', 800, 180, 'Kendi tahtanı yap.'], ['Mum Yapımı', 500, 90, 'Doğal soya mumu.']],
    summaries: ['Eğitmen sabırlı, ilk defa gelenler için ideal.', 'Malzemeler kaliteli, ortam samimi.', 'Arkadaşlarla gitmek için güzel bir etkinlik.', 'Atölye ferah ve düzenli.'],
    about: ['Yetişkin ve çocuklara yönelik sanat atölyesi.', '{Y} yıldır {D} bölgesinde atölye dersleri.', 'Küçük gruplarla, malzeme dahil dersler.'],
    amenities: ['☕ Çay ve kahve', '📶 Wi-Fi', '🎨 Malzeme dahil'],
    hours: [['Salı - Pazar: 11:00 - 20:00', 11, 20]],
    step: 60,
    staff: { titles: ['Eğitmen', 'Seramik Sanatçısı'] },
    reviews: ['Çok keyifli bir gündü.', 'Eğitmen çok sabırlı.', 'Yaptığım kâse fırından çok güzel çıktı.', 'Fiyatına göre gayet doyurucu.'],
  },
  restaurant: {
    names: ['{D} Ocakbaşı', '{D} Kebap Salonu', '{D} Balık Evi', '{D} Esnaf Lokantası', '{M} Usta Kebap', '{D} Pide Salonu', 'Ev Yemekleri {F} Hanım', '{D} Köfte Evi', '{C} Mutfağı'],
    services: [['Öğle Menüsü', 350, 45, 'Çorba, ana yemek ve salata.'], ['Izgara Tabağı ve Meze', 750, 75, 'Karışık ızgara ve iki çeşit meze.'], ['İki Kişilik Akşam Menüsü', 1400, 90, 'Ara sıcak, ana yemek ve tatlı.'], ['Aile Menüsü (4 kişi)', 2600, 120, 'Paylaşımlık tabaklar ve içecekler.']],
    summaries: ['Etler lezzetli, porsiyonlar doyurucu.', 'Ev yemekleri taze, fiyatlar uygun.', 'Akşamları kalabalık; rezervasyon iyi olur.', 'Servis hızlı, mekân temiz.'],
    about: ['{Y} yıldır aynı yerde hizmet veren aile işletmesi.', 'Yöresel lezzetler ve ızgara çeşitleri.', 'Öğle ve akşam yemeği için rezervasyon alınır.'],
    amenities: ['👨‍👩‍👧 Aile salonu', '📶 Wi-Fi', '🅿️ Otopark', '💳 Kartla ödeme', '🚬 Açık alan'],
    hours: [['Her gün: 11:00 - 23:00', 11, 23]],
    step: 60,
    reviews: ['Yemekler çok lezzetliydi.', 'Servis hızlıydı, garsonlar ilgili.', 'Porsiyonlar doyurucu.', 'Akşam çok kalabalıktı ama rezervasyonumuz hazırdı.', 'Fiyatlar biraz yüksek ama değer.'],
  },
  cafe: {
    names: ['{D} Kahve Durağı', '{D} Kahve Evi', 'Köşe Kafe {D}', 'Fincan {D}', '{D} Çalışma Kafesi', '{D} Kahvecisi', 'Mola Kafe {D}'],
    services: [['Çalışma Masası (2 saat)', 150, 120, 'Priz ve Wi-Fi; bir içecek dahil.'], ['Kahve ve Tatlı', 220, 45, 'Filtre kahve ve günün tatlısı.'], ['Serpme Kahvaltı (2 kişi)', 900, 90, 'Hafta sonu kahvaltısı.'], ['Toplantı Masası (4 kişi, 2 saat)', 400, 120, 'Dört içecek dahil.']],
    summaries: ['Ders çalışmak için sessiz ve prizli.', 'Kahveleri iyi, tatlıları taze.', 'Hafta sonu kahvaltısı çok güzel.', 'Samimi bir mahalle kafesi.'],
    about: ['Kahve, tatlı ve hafif yemekler.', '{Y} yıldır {D} bölgesinde hizmet veren kafe.', 'Çalışmak ve buluşmak için sakin bir yer.'],
    amenities: ['📶 Hızlı Wi-Fi', '🔌 Priz', '🌿 Bahçe', '💳 Kartla ödeme'],
    hours: [['Her gün: 08:00 - 23:00', 8, 23]],
    step: 60,
    reviews: ['Kahvesi gerçekten iyi.', 'Ders çalışmak için ideal.', 'Personel çok güler yüzlü.', 'Hafta sonu biraz kalabalık.'],
  },
  health: {
    names: ['{D} Diş Polikliniği', '{D} Ağız ve Diş Sağlığı', '{D} Fizik Tedavi Merkezi', '{D} Göz Kliniği', '{D} Beslenme ve Diyet', '{D} Psikolojik Danışmanlık', 'Gülümse Diş {D}'],
    services: [['Muayene', 500, 20, 'İlk muayene ve değerlendirme.'], ['Diş Taşı Temizliği', 1200, 40, 'Detertraj ve parlatma.'], ['Dolgu', 1500, 45, 'Kompozit dolgu.'], ['Fizik Tedavi Seansı', 900, 45, 'Uzman fizyoterapistle.'], ['Diyet Danışmanlığı', 800, 40, 'Ölçüm ve beslenme programı.']],
    summaries: ['Hekim her adımı açıkça anlattı.', 'Randevu saatine uyuyorlar, klinik çok temiz.', 'Ağrısız tedavi, ilgili ekip.', 'Fiyatlar önceden net söylendi.'],
    about: ['{Y} yıldır {D} bölgesinde hizmet veren poliklinik.', 'Randevulu çalışan, bekleme süresi kısa bir klinik.', 'Uzman kadromuzla muayene ve tedavi.'],
    amenities: ['♿ Engelli erişimi', '❄️ Klima', '💳 Kartla ödeme', '🅿️ Otopark'],
    hours: [['Hafta içi: 09:00 - 18:00', 9, 18], ['Pazartesi - Cumartesi: 09:00 - 19:00', 9, 19]],
    step: 30,
    staff: { titles: ['Uzman Hekim', 'Diş Hekimi', 'Fizyoterapist', 'Diyetisyen'] },
    reviews: ['Hiç acı hissetmedim.', 'Hekim çok ilgiliydi.', 'Randevuma tam zamanında alındım.', 'Klinik tertemiz.'],
  },
  sports: {
    names: ['{D} Halı Saha', '{D} Kapalı Halı Saha', '{D} Tenis Kulübü', '{D} Spor Tesisleri', '{D} Padel Kortları', 'Yıldız Halı Saha {D}', '{D} Basketbol Sahası'],
    services: [['Halı Saha (1 saat)', 1800, 60, '7+7 saha, top ve yelek dahil.'], ['Tenis Kortu (1 saat)', 600, 60, 'Açık kort kiralama.'], ['Padel Kortu (1 saat)', 900, 60, '4 kişilik kort.'], ['Gece Maçı (1 saat)', 2100, 60, '21:00 sonrası ışıklı saha.']],
    summaries: ['Zemin yeni, soyunma odaları temiz.', 'Akşam saatleri hızlı doluyor, erken ayırt.', 'Işıklandırma iyi, fiyat makul.', 'Otopark geniş, kafeteryası var.'],
    about: ['Halı saha ve kort kiralama.', '{Y} yıldır {D} bölgesinde spor tesisi.', 'Kapalı ve açık sahalar.'],
    amenities: ['🚿 Duş', '🅿️ Otopark', '☕ Kafeterya', '💡 Gece aydınlatma'],
    hours: [['Her gün: 09:00 - 01:00', 9, 24]],
    step: 60,
    reviews: ['Zemin çok iyiydi.', 'Soyunma odası temizdi.', 'Saati tam zamanında verdiler.', 'Fiyatı biraz arttı ama saha iyi.'],
  },
  tutoring: {
    names: ['{D} Etüt Merkezi', '{D} Özel Ders Evi', '{D} Sınav Koçluğu', 'Kalem Etüt {D}', '{D} İngilizce Kursu', '{D} Birebir Ders'],
    services: [['Matematik Birebir (60 dk)', 700, 60, 'LGS, YKS ve okul dersleri.'], ['İngilizce Birebir (60 dk)', 650, 60, 'Konuşma ve sınav hazırlık.'], ['Fizik Birebir (60 dk)', 700, 60, 'YKS fizik.'], ['Deneme Analizi', 400, 45, 'Deneme sonuçlarına göre plan.'], ['Grup Etüt (3 kişi)', 350, 90, 'Kişi başı ücret.']],
    summaries: ['Hocalar sabırlı, konuyu anlayana kadar anlatıyor.', 'Deneme analizi çok faydalı.', 'Küçük gruplar, verimli dersler.', 'Ders saatlerine uyuluyor.'],
    about: ['LGS ve YKS hazırlıkta birebir ve küçük grup dersleri.', '{Y} yıldır {D} bölgesinde eğitim.', 'Öğrenciye göre program hazırlayan bir ekip.'],
    amenities: ['📶 Wi-Fi', '📚 Kaynak kitaplık', '☕ Çay'],
    hours: [['Her gün: 10:00 - 21:00', 10, 21]],
    step: 60,
    staff: { titles: ['Matematik Öğretmeni', 'İngilizce Öğretmeni', 'Fizik Öğretmeni', 'Rehber Öğretmen'] },
    reviews: ['Netlerim gözle görülür arttı.', 'Hoca çok sabırlı.', 'Ödev takibi çok iyi.', 'Saatler esnek, rahat ayarladık.'],
  },
  consulting: {
    names: ['{D} Hukuk Bürosu', '{D} Mali Müşavirlik', '{D} Danışmanlık', '{D} Kariyer Danışmanlığı', '{D} Emlak Danışmanlık', '{D} Vize Danışmanlığı'],
    services: [['İlk Görüşme (30 dk)', 600, 30, 'Durum değerlendirmesi.'], ['Hukuki Danışmanlık (60 dk)', 1500, 60, 'Dosya incelemesi ve görüş.'], ['Vergi Danışmanlığı', 1000, 45, 'Beyanname ve vergi soruları.'], ['Kariyer Görüşmesi', 800, 60, 'CV ve görüşme hazırlığı.'], ['Online Görüşme', 700, 45, 'Görüntülü görüşme.']],
    summaries: ['Konuyu sade bir dille anlattılar.', 'Randevuya tam zamanında başladılar.', 'Ücret önceden net söylendi.', 'Takibi düzenli yapıyorlar.'],
    about: ['{Y} yıldır {D} bölgesinde danışmanlık.', 'Bireysel ve kurumsal müşterilere hizmet.', 'Yüz yüze ve online görüşme seçenekleri.'],
    amenities: ['☕ İkram', '📶 Wi-Fi', '🅿️ Otopark', '💻 Online görüşme'],
    hours: [['Hafta içi: 09:00 - 18:00', 9, 18]],
    step: 60,
    staff: { titles: ['Avukat', 'Mali Müşavir', 'Danışman'] },
    reviews: ['Çok net ve anlaşılır bir görüşmeydi.', 'Zamanında başladık.', 'Önerileri işime yaradı.', 'Ücreti makuldü.'],
  },
  auto_mechanic: {
    names: ['{D} Oto Servis', '{D} Oto Tamir', '{M} Usta Oto Tamir', '{D} Oto Elektrik', '{D} Fren ve Mekanik', '{D} Lastik ve Rot Balans', '{M} Usta Motor'],
    services: [['Periyodik Bakım', 2500, 90, 'Yağ ve filtre değişimi, kontrol.'], ['Arıza Tespiti', 600, 30, 'Bilgisayarlı arıza okuma.'], ['Fren Balatası Değişimi', 1800, 60, 'Ön ya da arka balata.'], ['Rot Balans', 700, 45, 'Ön düzen ayarı.'], ['Akü Kontrolü', 200, 15, 'Test ve şarj kontrolü.']],
    summaries: ['Arızayı hızlı buldular, fiyatı önceden söylediler.', 'Usta dürüst, gereksiz parça değiştirmiyor.', 'İşi zamanında teslim ettiler.', 'Fiyatlar sanayi ortalamasında.'],
    about: ['{Y} yıllık usta {M} ve ekibi.', 'Mekanik, elektrik ve periyodik bakım.', 'Tüm marka binek araçlara servis.'],
    amenities: ['☕ Çay', '🅿️ Araç park alanı', '💳 Kartla ödeme', '🧾 Faturalı işlem'],
    hours: [['Pazartesi - Cumartesi: 08:30 - 18:30', 8.5, 18.5]],
    step: 60,
    staff: { titles: ['Usta', 'Oto Elektrikçi', 'Kalfa'] },
    reviews: ['Usta çok dürüst.', 'Araç söz verilen saatte hazırdı.', 'Fiyatı önceden net söylediler.', 'Biraz bekledim ama iş temiz.'],
  },
  car_wash: {
    names: ['{D} Oto Yıkama', '{D} Oto Kuaför', 'Köpük Oto Yıkama {D}', '{D} Detaylı Temizlik', 'Parlak Oto {D}', '{D} Buharlı Yıkama'],
    services: [['İç Dış Yıkama', 400, 40, 'Köpüklü dış yıkama ve süpürge.'], ['Detaylı İç Temizlik', 1500, 120, 'Koltuk ve döşeme temizliği.'], ['Pasta Cila', 2500, 180, 'Boya yenileme ve cila.'], ['Motor Yıkama', 300, 20, 'Buharlı motor yıkama.'], ['Seramik Kaplama', 6000, 300, 'Uzun süreli boya koruma.']],
    summaries: ['Araç pırıl pırıl oldu, iç temizlik çok iyi.', 'Hızlı ve özenli çalışıyorlar.', 'Bekleme salonu rahat, çay ikramı var.', 'Fiyatlar makul.'],
    about: ['Oto yıkama ve detaylı temizlik.', '{Y} yıldır {D} bölgesinde hizmet.', 'Randevulu gelene bekleme yok.'],
    amenities: ['☕ Bekleme salonu', '📶 Wi-Fi', '💳 Kartla ödeme'],
    hours: [['Her gün: 08:00 - 20:00', 8, 20]],
    step: 30,
    reviews: ['Araç tertemiz oldu.', 'Koltuklar ilk günkü gibi.', 'Hızlı teslim ettiler.', 'Biraz bekledim ama sonuç güzel.'],
  },
};

// İl büyüklüğüne göre her kategoride kaç işletme
const PER_CATEGORY: Record<string, number> = { İstanbul: 8, Ankara: 7, İzmir: 5, Bursa: 4, Antalya: 4 };
const PRICE_FACTOR: Record<string, number> = { İstanbul: 1.35, Ankara: 1.15, İzmir: 1.15, Bursa: 1.1, Antalya: 1.1 };

function fill(text: string, ctx: Record<string, string>): string {
  return text.replace(/\{([A-Z])\}/g, (_, k) => ctx[k] ?? '');
}

function slotsFor(r: Rng, open: number, close: number, step: number, closedSunday: boolean) {
  const out: Record<string, string[]> = {};
  for (let day = 0; day < 7; day++) {
    const date = new Date();
    date.setDate(date.getDate() + day);
    if (closedSunday && date.getDay() === 0) continue;
    const times: string[] = [];
    for (let t = Math.ceil(open * 2) / 2; t <= close - step / 60; t += step / 60) {
      if (r.next() < 0.45) times.push(`${String(Math.floor(t) % 24).padStart(2, '0')}:${t % 1 ? '30' : '00'}`);
    }
    if (times.length) out[isoDay(day)] = times.slice(0, 8);
  }
  return out;
}

function makeBusiness(p: Province, cat: string, n: number, used: Set<string>): Business {
  const tpl = T[cat];
  const r = rng(`${p.plate}-${cat}-${n}`);
  const district = p.districts[(n + p.plate) % p.districts.length];
  const D = district === 'Merkez' ? p.name : district;
  const ctx = { F: r.pick(FEMALE), M: r.pick(MALE), S: r.pick(SURNAME), D, C: p.name, Y: String(r.int(3, 28)) };
  let name = fill(r.pick(tpl.names), ctx);
  for (let i = 0; used.has(`${p.name}|${name}`) && i < 8; i++) {
    ctx.F = r.pick(FEMALE);
    ctx.M = r.pick(MALE);
    ctx.S = r.pick(SURNAME);
    name = fill(r.pick(tpl.names), ctx);
  }
  if (used.has(`${p.name}|${name}`)) name = `${name} ${n + 1}`;
  used.add(`${p.name}|${name}`);

  const factor = (PRICE_FACTOR[p.name] ?? (p.metro ? 1 : 0.85)) * (0.88 + r.next() * 0.3);
  const picked = r.some(tpl.services, Math.min(tpl.services.length, r.int(3, 4))).sort((a, b) => tpl.services.indexOf(a) - tpl.services.indexOf(b));
  const services: BusinessService[] = picked.map(([sName, price, minutes, description], i) => ({
    id: `s-${p.plate}-${cat}-${n}-${i}`,
    name: sName,
    price: roundPrice(price * factor),
    durationMinutes: minutes,
    description,
  }));
  const priceRange = factor > 1.15 ? '₺₺₺' : factor < 0.92 ? '₺' : '₺₺';

  const [hoursLabel, open, close] = r.pick(tpl.hours);
  const center = DISTRICT_COORDS[`${p.name}|${district}`] || [p.lat + (r.next() - 0.5) * 0.05, p.lng + (r.next() - 0.5) * 0.05];
  const rating = Math.round((3.9 + Math.pow(r.next(), 0.6) * 1.0) * 10) / 10;
  const reviewCount = Math.round(6 + Math.pow(r.next(), 2.2) * 480);

  const staffList: StaffMember[] | undefined = tpl.staff
    ? Array.from({ length: r.int(2, 3) }, (_, i) => ({
        id: `st-${p.plate}-${cat}-${n}-${i}`,
        name: `${tpl.staff!.female ? r.pick(FEMALE) : r.next() < 0.5 ? r.pick(FEMALE) : r.pick(MALE)} ${r.pick(SURNAME)}`,
        title: r.pick(tpl.staff!.titles),
        avatarUrl: '',
        rating: Math.round((4.3 + r.next() * 0.7) * 10) / 10,
      }))
    : undefined;

  const reviews: ReviewItem[] = r.some(tpl.reviews, 3).map((comment, i) => ({
    id: `rv-${p.plate}-${cat}-${n}-${i}`,
    userName: `${r.next() < 0.5 ? r.pick(FEMALE) : r.pick(MALE)} ${r.pick(SURNAME)[0]}.`,
    source: 'bookly_internal',
    rating: Math.min(5, Math.max(3, Math.round(rating + (r.next() - 0.4)))),
    date: WHEN[Math.min(WHEN.length - 1, i * 2 + r.int(0, 1))],
    comment,
  }));

  return {
    id: `g${p.plate}-${cat}-${n + 1}`,
    name,
    categoryId: cat,
    rating: Math.min(5, rating),
    reviewCount,
    location: `${district}, ${p.name}`,
    address: `${r.pick(STREETS)} No: ${r.int(1, 120)}, ${district}/${p.name}`,
    workingHours: hoursLabel,
    priceRange,
    imageUrl: '',
    verified: true,
    verificationStatus: 'approved',
    coordinates: {
      lat: Math.round((center[0] + (r.next() - 0.5) * 0.024) * 10000) / 10000,
      lng: Math.round((center[1] + (r.next() - 0.5) * 0.03) * 10000) / 10000,
      district,
      distanceKm: Math.round((0.4 + r.next() * 7) * 10) / 10,
    },
    aiSummary: r.pick(tpl.summaries),
    aboutText: fill(r.pick(tpl.about), ctx),
    amenities: r.some(tpl.amenities, r.int(2, Math.min(4, tpl.amenities.length))),
    services,
    staffList,
    reviews,
    availableSlots: slotsFor(r, open, close, tpl.step, hoursLabel.startsWith('Pazartesi - Cumartesi') || hoursLabel.startsWith('Hafta içi')),
    documents: [],
    isOpenForBooking: true,
  } as Business;
}

/** Tüm illerdeki üretilmiş işletmeler (her kategori için il büyüklüğüne göre 2–8 işletme). */
export function generateBusinesses(): Business[] {
  const out: Business[] = [];
  const used = new Set<string>();
  for (const p of PROVINCES) {
    const count = PER_CATEGORY[p.name] ?? (p.metro ? 3 : 2);
    for (const cat of Object.keys(T)) {
      for (let n = 0; n < count; n++) out.push(makeBusiness(p, cat, n, used));
    }
  }
  return out;
}

/** Kayıt ve işletme formlarındaki il/ilçe listesi */
export const PROVINCE_NAMES = PROVINCES.map((p) => p.name).sort((a, b) => a.localeCompare(b, 'tr'));
