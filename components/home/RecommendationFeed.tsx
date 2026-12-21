import type React from 'react';
import { useEffect, useRef } from 'react';
import { Animated, Platform, Text, View } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

import { BusinessCard } from '@/components/home/BusinessCard';
import { useResponsive } from '@/hooks/useResponsive';
import type { Business } from '@/types';
import { tt } from '@/utils/i18n';

type RecommendationFeedProps = {
  title: string;
  subtitle?: string;
  businesses: Business[];
  emptyMessage?: string;
  onBusinessPress?: (business: Business) => void;
  /** Sayfalama varken toplam sonuç sayısı */
  total?: number;
  /** Başlığın sağında, sayının yanında gösterilecek bağlantı (ör. Haritada gör) */
  action?: React.ReactNode;
};

// Animated card wrapper with staggered fadeIn
function AnimatedCard({ business, index, onPress }: { business: Business; index: number; onPress?: (b: Business) => void }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 380,
        delay: Math.min(index, 6) * 55,
        useNativeDriver: useNative,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 90,
        friction: 12,
        delay: Math.min(index, 6) * 55,
        useNativeDriver: useNative,
      }),
    ]).start();
  }, [fadeAnim, index, slideAnim]);

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
      <BusinessCard business={business} onPress={onPress} />
    </Animated.View>
  );
}

export function RecommendationFeed({
  title,
  subtitle,
  businesses,
  emptyMessage = tt("Bu filtreye uygun işletme bulunamadı."),
  onBusinessPress,
  total,
  action,
}: RecommendationFeedProps) {
  const { isDark } = useTheme();
  const { columns } = useResponsive();

  return (
    <View className="px-4 pb-4">
      {/* BÖLÜM BAŞLIĞI */}
      <View className="flex-row items-end justify-between mb-4 mt-6">
        <View className="flex-1 pr-4">
          <Text accessibilityRole="header" aria-level={2} className={`font-display text-[22px] font-bold ${isDark ? 'text-white' : 'text-ink-950'}`}>
            {title}
          </Text>
          {subtitle ? <Text className={`mt-1 text-sm ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>{subtitle}</Text> : null}
        </View>
        <View className="flex-row items-center" style={{ gap: 16 }}>
          <Text className={`text-sm tabular-nums ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>{total ?? businesses.length} {tt("işletme")}</Text>
          {action}
        </View>
      </View>

      {businesses.length === 0 ? (
        <View className={`items-center rounded-xl border border-dashed px-4 py-8 ${
          isDark ? 'border-ink-800 bg-ink-900' : 'border-ink-200 bg-white'
        }`}>
          <Text className={`text-center text-sm ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
            {emptyMessage}
          </Text>
        </View>
      ) : (
        <View className="flex-row flex-wrap -mx-2">
          {businesses.map((business, index) => (
            <View key={business.id} className="p-2" style={{ width: `${100 / columns}%` }}>
              <AnimatedCard business={business} index={index} onPress={onBusinessPress} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
