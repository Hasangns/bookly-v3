import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, Text, View } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './useReducedMotion';
import { tt } from '@/utils/i18n';

export type ProgressState = 'idle' | 'loading' | 'success';

type Props = {
  label: string;
  state: ProgressState;
  onPress: () => void;
  disabled?: boolean;
  successLabel?: string;
  className?: string;
};

/**
 * Düğmeden ilerlemeye: tıklanınca düğme daralıp dönen bir halkaya, iş bitince
 * yeşil bir ✓'ye dönüşür ve kısa bir onay nabzı atar.
 */
export function ProgressButton({ label, state, onPress, disabled, successLabel = tt("Onaylandı"), className = '' }: Props) {
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (state === 'success' && !reduced) {
      Animated.sequence([
        Animated.spring(pulse, { toValue: 1.06, useNativeDriver: NATIVE_DRIVER, speed: 40, bounciness: 14 }),
        Animated.spring(pulse, { toValue: 1, useNativeDriver: NATIVE_DRIVER, speed: 20, bounciness: 8 }),
      ]).start();
    }
  }, [state, reduced, pulse]);

  const busy = state !== 'idle';
  const bg = state === 'success' ? 'bg-emerald-600' : disabled ? 'bg-ink-400' : 'bg-brand-600 active:bg-brand-700';

  return (
    <Animated.View style={{ transform: [{ scale: pulse }], width: '100%', alignItems: 'center' }}>
      <Pressable
        onPress={busy || disabled ? undefined : onPress}
        accessibilityRole="button"
        accessibilityState={{ busy: state === 'loading', disabled: disabled || busy }}
        accessibilityLabel={state === 'success' ? successLabel : label}
        style={{ width: busy ? 200 : '100%', transitionProperty: 'width, background-color', transitionDuration: reduced ? '0ms' : '280ms' } as any}
        className={`h-14 rounded-2xl items-center justify-center ${bg} ${className}`}
      >
        {state === 'loading' ? (
          <View className="flex-row items-center gap-2">
            <ActivityIndicator color="#FFFFFF" />
            <Text className="text-white font-bold">{tt("İşleniyor…")}</Text>
          </View>
        ) : state === 'success' ? (
          <View className="flex-row items-center gap-2">
            <Ionicons name="checkmark-circle" size={22} color="#FFFFFF" />
            <Text className="text-white font-bold">{successLabel}</Text>
          </View>
        ) : (
          <Text className="text-white font-bold text-base">{label}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}
