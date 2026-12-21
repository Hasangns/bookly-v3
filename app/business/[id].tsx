import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BeforeAfterShowcase } from '@/components/business/BeforeAfterShowcase';
import { InteractiveMapView } from '@/components/home/InteractiveMapView';
import { BusinessMap } from '@/components/maps/BusinessMap';
import { AnimatedHeart } from '@/components/motion/AnimatedHeart';
import { Seo } from '@/components/seo/Seo';
import { SiteFooter } from '@/components/site/SiteFooter';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { resolveLayout, type SectionId } from '@/constants/storefront';
import {
  breadcrumbJsonLd,
  businessCity,
  businessDistrict,
  businessJsonLd,
  businessPageCopy,
  categoryName,
  categoryPath,
  placeOf,
  slugify,
  telHref,
} from '@/constants/seo';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { DESKTOP_MAX_WIDTH, useResponsive } from '@/hooks/useResponsive';
import type { Business } from '@/types';
import { directionsUrl } from '@/utils/calendar';
import { firstOpenSlot } from '@/utils/slots';
import { stripEmoji } from '@/utils/text';
import { hoursLabel, locale, relDate, tt } from '@/utils/i18n';

function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  const { isDark } = useTheme();
  return (
    <View className="mt-10">
      <View className="flex-row items-center justify-between mb-4">
        <Text accessibilityRole="header" aria-level={2} className={`font-display text-[22px] font-bold ${isDark ? 'text-white' : 'text-ink-950'}`}>
          {title}
        </Text>
        {right}
      </View>
      {children}
    </View>
  );
}

function InfoRow({ icon, children }: { icon: keyof typeof Ionicons.glyphMap; children: React.ReactNode }) {
  const { isDark } = useTheme();
  return (
    <View className="flex-row items-start py-2.5">
      <Ionicons name={icon} size={18} color={isDark ? '#A39A8E' : '#655C52'} style={{ marginTop: 1 }} />
      <View className="flex-1 ml-3">{children}</View>
    </View>
  );
}

/** Sağ sütun (masaüstü) / sayfa içi kutu (mobil): adres, telefon, saatler, harita */
function ContactCard({ business }: { business: Business }) {
  const { isDark } = useTheme();
  const tel = telHref(business.phone);
  const text = `text-sm leading-6 ${isDark ? 'text-ink-200' : 'text-ink-800'}`;
  return (
    <View className={`rounded-xl border overflow-hidden ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`}>
      <BusinessMap
        businesses={[business]}
        single
        height={190}
        fallback={
          <Pressable onPress={() => Linking.openURL(directionsUrl(business))} className={`flex-1 items-center justify-center ${isDark ? 'bg-ink-800' : 'bg-ink-100'}`}>
            <Ionicons name="map-outline" size={26} color={isDark ? '#8C8276' : '#655C52'} />
            <Text className={`text-sm mt-2 underline ${isDark ? 'text-ink-200' : 'text-ink-700'}`}>{tt("Google Haritalar'da aç")}</Text>
          </Pressable>
        }
      />
      <View className="px-4 py-2">
        <InfoRow icon="location-outline">
          <Text className={text}>{business.address || business.location}</Text>
          <Pressable onPress={() => Linking.openURL(directionsUrl(business))} accessibilityRole="link">
            <Text className={`text-sm font-semibold underline ${isDark ? 'text-white' : 'text-ink-950'}`}>{tt("Yol tarifi al")}</Text>
          </Pressable>
        </InfoRow>
        {business.phone ? (
          <InfoRow icon="call-outline">
            {tel ? (
              <Pressable onPress={() => Linking.openURL(tel)} accessibilityRole="link" accessibilityLabel={tt("Ara: {0}", business.phone)}>
                <Text className={`text-sm font-semibold underline ${isDark ? 'text-white' : 'text-ink-950'}`}>{business.phone}</Text>
              </Pressable>
            ) : (
              <Text className={text}>{business.phone}</Text>
            )}
          </InfoRow>
        ) : null}
        <InfoRow icon="time-outline">
          <Text className={text}>{hoursLabel(business.workingHours) || tt("Çalışma saatleri belirtilmemiş")}</Text>
        </InfoRow>
      </View>
    </View>
  );
}

export default function BusinessDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, businesses, appointments, currentUserRole, favorites, toggleFavorite, setActiveBusinessId } = useBooking();
  const { showToast } = useFeedback();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();

  const business = businesses.find((b) => b.id === id);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(business?.services?.[0]?.id ?? null);
  const [followedStaffIds, setFollowedStaffIds] = useState<string[]>([]);

  const similar = useMemo(
    () =>
      business
        ? businesses
            .filter((b) => b.id !== business.id && b.categoryId === business.categoryId && b.verificationStatus === 'approved' && businessCity(b) === businessCity(business))
            .sort((a, b) => b.rating - a.rating)
            .slice(0, 3)
        : [],
    [business, businesses]
  );

  if (!business) {
    return (
      <SafeAreaView className={`flex-1 items-center justify-center px-6 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`}>
        <Seo title={tt("İşletme bulunamadı")} noindex />
        <Text className={`font-display text-2xl font-bold ${isDark ? 'text-white' : 'text-ink-950'}`}>{tt("İşletme bulunamadı")}</Text>
        <Text className={`text-sm mt-2 text-center ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>
          {tt("Bu işletme kaldırılmış ya da bağlantı hatalı olabilir.")}
        </Text>
        <View className="mt-5">
          <Button label={tt("Ana sayfaya dön")} variant="dark" onPress={() => router.push('/(tabs)')} />
        </View>
      </SafeAreaView>
    );
  }

  const canManage = user.isLoggedIn && (currentUserRole === 'business_owner' || currentUserRole === 'admin');
  const isClosed = business.isOpenForBooking === false;
  const promo = business.promoText || business.layoutConfig?.promoBannerText;
  const layout = resolveLayout(business.storefront);
  // Bu işletmeden aldığı, saati geçmiş ve henüz yorumlanmamış randevusu olan müşteri yorum yazabilir
  const reviewedIds = new Set((business.reviews || []).map((r) => r.appointmentId).filter(Boolean));
  const reviewable = user.isLoggedIn
    ? appointments.find(
        (a) =>
          a.businessId === business.id &&
          a.status !== 'cancelled' &&
          (a.status === 'completed' || new Date(`${a.date}T${a.timeSlot}:00`).getTime() < Date.now()) &&
          !reviewedIds.has(a.id)
      )
    : undefined;
  const photoList = [business.imageUrl, ...(business.gallery || [])].filter(Boolean) as string[];
  const selected = business.services?.find((s) => s.id === selectedServiceId) || business.services?.[0];
  const slot = firstOpenSlot(business);
  const district = businessDistrict(business);
  const city = businessCity(business);
  const cat = tt(categoryName(business.categoryId));
  const districtPlace = placeOf(city, district);
  const cityPlace = placeOf(city);
  const copy = businessPageCopy(business);
  const isFav = favorites.includes(business.id);
  const tel = telHref(business.phone);

  const book = () =>
    router.push({ pathname: '/booking/[id]', params: { id: business.id, serviceId: selected?.id || '' } } as any);

  const toggleFav = () => {
    toggleFavorite(business.id);
    showToast(isFav ? tt("Favorilerden çıkarıldı") : tt("Favorilere eklendi"), business.name, isFav ? 'info' : 'success');
  };

  const followStaff = (staffId: string, staffName: string) => {
    const on = followedStaffIds.includes(staffId);
    setFollowedStaffIds((prev) => (on ? prev.filter((s) => s !== staffId) : [...prev, staffId]));
    showToast(on ? tt("Takip bırakıldı") : tt("Takip ediliyor"), on ? tt("{0} için bildirimler kapandı.", staffName) : tt("{0} boş saat açınca haber vereceğiz.", staffName), on ? 'info' : 'success');
  };

  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const body = isDark ? 'text-ink-200' : 'text-ink-700';
  const strong = isDark ? 'text-white' : 'text-ink-950';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';

  const breadcrumbs = [
    { name: 'Bookly', path: '/' },
    { name: cat, path: categoryPath(business.categoryId) },
    ...(cityPlace ? [{ name: city, path: categoryPath(business.categoryId, cityPlace) }] : []),
    ...(districtPlace && districtPlace.kind === 'district' ? [{ name: district, path: categoryPath(business.categoryId, districtPlace) }] : []),
    { name: business.name, path: `/business/${business.id}` },
  ];

  const header = (
    <View>
      {/* Gezinti yolu */}
      <View className="flex-row flex-wrap items-center" style={{ gap: 6 }}>
        {breadcrumbs.slice(0, -1).map((c) => (
          <View key={c.path} className="flex-row items-center" style={{ gap: 6 }}>
            <Link href={c.path as any} className={`text-[13px] ${muted} hover:underline`}>
              {c.name}
            </Link>
            <Ionicons name="chevron-forward" size={12} color="#8C8276" />
          </View>
        ))}
        <Text className={`text-[13px] ${muted}`} numberOfLines={1}>
          {business.name}
        </Text>
      </View>

      <View className="flex-row items-start mt-3">
        <View className="flex-1 pr-4">
          <Text accessibilityRole="header" aria-level={1} className={`font-display ${isDesktop ? 'text-[40px] leading-[46px]' : 'text-[28px] leading-[34px]'} font-extrabold ${strong}`}>
            {business.name}
          </Text>
          <View className="flex-row flex-wrap items-center mt-2.5" style={{ columnGap: 12, rowGap: 4 }}>
            <View className="flex-row items-center">
              <Ionicons name="star" size={15} color="#F59E0B" />
              {business.reviewCount ? (
                <>
                  <Text className={`text-[15px] font-semibold ml-1 ${strong}`}>{business.rating.toFixed(1)}</Text>
                  <Text className={`text-[15px] ml-1 ${muted}`}>({business.reviewCount} {tt("değerlendirme)")}</Text>
                </>
              ) : (
                <Text className={`text-[15px] ml-1 ${muted}`}>{tt("Henüz değerlendirme yok")}</Text>
              )}
            </View>
            <Text className={`text-[15px] ${muted}`}>·</Text>
            <Text className={`text-[15px] ${body}`}>
              {cat} · {district}, {city}
            </Text>
            {business.verified ? (
              <View className="flex-row items-center">
                <Ionicons name="checkmark-circle" size={16} color="#C2410C" />
                <Text className={`text-[13px] font-semibold ml-1 ${body}`}>{tt("Doğrulanmış işletme")}</Text>
              </View>
            ) : null}
          </View>
        </View>
        <View className="flex-row items-center" style={{ gap: 8 }}>
          {canManage ? <Button label={tt("Yönet")} icon="settings-outline" variant="outline" size="sm" onPress={() => { setActiveBusinessId(business.id); router.push('/owner/dashboard' as any); }} /> : null}
          <View className={`h-10 w-10 rounded-full items-center justify-center border ${isDark ? 'border-ink-700' : 'border-ink-300'}`}>
            <AnimatedHeart filled={isFav} size={20} idleColor={isDark ? '#E3DBD0' : '#1C1814'} onToggle={toggleFav} />
          </View>
        </View>
      </View>
    </View>
  );

  const services = (
    <Section title={tt("Hizmetler")}>
      <View className={`rounded-xl border ${card}`}>
        {(business.services || []).map((service, i) => {
          const isSel = selected?.id === service.id;
          return (
            <Pressable
              key={service.id}
              onPress={() => setSelectedServiceId(service.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSel }}
              className={`flex-row items-center px-4 py-4 ${i ? (isDark ? 'border-t border-ink-800' : 'border-t border-ink-100') : ''} ${isDark ? 'hover:bg-ink-800/60' : 'hover:bg-ink-50'}`}
            >
              <View
                className={`h-5 w-5 rounded-full border-2 items-center justify-center mr-3.5 ${isSel ? 'border-brand-600' : isDark ? 'border-ink-600' : 'border-ink-300'}`}
              >
                {isSel ? <View className="h-2.5 w-2.5 rounded-full bg-brand-600" /> : null}
              </View>
              <View className="flex-1 pr-3">
                <Text className={`text-[15px] font-semibold ${strong}`}>{service.name}</Text>
                <Text className={`text-[13px] leading-5 mt-0.5 ${muted}`}>{service.description}</Text>
              </View>
              <View className="items-end">
                <Text className={`text-[15px] font-semibold tabular-nums ${strong}`}>{service.price.toLocaleString(locale)} ₺</Text>
                <Text className={`text-[13px] ${muted}`}>{tt("{0} dk", service.durationMinutes)}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Section>
  );

  const summary = business.aiSummaryDetail || business.aiSummary ? (
    <Section title={tt("Yorumlardan öne çıkanlar")}>
      <View className={`rounded-xl border p-5 ${card}`}>
        <Text className={`text-[15px] leading-6 ${body}`}>{business.aiSummaryDetail?.highlight || business.aiSummary}</Text>
        {business.aiSummaryDetail?.topStrengths?.length ? (
          <View className="flex-row flex-wrap mt-4" style={{ gap: 8 }}>
            {business.aiSummaryDetail.topStrengths.map((s) => (
              <View key={s} className={`flex-row items-center px-3 py-1.5 rounded-full ${isDark ? 'bg-ink-800' : 'bg-ink-100'}`}>
                <Ionicons name="checkmark" size={14} color={isDark ? '#E3DBD0' : '#1C1814'} />
                <Text className={`text-[13px] ml-1.5 ${body}`}>{s}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Section>
  ) : null;

  const staff = business.staffList?.length ? (
    <Section title={tt("Ekip")}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
        {business.staffList.map((st) => {
          const on = followedStaffIds.includes(st.id);
          return (
            <View key={st.id} className={`w-44 p-4 rounded-xl border ${card}`}>
              {st.avatarUrl ? (
                <Image source={{ uri: st.avatarUrl }} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: isDark ? '#26211C' : '#EFE9E1' }} />
              ) : (
                <View style={{ width: 48, height: 48, borderRadius: 24 }} className={`items-center justify-center ${isDark ? 'bg-ink-800' : 'bg-ink-100'}`}>
                  <Text className={`text-[15px] font-semibold ${strong}`}>{st.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</Text>
                </View>
              )}
              <Text className={`text-[15px] font-semibold mt-3 ${strong}`} numberOfLines={1}>
                {st.name}
              </Text>
              <Text className={`text-[13px] leading-5 mt-0.5 ${muted}`} numberOfLines={2}>
                {st.title}
              </Text>
              <View className="flex-row items-center mt-2">
                <Ionicons name="star" size={13} color="#F59E0B" />
                <Text className={`text-[13px] font-semibold ml-1 ${strong}`}>{st.rating.toFixed(1)}</Text>
              </View>
              <Pressable
                onPress={() => followStaff(st.id, st.name)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                className={`mt-3 h-9 rounded-lg flex-row items-center justify-center border ${on ? (isDark ? 'bg-white border-white' : 'bg-ink-950 border-ink-950') : isDark ? 'border-ink-600' : 'border-ink-300'}`}
              >
                <Ionicons name={on ? 'checkmark' : 'notifications-outline'} size={14} color={on ? (isDark ? '#17130F' : '#FFFFFF') : isDark ? '#E3DBD0' : '#1C1814'} />
                <Text className={`text-[13px] font-semibold ml-1.5 ${on ? (isDark ? 'text-ink-950' : 'text-white') : strong}`}>{on ? tt("Takip ediliyor") : tt("Takip et")}</Text>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    </Section>
  ) : null;

  const reviews = (
    <Section
      title={tt("Değerlendirmeler")}
      right={
        reviewable ? (
          <Button label={tt("Değerlendir")} icon="star-outline" size="sm" variant={isDark ? 'inverse' : 'dark'} onPress={() => router.push(`/review/${reviewable.id}` as any)} />
        ) : (
          <Text className={`text-[13px] ${muted}`}>{business.reviewCount} {tt("değerlendirme")}</Text>
        )
      }
    >
      {business.reviews?.length ? (
        <View className={`rounded-xl border ${card}`}>
          {business.reviews.map((rev, i) => (
            <View key={rev.id} className={`p-4 ${i ? (isDark ? 'border-t border-ink-800' : 'border-t border-ink-100') : ''}`}>
              <View className="flex-row items-center justify-between">
                <Text className={`text-sm font-semibold ${strong}`}>{rev.userName}</Text>
                <View className="flex-row" accessibilityLabel={tt("{0} yıldız", rev.rating)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Ionicons key={n} name={n <= Math.round(rev.rating) ? 'star' : 'star-outline'} size={13} color="#F59E0B" />
                  ))}
                </View>
              </View>
              <Text className={`text-sm leading-6 mt-1.5 ${body}`}>{rev.comment}</Text>
              <Text className={`text-xs mt-2 ${muted}`}>
                {relDate(rev.date)} · {rev.source === 'google_maps' ? tt("Google Haritalar") : rev.source === 'sample' ? tt("Örnek değerlendirme") : tt("Bookly müşterisi")}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <Text className={`text-sm ${muted}`}>{tt("Henüz değerlendirme yok.")}</Text>
      )}
    </Section>
  );

  const about = (
    <>
      {business.aboutText ? (
        <Section title={tt("Hakkında")}>
          <Text className={`text-[15px] leading-7 ${body}`}>{business.aboutText}</Text>
          {business.amenities?.length ? (
            <View className="flex-row flex-wrap mt-4" style={{ gap: 8 }}>
              {business.amenities.map((a) => (
                <View key={a} className={`px-3 py-1.5 rounded-full border ${isDark ? 'border-ink-700' : 'border-ink-200 bg-white'}`}>
                  <Text className={`text-[13px] ${body}`}>{stripEmoji(a)}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </Section>
      ) : null}
    </>
  );

  const bookingCard = (
    <View className={`rounded-xl border p-5 ${card}`}>
      {selected ? (
        <>
          <Text className={`text-xs font-semibold ${muted}`}>{tt("Seçili hizmet")}</Text>
          <Text className={`text-[17px] font-semibold mt-1 ${strong}`}>{selected.name}</Text>
          <Text className={`text-sm mt-1 ${muted}`}>
            {selected.durationMinutes} {tt("dk ·")}{" "}<Text className={`font-semibold ${strong}`}>{selected.price.toLocaleString(locale)} ₺</Text>
          </Text>
        </>
      ) : null}
      {slot ? (
        <View className="flex-row items-center mt-4">
          <View className="h-2 w-2 rounded-full bg-emerald-500 mr-2" />
          <Text className={`text-sm ${body}`}>{tt("İlk boş saat:")}{" "}{slot.label}</Text>
        </View>
      ) : null}
      <View className="mt-4">
        <Button label={isClosed ? tt("Şu an randevu alınmıyor") : tt("Saat seç ve randevu al")} size="lg" full disabled={isClosed} onPress={book} />
      </View>
      <View className="flex-row mt-2.5" style={{ gap: 8 }}>
        {tel ? (
          <View className="flex-1">
            <Button label={tt("Ara")} icon="call-outline" variant="outline" full onPress={() => Linking.openURL(tel)} role="link" />
          </View>
        ) : null}
        <View className="flex-1">
          <Button label={tt("Soru sor")} icon="chatbubble-outline" variant="outline" full onPress={() => router.push(`/chat/${business.id}` as any)} />
        </View>
      </View>
      <Text className={`text-xs leading-5 mt-3 ${muted}`}>{tt("Randevundan 2 saat öncesine kadar ücretsiz iptal edebilirsin.")}</Text>
    </View>
  );

  const similarBlock = similar.length ? (
    <Section title={tt("{0} içinde benzer işletmeler", city)}>
      <View style={{ gap: 10 }}>
        {similar.map((b) => (
          <Pressable key={b.id} onPress={() => router.push(`/business/${b.id}` as any)} accessibilityRole="link" className={`flex-row items-center rounded-xl border p-3 ${card} ${isDark ? 'hover:border-ink-600' : 'hover:border-ink-400'}`}>
            <CoverImage uri={b.imageUrl} categoryId={b.categoryId} className="h-14 w-14 rounded-lg" iconSize={20} />
            <View className="flex-1 ml-3">
              <Text className={`text-[15px] font-semibold ${strong}`} numberOfLines={1}>{b.name}</Text>
              <Text className={`text-[13px] ${muted}`} numberOfLines={1}>{businessDistrict(b)} · {b.reviewCount ? `★ ${b.rating.toFixed(1)} (${b.reviewCount})` : tt("Yeni")}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#8C8276" />
          </Pressable>
        ))}
      </View>
    </Section>
  ) : null;

  // Fotoğraflar bölümü: masaüstünde sahibi en üste koyduysa büyük galeri, başka yere koyduysa ızgara
  const heroPhotos = layout.order[0] === 'photos' && !layout.hidden.includes('photos');
  const photosGrid = photoList.length || business.beforeAfterGallery?.length ? (
    <Section title={tt("Fotoğraflar")}>
      <View className="flex-row flex-wrap -m-1">
        {photoList.map((u, i) => (
          <View key={`${u}-${i}`} className="p-1" style={{ width: isDesktop ? '33.33%' : '50%' }}>
            <CoverImage alt={tt("{0} fotoğraf {1}", business.name, i + 1)} uri={u} categoryId={business.categoryId} className="w-full rounded-lg" style={{ aspectRatio: 4 / 3 }} iconSize={28} />
          </View>
        ))}
      </View>
      {business.beforeAfterGallery?.length ? (
        <View className="mt-6">
          <BeforeAfterShowcase items={business.beforeAfterGallery} />
        </View>
      ) : null}
    </Section>
  ) : null;
  const sectionNodes: Record<SectionId, React.ReactNode> = {
    photos: null,
    services,
    about,
    highlights: summary,
    staff,
    reviews,
  };
  /** Sahibinin vitrin düzenine göre bölümler. Masaüstünde en üstteki fotoğraflar büyük galeri olarak gösterilir. */
  const ordered = (desktop: boolean) =>
    layout.order
      .filter((id) => !layout.hidden.includes(id))
      .map((id) => {
        if (id === 'photos') {
          if (desktop && heroPhotos) return null;
          // Telefonda kapak zaten en üstte; galeri bölümü yalnızca birden fazla fotoğraf varsa
          if (!desktop && photoList.length < 2 && !business.beforeAfterGallery?.length) return null;
          return <React.Fragment key={id}>{photosGrid}</React.Fragment>;
        }
        return <React.Fragment key={id}>{sectionNodes[id]}</React.Fragment>;
      });

  const mine = currentUserRole === 'admin' || (currentUserRole === 'business_owner' && user.linkedBusinessId === business.id);
  const ownerBar = mine ? (
    <View className={`flex-row items-center flex-wrap rounded-lg border px-4 py-3 ${isDesktop ? 'mb-5' : 'mb-4'} ${isDark ? 'bg-ink-900 border-ink-700' : 'bg-white border-ink-300'}`} style={{ gap: 10 }}>
      <Ionicons name={currentUserRole === 'admin' ? 'shield-checkmark-outline' : 'storefront-outline'} size={17} color={isDark ? '#E3DBD0' : '#383129'} />
      <Text className={`flex-1 text-[14px] ${strong}`} style={{ minWidth: 180 }}>
        {currentUserRole === 'admin' ? tt("Yönetici olarak görüntülüyorsun") : tt("Bu senin işletmen")}
        {business.verificationStatus !== 'approved' ? <Text className={muted}> · {business.verificationStatus === 'rejected' ? tt("yayında değil") : tt("onay bekliyor")}</Text> : null}
      </Text>
      <Button label={tt("Vitrini düzenle")} size="sm" icon="color-palette-outline" onPress={() => router.push((currentUserRole === 'admin' ? `/owner/vitrin?id=${business.id}` : '/owner/vitrin') as any)} />
      <Button label={tt("Panel")} size="sm" variant="outline" onPress={() => router.push((currentUserRole === 'admin' ? `/owner/dashboard?id=${business.id}` : '/owner/dashboard') as any)} />
    </View>
  ) : null;

  const seo = (
    <Seo
      title={copy.title}
      description={copy.description}
      path={`/business/${business.id}`}
      image={business.imageUrl}
      jsonLd={[businessJsonLd(business), breadcrumbJsonLd(breadcrumbs)]}
    />
  );

  // ------------------------------------------------------------- MASAÜSTÜ
  if (isDesktop) {
    return (
      <View className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`}>
        {seo}
        <ScrollView>
          <View style={{ width: '100%', maxWidth: DESKTOP_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 32 }} className="pt-8">
            {ownerBar}
            {header}
            {promo ? (
              <View className={`mt-5 flex-row items-center rounded-lg px-4 py-3 border ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`}>
                <View className="h-2 w-2 rounded-full bg-brand-600 mr-3" />
                <Text className={`text-sm ${body}`}>{stripEmoji(promo)}</Text>
              </View>
            ) : null}
            {heroPhotos ? (
              <View className="flex-row mt-6" style={{ gap: 8, height: 400 }}>
                <CoverImage alt={tt("{0} fotoğrafı", business.name)} uri={business.imageUrl} categoryId={business.categoryId} className="flex-[2] rounded-l-xl" iconSize={64} />
                <View className="flex-1" style={{ gap: 8 }}>
                  <CoverImage alt={tt("{0} içeriden", business.name)} uri={business.gallery?.[0] || business.beforeAfterGallery?.[0]?.afterImage} categoryId={business.categoryId} className="flex-1 rounded-tr-xl" iconSize={32} />
                  <CoverImage alt={tt("{0} hizmet fotoğrafı", business.name)} uri={business.gallery?.[1] || business.beforeAfterGallery?.[1]?.afterImage} categoryId={business.categoryId} className="flex-1 rounded-br-xl" iconSize={32} />
                </View>
              </View>
            ) : null}

            <View className="flex-row mt-2" style={{ gap: 48 }}>
              <View className="flex-1">
                {isClosed ? (
                  <View className={`mt-8 rounded-lg border px-4 py-3 ${isDark ? 'border-ink-700' : 'border-ink-300 bg-white'}`}>
                    <Text className={`text-sm ${body}`}>{tt("Bu işletme şu anda yeni randevu almıyor.")}</Text>
                  </View>
                ) : null}
                {ordered(true)}
              </View>
              <View style={{ width: 360, position: 'sticky' as any, top: 24, alignSelf: 'flex-start' } as any} className="mt-10">
                {bookingCard}
                <View className="mt-4">
                  <ContactCard business={business} />
                </View>
                {similarBlock}
              </View>
            </View>
          </View>
          <SiteFooter />
        </ScrollView>
      </View>
    );
  }

  // ------------------------------------------------------------- MOBİL
  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`} edges={['bottom']}>
      {seo}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        <View className="relative">
          <CoverImage alt={tt("{0} fotoğrafı", business.name)} uri={business.imageUrl} categoryId={business.categoryId} className="w-full" style={{ aspectRatio: 4 / 3 }} iconSize={56} />
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.push('/(tabs)'))}
            accessibilityRole="button"
            accessibilityLabel={tt("Geri dön")}
            className="absolute top-4 left-4 h-10 w-10 rounded-full bg-white items-center justify-center shadow-md"
          >
            <Ionicons name="arrow-back" size={19} color="#17130F" />
          </Pressable>
        </View>
        <View className="px-4 pt-5">
          {ownerBar}
          {header}
          {promo ? (
            <View className={`mt-4 flex-row items-center rounded-lg px-3.5 py-3 border ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`}>
              <View className="h-2 w-2 rounded-full bg-brand-600 mr-3" />
              <Text className={`text-[13px] flex-1 ${body}`}>{stripEmoji(promo)}</Text>
            </View>
          ) : null}
          <View className="flex-row mt-5" style={{ gap: 8 }}>
            <View className="flex-1">
              <Button label={tt("Soru sor")} icon="chatbubble-outline" variant="outline" full onPress={() => router.push(`/chat/${business.id}` as any)} />
            </View>
            {tel ? (
              <View className="flex-1">
                <Button label={tt("Ara")} icon="call-outline" variant="outline" full onPress={() => Linking.openURL(tel)} role="link" />
              </View>
            ) : null}
          </View>
          {ordered(false)}
          <View className="mt-10">
            <ContactCard business={business} />
          </View>
          {similarBlock}
        </View>
        <SiteFooter />
      </ScrollView>

      {/* Sabit alt eylem çubuğu */}
      <View className={`flex-row items-center px-4 py-3 border-t ${isDark ? 'bg-ink-950 border-ink-800' : 'bg-white border-ink-200'}`} style={{ gap: 12 }}>
        <View className="flex-1">
          {selected ? (
            <>
              <Text className={`text-[13px] ${muted}`} numberOfLines={1}>{selected.name}</Text>
              <Text className={`text-[17px] font-semibold ${strong}`}>{selected.price.toLocaleString(locale)} ₺</Text>
            </>
          ) : null}
        </View>
        {tel ? (
          <Pressable onPress={() => Linking.openURL(tel)} accessibilityRole="link" accessibilityLabel={tt("Ara: {0}", business.phone)} className={`h-12 w-12 rounded-lg border items-center justify-center ${isDark ? 'border-ink-700' : 'border-ink-300'}`}>
            <Ionicons name="call-outline" size={20} color={isDark ? '#E3DBD0' : '#1C1814'} />
          </Pressable>
        ) : null}
        <Button label={isClosed ? tt("Kapalı") : tt("Randevu al")} size="lg" disabled={isClosed} onPress={book} />
      </View>
    </SafeAreaView>
  );
}
