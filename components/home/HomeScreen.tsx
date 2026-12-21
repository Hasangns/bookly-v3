import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { CategoryFilters } from '@/components/home/CategoryFilters';
import { HomeHeader } from '@/components/home/HomeHeader';
import { InteractiveMapView } from '@/components/home/InteractiveMapView';
import { LiveAppointmentHUD } from '@/components/home/LiveAppointmentHUD';
import { RecommendationFeed } from '@/components/home/RecommendationFeed';
import { SearchBar } from '@/components/home/SearchBar';
import { BusinessMap } from '@/components/maps/BusinessMap';
import { FadeIn } from '@/components/motion/Skeleton';
import { Seo } from '@/components/seo/Seo';
import { SiteFooter } from '@/components/site/SiteFooter';
import { Button } from '@/components/ui/Button';
import {
  CATEGORY_SEO,
  businessCity,
  businessDistrict,
  categoryName,
  organizationJsonLd,
  popularSearches,
  websiteJsonLd,
} from '@/constants/seo';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { DESKTOP_MAX_WIDTH, useResponsive } from '@/hooks/useResponsive';
import type { Business, CategoryId } from '@/types';
import { firstOpenSlot } from '@/utils/slots';
import { popularLabel, tt } from '@/utils/i18n';

const PAGE = 12;
const POPULAR = popularSearches(5);

/** Türkçe karakterleri sadeleştirir: "Kuaför" ile "kuafor", "Çankaya" ile "cankaya" aynı sayılır. */
function fold(text: string) {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Aramada anlam taşımayan kelimeler */
const STOP = new Set(['ve', 'de', 'da', 'icin', 'en', 'iyi', 'yakin', 'yakinimda', 'yakinda', 'randevu', 'randevusu', 'fiyat', 'ucuz']);

/**
 * Sorgudaki her kelime işletmenin adında, ilinde, ilçesinde, kategorisinde ya da hizmetlerinde geçmeli.
 * Böylece "Ankara kuaför", "kuaför Çankaya" ya da "cankaya kuafor" aynı sonuçları verir.
 * Türkçe ekler için kelimenin son iki harfi atılarak da denenir ("Ankara'da" → "ankara", "kuaförü" → "kuafor").
 */
function matches(b: Business, query: string) {
  const words = fold(query)
    .replace(/['’]\S*/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
  if (!words.length) return true;
  const hay = fold([b.name, b.location, b.address, categoryName(b.categoryId), ...(b.services || []).map((s) => s.name)].join(' '));
  return words.every((w) => hay.includes(w) || (w.length >= 5 && hay.includes(w.slice(0, -2))));
}

/** Şehir seçici: kahraman alanındaki arama kutusunun sağ tarafı (81 il: aranabilir, kaydırılabilir liste) */
function CityPicker({ value, cities, onChange }: { value: string; cities: string[]; onChange: (c: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const k = q.trim().toLocaleLowerCase('tr-TR');
    return ['', ...cities].filter((c) => !k || (c || tt("tüm şehirler")).toLocaleLowerCase('tr-TR').includes(k));
  }, [cities, q]);
  return (
    <View style={{ zIndex: 20 }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={tt("Şehir: {0}", value || tt("Tüm şehirler"))}
        accessibilityState={{ expanded: open }}
        className="h-12 flex-row items-center px-4 rounded-lg hover:bg-ink-50"
        style={{ minWidth: 170 }}
      >
        <Ionicons name="location-outline" size={18} color="#655C52" />
        <Text className="text-[15px] text-ink-900 ml-2 flex-1">{value || tt("Tüm şehirler")}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color="#655C52" />
      </Pressable>
      {open ? (
        <View className="absolute top-14 right-0 bg-white border border-ink-200 rounded-lg shadow-xl" style={{ width: 240 }}>
          <View className="flex-row items-center px-3 border-b border-ink-200">
            <Ionicons name="search" size={15} color="#655C52" />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder={tt("İl ara")}
              placeholderTextColor="#8C8276"
              accessibilityLabel={tt("İl ara")}
              autoFocus
              className="flex-1 h-11 ml-2 text-[15px] text-ink-950"
              style={{ outlineStyle: 'none' } as any}
            />
          </View>
          <ScrollView style={{ maxHeight: 300 }} keyboardShouldPersistTaps="handled">
            {shown.map((c) => (
              <Pressable
                key={c || 'all'}
                onPress={() => {
                  onChange(c);
                  setOpen(false);
                  setQ('');
                }}
                accessibilityRole="button"
                className="px-4 py-2.5 flex-row items-center justify-between hover:bg-ink-50"
              >
                <Text className={`text-sm ${c === value ? 'font-semibold text-ink-950' : 'text-ink-700'}`}>{c || tt("Tüm şehirler")}</Text>
                {c === value ? <Ionicons name="checkmark" size={16} color="#C2410C" /> : null}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

/** Kahraman alanının sağı: bugün boş saati olan işletmeler (veriden, sahte istatistik yok) */
function OpenToday({ list, city }: { list: Business[]; city: string }) {
  const rows = useMemo(
    () =>
      list
        .map((b) => ({ b, slot: firstOpenSlot(b) }))
        .filter((r) => Boolean(r.slot?.label.startsWith(tt("Bugün"))))
        .sort((a, b) => b.b.rating - a.b.rating)
        .slice(0, 4),
    [list]
  );
  // Gün sonuna gelindiyse bir sonraki günün boş saatlerini göster
  const tomorrow = useMemo(
    () =>
      list
        .map((b) => ({ b, slot: firstOpenSlot(b) }))
        .filter((r) => r.slot?.label.startsWith(tt("Yarın")))
        .sort((a, b) => b.b.rating - a.b.rating)
        .slice(0, 4),
    [list]
  );
  const shown = rows.length ? rows : tomorrow;
  const dayWord = rows.length ? tt("Bugün") : tt("Yarın");
  const { isDark } = useTheme();
  const t = isDark
    ? { box: 'bg-ink-900 border-ink-800', strong: 'text-white', soft: 'text-ink-400', line: 'border-ink-800', chip: 'border-ink-700 hover:border-ink-300', chipText: 'text-ink-100' }
    : { box: 'bg-white border-ink-200', strong: 'text-ink-950', soft: 'text-ink-500', line: 'border-ink-200', chip: 'border-ink-300 hover:border-ink-950', chipText: 'text-ink-900' };
  return (
    <View className={`rounded-xl border p-5 ${t.box}`}>
      <View className="flex-row items-center justify-between">
        <Text className={`text-[15px] font-semibold ${t.strong}`}>{dayWord} {tt("boş saati olanlar")}</Text>
        <Text className={`text-xs ${t.soft}`}>{city || tt("Tüm şehirler")}</Text>
      </View>
      {shown.length === 0 ? (
        <Text className={`text-sm mt-4 leading-6 ${t.soft}`}>{tt("Bu şehirde önümüzdeki günler için boş saat bulunamadı.")}</Text>
      ) : (
        <View className="mt-2">
          {shown.map(({ b, slot }, i) => {
            const times = slot!.times;
            return (
              <View key={b.id} className={`py-3 ${i ? `border-t ${t.line}` : ''}`}>
                <Pressable onPress={() => router.push(`/business/${b.id}` as any)} accessibilityRole="link">
                  <Text className={`text-sm font-semibold hover:underline ${t.strong}`} numberOfLines={1}>
                    {b.name}
                  </Text>
                  <Text className={`text-xs mt-0.5 ${t.soft}`} numberOfLines={1}>
                    {tt(categoryName(b.categoryId))} · {businessDistrict(b)}, {businessCity(b)}
                  </Text>
                </Pressable>
                <View className="flex-row mt-2" style={{ gap: 6 }}>
                  {times.map((x) => (
                    <Pressable
                      key={x}
                      onPress={() => router.push(`/booking/${b.id}` as any)}
                      accessibilityRole="button"
                      accessibilityLabel={tt("{0}, {1} {2} için randevu al", b.name, dayWord.toLocaleLowerCase('tr-TR'), x)}
                      className={`h-8 px-3 rounded-md border justify-center ${t.chip}`}
                    >
                      <Text className={`text-[13px] font-semibold tabular-nums ${t.chipText}`}>{x}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

export function BusinessBand({ compact }: { compact?: boolean }) {
  const { isDark } = useTheme();
  return (
    <View
      className={`rounded-xl border ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'} ${
        compact ? 'mt-10 p-6' : 'mt-16 px-10 py-9 flex-row items-center'
      }`}
      style={{ gap: 24 }}
    >
      <View className={compact ? '' : 'flex-1'}>
        <Text accessibilityRole="header" aria-level={2} className={`font-display text-[24px] leading-8 font-bold ${isDark ? 'text-white' : 'text-ink-950'}`}>
          {tt("İşletmeni Bookly'ye ekle")}
        </Text>
        <Text className={`text-[15px] leading-6 mt-2 ${isDark ? 'text-ink-300' : 'text-ink-600'}`} style={{ maxWidth: 560 }}>
          {tt("Randevularını tek takvimden yönet, boş saatlerini yeni müşterilere aç. Kurulum 10 dakika sürer; pilot döneminde ücret alınmaz.")}
        </Text>
      </View>
      <View className={compact ? 'items-start' : ''}>
        <Button label={tt("İşletmeler için")} iconRight="arrow-forward" variant={isDark ? 'inverse' : 'dark'} onPress={() => router.push('/isletmeler-icin' as any)} />
      </View>
    </View>
  );
}

/** Kahraman alanındaki sade metin kutusu (beyaz zemin üzerinde) */
function HeroInput({ value, onChange, onSubmit }: { value: string; onChange: (v: string) => void; onSubmit: () => void }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      onSubmitEditing={onSubmit}
      placeholder={tt("Hizmet veya işletme adı, ör. saç kesimi")}
      placeholderTextColor="#8C8276"
      returnKeyType="search"
      accessibilityLabel={tt("Hizmet veya işletme ara")}
      className="flex-1 h-12 ml-2.5 text-[15px] text-ink-950"
      style={{ outlineStyle: 'none' } as any}
    />
  );
}

export function HomeScreen() {
  const { user, businesses, userInterests } = useBooking();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const scrollRef = useRef<ScrollView>(null);
  const resultsY = useRef(0);
  const heroH = useRef(0);

  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState<CategoryId>('all');
  const [city, setCity] = useState<string>(user.isLoggedIn && user.city ? user.city : '');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [visible, setVisible] = useState(PAGE);

  const approved = useMemo(() => businesses.filter((b) => b.verificationStatus === 'approved'), [businesses]);
  const cities = useMemo(() => {
    const counts = new Map<string, number>();
    approved.forEach((b) => counts.set(businessCity(b), (counts.get(businessCity(b)) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  }, [approved]);

  const inCity = useMemo(() => (city ? approved.filter((b) => businessCity(b) === city) : approved), [approved, city]);
  const searching = query.trim().length > 0 || categoryId !== 'all';
  const results = useMemo(
    () =>
      inCity
        .filter((b) => (categoryId === 'all' || b.categoryId === categoryId) && matches(b, query))
        .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount),
    [inCity, categoryId, query]
  );
  const forYou = useMemo(
    () =>
      user.isLoggedIn
        ? inCity
            .filter((b) => userInterests.includes(b.categoryId))
            .sort((a, b) => b.rating - a.rating)
            .slice(0, isDesktop ? 8 : 4)
        : [],
    [inCity, user.isLoggedIn, userInterests, isDesktop]
  );

  const scrollToResults = () => scrollRef.current?.scrollTo({ y: Math.max(0, heroH.current + resultsY.current - 24), animated: true });
  const selectCategory = (id: CategoryId) => {
    setCategoryId(id);
    setVisible(PAGE);
  };

  const resultsTitle = searching
    ? query.trim()
      ? tt("“{0}” için sonuçlar", query.trim())
      : `${CATEGORY_SEO[categoryId]?.name ? tt(CATEGORY_SEO[categoryId].name) : tt("Sonuçlar")}${city ? ` · ${city}` : ''}`
    : city
      ? tt("{0} için öne çıkanlar", city)
      : tt("En yüksek puanlı işletmeler");

  const mapAction = (
    <Pressable onPress={() => setViewMode('map')} className="flex-row items-center" accessibilityRole="button" style={{ gap: 6 }}>
      <Ionicons name="map-outline" size={16} color={isDark ? '#E3DBD0' : '#1C1814'} />
      <Text className={`text-sm font-semibold underline ${isDark ? 'text-ink-100' : 'text-ink-900'}`}>{tt("Haritada gör")}</Text>
    </Pressable>
  );

  const feeds = (
    <View>
      {!searching && forYou.length > 0 ? (
        <RecommendationFeed title={tt("İlgi alanlarına göre")} subtitle={tt("Profilindeki ilgi alanlarından seçtiklerimiz")} businesses={forYou} />
      ) : null}
      <RecommendationFeed
        title={resultsTitle}
        subtitle={searching ? undefined : tt("Puanı ve değerlendirme sayısı yüksek, doğrulanmış işletmeler")}
        businesses={results.slice(0, visible)}
        total={results.length}
        action={isDesktop ? mapAction : undefined}
        emptyMessage={tt("Bu aramaya uyan işletme bulamadık. Farklı bir hizmet adı dene ya da şehri “Tüm şehirler” yap.")}
      />
      {results.length > visible ? (
        <View className="items-center px-4 mt-2">
          <Button label={tt("Daha fazla göster ({0})", results.length - visible)} variant="outline" onPress={() => setVisible((v) => v + PAGE)} />
        </View>
      ) : null}
    </View>
  );

  const seo = <Seo jsonLd={[organizationJsonLd(), websiteJsonLd()]} path="/" />;

  // ---------------------------------------------------------------- MASAÜSTÜ
  if (isDesktop) {
    const container = { width: '100%' as const, maxWidth: DESKTOP_MAX_WIDTH, alignSelf: 'center' as const, paddingHorizontal: 32 };
    if (viewMode === 'map') {
      return (
        <View className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`}>
          {seo}
          <View className="flex-1" style={container}>
            <View className="flex-row items-center pt-6 pb-4" style={{ gap: 12 }}>
              <View className="flex-1">
                <SearchBar value={query} onChangeText={setQuery} hideCancel />
              </View>
              <Button label={tt("Listeye dön")} icon="list-outline" variant="dark" onPress={() => setViewMode('list')} />
            </View>
            <View className="flex-1 pb-6">
              <BusinessMap businesses={results} fill fallback={<InteractiveMapView businesses={results} />} />
            </View>
          </View>
        </View>
      );
    }
    return (
      <View className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`}>
        {seo}
        <ScrollView ref={scrollRef} className="flex-1">
          {/* KAHRAMAN ALANI: temanın zemininde, açık temada açık */}
          <View style={{ zIndex: 10 }} onLayout={(e) => (heroH.current = e.nativeEvent.layout.height)}>
            <View style={container} className="flex-row pt-14 pb-12">
              <View className="flex-1 pr-14 justify-center" style={{ zIndex: 10 }}>
                <FadeIn>
                  <Text
                    accessibilityRole="header"
                    aria-level={1}
                    className={`font-display text-[52px] leading-[58px] font-extrabold ${isDark ? 'text-white' : 'text-ink-950'}`}
                    style={{ maxWidth: 620 }}
                  >
                    {tt("Yakınındaki işletmelerden online randevu al.")}
                  </Text>
                  <Text className={`text-lg leading-7 mt-5 ${isDark ? 'text-ink-300' : 'text-ink-600'}`} style={{ maxWidth: 560 }}>
                    {tt("Kuaför, berber, klinik, halı saha ve daha fazlası. Boş saatleri gör, fiyatları karşılaştır, telefon açmadan yerini ayırt.")}
                  </Text>
                </FadeIn>

                <View
                  className={`flex-row items-center bg-white rounded-xl p-1.5 mt-9 border ${isDark ? 'border-ink-700' : 'border-ink-300 shadow-sm'}`}
                  style={{ maxWidth: 680, zIndex: 20 }}
                >
                  <View className="flex-1 flex-row items-center px-3">
                    <Ionicons name="search" size={19} color="#655C52" />
                    <HeroInput value={query} onChange={setQuery} onSubmit={scrollToResults} />
                  </View>
                  <View className="w-px h-8 bg-ink-200" />
                  <CityPicker
                    value={city}
                    cities={cities}
                    onChange={(c) => {
                      setCity(c);
                      setVisible(PAGE);
                    }}
                  />
                  <Pressable onPress={scrollToResults} accessibilityRole="button" className="h-12 px-6 rounded-lg bg-brand-600 hover:bg-brand-700 justify-center ml-1">
                    <Text className="text-[15px] font-semibold text-white">{tt("Ara", "search")}</Text>
                  </Pressable>
                </View>

                <View className="flex-row flex-wrap items-center mt-5" style={{ columnGap: 14, rowGap: 6 }}>
                  <Text className={`text-sm ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>{tt("Sık arananlar:")}</Text>
                  {POPULAR.map((p) => (
                    <Link
                      key={p.path}
                      href={p.path as any}
                      className={`text-sm underline ${isDark ? 'text-ink-200 hover:text-white' : 'text-ink-700 hover:text-ink-950'}`}
                    >
                      {popularLabel(p.label)}
                    </Link>
                  ))}
                </View>
              </View>

              <View style={{ width: 400 }} className="justify-center">
                {user.isLoggedIn ? (
                  <View className="mb-4">
                    <LiveAppointmentHUD inset={false} />
                  </View>
                ) : null}
                <OpenToday list={inCity} city={city} />
              </View>
            </View>
          </View>

          <View style={container}>
            <View className={`border-t ${isDark ? 'border-ink-800' : 'border-ink-200'}`} />
            <View className="mt-6 -mx-4" onLayout={(e) => (resultsY.current = e.nativeEvent.layout.y)}>
              <CategoryFilters selectedId={categoryId} onSelect={selectCategory} />
              {feeds}
            </View>

            <BusinessBand />
          </View>
          <SiteFooter />
        </ScrollView>
      </View>
    );
  }

  // ---------------------------------------------------------------- MOBİL
  return (
    <View className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`}>
      {seo}
      <HomeHeader onNotificationsPress={() => router.push('/(tabs)/notifications')} onProfilePress={() => router.push('/(tabs)/profile')} />
      {viewMode === 'map' ? (
        <View className="flex-1">
          <View className="px-4 pb-3 flex-row items-center" style={{ gap: 8 }}>
            <View className="flex-1">
              <SearchBar value={query} onChangeText={setQuery} />
            </View>
            <Pressable onPress={() => setViewMode('list')} className="h-12 px-3.5 rounded-lg bg-ink-950 flex-row items-center" accessibilityRole="button">
              <Ionicons name="list-outline" size={18} color="#FFFFFF" />
              <Text className="text-[13px] font-semibold ml-1.5 text-white">{tt("Liste")}</Text>
            </Pressable>
          </View>
          <BusinessMap businesses={results} fill fallback={<InteractiveMapView businesses={results} />} />
        </View>
      ) : (
        <ScrollView ref={scrollRef} className="flex-1" contentContainerClassName="pb-8" showsVerticalScrollIndicator={false}>
          <View className="px-4 pt-2 pb-5">
            <Text
              accessibilityRole="header"
              aria-level={1}
              className={`font-display text-[28px] leading-[34px] font-extrabold ${isDark ? 'text-white' : 'text-ink-950'}`}
            >
              {tt("Yakınındaki işletmelerden online randevu al.")}
            </Text>
            <View className="flex-row items-center mt-4" style={{ gap: 8 }}>
              <View className="flex-1">
                <SearchBar value={query} onChangeText={setQuery} onSubmit={scrollToResults} />
              </View>
              <Pressable
                onPress={() => setViewMode('map')}
                className={`h-12 w-12 rounded-lg border items-center justify-center ${isDark ? 'bg-ink-900 border-ink-700' : 'bg-white border-ink-300'}`}
                accessibilityRole="button"
                accessibilityLabel={tt("Haritada gör")}
              >
                <Ionicons name="map-outline" size={20} color={isDark ? '#E3DBD0' : '#1C1814'} />
              </Pressable>
            </View>
          </View>

          <LiveAppointmentHUD />
          <View onLayout={(e) => (resultsY.current = e.nativeEvent.layout.y)}>
            <CategoryFilters selectedId={categoryId} onSelect={selectCategory} />
            {feeds}
          </View>
          <View className="px-4">
            <BusinessBand compact />
          </View>
          <SiteFooter />
        </ScrollView>
      )}
    </View>
  );
}
