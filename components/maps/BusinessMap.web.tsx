import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { BusinessMapProps } from './BusinessMap';
import { CoverImage } from '@/components/ui/CoverImage';
import { categoryName } from '@/constants/seo';
import { useConsent } from '@/context/ConsentContext';
import { useTheme } from '@/context/ThemeContext';
import type { Business } from '@/types';
import { loadGoogleMaps, mapsKey } from '@/utils/googleMaps';
import { tt } from '@/utils/i18n';

/**
 * Google Haritalar (Maps JavaScript API). Anahtar .env içindeki EXPO_PUBLIC_GOOGLE_MAPS_KEY'den gelir.
 * - Kullanıcı çerez bandında haritaya izin vermeden Google'a istek gönderilmez.
 * - Anahtar yoksa, yüklenemezse ya da Google anahtarı reddederse `fallback` gösterilir.
 */
const MAX_MARKERS = 250;

export function BusinessMap({ businesses, fill, height = 280, single, fallback }: BusinessMapProps) {
  const { isDark } = useTheme();
  const { consent, allowMaps } = useConsent();
  const hostRef = useRef<any>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [selected, setSelected] = useState<Business | null>(null);

  // Binlerce işaret haritayı yavaşlatır: en çok değerlendirilen MAX_MARKERS işletme gösterilir
  const located = useMemo(() => businesses.filter((b) => b.coordinates?.lat && b.coordinates?.lng), [businesses]);
  const points = useMemo(
    () =>
      located.length > MAX_MARKERS
        ? [...located].sort((a, b) => b.rating * Math.log(b.reviewCount + 2) - a.rating * Math.log(a.reviewCount + 2)).slice(0, MAX_MARKERS)
        : located,
    [located]
  );
  const capped = located.length > points.length;
  const pointsKey = points.map((b) => b.id).join(',');
  const enabled = Boolean(mapsKey()) && consent.maps;

  // Anahtar reddedilirse Google haritayı gri bir hata kutusuyla değiştirir; biz yedek görünüme geçeriz.
  useEffect(() => {
    const onFail = () => setState('error');
    window.addEventListener('bookly-maps-auth-failure', onFail);
    return () => window.removeEventListener('bookly-maps-auth-failure', onFail);
  }, []);

  useEffect(() => {
    if (!enabled || !hostRef.current) return;
    let cancelled = false;
    const markers: any[] = [];
    setState('loading');
    setSelected(null);

    loadGoogleMaps()
      .then(async (google) => {
        if (cancelled || !hostRef.current) return;
        const { Map } = await google.maps.importLibrary('maps');
        const { AdvancedMarkerElement } = await google.maps.importLibrary('marker');
        const first = points[0]?.coordinates;
        const map = new Map(hostRef.current as HTMLElement, {
          mapId: 'DEMO_MAP_ID',
          center: first ? { lat: first.lat, lng: first.lng } : { lat: 39.92, lng: 32.85 },
          zoom: single ? 15 : 12,
          colorScheme: isDark ? 'DARK' : 'LIGHT',
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: single ? 'cooperative' : 'greedy',
          clickableIcons: false,
        });

        const bounds = new google.maps.LatLngBounds();
        points.forEach((b) => {
          const el = document.createElement('button');
          el.type = 'button';
          el.setAttribute('aria-label', tt("{0}, {1} puan", b.name, b.rating.toFixed(1)));
          el.textContent = single ? b.name : `★ ${b.rating.toFixed(1)}`;
          el.style.cssText = [
            'font: 600 13px "Instrument Sans", system-ui, sans-serif',
            'padding: 6px 10px',
            'border-radius: 999px',
            'border: 2px solid #fff',
            `background: ${single ? '#C2410C' : '#17130F'}`,
            'color: #fff',
            'box-shadow: 0 2px 8px rgba(0,0,0,.25)',
            'cursor: pointer',
            'white-space: nowrap',
          ].join(';');
          const marker = new AdvancedMarkerElement({
            map,
            position: { lat: b.coordinates!.lat, lng: b.coordinates!.lng },
            content: el,
            title: b.name,
          });
          marker.addListener('click', () => {
            markers.forEach((m) => ((m.content as HTMLElement).style.background = single ? '#C2410C' : '#17130F'));
            el.style.background = '#C2410C';
            setSelected(b);
          });
          markers.push(marker);
          bounds.extend(marker.position);
        });
        if (points.length > 1) map.fitBounds(bounds, 48);
        if (!cancelled) setState('ready');
      })
      .catch(() => !cancelled && setState('error'));

    return () => {
      cancelled = true;
      markers.forEach((m) => (m.map = null));
    };
    // isDark: koyu/açık harita stili yalnızca oluştururken seçilebiliyor
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, pointsKey, isDark, single]);

  const box = fill ? { flex: 1, minHeight: 360 } : { height };

  if (!mapsKey() || state === 'error') {
    return <View style={box}>{fallback}</View>;
  }

  if (!consent.maps) {
    return (
      <View
        style={box}
        className={`rounded-xl border items-center justify-center px-6 ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-ink-100 border-ink-200'}`}
      >
        <Ionicons name="map-outline" size={28} color={isDark ? '#8C8276' : '#655C52'} />
        <Text className={`text-sm text-center leading-6 mt-3 ${isDark ? 'text-ink-300' : 'text-ink-600'}`} style={{ maxWidth: 380 }}>
          {tt("Haritayı göstermek için Google Haritalar yüklenecek. Google bu sırada çerez kullanabilir ve IP adresini işleyebilir.")}
        </Text>
        <Pressable onPress={allowMaps} accessibilityRole="button" className={`mt-4 h-10 px-4 rounded-lg justify-center ${isDark ? 'bg-white' : 'bg-ink-950'}`}>
          <Text className={`text-sm font-semibold ${isDark ? 'text-ink-950' : 'text-white'}`}>{tt("Haritayı göster")}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={box} className={`rounded-xl overflow-hidden border ${isDark ? 'border-ink-800 bg-ink-900' : 'border-ink-200 bg-ink-100'}`}>
      <View ref={hostRef} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} accessibilityLabel={tt("Google Haritalar")} />
      {capped && state === 'ready' ? (
        <View pointerEvents="none" className="absolute top-3 left-3 right-3 items-center">
          <View className={`px-3 py-1.5 rounded-full ${isDark ? 'bg-ink-950/90' : 'bg-white/95'} shadow-sm`}>
            <Text className={`text-xs ${isDark ? 'text-ink-200' : 'text-ink-700'}`}>
              {located.length} {tt("işletmeden en çok değerlendirilen")}{" "}{points.length} {tt("tanesi gösteriliyor. Şehir seçerek daraltabilirsin.")}
            </Text>
          </View>
        </View>
      ) : null}
      {state === 'loading' ? (
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <Text className={`text-sm ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>{tt("Harita yükleniyor…")}</Text>
        </View>
      ) : null}
      {selected && !single ? (
        <View className="absolute left-3 right-3 bottom-3 items-center" pointerEvents="box-none">
          <Pressable
            onPress={() => router.push(`/business/${selected.id}` as any)}
            accessibilityRole="link"
            className={`w-full flex-row items-center rounded-xl border p-3 shadow-xl ${isDark ? 'bg-ink-900 border-ink-700' : 'bg-white border-ink-200'}`}
            style={{ maxWidth: 440 }}
          >
            <CoverImage uri={selected.imageUrl} categoryId={selected.categoryId} className="h-14 w-14 rounded-lg" iconSize={20} />
            <View className="flex-1 ml-3">
              <Text className={`text-[15px] font-semibold ${isDark ? 'text-white' : 'text-ink-950'}`} numberOfLines={1}>
                {selected.name}
              </Text>
              <Text className={`text-[13px] mt-0.5 ${isDark ? 'text-ink-400' : 'text-ink-500'}`} numberOfLines={1}>
                {tt(categoryName(selected.categoryId))} · {selected.location} · ★ {selected.rating.toFixed(1)}
              </Text>
            </View>
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                router.push(`/booking/${selected.id}` as any);
              }}
              accessibilityRole="button"
              className="h-9 px-3.5 rounded-lg bg-brand-600 hover:bg-brand-700 justify-center ml-2"
            >
              <Text className="text-[13px] font-semibold text-white">{tt("Randevu al")}</Text>
            </Pressable>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
