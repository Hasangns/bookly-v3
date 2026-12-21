import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { NATIVE_DRIVER, useReducedMotion } from './useReducedMotion';
import { tt } from '@/utils/i18n';

/** Yükleme sırasında içeriğin yerini tutan, nefes alan gri blok. */
export function SkeletonBlock({ className = '', style }: { className?: string; style?: any }) {
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const o = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 650, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(o, { toValue: 0.55, duration: 650, useNativeDriver: NATIVE_DRIVER }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [o, reduced]);
  return (
    <Animated.View
      style={[{ opacity: o, backgroundColor: isDark ? '#26211C' : '#E3DBD0', borderRadius: 10 }, style]}
      className={className}
    />
  );
}

/** Randevu kartının iskeleti. */
export function AppointmentCardSkeleton() {
  const { isDark } = useTheme();
  return (
    <View
      accessibilityLabel={tt("Yükleniyor")}
      className={`rounded-2xl border p-4 mb-3 ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`}
    >
      <View className="flex-row items-center">
        <SkeletonBlock style={{ width: 56, height: 56, borderRadius: 14 }} />
        <View className="flex-1 ml-3 gap-2">
          <SkeletonBlock style={{ width: '60%', height: 14 }} />
          <SkeletonBlock style={{ width: '40%', height: 11 }} />
          <SkeletonBlock style={{ width: '30%', height: 11 }} />
        </View>
      </View>
      <View className="flex-row gap-2 mt-4">
        <SkeletonBlock style={{ width: 90, height: 36 }} />
        <SkeletonBlock style={{ width: 90, height: 36 }} />
      </View>
    </View>
  );
}

/** İçerik geldiğinde iskeletten yumuşak geçiş (opaklık + hafif kayma). */
export function FadeIn({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (!reduced) Animated.timing(v, { toValue: 1, duration: 260, delay, useNativeDriver: NATIVE_DRIVER }).start();
  }, [v, delay, reduced]);
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}
