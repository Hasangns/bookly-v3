import { tt } from '@/utils/i18n';
/**
 * İşletme sayfasının (vitrin) bölümleri. İşletme sahibi sırayı değiştirebilir, bölüm gizleyebilir
 * ya da hazır düzenlerden birini seçebilir. Başlık, puan ve randevu kartı her zaman görünür.
 */
export type SectionId = 'photos' | 'services' | 'about' | 'highlights' | 'staff' | 'reviews';

export const SECTIONS: { id: SectionId; label: string; hint: string; icon: string }[] = [
  { id: 'photos', label: tt("Fotoğraflar"), hint: tt("Kapak ve galeri fotoğrafları"), icon: 'images-outline' },
  { id: 'services', label: tt("Hizmetler ve fiyatlar"), hint: tt("Müşterinin seçeceği hizmetler"), icon: 'pricetags-outline' },
  { id: 'about', label: tt("Hakkında"), hint: tt("Tanıtım yazın ve olanaklar"), icon: 'information-circle-outline' },
  { id: 'highlights', label: tt("Yorumlardan öne çıkanlar"), hint: tt("Müşterilerin en çok övdüğü yönler"), icon: 'sparkles-outline' },
  { id: 'staff', label: tt("Ekip"), hint: tt("Çalışanların ve unvanları"), icon: 'people-outline' },
  { id: 'reviews', label: tt("Değerlendirmeler"), hint: tt("Müşteri yorumları"), icon: 'chatbubble-ellipses-outline' },
];

export const DEFAULT_ORDER: SectionId[] = ['photos', 'services', 'about', 'highlights', 'staff', 'reviews'];

export const TEMPLATES: { id: string; name: string; description: string; order: SectionId[]; hidden: SectionId[] }[] = [
  {
    id: 'klasik',
    name: tt("Klasik"),
    description: tt("Önce fotoğraflar, sonra hizmetler. Çoğu işletme için uygun."),
    order: ['photos', 'services', 'about', 'highlights', 'staff', 'reviews'],
    hidden: [],
  },
  {
    id: 'hizmet',
    name: tt("Hizmetler önde"),
    description: tt("Fiyat listesi en üstte. Berber, oto servis, klinik gibi işletmeler için."),
    order: ['services', 'reviews', 'about', 'staff', 'photos', 'highlights'],
    hidden: [],
  },
  {
    id: 'yorum',
    name: tt("Yorumlar önde"),
    description: tt("Müşteri yorumları ve öne çıkanlar en üstte. Puanı yüksek işletmeler için."),
    order: ['highlights', 'reviews', 'services', 'photos', 'about', 'staff'],
    hidden: [],
  },
  {
    id: 'sade',
    name: tt("Sade"),
    description: tt("Yalnızca hizmetler, hakkında ve yorumlar. Fotoğrafı az olan işletmeler için."),
    order: ['services', 'about', 'reviews', 'photos', 'highlights', 'staff'],
    hidden: ['photos', 'highlights', 'staff'],
  },
];

/** Kayıtlı düzeni temizler: bilinmeyen bölümleri atar, eksikleri sona ekler. */
export function resolveLayout(storefront?: { order?: string[]; hidden?: string[] }): { order: SectionId[]; hidden: SectionId[] } {
  const known = new Set<string>(DEFAULT_ORDER);
  const order = (storefront?.order || []).filter((id): id is SectionId => known.has(id));
  for (const id of DEFAULT_ORDER) if (!order.includes(id)) order.push(id);
  const hidden = (storefront?.hidden || []).filter((id): id is SectionId => known.has(id));
  return { order, hidden };
}
