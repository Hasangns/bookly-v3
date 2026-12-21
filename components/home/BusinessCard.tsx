import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from '@/components/motion/useReducedMotion';
import { CoverImage } from '@/components/ui/CoverImage';
import { categoryName } from '@/constants/seo';
import { useTheme } from '@/context/ThemeContext';
import type { Business } from '@/types';
import { firstOpenSlot, minPrice } from '@/utils/slots';
import { locale, tt } from '@/utils/i18n';

type BusinessCardProps = {
  business: Business;
  onPress?: (business: Business) => void;
};

/** İşletme kartı: fotoğraf, ad, kategori ve semt, puan, ilk boş saat, başlangıç fiyatı. */
export function BusinessCard({ business, onPress }: BusinessCardProps) {
  const router = useRouter();
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const press = useRef(new Animated.Value(0)).current;

  const animate = (to: number) => {
    if (reduced) return;
    Animated.spring(press, { toValue: to, useNativeDriver: NATIVE_DRIVER, speed: 40, bounciness: 0 }).start();
  };

  const open = () => (onPress ? onPress(business) : router.push(`/business/${business.id}` as any));
  const slot = firstOpenSlot(business);
  const price = minPrice(business);

  return (
    <Animated.View style={{ transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.985] }) }] }} className="h-full">
      <Pressable
        onPress={open}
        onPressIn={() => animate(1)}
        onPressOut={() => animate(0)}
        accessibilityRole="link"
        accessibilityLabel={tt("{0}, {1}, {2}, {3} puan", business.name, tt(categoryName(business.categoryId)), business.location, business.rating.toFixed(1))}
        className={`lift h-full overflow-hidden rounded-xl border ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`}
      >
        <CoverImage
          alt={tt("{0} fotoğrafı", business.name)}
          uri={business.imageUrl}
          categoryId={business.categoryId}
          className="w-full"
          style={{ aspectRatio: 16 / 10 }}
          iconSize={36}
        />

        <View className="p-4 flex-1">
          <View className="flex-row items-center">
            <Text className={`flex-1 text-[15px] font-semibold ${isDark ? 'text-white' : 'text-ink-950'}`} numberOfLines={1}>
              {business.name}
            </Text>
            {business.verified ? (
              <Ionicons name="checkmark-circle" size={16} color="#C2410C" accessibilityLabel={tt("Doğrulanmış işletme")} style={{ marginLeft: 6 }} />
            ) : null}
          </View>
          <Text className={`text-[13px] mt-1 ${isDark ? 'text-ink-400' : 'text-ink-500'}`} numberOfLines={1}>
            {tt(categoryName(business.categoryId))} · {business.location}
          </Text>

          <View className="flex-row items-center mt-2.5" style={{ gap: 10 }}>
            <View className="flex-row items-center">
              <Ionicons name="star" size={13} color="#F59E0B" />
              <Text className={`text-[13px] font-semibold ml-1 tabular-nums ${isDark ? 'text-ink-100' : 'text-ink-900'}`}>
                {business.reviewCount ? business.rating.toFixed(1) : tt("Yeni")}
              </Text>
              {business.reviewCount ? (
                <Text className={`text-[13px] ml-1 ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>({business.reviewCount})</Text>
              ) : null}
            </View>
            {slot ? (
              <View className="flex-row items-center">
                <View className="h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1.5" />
                <Text className={`text-[13px] ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>{slot.label}</Text>
              </View>
            ) : null}
          </View>

          <View className="flex-1" />
          <View className={`flex-row items-center justify-between mt-4 pt-3 border-t ${isDark ? 'border-ink-800' : 'border-ink-100'}`}>
            <Text className={`text-[13px] ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>
              {price ? (
                <>
                  <Text className={`font-semibold ${isDark ? 'text-white' : 'text-ink-950'}`}>{price.toLocaleString(locale)} TL</Text>
                  {tt("'den başlayan")}
                </>
              ) : (
                business.priceRange
              )}
            </Text>
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                router.push(`/booking/${business.id}` as any);
              }}
              accessibilityRole="button"
              accessibilityLabel={tt("{0} için randevu al", business.name)}
              className="flex-row items-center"
              hitSlop={8}
            >
              <Text className={`text-[13px] font-semibold ${isDark ? 'text-brand-400' : 'text-brand-600'}`}>{tt("Randevu al")}</Text>
              <Ionicons name="arrow-forward" size={14} color={isDark ? '#F08A50' : '#C2410C'} style={{ marginLeft: 4 }} />
            </Pressable>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}
