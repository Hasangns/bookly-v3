import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { BusinessCard } from '@/components/home/BusinessCard';
import { BusinessMap } from '@/components/maps/BusinessMap';
import { GoogleNearby } from '@/components/places/GoogleNearby';
import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import {
  CATEGORY_SEO,
  absoluteUrl,
  allPlaces,
  countFor,
  placeOf,
  breadcrumbJsonLd,
  businessesFor,
  categoryBySlug,
  categoryPageCopy,
  categoryPath,
  placeBySlug,
  placeLabel,
  slugify,
  type Place,
} from '@/constants/seo';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { lang, tt } from '@/utils/i18n';

/** /hizmet/[kategori] ve /hizmet/[kategori]/[şehir-veya-semt] sayfaları */
export function CategoryListing({ categorySlug, placeSlug }: { categorySlug: string; placeSlug?: string }) {
  const { isDark } = useTheme();
  const { columns, isDesktop } = useResponsive();
  const { businesses } = useBooking();

  const category = categoryBySlug(categorySlug);
  const place: Place | null = placeSlug ? placeBySlug(placeSlug, businesses) : null;
  const list = useMemo(() => (category ? businessesFor(category.id, place, businesses) : []), [category, place, businesses]);

  // Aynı kategoride, aynı şehirdeki diğer semtler (iç bağlantılar)
  const nearby = useMemo(() => {
    if (!category) return [] as { place: Place; count: number }[];
    return allPlaces(businesses)
      .filter((p) => (place ? (place.kind === 'city' ? p.city === place.name && p.kind === 'district' : p.city === place.city && p.slug !== place.slug) : p.kind === 'city'))
      .map((p) => ({ place: p, count: countFor(category.id, p, businesses) }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);
  }, [category, place, businesses]);

  if (!category || (placeSlug && !place)) {
    return (
      <PageShell title={tt("Sayfa bulunamadı")} heading={tt("Bu sayfa bulunamadı")} lead={tt("Aradığın kategori ya da bölge bulunamadı. Ana sayfadan aramaya devam edebilirsin.")}>
        <Seo title={tt("Sayfa bulunamadı")} noindex />
        <View className="mt-8 items-start">
          <Button label={tt("Ana sayfaya dön")} variant="dark" onPress={() => router.push('/')} />
        </View>
      </PageShell>
    );
  }

  const seo = CATEGORY_SEO[category.id];
  const copyTr = categoryPageCopy(category.id, place, list.length);
  // İngilizce seçiliyse başlık ve açıklama İngilizce kurulur (arama motoru başlığı Türkçe kalır)
  const copy =
    lang === 'en'
      ? {
          ...copyTr,
          h1: `${tt(seo.phrase)} in ${place ? place.name : 'Türkiye'}`,
          description: list.length
            ? `See free slots of ${list.length} ${tt(seo.name).toLowerCase()} businesses${place ? ` in ${placeLabel(place)}` : ' on Bookly'}, compare prices and reviews, and book online without a phone call.`
            : `There are no ${tt(seo.name).toLowerCase()} businesses on Bookly in ${place ? placeLabel(place) : 'this area'} yet. You can reach ${tt(seo.name).toLowerCase()} businesses listed on Google Maps below.`,
        }
      : copyTr;
  const path = categoryPath(category.id, place);
  const crumbs = [
    { name: 'Bookly', path: '/' },
    { name: tt(seo.name), path: categoryPath(category.id) },
    ...(place?.kind === 'district' ? [{ name: place.city, path: categoryPath(category.id, placeOf(place.city, undefined, businesses)) }] : []),
    ...(place ? [{ name: place.name, path }] : []),
  ];
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: copy.h1,
    numberOfItems: list.length,
    itemListElement: list.slice(0, 30).map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: absoluteUrl(`/business/${b.id}`) || undefined,
      name: b.name,
    })),
  };

  return (
    <PageShell
      title={copy.h1}
      width="wide"
      heading={copy.h1}
      lead={copy.description}
      above={
        <View className="flex-row flex-wrap items-center mb-4" style={{ gap: 6 }}>
          {crumbs.slice(0, -1).map((c) => (
            <View key={c.path + c.name} className="flex-row items-center" style={{ gap: 6 }}>
              <Link href={c.path as any} className={`text-[13px] ${muted} hover:underline`}>
                {c.name}
              </Link>
              <Ionicons name="chevron-forward" size={12} color="#8C8276" />
            </View>
          ))}
          <Text className={`text-[13px] ${muted}`}>{crumbs[crumbs.length - 1].name}</Text>
        </View>
      }
    >
      <Seo title={copyTr.title} description={copyTr.description} path={path} noindex={list.length === 0} jsonLd={[itemList, breadcrumbJsonLd(crumbs)]} />

      {nearby.length ? (
        <View className="flex-row flex-wrap mt-8" style={{ gap: 8 }}>
          {nearby.map(({ place: p, count }) => (
            <Link
              key={p.slug}
              href={categoryPath(category.id, p) as any}
              className={`h-9 px-3.5 rounded-full border text-sm leading-9 ${
                isDark ? 'border-ink-700 text-ink-200 hover:border-ink-400' : 'border-ink-300 bg-white text-ink-700 hover:border-ink-950'
              }`}
            >
              {p.name} ({count})
            </Link>
          ))}
        </View>
      ) : null}

      {list.length === 0 ? (
        <View className={`mt-10 rounded-xl border border-dashed p-8 items-center ${isDark ? 'border-ink-700' : 'border-ink-300'}`}>
          <Text className={`text-[15px] text-center ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>
            {place ? tt("{0} bölgesinde", placeLabel(place)) : tt("Şu an")} {tt("bu kategoride listelenen işletme yok.")}
          </Text>
        </View>
      ) : (
        <>
          <View className="flex-row flex-wrap -mx-2 mt-8">
            {list.map((b) => (
              <View key={b.id} className="p-2" style={{ width: `${100 / columns}%` }}>
                <BusinessCard business={b} />
              </View>
            ))}
          </View>
          {isDesktop ? (
            <View className="mt-10">
              <Text accessibilityRole="header" aria-level={2} className={`font-display text-[22px] font-bold mb-4 ${isDark ? 'text-white' : 'text-ink-950'}`}>
                {tt("Haritada")}
              </Text>
              <BusinessMap businesses={list} height={420} />
            </View>
          ) : null}
        </>
      )}

      <GoogleNearby
        query={`${seo.name} ${place ? placeLabel(place) : 'Ankara'}`}
        areaLabel={place ? placeLabel(place) : 'Ankara'}
        categoryLabel={tt(seo.name)}
      />

      <View className={`mt-14 pt-8 border-t ${isDark ? 'border-ink-800' : 'border-ink-200'}`} style={{ maxWidth: 760 }}>
        <Text accessibilityRole="header" aria-level={2} className={`text-[17px] font-semibold ${isDark ? 'text-white' : 'text-ink-950'}`}>
          {tt(seo.phrase)} {tt("nasıl alınır?")}
        </Text>
        <Text className={`text-[15px] leading-7 mt-2 ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>
          {tt("Listeden bir işletme seç, hizmetini ve uzmanını belirle, takvimde boş görünen saatlerden birine dokun. Randevun anında onaylanır ve işletmenin takvimine düşer. Planın değişirse randevuna 2 saat kalana kadar ücretsiz iptal edebilir ya da saatini değiştirebilirsin.")}
        </Text>
      </View>
    </PageShell>
  );
}
