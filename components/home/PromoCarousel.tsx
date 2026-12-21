import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import { tt } from '@/utils/i18n';

type Promo = {
  id: string;
  kicker: string;
  title: string;
  cta: string;
  icon: keyof typeof Ionicons.glyphMap;
  bg: string;
  accent: string;
  href: string;
};

const PROMOS: Promo[] = [
  { id: 'welcome', kicker: 'HOSGELDIN20', title: tt("İlk randevuna %20 indirim"), cta: tt("Kuponu kullan"), icon: 'pricetag', bg: '#C2410C', accent: '#F4CBB2', href: '/loyalty' },
  { id: 'happy', kicker: tt("Fırsat saatleri"), title: tt("Hafta içi 12:00–15:00 arası %15"), cta: tt("Saatleri gör"), icon: 'flash', bg: '#EA580C', accent: '#FED7AA', href: '/business/1' },
  { id: 'student', kicker: 'OGRENCI15', title: tt("Öğrencilere her hizmette %15"), cta: tt("Detaylar"), icon: 'school', bg: '#059669', accent: '#A7F3D0', href: '/loyalty' },
];

const INTERVAL_MS = 4500;

/** Ana sayfadaki otomatik kayan kampanya bandı. */
export function PromoCarousel({ inset = 16, height = 112 }: { inset?: number; height?: number } = {}) {
  const scrollRef = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const paused = useRef(false);
  const dot = useRef(PROMOS.map((_, i) => new Animated.Value(i === 0 ? 1 : 0))).current;

  useEffect(() => {
    PROMOS.forEach((_, i) =>
      Animated.timing(dot[i], { toValue: i === index ? 1 : 0, duration: 250, useNativeDriver: false }).start()
    );
  }, [index, dot]);

  useEffect(() => {
    if (!width) return;
    const t = setInterval(() => {
      if (paused.current) return;
      const next = (index + 1) % PROMOS.length;
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
      setIndex(next);
    }, INTERVAL_MS);
    return () => clearInterval(t);
  }, [index, width]);

  return (
    <View
      style={{ paddingHorizontal: inset }}
      className="mb-3"
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width - inset * 2)}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => (paused.current = true)}
        onMomentumScrollEnd={(e) => {
          paused.current = false;
          if (width) setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
        }}
        className="rounded-3xl"
        accessibilityLabel={tt("Kampanyalar")}
      >
        {PROMOS.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => router.push(p.href as any)}
            accessibilityRole="button"
            accessibilityLabel={`${p.title}. ${p.cta}`}
            style={{ width: width || 1, height, backgroundColor: p.bg }}
            className="rounded-3xl px-5 py-4 flex-row items-center overflow-hidden active:opacity-90"
          >
            <View className="flex-1 pr-3">
              <Text style={{ color: p.accent }} className="text-[11px] font-bold tracking-wider uppercase">
                {p.kicker}
              </Text>
              <Text className="text-white text-lg font-extrabold leading-6 mt-1" numberOfLines={2}>
                {p.title}
              </Text>
              <View className="flex-row items-center mt-2">
                <Text className="text-white text-xs font-bold">{p.cta}</Text>
                <Ionicons name="arrow-forward" size={13} color="#FFFFFF" style={{ marginLeft: 4 }} />
              </View>
            </View>
            <View className="w-16 h-16 rounded-2xl items-center justify-center" style={{ backgroundColor: 'rgba(255,255,255,0.16)' }}>
              <Ionicons name={p.icon} size={30} color="#FFFFFF" />
            </View>
            {/* dekoratif daire */}
            <View
              pointerEvents="none"
              style={{ position: 'absolute', right: -30, bottom: -50, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.08)' }}
            />
          </Pressable>
        ))}
      </ScrollView>

      <View className="flex-row justify-center mt-2 gap-1.5">
        {PROMOS.map((p, i) => (
          <Animated.View
            key={p.id}
            style={{
              height: 6,
              borderRadius: 3,
              width: dot[i].interpolate({ inputRange: [0, 1], outputRange: [6, 18] }),
              backgroundColor: dot[i].interpolate({ inputRange: [0, 1], outputRange: ['#CBC1B4', '#C2410C'] }),
            }}
          />
        ))}
      </View>
    </View>
  );
}
