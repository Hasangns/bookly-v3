const fs = require('fs');
const path = require('path');

const sectors = [
  {
    id: 'restaurant',
    names: [
      ['Urla Bağ Yolu Gurme Restoran', 'Urla, İzmir', 'Kuşçular Köyü No: 8', '+90 (232) 754 11 22', '2 Kişilik Gün Batımı Masa Rezervasyonu', 250, 'Şefin Ege Tadım Menüsü', 1450, 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&h=500&fit=crop'],
      ['Lucca Lounge & Bosphorus Dining', 'Beşiktaş, İstanbul', 'Cevdetpaşa Cad. No: 51 Bebek', '+90 (212) 257 12 00', 'Akşam Yemeği Masa Rezervasyonu', 300, 'Trüflü Risotto & Şarap', 950, 'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?w=800&h=500&fit=crop'],
      ['Trilye Balık & Deniz Mahsulleri', 'GOP, Ankara', 'Kuleli Cad. No: 32 Çankaya', '+90 (312) 447 12 00', 'VIP Masa Rezervasyonu', 400, 'Tuzda Levrek & Meze Ziyafeti', 1600, 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&h=500&fit=crop'],
      ['Tavacı Recep Usta Park Vadi', 'Çankaya, Ankara', 'Dikmen Vadisi Park Vadi Evleri', '+90 (312) 442 29 00', 'Aile Masası Rezervasyonu', 200, 'Özel Sac Tava Menüsü', 850, 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&h=500&fit=crop'],
      ['Karaköy Tarihi Lokantası', 'Kadıköy, İstanbul', 'Kemankeş Cad. No: 37', '+90 (212) 292 44 55', 'Geleneksel Masa Rezervasyonu', 250, 'Hünkar Beğendi Menüsü', 780, 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800&h=500&fit=crop'],
      ['Kebapçı İskender Tarihi Ahşap Konak', 'Osmangazi, Bursa', 'Ünlü Cad. No: 7', '+90 (224) 221 46 15', 'Öncelikli Masa Sırası', 100, '1.5 Porsiyon Tereyağlı İskender', 520, 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&h=500&fit=crop'],
      ['7 Mehmet Restoran & Bahçe', 'Muratpaşa, Antalya', 'Atatürk Kültür Parkı İçi', '+90 (242) 238 52 00', 'Teras Masa Rezervasyonu', 300, 'Kuzu Tandır Gurme Tadım', 1100, 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=800&h=500&fit=crop'],
      ['Sunset Grill & Bar Ulus', 'Beşiktaş, İstanbul', 'Kuruçeşme Parkı İçi Ulus', '+90 (212) 287 03 57', 'Romantik Masa Rezervasyonu', 500, 'Premium Sushi Platter (24 Parça)', 1850, 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800&h=500&fit=crop'],
      ['Ciğerci Bedo & Kebap Sarayı', 'Seyhan, Adana', 'Ziyapaşa Bulvarı No: 44', '+90 (322) 458 11 00', 'Akşam Masa Rezervasyonu', 150, 'Kuzu Ciğer Şiş & Zırh Kebabı', 440, 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=800&h=500&fit=crop'],
      ['Kafkasör Gurme Karadeniz Mutfağı', 'Ortahisar, Trabzon', 'Uzun Sokak No: 18', '+90 (462) 326 77 88', 'Serpme Karadeniz Kahvaltı Masası', 650, 'Akçaabat Köfte Menüsü', 380, 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=800&h=500&fit=crop']
    ]
  },
  {
    id: 'cafe',
    names: [
      ['Miko Coffee Roastery & Çalışma Alanı', 'Tunalı, Ankara', 'Tunalı Hilmi Cad. Bülten Sok. No: 14', '+90 (312) 468 00 11', 'Sessiz Çalışma Locası (2 Saat)', 120, 'Grup Toplantı Odası (1 Saat)', 350, 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&h=500&fit=crop'],
      ['Federal Coffee Company & Roastery', 'Şişli, İstanbul', 'Küçük Hendek Cad. No: 35 Galata', '+90 (212) 245 09 03', 'Freelancer Çalışma Masası (3 Saat)', 180, 'V60 Demleme & Cheesecake', 210, 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&h=500&fit=crop'],
      ['Petra Roasting Co. Gayrettepe', 'Beşiktaş, İstanbul', 'Hoşsohbet Sok. Panorama Sitesi No: 1', '+90 (212) 356 10 53', 'Özel Toplantı Masası (2 Saat)', 400, 'Barista Tadım Seansı', 320, 'https://images.unsplash.com/photo-1498804103079-a6351b050096?w=800&h=500&fit=crop'],
      ['Baristocrat 3rd Wave Cafe', 'Alsancak, İzmir', '1448. Sok. No: 12', '+90 (232) 463 33 22', 'Bireysel Çalışma Masası (2 Saat)', 110, 'Kahvaltı & Kahve Kombosu', 260, 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800&h=500&fit=crop'],
      ['Kronotrop Coffee Bar & Academy', 'Nişantaşı, İstanbul', 'Prof. Dr. Orhan Ersek Sok. No: 18', '+90 (212) 240 10 20', 'Üst Kat Sessiz Çalışma (2 Saat)', 130, 'Latte Art Atölyesi', 600, 'https://images.unsplash.com/photo-1507133750040-3a4f5bd86e8e?w=800&h=500&fit=crop'],
      ['Espressolab Roastery Campus', 'Maslak, İstanbul', 'Dereboyu Cad. No: 8 Sarıyer', '+90 (212) 345 99 00', '7/24 Gece Çalışma Masası (4 Saat)', 100, 'Cam Toplantı Odası (2 Saat)', 700, 'https://images.unsplash.com/photo-1521017432531-fbd92d768814?w=800&h=500&fit=crop'],
      ['Coffee Manifesto Moda', 'Kadıköy, İstanbul', 'Güneşli Bahçe Sok. No: 22', '+90 (216) 418 55 66', 'Bahçe Çalışma Masası (2 Saat)', 100, 'Nitro Cold Brew & Kek', 190, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&h=500&fit=crop'],
      ['Roast and Found Specialty Coffee', 'Tepebaşı, Eskişehir', 'İsmet İnönü-1 Cad. No: 45', '+90 (222) 335 12 12', 'Öğrenci Çalışma Masası (3 Saat)', 90, 'Cheesecake & Filtre Kahve', 160, 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=800&h=500&fit=crop'],
      ['Coffeerem Roastery Bilkent', 'Bilkent, Ankara', 'Bilkent Center AVM No: 12', '+90 (312) 266 44 55', 'Teras Masası Rezervasyonu (2 Saat)', 120, 'Geisha Çekirdeği Özel Demleme', 290, 'https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=800&h=500&fit=crop'],
      ['Coffee Department Balat', 'Şişli, İstanbul', 'Kürkçü Çeşmesi Sok. No: 5', '+90 (212) 521 44 11', 'Pencere Önü Masası (2 Saat)', 110, 'Aeropress Demleme & Kurabiye', 175, 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&h=500&fit=crop']
    ]
  },
  {
    id: 'auto_mechanic',
    names: [
      ['Şaşmaz ProMaster Oto Mekanik', 'Şaşmaz Sanayi, Ankara', '2480. Cad. No: 18 Etimesgut', '+90 (312) 278 12 34', 'Periyodik Yağ & Filtre Bakımı', 1850, 'Bilgisayarlı Arıza Tespiti', 600, 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=800&h=500&fit=crop'],
      ['İkitelli Turbo Garage Servis', 'İkitelli Sanayi, İstanbul', 'Bağcılar Güngören Sanayi 12. Blok No: 4', '+90 (212) 549 88 77', 'Turbo Basınç Testi & Revizyon', 800, 'Alt Takım Değişimi', 1200, 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=800&h=500&fit=crop'],
      ['Maslak Bosch Car Service Premium', 'Maslak, İstanbul', 'Atatürk Oto Sanayi 2. Kısım No: 852', '+90 (212) 285 40 40', 'Bosch 40 Nokta Check-Up & Bakım', 2400, 'Klima Gazı Dolumu', 950, 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=800&h=500&fit=crop'],
      ['Ostim Master Dizel & Enjektör', 'Ostim Sanayi, Ankara', 'Ostim OSB 1142. Cad. No: 33', '+90 (312) 385 70 80', 'Dizel Partikül Filtresi (DPF) Yıkama', 1600, 'Enjektör Testi (4 Adet)', 800, 'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?w=800&h=500&fit=crop'],
      ['İzmir 6. Sanayi Motor Works', '6. Sanayi, İzmir', '677. Sok. No: 12 Gaziemir', '+90 (232) 281 90 00', 'Triger Seti & Devirdaim Değişimi', 2800, 'Debriyaj Baskı Balata Değişimi', 2200, 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=800&h=500&fit=crop'],
      ['Bursa Küçük Sanayi Dynamic Oto', 'Küçük Sanayi, Bursa', '45. Blok No: 19 Nilüfer', '+90 (224) 441 55 66', 'Ön Düzen Rot Balans & Muayene', 650, 'Periyodik Yağ & Filtre Bakımı', 1750, 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&h=500&fit=crop'],
      ['Bostancı Uzman Otomotiv & Şanzıman', 'Ataşehir, İstanbul', 'Bostancı Oto Sanayi No: 14', '+90 (216) 574 33 22', 'Şanzıman Yağı & Filtre Değişimi', 3200, 'Mekatronik Arıza Tespiti', 850, 'https://images.unsplash.com/photo-1563720223185-11003d516935?w=800&h=500&fit=crop'],
      ['Antalya Akdeniz Oto Servis', 'Kepez, Antalya', 'Akdeniz Sanayi Sitesi No: 28', '+90 (242) 221 00 11', 'Radyatör Yıkama & Antifriz', 950, 'Periyodik Yağ & Filtre', 1650, 'https://images.unsplash.com/photo-1530046339160-ce3e530c7d2f?w=800&h=500&fit=crop'],
      ['Eskişehir Sanayi Yıldız Oto Elektrik', 'Eskişehir Sanayi, Eskişehir', 'Oto Sanayi 3. Cad. No: 15', '+90 (222) 228 33 44', 'Akü Testi & Şarj Dinamosu Kontrolü', 400, 'Genel Motor Check-Up', 500, 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=800&h=500&fit=crop'],
      ['Kartal Oto Mekanik & Fren Dünyası', 'Maltepe, İstanbul', 'Kartal Oto Sanayi B Blok No: 22', '+90 (216) 389 11 22', 'Fren Diski & Balata Değişimi', 1600, 'Periyodik Bakım Paketi', 1800, 'https://images.unsplash.com/photo-1625047509248-ec889cbff17f?w=800&h=500&fit=crop']
    ]
  },
  {
    id: 'car_wash',
    names: [
      ['Vadi Detailing & Seramik Kaplama', 'Kadıköy, İstanbul', 'Bağdat Cad. No: 120', '+90 (216) 345 67 89', 'VIP Detaylı İç & Dış Yıkama', 450, 'Buharlı Koltuk Temizliği', 1600, 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=800&h=500&fit=crop'],
      ['Batıkent ProWash & Detaylı Yıkama', 'Batıkent, Ankara', 'Gersan Sanayi Girişi No: 5', '+90 (312) 255 88 00', 'Standart İç & Dış Yıkama', 350, 'Detaylı İç Kuaför & Ozonlama', 1400, 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=800&h=500&fit=crop'],
      ['Ataşehir Meguiar’s Auto Detailing', 'Ataşehir, İstanbul', 'Mor Sümbül Sok. No: 9', '+90 (216) 688 10 10', 'Meguiar’s Gold Class Yıkama', 550, 'Deri Koltuk Bakım Kremi', 950, 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=800&h=500&fit=crop'],
      ['Çayyolu Crystal Ceramic & Car Wash', 'Çayyolu, Ankara', '2864. Cad. No: 14', '+90 (312) 240 70 80', 'Cilalı Sünger Yıkama & Jant', 420, 'TPU PPF Kaput Filmi', 7500, 'https://images.unsplash.com/photo-1507136566006-cfc505b114fc?w=800&h=500&fit=crop'],
      ['Alsancak Ceramic Pro & Yıkama', 'Alsancak, İzmir', 'Şair Eşref Bulvarı No: 78', '+90 (232) 464 12 34', 'Express İç & Dış Yıkama', 380, 'Kil Temizliği & Sıvı Cam Wax', 1200, 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=800&h=500&fit=crop'],
      ['Nilüfer VIP Detaylı Yıkama', 'Nilüfer, Bursa', 'FSM Bulvarı No: 54', '+90 (224) 245 88 99', 'VIP İç & Dış Cilalı Yıkama', 400, 'Dielektrik Buharlı Motor Yıkama', 750, 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=800&h=500&fit=crop'],
      ['Lara Buharlı Koltuk & Oto Yıkama', 'Lara, Antalya', 'Lara Cad. No: 210', '+90 (242) 316 44 55', 'Tuz & Kum Arındırma Yıkaması', 450, 'Deri Koltuk UV Koruma', 900, 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=800&h=500&fit=crop'],
      ['Yenimahalle Sonax Car Care', 'Yenimahalle, Ankara', 'İvedik Cad. No: 185', '+90 (312) 344 22 11', 'Sonax Nanoteknoloji Yıkama', 420, 'Far Temizleme & Sararma Giderme', 700, 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=800&h=500&fit=crop'],
      ['Beşiktaş AutoSpa & Detailing', 'Beşiktaş, İstanbul', 'Yıldız Cad. No: 48', '+90 (212) 259 00 88', 'Standart İç & Dış Yıkama', 380, 'Boya Koruma & Cila', 850, 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=800&h=500&fit=crop'],
      ['Bakırköy Express Buharlı Yıkama', 'Bakırköy, İstanbul', 'İncirli Cad. No: 65', '+90 (212) 572 11 22', 'Ekspres İç & Dış Yıkama', 350, 'Buharlı 5 Koltuk Yıkama', 1300, 'https://images.unsplash.com/photo-1601362840469-51e4d8d58785?w=800&h=500&fit=crop']
    ]
  },
  {
    id: 'health',
    names: [
      ['DentModern Ağız & Diş Sağlığı Polikliniği', 'Çankaya, Ankara', 'Atatürk Bulvarı No: 215/3', '+90 (312) 444 33 22', 'Diş Taşı Temizliği & Polisaj', 750, 'Lazer Beyazlatma (Bleaching)', 2800, 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=800&h=500&fit=crop'],
      ['Nişantaşı Estetik Diş & Gülüş Tasarımı', 'Nişantaşı, İstanbul', 'Abdi İpekçi Cad. No: 42', '+90 (212) 230 40 50', '3D Dijital Gülüş Tasarımı', 600, 'Lamine Yaprak Porselen Muayenesi', 500, 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=800&h=500&fit=crop'],
      ['Tunalı Diyet & Fonksiyonel Beslenme', 'Tunalı, Ankara', 'Tunalı Hilmi Cad. No: 98/4', '+90 (312) 428 11 00', 'Detaylı Vücut Analizi & Diyet', 650, 'Aylık 4 Seans Diyet Paketi', 2000, 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800&h=500&fit=crop'],
      ['Kadıköy Fizyoterapi & Manuel Terapi', 'Kadıköy, İstanbul', 'Söğütlüçeşme Cad. No: 85', '+90 (216) 349 70 80', 'Manuel Terapi & Omurga Seansı', 950, 'Klinik Pilates Birebir', 750, 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=500&fit=crop'],
      ['Alsancak Estetik Diş & İmplantoloji', 'Alsancak, İzmir', 'Talatpaşa Bulvarı No: 51', '+90 (232) 421 99 00', 'Ağız Hijyeni & Diş Taşı Temizliği', 700, 'İmplant Muayenesi & Analiz', 400, 'https://images.unsplash.com/photo-1629909615184-74f495363b67?w=800&h=500&fit=crop'],
      ['Çayyolu Göz & Sağlık Kliniği', 'Çayyolu, Ankara', 'Ankaralılar Cad. No: 12', '+90 (312) 241 55 66', 'Kapsamlı Göz Muayenesi', 750, 'Kuru Göz IPL Tedavisi', 1800, 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=800&h=500&fit=crop'],
      ['Bursa Estetik Ağız & Diş Sağlığı', 'Nilüfer, Bursa', 'Akademi Cad. No: 22', '+90 (224) 452 70 00', 'Rutin Diş Taşı Temizliği', 650, 'Zirkonyum Kaplama Muayenesi', 350, 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=800&h=500&fit=crop'],
      ['Lara Diş & Çene Cerrahisi', 'Muratpaşa, Antalya', 'Metin Kasapoğlu Cad. No: 88', '+90 (242) 322 11 00', 'Diş Beyazlatma & Polisaj', 2600, '20lik Diş Cerrahi Muayenesi', 400, 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=800&h=500&fit=crop'],
      ['Kızılay Podoloji & Medikal Ayak Sağlığı', 'Kızılay, Ankara', 'Karanfil Sok. No: 34', '+90 (312) 418 66 77', 'Medikal Ayak Bakımı', 650, 'Batık Tırnak 3TO Tel Sistemi', 900, 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&h=500&fit=crop'],
      ['Beşiktaş Aile & Psikolojik Danışmanlık', 'Beşiktaş, İstanbul', 'Barbaros Bulvarı No: 72', '+90 (212) 261 40 40', 'Bireysel Psikoterapi Seansı', 1200, 'Çift Terapisi Seansı', 1800, 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=500&fit=crop']
    ]
  },
  {
    id: 'sports',
    names: [
      ['Ankara Arena Halı Saha Kompleksi', 'Yenimahalle, Ankara', 'Batı Bulvarı No: 55', '+90 (312) 345 88 99', '1 Saatlik Halı Saha Maçı (7x7)', 1600, 'Tenis Kortu Kiralama (1 Saat)', 600, 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=800&h=500&fit=crop'],
      ['Bosphorus Padel & Tenis Club', 'Ataşehir, İstanbul', 'Meriç Cad. No: 18', '+90 (216) 456 12 12', '1 Saatlik Padel Kortu (4 Kişi)', 1200, 'Antrenörle Tenis Dersi', 900, 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&h=500&fit=crop'],
      ['Alsancak Tenis & Squash Kulübü', 'Alsancak, İzmir', 'Kültürpark İçi', '+90 (232) 421 88 44', '1 Saatlik Toprak Kort', 500, '1 Saatlik Squash Salonu', 450, 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=800&h=500&fit=crop'],
      ['Çayyolu Kapalı Halı Saha Tesisleri', 'Çayyolu, Ankara', '2780. Sok. No: 8', '+90 (312) 240 11 00', '1 Saatlik Kapalı Halı Saha', 1500, 'Turnuva Maçı & Hakem', 2000, 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&h=500&fit=crop'],
      ['Nilüfer Spor Vadisi Halı Saha', 'Nilüfer, Bursa', '312. Sok. No: 14', '+90 (224) 413 00 22', '1 Saatlik Gece Halı Saha', 1400, 'Tenis Kortu Kiralama', 450, 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=800&h=500&fit=crop'],
      ['Florya Sahil Spor Parkı Sahaları', 'Bakırköy, İstanbul', 'Florya Sahil Yolu No: 28', '+90 (212) 663 44 00', '1 Saatlik Açık Halı Saha (8x8)', 1800, 'Basketbol Sahası Kiralama', 600, 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&h=500&fit=crop'],
      ['Konyaaltı Padel & Plaj Voleybolu', 'Konyaaltı, Antalya', 'Akdeniz Bulvarı No: 112', '+90 (242) 229 33 44', '1 Saatlik Padel Kortu', 1000, '1 Saatlik Plaj Voleybolu', 500, 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&h=500&fit=crop'],
      ['Eskişehir Anadolu Halı Saha Kompleksi', 'Tepebaşı, Eskişehir', 'İsmet İnönü-2 Cad. No: 88', '+90 (222) 320 55 66', '1 Saatlik Halı Saha Maçı', 1100, null, 0, 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=800&h=500&fit=crop'],
      ['Kadıköy Squash & Kondisyon', 'Kadıköy, İstanbul', 'Moda Cad. No: 104', '+90 (216) 330 12 12', 'Squash Kortu Kiralama (45 dk)', 400, 'Squash Temel Eğitim Seansı', 750, 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=800&h=500&fit=crop'],
      ['Bilkent Tenis Akademisi & Padel', 'Bilkent, Ankara', 'Cyberpark Yanı No: 5', '+90 (312) 290 88 00', '1 Saatlik Kapalı Tenis Kortu', 700, '1 Saatlik Padel Kortu (4 Kişi)', 1100, 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&h=500&fit=crop']
    ]
  },
  {
    id: 'tutoring',
    names: [
      ['Bilge Akademi YKS & LGS Özel Ders', 'Kızılay, Ankara', 'Meşrutiyet Cad. No: 28', '+90 (312) 417 55 66', 'Birebir Matematik Dersi (60 dk)', 700, 'Haftalık Sınav Koçluğu', 500, 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&h=500&fit=crop'],
      ['Boğaziçi Eğitim & Sınav Koçluğu', 'Beşiktaş, İstanbul', 'Yıldız Cad. No: 12', '+90 (212) 258 70 80', 'İleri Seviye AYT Fizik Dersi', 950, 'Aylık Tam Kapsamlı Koçluk', 2500, 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&h=500&fit=crop'],
      ['ODTÜ’lüler Birebir Fen & Matematik', 'Çankaya, Ankara', 'Cinnah Cad. No: 44', '+90 (312) 439 12 34', 'Geometri & Matematik Dersi', 750, 'AP Calculus / IB Matematik', 1200, 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&h=500&fit=crop'],
      ['Kadıköy İngilizce & IELTS Atölyesi', 'Kadıköy, İstanbul', 'Rıhtım Cad. No: 18', '+90 (216) 338 55 44', 'IELTS Speaking & Writing', 850, 'Akıcı İngilizce Konuşma', 700, 'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=800&h=500&fit=crop'],
      ['Ege Başarı Akademi LGS & YKS', 'Alsancak, İzmir', 'Kıbrıs Şehitleri No: 54', '+90 (232) 464 77 88', 'LGS Yeni Nesil Matematik', 650, 'Hızlı Okuma & Paragraf', 550, 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&h=500&fit=crop'],
      ['Çayyolu Birebir YKS & Fen Atölyesi', 'Çayyolu, Ankara', '1982. Cad. No: 16', '+90 (312) 235 90 00', 'Birebir AYT Kimya / Biyoloji', 700, 'Haftalık Sınav Değerlendirmesi', 400, 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&h=500&fit=crop'],
      ['Nilüfer Sınav Koçluğu Bursa', 'Nilüfer, Bursa', 'Nenehatun Cad. No: 12', '+90 (224) 443 11 00', 'Birebir YKS Matematik', 650, 'Haftalık Koçluk Seansı', 450, 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&h=500&fit=crop'],
      ['Antalya Bilim & Özel Ders', 'Muratpaşa, Antalya', 'Güllük Cad. No: 78', '+90 (242) 244 55 66', 'Birebir TYT / AYT Fizik', 650, null, 0, 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&h=500&fit=crop'],
      ['Eskişehir Derece Kursu', 'Tepebaşı, Eskişehir', 'Üniversite Cad. No: 62', '+90 (222) 330 11 22', 'Birebir Matematik Dersi', 550, null, 0, 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&h=500&fit=crop'],
      ['Bakırköy LGS & YKS Hazırlık', 'Bakırköy, İstanbul', 'İncirli Cad. No: 33', '+90 (212) 571 88 99', 'Birebir Fen / Fizik Dersi', 750, null, 0, 'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=800&h=500&fit=crop']
    ]
  },
  {
    id: 'hair',
    names: [
      ['Nord Atelier Kuaför & Tasarım', 'Çankaya, Ankara', 'Tunalı Hilmi Cad. No: 42/B', '+90 (312) 426 88 90', 'Saç Kesimi & Fön', 450, 'Ombre & Sombre Renklendirme', 2400, 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&h=500&fit=crop'],
      ['Erdem Kıramer Nişantaşı', 'Nişantaşı, İstanbul', 'Teşvikiye Cad. No: 31', '+90 (212) 246 11 00', 'Stilist Saç Kesimi', 850, 'Bebek Sarısı Balyaj', 3800, 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&h=500&fit=crop'],
      ['MOS Kuaför Bebek', 'Beşiktaş, İstanbul', 'Cevdetpaşa Cad. No: 68', '+90 (212) 263 44 55', 'Mikro Kaynak (100 Adet)', 4500, 'Gelin Saçı & Prova', 3200, 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=800&h=500&fit=crop'],
      ['Salon Veysel Alsancak', 'Alsancak, İzmir', 'Gül Sok. No: 18', '+90 (232) 463 88 00', 'Babylights & Kesim', 2100, 'Brezilya Fönü (6 Ay)', 1600, 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=800&h=500&fit=crop'],
      ['By Coşkun Saç Tasarım Çayyolu', 'Çayyolu, Ankara', 'Alacaatlı Cad. No: 48', '+90 (312) 238 55 66', 'Kişiye Özel Kesim & Fön', 500, 'Kérastase Yoğun Bakım', 950, 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&h=500&fit=crop'],
      ['Makas Kuaför Kadıköy Moda', 'Kadıköy, İstanbul', 'Moda Cad. No: 82', '+90 (216) 346 00 11', 'Wolf Cut / Katlı Kesim', 480, 'Pastel Renk Boyama', 2200, 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&h=500&fit=crop'],
      ['Kuaför İlker & Tasarım Nilüfer', 'Nilüfer, Bursa', 'FSM Bulvarı No: 72', '+90 (224) 240 33 44', 'Ombre & Keratin Bakımı', 2300, 'Kırık Fön', 200, 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=800&h=500&fit=crop'],
      ['Trio Kuaför İstinyePark', 'Sarıyer, İstanbul', 'İstinyePark AVM Kat: -1', '+90 (212) 345 55 00', 'Tasarım Kesim & Nem Maskesi', 750, 'Dip Boya & Botoks', 1400, 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?w=800&h=500&fit=crop'],
      ['Antalya Lara Gold Kuaför', 'Lara, Antalya', 'İsmet Gökşen Cad. No: 64', '+90 (242) 316 00 22', 'Güneş Sonrası Nem Terapisi', 850, 'Kum Sarısı Balyaj', 2400, 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800&h=500&fit=crop'],
      ['Eskişehir Vogue Kuaför', 'Tepebaşı, Eskişehir', 'Doktorlar Cad. No: 38', '+90 (222) 230 44 55', 'Saç Kesimi & Yıkama', 350, 'Keratin Bakımı', 900, 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&h=500&fit=crop']
    ]
  },
  {
    id: 'barber',
    names: [
      ['Vintage Barber Lounge Tunalı', 'Tunalı, Ankara', 'Bestekar Sok. No: 18', '+90 (312) 419 77 66', 'Özel Fade Saç Kesimi', 380, 'Sıcak Havlulu Sakal Tıraşı', 250, 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&h=500&fit=crop'],
      ['Gentleman’s Club Barber', 'Nişantaşı, İstanbul', 'Valikonağı Cad. No: 58', '+90 (212) 231 90 00', 'VIP Gentleman Saç & Sakal', 900, 'Erkek Cilt Bakımı', 650, 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&h=500&fit=crop'],
      ['Grand Barber Kadıköy Moda', 'Kadıköy, İstanbul', 'Moda Cad. No: 44', '+90 (216) 337 44 55', 'Saç & Sakal Tıraşı', 400, 'Yüz Maskesi & Ağda', 200, 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800&h=500&fit=crop'],
      ['Alsancak Klasik Erkek Berberi', 'Alsancak, İzmir', '1440. Sok. No: 8', '+90 (232) 464 00 99', 'Klasik Saç Kesimi', 350, 'Sakal Tıraşı & Kafa Masajı', 250, 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&h=500&fit=crop'],
      ['Çayyolu VIP Erkek Bakım', 'Çayyolu, Ankara', 'Park Caddesi No: 34', '+90 (312) 241 88 00', 'VIP Saç & Sakal Traşı', 650, 'Medikal Erkek Manikür', 600, 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&h=500&fit=crop'],
      ['Bursa Heykel Tarihi Berber Salih', 'Osmangazi, Bursa', 'Atatürk Cad. No: 14', '+90 (224) 222 11 33', 'Geleneksel Saç & Sakal', 320, null, 0, 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800&h=500&fit=crop'],
      ['Karşıyaka Modern Barber Club', 'Karşıyaka, İzmir', 'Cemal Gürsel Cad. No: 110', '+90 (232) 368 44 00', 'Fade Saç Kesimi & Çizgi', 400, null, 0, 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&h=500&fit=crop'],
      ['Antalya Old School Barber Shop', 'Muratpaşa, Antalya', 'Işıklar Cad. No: 42', '+90 (242) 247 88 99', 'Old School Saç & Sakal', 550, null, 0, 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800&h=500&fit=crop'],
      ['Kızılay Stil Erkek Kuaförü', 'Kızılay, Ankara', 'İzmir-1 Cad. No: 24', '+90 (312) 417 00 22', 'Ekspres Saç Kesimi & Yıkama', 300, null, 0, 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=800&h=500&fit=crop'],
      ['Eskişehir Üniversite Berber Salonu', 'Tepebaşı, Eskişehir', 'Üniversite Cad. No: 31', '+90 (222) 322 88 00', 'Öğrenci Saç & Sakal', 280, null, 0, 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&h=500&fit=crop']
    ]
  },
  {
    id: 'spa',
    names: [
      ['Tarihi Şengül Hamamı & Spa', 'Kızılay, Ankara', 'Acıçeşme Sok. No: 3 Ulus', '+90 (312) 310 12 55', 'Klasik Kese & Köpük Paketi', 650, 'Sultan Masajı (60 dk)', 1100, 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=500&fit=crop'],
      ['Sunlight VIP Spa & Bali Masaj', 'Muratpaşa, Antalya', '1487. Sok. No: 12', '+90 (242) 316 77 88', 'Geleneksel Bali Masajı (60 dk)', 1200, 'Sıcak Volkanik Taş Masajı', 1500, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=500&fit=crop'],
      ['Cağaloğlu Tarihi Hamamı', 'Şişli, İstanbul', 'Prof. Kazım İsmail Gürkan Cad. No: 24', '+90 (212) 522 24 24', 'I. Mahmud Hamam Ritüeli', 1800, 'Aromaterapik Masaj Paketi', 2600, 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=500&fit=crop'],
      ['Çankaya Thai & Bali Masaj', 'Çankaya, Ankara', 'Uğur Mumcu Cad. No: 72/A', '+90 (312) 446 90 00', 'Medikal Thai Masajı (60 dk)', 1100, 'Refleksoloji Masajı', 750, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=500&fit=crop'],
      ['Swissotel Pürovel Spa & Wellness', 'Alsancak, İzmir', 'Gazi Osman Paşa Bulvarı No: 1', '+90 (232) 414 00 00', 'Pürovel İmza Masajı', 2100, 'Anti-Stress Masajı', 1750, 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=500&fit=crop'],
      ['Bursa Çelik Palas Termal Spa', 'Osmangazi, Bursa', 'Çekirge Cad. No: 79', '+90 (224) 233 38 00', 'Termal Kese & Köpük', 950, 'Medikal Sırt Masajı', 1100, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=500&fit=crop'],
      ['Kılıç Ali Paşa Hamamı', 'Şişli, İstanbul', 'Kemankeş Mah. Hamam Sok. No: 1', '+90 (212) 393 80 10', 'Mimar Sinan Hamam Ritüeli', 1950, null, 0, 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=500&fit=crop'],
      ['Eskişehir Tasigo Termal Spa', 'Odunpazarı, Eskişehir', 'Haktanır Sok. No: 1', '+90 (222) 211 00 00', 'Kese & Köpük Terapisi', 850, 'Shiatsu Masajı', 1300, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=500&fit=crop'],
      ['Bodrum Hamam & Detox Spa', 'Muratpaşa, Antalya', 'Konyaaltı Cad. No: 45', '+90 (242) 248 11 22', 'Yosun Vücut Maskesi & Masaj', 1400, 'Tuz Odası Seansı', 450, 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=500&fit=crop'],
      ['Bilkent Ananda Spa & Wellness', 'Bilkent, Ankara', 'Bilkent Plaza A-3 Blok', '+90 (312) 266 90 90', 'Ayurvedik Shirodhara Masajı', 1350, 'Altın Maske Yüz Bakımı', 950, 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=500&fit=crop']
    ]
  }
];

let generated = [];
sectors.forEach(sec => {
  sec.names.forEach((n, idx) => {
    const bizId = ${sec.id}-;
    const services = [
      {
        id: s--1,
        name: n[4],
        price: n[5],
        durationMinutes: 45,
        description: ${n[0]} kalitesiyle sunulan  hizmeti.
      }
    ];
    if (n[6] && n[7]) {
      services.push({
        id: s--2,
        name: n[6],
        price: n[7],
        durationMinutes: 60,
        description: ${n[0]} bünyesindeki  paketi.
      });
    }

    generated.push({
      id: bizId,
      name: n[0],
      categoryId: sec.id,
      rating: parseFloat((4.7 + (idx % 3) * 0.1).toFixed(1)),
      reviewCount: 150 + idx * 40,
      location: n[1],
      address: n[2],
      phone: n[3],
      workingHours: 'Hergün: 09:00 - 21:00',
      aboutText: ${n[0]},  bölgesinde alanında uzman kadrosuyla yüksek kaliteli ve garantili hizmet vermektedir.,
      priceRange: n[5] > 1000 ? '₺₺₺' : n[5] > 400 ? '₺₺' : '₺',
      imageUrl: n[8],
      verified: true,
      verificationStatus: 'approved',
      coordinates: {
        lat: 39.90 + (idx * 0.01),
        lng: 32.85 + (idx * 0.01),
        district: n[1].split(',')[0].trim(),
        distanceKm: parseFloat((1.0 + (idx * 0.6)).toFixed(1))
      },
      aiSummary: ${n[0]} kullanıcı memnuniyeti, randevu sadakati ve hijyen standartlarıyla yüksek puan almaktadır.,
      amenities: ['🅿️ Otopark', '☕ İkram', '📶 Wi-Fi', '❄️ Klima'],
      services: services,
      availableSlots: {
        '2026-08-27': ['09:00', '10:30', '13:00', '14:30', '16:00', '17:30', '19:00']
      },
      documents: [],
      reviews: []
    });
  });
});

console.log('Total businesses built:', generated.length);

const outTs = import { Business } from '@/types';\n\nexport const massiveBusinesses: Business[] =  + JSON.stringify(generated, null, 2) + ;\n;

fs.writeFileSync(path.join(__dirname, '../data/massiveBusinesses.ts'), outTs, 'utf8');
console.log('Written to data/massiveBusinesses.ts successfully!');
