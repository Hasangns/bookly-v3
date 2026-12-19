/**
 * Arama motoru (SEO) yardımcıları: kategori/şehir adresleri, sayfa başlıkları ve schema.org verisi.
 * Bu dosya yalnızca göreli içe aktarım kullanır; derleme sonrası betik (scripts/postbuild-seo.mjs)
 * de aynı kodu kullanarak her sayfa için hazır HTML üretir.
 */
import { businesses as allBusinesses, categories as allCategories } from '../data/mock';
import type { Business } from '../types';
import { SITE } from './site';

type CategorySeo = {
  slug: string;
  /** Kısa ad: "Berber" */
  name: string;
  /** Başlık ifadesi: "Berber Randevusu" */
  phrase: string;
  /** schema.org işletme türü */
  schemaType: string;
};

export const CATEGORY_SEO: Record<string, CategorySeo> = {
  hair: { slug: 'kuafor', name: 'Kuaför', phrase: 'Kuaför Randevusu', schemaType: 'HairSalon' },
  barber: { slug: 'berber', name: 'Berber', phrase: 'Berber Randevusu', schemaType: 'HairSalon' },
  nail: { slug: 'tirnak-bakim', name: 'Tırnak bakımı', phrase: 'Manikür ve Pedikür Randevusu', schemaType: 'NailSalon' },
  spa: { slug: 'masaj-spa', name: 'Masaj ve spa', phrase: 'Masaj ve Spa Randevusu', schemaType: 'DaySpa' },
  fitness: { slug: 'fitness-yoga', name: 'Fitness ve yoga', phrase: 'Fitness ve Yoga Dersi', schemaType: 'ExerciseGym' },
  pet: { slug: 'pet-kuafor-veteriner', name: 'Pet kuaför ve veteriner', phrase: 'Pet Kuaför ve Veteriner Randevusu', schemaType: 'VeterinaryCare' },
  workshop: { slug: 'sanat-atolyesi', name: 'Sanat atölyesi', phrase: 'Sanat Atölyesi Rezervasyonu', schemaType: 'LocalBusiness' },
  restaurant: { slug: 'restoran', name: 'Restoran', phrase: 'Restoran Rezervasyonu', schemaType: 'Restaurant' },
  cafe: { slug: 'kafe', name: 'Kafe', phrase: 'Kafe Rezervasyonu', schemaType: 'CafeOrCoffeeShop' },
  health: { slug: 'klinik', name: 'Klinik', phrase: 'Klinik ve Diş Hekimi Randevusu', schemaType: 'MedicalClinic' },
  sports: { slug: 'hali-saha-kort', name: 'Halı saha ve kort', phrase: 'Halı Saha ve Kort Rezervasyonu', schemaType: 'SportsActivityLocation' },
  tutoring: { slug: 'ozel-ders', name: 'Özel ders', phrase: 'Özel Ders Randevusu', schemaType: 'EducationalOrganization' },
  consulting: { slug: 'danismanlik-hukuk', name: 'Danışmanlık ve hukuk', phrase: 'Danışmanlık ve Hukuk Randevusu', schemaType: 'ProfessionalService' },
  auto_mechanic: { slug: 'oto-servis', name: 'Oto servis', phrase: 'Oto Servis Randevusu', schemaType: 'AutoRepair' },
  car_wash: { slug: 'oto-yikama', name: 'Oto yıkama', phrase: 'Oto Yıkama Randevusu', schemaType: 'AutoWash' },
  makeup: { slug: 'makyaj-kas', name: 'Makyaj ve kaş', phrase: 'Makyaj ve Kaş Tasarımı Randevusu', schemaType: 'BeautySalon' },
};

const TR_MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** "Şaşmaz Sanayi" → "sasmaz-sanayi" */
export function slugify(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıiöşüâîû]/g, (c) => TR_MAP[c] || c)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function businessCity(b: Business): string {
  const parts = b.location.split(',').map((p) => p.trim());
  return parts[parts.length - 1] || '';
}

export function businessDistrict(b: Business): string {
  return b.coordinates?.district || b.location.split(',')[0].trim();
}

export function categoryName(categoryId: string): string {
  return CATEGORY_SEO[categoryId]?.name || allCategories.find((c) => c.id === categoryId)?.label || 'İşletme';
}

export function categoryBySlug(slug: string): { id: string; seo: CategorySeo } | null {
  const id = Object.keys(CATEGORY_SEO).find((key) => CATEGORY_SEO[key].slug === slug);
  return id ? { id, seo: CATEGORY_SEO[id] } : null;
}

export type Place = { slug: string; name: string; city: string; kind: 'city' | 'district'; district?: string };

const placeCache = new WeakMap<Business[], { list: Place[]; bySlug: Map<string, Place>; byKey: Map<string, Place> }>();
function placeData(list: Business[]) {
  const hit = placeCache.get(list);
  if (hit) return hit;
  const cities = new Map<string, Place>();
  const districts = new Map<string, { city: string; district: string }>();
  const citiesOfDistrict = new Map<string, Set<string>>();
  for (const b of list) {
    const city = businessCity(b);
    const district = businessDistrict(b);
    if (!city) continue;
    if (!cities.has(city)) cities.set(city, { slug: slugify(city), name: city, city, kind: 'city' });
    if (district && district !== city) {
      districts.set(`${city}|${district}`, { city, district });
      if (!citiesOfDistrict.has(district)) citiesOfDistrict.set(district, new Set());
      citiesOfDistrict.get(district)!.add(city);
    }
  }
  const citySlugs = new Set([...cities.values()].map((c) => c.slug));
  const out: Place[] = [...cities.values()];
  const byKey = new Map<string, Place>([...cities.values()].map((c) => [c.city, c]));
  for (const [key, { city, district }] of districts) {
    // "Merkez" her ilde var: "Bolu Merkez" olarak adlandırılır. Başka ilde de geçen ilçe adlarına il eklenir.
    const name = district === 'Merkez' ? `${city} Merkez` : district;
    let slug = slugify(name);
    if (district !== 'Merkez' && ((citiesOfDistrict.get(district)?.size || 0) > 1 || citySlugs.has(slug))) slug = `${slug}-${slugify(city)}`;
    const place: Place = { slug, name, city, kind: 'district', district };
    out.push(place);
    byKey.set(key, place);
  }
  const data = { list: out, bySlug: new Map(out.map((p) => [p.slug, p])), byKey };
  placeCache.set(list, data);
  return data;
}

/** Verideki tüm il ve ilçeler */
export function allPlaces(list: Business[] = allBusinesses): Place[] {
  return placeData(list).list;
}

export function placeBySlug(slug: string, list: Business[] = allBusinesses): Place | null {
  return placeData(list).bySlug.get(slug) || null;
}

/** Bir işletmenin il ya da ilçe sayfası */
export function placeOf(city: string, district?: string, list: Business[] = allBusinesses): Place | null {
  return placeData(list).byKey.get(district ? `${city}|${district}` : city) || null;
}

export function inPlace(b: Business, place: Place): boolean {
  if (businessCity(b) !== place.city) return false;
  return place.kind === 'city' || businessDistrict(b) === (place.district || place.name);
}

/** Kategori × il / ilçe başına onaylı işletme sayısı (tek geçişte) */
const countCache = new WeakMap<Business[], Map<string, number>>();
function counts(list: Business[]) {
  const hit = countCache.get(list);
  if (hit) return hit;
  const m = new Map<string, number>();
  const add = (k: string) => m.set(k, (m.get(k) || 0) + 1);
  for (const b of list) {
    if (b.verificationStatus !== 'approved') continue;
    const city = businessCity(b);
    add(`${b.categoryId}|*`);
    add(`${b.categoryId}|${city}`);
    add(`${b.categoryId}|${city}|${businessDistrict(b)}`);
  }
  countCache.set(list, m);
  return m;
}
export function countFor(categoryId: string, place: Place | null, list: Business[] = allBusinesses): number {
  const key = !place ? '*' : place.kind === 'city' ? place.city : `${place.city}|${place.district || place.name}`;
  return counts(list).get(`${categoryId}|${key}`) || 0;
}

export function categoryPath(categoryId: string, place?: Place | null): string {
  const slug = CATEGORY_SEO[categoryId]?.slug;
  if (!slug) return '/';
  return place ? `/hizmet/${slug}/${place.slug}` : `/hizmet/${slug}`;
}

export function placeLabel(place: Place): string {
  return place.kind === 'district' && !place.name.startsWith(place.city) ? `${place.name}, ${place.city}` : place.name;
}

/** Kategori + yer sayfası başlıkları (H1 = Yer + Kategori) */
export function categoryPageCopy(categoryId: string, place: Place | null, count: number) {
  const seo = CATEGORY_SEO[categoryId];
  const where = place ? place.name : 'Türkiye';
  const h1 = `${where} ${seo.phrase}`;
  const area = place ? `${placeLabel(place)} bölgesindeki` : 'Bookly’deki';
  const kind = seo.name.toLocaleLowerCase('tr-TR');
  if (count === 0) {
    // Bookly'de henüz işletme yok: sayı vermeden, sayfada Google Maps'teki işletmeler gösterilir
    return {
      h1,
      title: h1,
      description: `${place ? placeLabel(place) : 'Bu bölge'} için Bookly'de henüz ${kind} yok. Google Maps'te kayıtlı ${kind} işletmelerine aşağıdan ulaşabilirsin.`,
    };
  }
  const title = `${h1} – ${count} işletme`;
  const description = `${area} ${count} ${kind} işletmesinin boş saatlerini gör, fiyatları ve yorumları karşılaştır, telefon açmadan online randevu al.`;
  return { h1, title, description };
}

/** Bir kategori + yer için listelenecek işletmeler (yalnızca onaylı olanlar) */
export function businessesFor(categoryId: string, place: Place | null, list: Business[] = allBusinesses): Business[] {
  return list
    .filter((b) => b.verificationStatus === 'approved' && b.categoryId === categoryId && (!place || inPlace(b, place)))
    .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
}

/** Site haritasına girecek tüm kategori/yer sayfaları (en az 1 işletmesi olanlar) */
export function categoryPages(list: Business[] = allBusinesses): { path: string; categoryId: string; place: Place | null; count: number }[] {
  const pages: { path: string; categoryId: string; place: Place | null; count: number }[] = [];
  const places = allPlaces(list);
  for (const categoryId of Object.keys(CATEGORY_SEO)) {
    const total = countFor(categoryId, null, list);
    if (!total) continue;
    pages.push({ path: categoryPath(categoryId), categoryId, place: null, count: total });
    for (const place of places) {
      const count = countFor(categoryId, place, list);
      if (count) pages.push({ path: categoryPath(categoryId, place), categoryId, place, count });
    }
  }
  return pages;
}

export function businessPageCopy(b: Business) {
  const cat = categoryName(b.categoryId);
  const district = businessDistrict(b);
  const city = businessCity(b);
  const area = district === 'Merkez' ? city : district;
  const title = `${b.name} – ${area} ${cat}`;
  const minPrice = b.services?.length ? Math.min(...b.services.map((s) => s.price)) : null;
  const description = [
    `${b.name}: ${district}, ${city} bölgesinde ${cat.toLocaleLowerCase('tr-TR')}.`,
    b.reviewCount ? `${b.rating.toFixed(1)} puan (${b.reviewCount} değerlendirme).` : '',
    minPrice ? `Hizmetler ${minPrice.toLocaleString('tr-TR')} TL'den başlıyor.` : '',
    'Boş saatleri gör ve online randevu al.',
  ]
    .filter(Boolean)
    .join(' ');
  return { title, description };
}

/** "+90 (312) 426 88 90" → "+903124268890" (tel: bağlantısı için) */
export function telHref(phone?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d+]/g, '');
  return digits.length >= 10 ? `tel:${digits}` : null;
}

export function absoluteUrl(path: string): string | null {
  return SITE.url ? `${SITE.url.replace(/\/$/, '')}${path}` : null;
}

function parseHours(text?: string) {
  // "Salı - Pazar: 09:00 - 19:30" → saat aralığı (gün aralığı yorumlanmadan, yalnızca açıklama olarak)
  const m = text?.match(/(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})/);
  return m ? { opens: m[1], closes: m[2] } : null;
}

/** schema.org LocalBusiness (ve alt türü) verisi */
export function businessJsonLd(b: Business) {
  const seo = CATEGORY_SEO[b.categoryId];
  const url = absoluteUrl(`/business/${b.id}`);
  const hours = parseHours(b.workingHours);
  return {
    '@context': 'https://schema.org',
    '@type': seo?.schemaType || 'LocalBusiness',
    name: b.name,
    description: b.aboutText || b.aiSummary,
    image: b.imageUrl ? [b.imageUrl] : undefined,
    url: url || undefined,
    telephone: b.phone || undefined,
    priceRange: b.priceRange || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: b.address || b.location,
      addressLocality: businessDistrict(b),
      addressRegion: businessCity(b),
      addressCountry: 'TR',
    },
    geo: b.coordinates
      ? { '@type': 'GeoCoordinates', latitude: b.coordinates.lat, longitude: b.coordinates.lng }
      : undefined,
    // Örnek yorumlar arama motorlarına puan olarak bildirilmez; yalnızca gerçek müşteri yorumları sayılır
    aggregateRating: (b.reviews || []).some((r) => r.source !== 'sample')
      ? { '@type': 'AggregateRating', ratingValue: b.rating, reviewCount: b.reviewCount, bestRating: 5, worstRating: 1 }
      : undefined,
    openingHours: hours ? undefined : b.workingHours,
    openingHoursSpecification: hours
      ? { '@type': 'OpeningHoursSpecification', opens: hours.opens, closes: hours.closes, description: b.workingHours }
      : undefined,
    makesOffer: b.services?.slice(0, 10).map((s) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: s.name, description: s.description },
      price: s.price,
      priceCurrency: 'TRY',
    })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path) || undefined,
    })),
  };
}

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE.name,
    url: SITE.url || undefined,
    logo: SITE.url ? absoluteUrl('/icon-512.png') : undefined,
    description: SITE.description,
    email: SITE.email,
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: SITE.email, availableLanguage: 'Turkish' },
  };
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    url: SITE.url || undefined,
    inLanguage: 'tr-TR',
  };
}

/** Popüler aramalar: sık aranan kategorilerin en çok işletmesi olan semtleri */
const POPULAR_CITIES = ['Ankara', 'İstanbul', 'İzmir'];
const POPULAR_ORDER = ['barber', 'hair', 'health', 'spa', 'sports', 'fitness', 'nail', 'restaurant', 'auto_mechanic', 'cafe'];

export function popularSearches(limit = 8, list: Business[] = allBusinesses) {
  const pages = categoryPages(list).filter((p) => p.place?.kind === 'district');
  const out: { label: string; path: string; count: number }[] = [];
  for (const id of POPULAR_ORDER) {
    // Okul Ankara'da: önce Ankara semtleri, sonra İstanbul ve İzmir, yoksa herhangi bir semt
    const rank = (p: (typeof pages)[number]) => {
      const i = POPULAR_CITIES.indexOf(p.place!.city);
      return i === -1 ? POPULAR_CITIES.length : i;
    };
    const best = pages.filter((p) => p.categoryId === id).sort((a, b) => rank(a) - rank(b) || b.count - a.count)[0];
    if (best) out.push({ label: `${CATEGORY_SEO[id].name} · ${best.place!.name}`, path: best.path, count: best.count });
    if (out.length >= limit) break;
  }
  return out;
}
