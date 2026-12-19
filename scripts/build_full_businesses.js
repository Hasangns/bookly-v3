const fs = require('fs');
const path = require('path');

const categories = [
  { id: 'restaurant', label: 'Restoran', img: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&h=500&fit=crop' },
  { id: 'cafe', label: 'Kafe & Coworking', img: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&h=500&fit=crop' },
  { id: 'auto_mechanic', label: 'Oto Sanayi & Tamir', img: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=800&h=500&fit=crop' },
  { id: 'car_wash', label: 'Oto Yıkama & Detailing', img: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=800&h=500&fit=crop' },
  { id: 'health', label: 'Sağlık & Diş Kliniği', img: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=800&h=500&fit=crop' },
  { id: 'sports', label: 'Halı Saha & Kort', img: 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=800&h=500&fit=crop' },
  { id: 'tutoring', label: 'Özel Ders & Koçluk', img: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&h=500&fit=crop' },
  { id: 'hair', label: 'Kuaför & Saç Tasarım', img: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&h=500&fit=crop' },
  { id: 'barber', label: 'Erkek Berberi & Bakım', img: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&h=500&fit=crop' },
  { id: 'spa', label: 'Masaj & Termal Spa', img: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=500&fit=crop' },
  { id: 'fitness', label: 'Fitness & Reformer Pilates', img: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=800&h=500&fit=crop' },
  { id: 'nail', label: 'Tırnak & Rus Manikürü', img: 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=800&h=500&fit=crop' },
  { id: 'pet', label: 'Pet Kuaför & Veteriner', img: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=800&h=500&fit=crop' },
  { id: 'workshop', label: 'Seramik & Sanat Atölyesi', img: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800&h=500&fit=crop' },
  { id: 'consulting', label: 'Hukuk & Kariyer Danışmanlığı', img: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&h=500&fit=crop' }
];

const locations = [
  { city: 'Ankara', dist: 'Çankaya', addr: 'Tunalı Hilmi Cad. No: 42 Çankaya, Ankara', lat: 39.9042, lng: 32.8597 },
  { city: 'İstanbul', dist: 'Kadıköy', addr: 'Bağdat Cad. No: 120 Kadıköy, İstanbul', lat: 40.9822, lng: 29.0512 },
  { city: 'İstanbul', dist: 'Beşiktaş', addr: 'Cevdetpaşa Cad. No: 51 Bebek, İstanbul', lat: 41.0762, lng: 29.0432 },
  { city: 'İzmir', dist: 'Alsancak', addr: 'Kıbrıs Şehitleri Cad. No: 88 Alsancak, İzmir', lat: 38.4382, lng: 27.1422 },
  { city: 'Ankara', dist: 'Bilkent', addr: 'Bilkent Center No: 12 Çankaya, Ankara', lat: 39.8712, lng: 32.7512 },
  { city: 'Bursa', dist: 'Nilüfer', addr: 'FSM Bulvarı No: 54 Nilüfer, Bursa', lat: 40.2182, lng: 28.9812 },
  { city: 'Antalya', dist: 'Muratpaşa', addr: 'Lara Cad. No: 210 Muratpaşa, Antalya', lat: 36.8842, lng: 30.6842 },
  { city: 'Ankara', dist: 'Çayyolu', addr: 'Park Cad. No: 33 Çankaya, Ankara', lat: 39.8812, lng: 32.7012 },
  { city: 'Eskişehir', dist: 'Tepebaşı', addr: 'İsmet İnönü-1 Cad. No: 45 Tepebaşı, Eskişehir', lat: 39.7812, lng: 30.5142 },
  { city: 'İstanbul', dist: 'Nişantaşı', addr: 'Abdi İpekçi Cad. No: 28 Nişantaşı, İstanbul', lat: 41.0502, lng: 28.9932 }
];

const brandPrefixes = [
  'Royal VIP', 'Grand Premium', 'Modern Star', 'ProMaster', 'Atelier',
  'Elite Gold', 'Studio Nova', 'Merkez', 'Doğal Yaşam', 'Master Club'
];

const serviceTemplates = {
  restaurant: [
    ['Özel Masa Rezervasyonu (2-4 Kişi)', 250, 120, 'Ayrılmış özel masa ve karşılama ikramı.'],
    ['Şefin Özel Gurme Tadım Menüsü', 1250, 90, 'Başlangıç mezesi, ana yemek ve tatlı ziyafeti.']
  ],
  cafe: [
    ['Sessiz Çalışma Locası (2 Saat)', 120, 120, 'Prizli ergonomik masa + 1 adet Filtre Kahve.'],
    ['Grup Toplantı Odası (4 Kişilik)', 350, 60, 'Ekran ve sıcak içecek ikramı ile ayrılmış oda.']
  ],
  auto_mechanic: [
    ['Periyodik Yağ & Filtre Bakım Paketi', 1850, 45, 'Motor yağı ve 3 filtre değişimi + genel kontrol.'],
    ['Bilgisayarlı Arıza Tespiti & Ekspertiz', 600, 30, 'Tüm beyin ve sensör arıza kodlarının taranması.']
  ],
  car_wash: [
    ['VIP Detaylı İç & Dış Cilalı Yıkama', 450, 45, 'Köpüklü yıkama, jant temizliği ve cila uygulaması.'],
    ['Buharlı Koltuk & Tavan Detaylı Temizlik', 1500, 90, 'Buharla leke çıkarma ve ozon sterilizasyonu.']
  ],
  health: [
    ['Diş Taşı Temizliği & Polisaj Bakımı', 750, 35, 'Ultrasonik cihazla tartar temizliği ve polisaj.'],
    ['Lazerle Ofis Tipi Diş Beyazlatma', 2800, 60, 'Tek seansta 3-4 tona kadar kalıcı beyazlatma.']
  ],
  sports: [
    ['1 Saatlik Kapalı Halı Saha Maçı (7x7)', 1500, 60, 'Saha, yelekler, maç topu ve HD video kaydı.'],
    ['1 Saatlik Tenis & Padel Kortu Kiralama', 600, 60, 'Aydınlatmalı akrilik zemin kort rezervasyonu.']
  ],
  tutoring: [
    ['Birebir Matematik / Fen Özel Dersi (60 dk)', 700, 60, 'Konu anlatımı ve yeni nesil soru çözümü.'],
    ['Haftalık Birebir Sınav Koçluğu & Planlama', 500, 45, 'Soru hedefi, deneme analizi ve kaynak takibi.']
  ],
  hair: [
    ['Tasarım Saç Kesimi & Yıkama & Fön', 450, 45, 'Kişiye özel yüz tipine uygun saç kesimi.'],
    ['Ombre & Sombre Renklendirme', 2400, 180, 'Doğal geçişli renklendirme ve Olaplex koruma.']
  ],
  barber: [
    ['Özel Fade Saç Kesimi & Yıkama', 380, 40, 'Kafa yapısına uygun sıfırlama saç kesimi.'],
    ['Sıcak Havlu Kompresli Sakal Tıraşı', 250, 30, 'Buharlı ustura tıraşı ve sakal yağı masajı.']
  ],
  spa: [
    ['Klasik Kese & Bol Köpük Masajı (50 dk)', 650, 50, 'Mermer göbek taşında ipek kese ve köpük.'],
    ['Sultan Masajı & Aromatik Yağ Terapisi', 1100, 60, 'Tüm vücut kas gevşetici sıcak yağ masajı.']
  ],
  fitness: [
    ['Birebir Aletli Reformer Pilates (50 dk)', 650, 50, 'Kişiye özel esneklik ve omurga güçlendirme.'],
    ['Kişisel Antrenör (PT) Birebir Fitness', 750, 50, 'Fonksiyonel güç ve yağ yakımı antrenmanı.']
  ],
  nail: [
    ['Kuru Rus Manikürü & Kalıcı Oje', 550, 60, 'Kombine medikal manikür ve 4 hafta kalıcı oje.'],
    ['Jel Tırnak Uzatma & Nail Art Tasarımı', 950, 90, 'Şablon jel uzatma ve el çizimi nail art.']
  ],
  pet: [
    ['Anestezisiz Kedi/Köpek Makas Tıraşı', 650, 45, 'Stresten uzak profesyonel tüy kesimi.'],
    ['Ozonlu SPA Jakuzi Banyosu & Tırnak Kesimi', 500, 40, 'Pati altı tüy alma ve kulak temizliği.']
  ],
  workshop: [
    ['Torna Başında Seramik Kupa Atölyesi', 650, 120, 'Kendi kupanı tasarlama ve fırınlama.'],
    ['Tuval Üzerine Akrilik Resim & Şövale', 600, 120, '2 saatte tamamlanan tuval tablosu.']
  ],
  consulting: [
    ['Hukuki & Kariyer Danışmanlığı (50 dk)', 1200, 50, 'Birebir yetkinlik analizi ve strateji görüşmesi.'],
    ['Sözleşme & Şirket Kuruluş Danışmanlığı', 1500, 60, 'Vergi teşvikleri ve resmi süreç planlaması.']
  ]
};

let allBusinesses = [];

categories.forEach(cat => {
  for (let i = 0; i < 10; i++) {
    const loc = locations[i];
    const prefix = brandPrefixes[i];
    const bizId = ${cat.id}-;
    const bizName = ${prefix}  ();
    const templates = serviceTemplates[cat.id] || serviceTemplates['restaurant'];

    const services = [
      {
        id: s--1,
        name: templates[0][0],
        price: templates[0][1],
        durationMinutes: templates[0][2],
        description: ${bizName} bünyesinde sunulan 
      },
      {
        id: s--2,
        name: templates[1][0],
        price: templates[1][1],
        durationMinutes: templates[1][2],
        description: ${bizName} kalitesiyle 
      }
    ];

    allBusinesses.push({
      id: bizId,
      name: bizName,
      categoryId: cat.id,
      rating: parseFloat((4.7 + (i % 3) * 0.1).toFixed(1)),
      reviewCount: 140 + i * 42,
      location: ${loc.dist}, ,
      address: loc.addr,
      phone: +90 ()   ,
      workingHours: 'Pzt - Cmt: 09:00 - 21:00',
      aboutText: ${bizName},   bölgesinde alanında uzman ekibiyle randevulu ve garantili hizmet vermektedir.,
      priceRange: templates[0][1] > 1000 ? '₺₺₺' : templates[0][1] > 400 ? '₺₺' : '₺',
      imageUrl: cat.img,
      verified: true,
      verificationStatus: 'approved',
      coordinates: {
        lat: parseFloat((loc.lat + (i * 0.003)).toFixed(4)),
        lng: parseFloat((loc.lng + (i * 0.003)).toFixed(4)),
        district: loc.dist,
        distanceKm: parseFloat((1.0 + (i * 0.5)).toFixed(1))
      },
      aiSummary: ${bizName}, müşteri memnuniyeti, randevu sadakati ve hijyen standartlarıyla yüksek puan almaktadır.,
      amenities: ['🅿️ Otopark', '☕ İkram', '📶 Wi-Fi', '❄️ Klima'],
      services: services,
      availableSlots: {
        '2026-08-27': ['09:00', '10:30', '13:00', '14:30', '16:00', '17:30', '19:00']
      },
      documents: [],
      reviews: []
    });
  }
});

const tsFile = import { Business } from '@/types';\n\nexport const allMassiveBusinesses: Business[] = ;\n;

fs.writeFileSync(path.join(__dirname, '../data/allMassiveBusinesses.ts'), tsFile, 'utf8');
console.log(Successfully generated  businesses across 15 categories (10 per category)!);
