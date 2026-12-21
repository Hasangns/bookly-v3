import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './useReducedMotion';
import { tt } from '@/utils/i18n';

type Props = {
  filled: boolean;
  onToggle: () => void;
  size?: number;
  idleColor?: string;
  className?: string;
};

/**
 * "Sıvı kalp": favoriye eklenince içi aşağıdan yukarı dolar, kalp hafifçe zıplar ve
 * etrafında bir halka dalgası yayılır (onay nabzı). Çıkarılınca sessizce boşalır.
 */
export function AnimatedHeart({ filled, onToggle, size = 22, idleColor = '#FFFFFF', className = '' }: Props) {
  const reduced = useReducedMotion();
  const fill = useRef(new Animated.Value(filled ? 1 : 0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) {
      fill.setValue(filled ? 1 : 0);
      return;
    }
    Animated.timing(fill, { toValue: filled ? 1 : 0, duration: filled ? 380 : 200, useNativeDriver: false }).start();
    if (filled) {
      ring.setValue(0);
      Animated.parallel([
        Animated.sequence([
          Animated.spring(scale, { toValue: 1.3, useNativeDriver: NATIVE_DRIVER, speed: 40, bounciness: 12 }),
          Animated.spring(scale, { toValue: 1, useNativeDriver: NATIVE_DRIVER, speed: 18, bounciness: 10 }),
        ]),
        Animated.timing(ring, { toValue: 1, duration: 520, useNativeDriver: NATIVE_DRIVER }),
      ]).start();
    }
  }, [filled, reduced, fill, scale, ring]);

  const liquidHeight = fill.interpolate({ inputRange: [0, 1], outputRange: [0, size] });

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityState={{ selected: filled }}
      accessibilityLabel={filled ? tt("Favorilerden çıkar") : tt("Favorilere ekle")}
      hitSlop={10}
      className={`items-center justify-center ${className}`}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size * 1.9,
          height: size * 1.9,
          borderRadius: size,
          borderWidth: 2,
          borderColor: '#F43F5E',
          opacity: ring.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.7, 0] }),
          transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.25] }) }],
        }}
      />
      <Animated.View style={{ width: size, height: size, transform: [{ scale }] }}>
        <Ionicons name="heart-outline" size={size} color={idleColor} style={{ position: 'absolute' }} />
        {/* içini dolduran kırmızı kalp, alttan yükselen bir maskeyle görünür olur */}
        <Animated.View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: liquidHeight, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', bottom: 0, width: size, height: size }}>
            <Ionicons name="heart" size={size} color="#F43F5E" />
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
