import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

import { useReducedMotion } from './useReducedMotion';
import { tt } from '@/utils/i18n';

type Props = {
  label: string;
  holdingLabel?: string;
  onConfirm: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  durationMs?: number;
  tone?: 'danger' | 'primary';
  className?: string;
};

/**
 * Basılı tutarak onaylama: geri alınamayan işlemler (iptal, silme) için.
 * Basılı tutulurken arka plan soldan sağa dolar; bırakılırsa geri sarar.
 * Klavye/ekran okuyucu kullanıcıları için tek dokunuşla onay da yapılabilir (accessibilityActions).
 */
export function HoldToConfirm({
  label,
  holdingLabel = tt("Basılı tut…"),
  onConfirm,
  icon = 'close-circle-outline',
  durationMs = 1100,
  tone = 'danger',
  className = '',
}: Props) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const [holding, setHolding] = useState(false);
  const [width, setWidth] = useState(0);
  const { isDark } = useTheme();
  // Koyu temada koyu kırmızı okunmaz: red-400 / beyaz
  const color = tone === 'danger' ? (isDark ? '#F87171' : '#B91C1C') : isDark ? '#FFFFFF' : '#17130F';
  const soft = 'transparent';

  const start = () => {
    setHolding(true);
    Animated.timing(progress, {
      toValue: 1,
      duration: reduced ? 600 : durationMs,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) {
        setHolding(false);
        progress.setValue(0);
        onConfirm();
      }
    });
  };

  const cancel = () => {
    setHolding(false);
    Animated.timing(progress, { toValue: 0, duration: 220, useNativeDriver: false }).start();
  };

  return (
    <Pressable
      onPressIn={start}
      onPressOut={cancel}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="button"
      accessibilityLabel={tt("{0}. Onaylamak için basılı tutun", label)}
      accessibilityActions={[{ name: 'activate', label }]}
      onAccessibilityAction={() => onConfirm()}
      style={{ borderColor: color, backgroundColor: soft }}
      className={`min-h-[40px] px-3.5 rounded-lg border flex-row items-center justify-center overflow-hidden ${className}`}
    >
      {/* taban katman: renkli yazı */}
      <View className="flex-row items-center gap-1.5">
        <Ionicons name={icon} size={15} color={color} />
        <Text style={{ color }} className="text-[13px] font-semibold">
          {holding ? holdingLabel : label}
        </Text>
      </View>
      {/* dolan katman: soldan sağa açılır, içinde aynı yazı beyaz */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          overflow: 'hidden',
          backgroundColor: color,
          width: progress.interpolate({ inputRange: [0, 1], outputRange: [0, width || 1] }),
        }}
      >
        <View style={{ width: width || 1, height: '100%' }} className="flex-row items-center justify-center gap-1.5">
          <Ionicons name={icon} size={15} color={isDark ? '#17130F' : '#FFFFFF'} />
          <Text className="text-[13px] font-semibold" style={{ color: isDark ? '#17130F' : '#FFFFFF' }}>
            {holding ? holdingLabel : label}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}
