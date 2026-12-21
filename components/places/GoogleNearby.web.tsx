import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { telHref } from '@/constants/seo';
import { useConsent } from '@/context/ConsentContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { loadGoogleMaps, mapsKey } from '@/utils/googleMaps';

import type { GoogleNearbyProps } from './GoogleNearby';
import { tt } from '@/utils/i18n';

type GPlace = { id: string; name: string; address: string; rating?: number; count?: number; phone?: string; url?: string };

/**
 * Google Haritalar'da kayıtlı, Bookly'de olmayan gerçek işletmeler.
 * Veri, Google'ın resmi Places API (New) ile sayfa açıldığında canlı çekilir; sunucuya ya da
 * tarayıcı deposuna kaydedilmez (Google koşulları). Yalnızca bu oturumda tekrar istek atmamak için bellekte tutulur.
 * Kullanıcı Google hizmetlerine (çerez tercihleri) izin vermeden istek atılmaz.
 */
const sessionCache = new Map<string, GPlace[]>();
const FIELDS = ['id', 'displayName', 'formattedAddress', 'googleMapsURI', 'rating', 'userRatingCount', 'nationalPhoneNumber'];

export function GoogleNearby({ query, areaLabel, categoryLabel }: GoogleNearbyProps) {
  const { consent, allowMaps } = useConsent();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const enabled = Boolean(mapsKey());
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [places, setPlaces] = useState<GPlace[]>([]);

  useEffect(() => {
    if (!enabled || !consent.maps) return;
    let alive = true;
    const hit = sessionCache.get(query);
    if (hit) {
      setPlaces(hit);
      setState('ready');
      return;
    }
    setState('loading');
    loadGoogleMaps()
      .then((g: any) => g.maps.importLibrary('places'))
      .then(({ Place }: any) => Place.searchByText({ textQuery: query, fields: FIELDS, maxResultCount: 8, language: 'tr', region: 'tr' }))
      .then(({ places: found }: any) => {
        const list: GPlace[] = (found || []).map((p: any) => ({
          id: p.id,
          name: p.displayName || '',
          address: p.formattedAddress || '',
          rating: typeof p.rating === 'number' ? p.rating : undefined,
          count: typeof p.userRatingCount === 'number' ? p.userRatingCount : undefined,
          phone: p.nationalPhoneNumber || undefined,
          url: p.googleMapsURI || undefined,
        }));
        sessionCache.set(query, list);
        if (alive) {
          setPlaces(list);
          setState('ready');
        }
      })
      .catch(() => alive && setState('error'));
    return () => {
      alive = false;
    };
  }, [query, consent.maps, enabled]);

  if (!enabled) return null;

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const soft = isDark ? 'text-ink-400' : 'text-ink-500';
  const box = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const line = isDark ? 'border-ink-800' : 'border-ink-200';
  const icon = isDark ? '#E3DBD0' : '#383129';

  return (
    <View className="mt-14" accessibilityLabel={tt("Google Maps'teki diğer işletmeler")}>
      <Text accessibilityRole="header" aria-level={2} className={`font-display text-[22px] font-bold ${strong}`}>
        {tt("Bookly'de olmayan işletmeler")}
      </Text>
      <Text className={`text-[15px] leading-6 mt-1.5 ${body}`} style={{ maxWidth: 720 }}>
        {areaLabel} {tt("çevresinde Google Maps'te kayıtlı diğer")}{" "}{categoryLabel.toLocaleLowerCase('tr-TR')} {tt("işletmeleri. Bu işletmeler Bookly'den randevu almıyor; aramak ya da yol tarifi almak için Google Maps'te açabilirsin.")}
      </Text>

      {!consent.maps ? (
        <View className={`mt-5 rounded-xl border p-5 ${box} ${isDesktop ? 'flex-row items-center' : ''}`} style={{ gap: 16 }}>
          <Text className={`text-[15px] leading-6 flex-1 ${body}`}>
            {tt("Bu liste Google'dan canlı yüklenir. Görmek için Google hizmetlerine (harita ve işletme araması) izin vermen gerekiyor.")}
          </Text>
          <View className="items-start">
            <Button label={tt("İzin ver ve göster")} variant={isDark ? 'inverse' : 'dark'} onPress={allowMaps} />
          </View>
        </View>
      ) : state === 'error' ? (
        <Text className={`text-sm mt-5 ${soft}`}>{tt("Google Maps verisi şu an yüklenemedi.")}</Text>
      ) : (
        <View className={`mt-5 rounded-xl border ${box}`}>
          {state !== 'ready'
            ? [0, 1, 2].map((i) => (
                <View key={i} className={`px-5 py-4 ${i ? `border-t ${line}` : ''}`}>
                  <View className={`h-4 w-48 rounded ${isDark ? 'bg-ink-800' : 'bg-ink-100'}`} />
                  <View className={`h-3 w-72 rounded mt-2.5 ${isDark ? 'bg-ink-800' : 'bg-ink-100'}`} />
                </View>
              ))
            : places.length === 0
              ? <Text className={`text-sm px-5 py-5 ${soft}`}>{tt("Google Maps'te bu bölge için sonuç bulunamadı.")}</Text>
              : places.map((p, i) => {
                  const tel = telHref(p.phone);
                  return (
                    <View
                      key={p.id}
                      className={`px-5 py-4 ${i ? `border-t ${line}` : ''} ${isDesktop ? 'flex-row items-center' : ''}`}
                      style={{ gap: 12 }}
                    >
                      <View className="flex-1">
                        <Text className={`text-[15px] font-semibold ${strong}`} numberOfLines={1}>
                          {p.name}
                        </Text>
                        <View className="flex-row items-center flex-wrap mt-1" style={{ columnGap: 10, rowGap: 2 }}>
                          {p.rating ? (
                            <Text className={`text-[13px] tabular-nums ${body}`}>
                              ★ {p.rating.toFixed(1).replace('.', ',')}
                              {p.count ? <Text className={soft}> ({p.count})</Text> : null}
                            </Text>
                          ) : null}
                          <Text className={`text-[13px] flex-shrink ${soft}`} numberOfLines={1}>
                            {p.address}
                          </Text>
                        </View>
                      </View>
                      <View className="flex-row" style={{ gap: 8 }}>
                        {tel ? (
                          <Pressable
                            onPress={() => Linking.openURL(tel)}
                            accessibilityRole="link"
                            accessibilityLabel={tt("{0} ara: {1}", p.name, p.phone)}
                            className={`h-9 px-3 rounded-lg border flex-row items-center ${isDark ? 'border-ink-700 hover:border-ink-400' : 'border-ink-300 hover:border-ink-950'}`}
                            style={{ gap: 6 }}
                          >
                            <Ionicons name="call-outline" size={15} color={icon} />
                            <Text className={`text-[13px] font-semibold ${strong}`}>{tt("Ara")}</Text>
                          </Pressable>
                        ) : null}
                        {p.url ? (
                          <Pressable
                            onPress={() => Linking.openURL(p.url!)}
                            accessibilityRole="link"
                            accessibilityLabel={tt("{0}, Google Maps'te aç", p.name)}
                            className={`h-9 px-3 rounded-lg border flex-row items-center ${isDark ? 'border-ink-700 hover:border-ink-400' : 'border-ink-300 hover:border-ink-950'}`}
                            style={{ gap: 6 }}
                          >
                            <Ionicons name="open-outline" size={15} color={icon} />
                            <Text className={`text-[13px] font-semibold ${strong}`}>{tt("Google Maps'te aç")}</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
        </View>
      )}
      {consent.maps && state !== 'error' ? (
        <Text className={`text-xs mt-2 text-right ${soft}`} style={{ fontFamily: 'Roboto, Arial, sans-serif' }}>
          {tt("Kaynak: Google Maps")}
        </Text>
      ) : null}
    </View>
  );
}
