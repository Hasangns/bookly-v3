/**
 * Örnek yorumlar: siteyle gelen kurgusal işletmelerin sayfaları boş görünmesin diye eklenir.
 * Hepsi sitede "Örnek değerlendirme" etiketiyle gösterilir; gerçek müşteri yorumu gibi sunulmaz.
 * "~" ile başlayan satırlar karışık (3-4 yıldız) yorumlardır.
 */
import type { ReviewItem } from '../types';

const GENERAL = [
  'Randevu saatine tam uydular, hiç beklemedim.',
  'Online randevu almak çok pratik oldu, telefonla uğraşmadım.',
  'Çalışanlar güler yüzlü ve ilgiliydi.',
  'Fiyat performans olarak gayet iyi.',
  'Ortam temiz ve düzenliydi.',
  'İkinci kez geldim, yine memnun kaldım.',
  'Arkadaşıma da tavsiye ettim.',
  'Hizmetten çok memnun kaldım, tekrar geleceğim.',
  '~Hizmet iyiydi ama biraz bekledim.',
  '~Genel olarak iyi, fiyatlar biraz yüksek.',
  '~Park yeri bulmak zor, onun dışında sorun yok.',
  '~Hafta sonu kalabalıktı, hafta içi gelmek daha iyi.',
];

const BY_CATEGORY: Record<string, string[]> = {
  hair: ['Kesim tam istediğim gibi oldu, yüzüme çok yakıştı.', 'Renk danışmanlığı çok faydalıydı.', 'Fönüm iki gün boyunca bozulmadı.', 'Keratin sonrası saçlarım ipek gibi.', 'Düğün saçım çok beğenildi.', '~Boya güzel oldu ama işlem uzun sürdü.'],
  barber: ['Sakal tıraşı çok temiz oldu.', 'Usta işini biliyor, kesim çok düzgün.', 'Sıcak havlu ile tıraş harikaydı.', 'Çocuğumun saçını da sabırla kestiler.', '~Kesim güzel ama biraz acele ettiler.'],
  nail: ['Kalıcı oje üç hafta boyunca hiç kalkmadı.', 'Hijyene çok dikkat ediyorlar.', 'Nail art tam gösterdiğim fotoğraftaki gibi oldu.', 'Pedikür sonrası ayaklarım çok rahatladı.', '~Sonuç güzel ama randevu biraz gecikti.'],
  makeup: ['Makyajım gece boyunca dağılmadı.', 'Kaş tasarımı yüzüme çok uydu.', 'Doğal bir görünüm istedim, tam öyle oldu.', 'Kirpik lifting sonucu çok güzel.', '~Güzel oldu ama fiyat biraz yüksek.'],
  spa: ['Masajdan sonra bütün gerginliğim geçti.', 'Terapist baskıyı sorarak ayarladı.', 'Hamam ve kese çok iyiydi.', 'Sessiz ve huzurlu bir ortam.', 'Aromaterapi masajı harikaydı.', '~Masaj iyiydi ama oda biraz soğuktu.'],
  fitness: ['Eğitmenler çok ilgili ve bilgili.', 'Pilates dersleri duruşuma çok iyi geldi.', 'Aletler bakımlı ve temiz.', 'Grup dersleri motive edici.', 'Yoga hocası çok sabırlı.', '~Akşam saatlerinde salon kalabalık oluyor.'],
  pet: ['Köpeğim çok rahat etti, sakin davrandılar.', 'Kedimin tıraşı çok temiz oldu.', 'Veteriner her şeyi detaylı anlattı.', 'Aşı takvimini hatırlattılar, çok iyi.', '~İyi ilgilendiler ama biraz bekledik.'],
  workshop: ['Seramik atölyesi çok keyifliydi.', 'Eğitmen her adımı sabırla gösterdi.', 'İlk kez yaptım ama çok güzel bir eser çıktı.', 'Arkadaşlarla gitmek için harika bir etkinlik.', '~Keyifliydi ama malzeme biraz azdı.'],
  restaurant: ['Yemekler çok lezzetliydi, porsiyonlar doyurucu.', 'Rezervasyonla gittik, masamız hazırdı.', 'Servis hızlı ve özenliydi.', 'Tatlıları mutlaka deneyin.', 'Manzarası ve atmosferi çok güzel.', '~Yemekler güzel ama servis biraz yavaştı.'],
  cafe: ['Kahveleri çok iyi, çalışmak için ideal.', 'Priz ve Wi-Fi sorunsuz.', 'Sakin bir ortam, ders çalışmak için güzel.', 'Tatlıları taze ve lezzetli.', '~Güzel ama öğlen saatlerinde kalabalık.'],
  health: ['Doktor çok ilgiliydi, her şeyi anlattı.', 'Randevu saatinde muayeneye alındım.', 'Diş temizliği hiç acıtmadı.', 'Klinik çok temiz ve modern.', 'Tedavi süreci net şekilde planlandı.', '~İyi ama ücretler biraz yüksek.'],
  sports: ['Saha zemini çok iyi durumda.', 'Soyunma odaları temiz.', 'Online rezervasyon çok kolay oldu.', 'Işıklandırma akşam maçları için yeterli.', '~Saha güzel ama otopark küçük.'],
  tutoring: ['Hoca konuları çok anlaşılır anlatıyor.', 'Deneme sınavlarında netlerim arttı.', 'Ders programı ihtiyacıma göre ayarlandı.', 'Sabırlı ve motive edici bir öğretmen.', '~Dersler iyi ama saatler biraz kısıtlı.'],
  consulting: ['Sorularıma açık ve net cevaplar aldım.', 'Süreci baştan sona anlattılar.', 'Randevu saatine tam uydular.', 'Profesyonel ve güven veren bir ofis.', '~Faydalı oldu ama ikinci görüşmeyi beklemek gerekti.'],
  auto_mechanic: ['Arızayı hızlıca buldular, fiyat söyledikleri gibiydi.', 'Parçaları değiştirmeden önce bilgi verdiler.', 'Bakım zamanında teslim edildi.', 'Dürüst ve işini bilen bir usta.', '~İşçilik iyi ama teslim bir gün gecikti.'],
  car_wash: ['Araç içi temizlik çok detaylıydı.', 'Pasta cila sonrası araba yeni gibi oldu.', 'Randevulu gittiğim için hiç beklemedim.', 'Koltuk yıkama harika oldu.', '~Dış yıkama iyi ama iç temizlikte eksik kaldı.'],
};

const FIRST = ['Ayşe', 'Elif', 'Zeynep', 'Merve', 'Selin', 'Esra', 'Derya', 'Ece', 'İrem', 'Burcu', 'Gizem', 'Damla', 'Mehmet', 'Ahmet', 'Ali', 'Murat', 'Emre', 'Burak', 'Cem', 'Onur', 'Kerem', 'Can', 'Deniz', 'Ozan'];
const LAST = ['Y', 'K', 'D', 'Ş', 'Ç', 'Ö', 'A', 'T', 'B', 'E', 'G', 'S'];
const WHEN = ['3 gün önce', '5 gün önce', '1 hafta önce', '2 hafta önce', '3 hafta önce', '1 ay önce', '2 ay önce', '3 ay önce'];

/** İşletme kimliğinden her seferinde aynı sırayı veren küçük bir sayı üreteci */
function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** İşletmenin mevcut yorumlarına ek örnek yorumlar üretir (toplam 6-12 olacak kadar). */
export function extraSampleReviews(id: string, categoryId: string, baseRating: number, existing: ReviewItem[]): ReviewItem[] {
  const r = rng(id);
  const target = 6 + Math.floor(r() * 7);
  const need = Math.max(0, target - existing.length);
  if (!need) return [];
  const used = new Set(existing.map((x) => x.comment));
  const pool = [...(BY_CATEGORY[categoryId] || []), ...GENERAL].filter((c) => !used.has(c.replace(/^~/, '')));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const base = baseRating > 0 ? baseRating : 4.5;
  return pool.slice(0, need).map((line, i) => {
    const mixed = line.startsWith('~');
    const rating = mixed ? 3 + Math.floor(r() * 2) : Math.min(5, Math.max(4, Math.round(base + (r() - 0.35))));
    return {
      id: `sx-${id}-${i}`,
      userName: `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}.`,
      source: 'sample' as const,
      rating,
      date: WHEN[Math.min(WHEN.length - 1, Math.floor((i / need) * WHEN.length))],
      comment: mixed ? line.slice(1) : line,
    };
  });
}
