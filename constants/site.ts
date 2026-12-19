/**
 * Site genelindeki sabitler.
 * EXPO_PUBLIC_SITE_URL: yayındaki adres (ör. https://bookly.netlify.app). Boşsa kanonik adres ve
 * site haritası üretilmez — yanlış bir alan adına işaret etmektense hiç vermemek daha doğru.
 */
export const SITE = {
  name: 'Bookly',
  url: (process.env.EXPO_PUBLIC_SITE_URL || '').replace(/\/$/, ''),
  title: 'Bookly – Online randevu: kuaför, berber, klinik ve daha fazlası',
  description:
    'Yakınındaki kuaför, berber, klinik, halı saha ve diğer işletmelerin boş saatlerini gör, fiyatları ve yorumları karşılaştır, telefon açmadan online randevu al.',
  locale: 'tr_TR',
  themeColor: '#17130F',
  /** İletişim ve KVKK başvuruları için */
  email: 'hsngnsbbh@gmail.com',
  school: 'OSTİM Teknik Üniversitesi',
  /** Proje notu: başlangıç işletmeleri kurgusal olduğu için alt bilgide kısa bir açıklama gösterilir. */
  projectNote: 'Bookly, OSTİM Teknik Üniversitesi öğrencilerinin geliştirdiği bir projedir. Başlangıçta listelenen işletmeler ve ilk yorumları kurgusaldır.',
};
