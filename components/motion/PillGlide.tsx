import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Text, View, type LayoutChangeEvent } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './useReducedMotion';

export type PillItem = { id: string; label: string; icon?: React.ReactNode | ((active: boolean) => React.ReactNode) };

type Props = {
  items: PillItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  isDark: boolean;
  /** 'chip' = yuvarlak kategori çipi, 'tab' = köşeli filtre sekmesi */
  variant?: 'chip' | 'tab';
  accessibilityLabel?: string;
};

/**
 * Kayan seçim göstergesi: seçim değişince renkli arka plan bir öğeden diğerine kayar.
 * Göstergenin konumu öğelerin ölçülen yerlerinden hesaplanır.
 */
export function PillGlide({ items, selectedId, onSelect, isDark, variant = 'chip', accessibilityLabel }: Props) {
  const reduced = useReducedMotion();
  const layouts = useRef<Record<string, { x: number; width: number; height: number }>>({});
  const x = useRef(new Animated.Value(0)).current;
  const w = useRef(new Animated.Value(0)).current;
  const [ready, setReady] = useState(false);
  const [h, setH] = useState(0);

  const moveTo = (id: string, animate: boolean) => {
    const l = layouts.current[id];
    if (!l) return;
    setH(l.height);
    if (!animate || reduced) {
      x.setValue(l.x);
      w.setValue(l.width);
      return;
    }
    Animated.parallel([
      Animated.spring(x, { toValue: l.x, useNativeDriver: false, speed: 16, bounciness: 5 }),
      Animated.spring(w, { toValue: l.width, useNativeDriver: false, speed: 16, bounciness: 5 }),
    ]).start();
  };

  useEffect(() => {
    if (ready) moveTo(selectedId, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready]);

  const onItemLayout = (id: string) => (e: LayoutChangeEvent) => {
    const { x: lx, width, height } = e.nativeEvent.layout;
    layouts.current[id] = { x: lx, width, height };
    if (id === selectedId) moveTo(id, false);
    if (Object.keys(layouts.current).length >= items.length && !ready) setReady(true);
  };

  const round = variant === 'chip' ? 999 : 8;

  return (
    <View className="flex-row gap-2" accessibilityRole="tablist" accessibilityLabel={accessibilityLabel}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          height: h,
          width: w,
          borderRadius: round,
          backgroundColor: isDark ? '#FFFFFF' : '#17130F',
          opacity: ready ? 1 : 0,
          transform: [{ translateX: x }],
        }}
      />
      {items.map((item) => {
        const active = item.id === selectedId;
        const icon = typeof item.icon === 'function' ? item.icon(active) : item.icon;
        return (
          <Pressable
            key={item.id}
            onLayout={onItemLayout(item.id)}
            onPress={() => onSelect(item.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={{ borderRadius: round }}
            className={`flex-row items-center border ${
              variant === 'chip' ? 'px-4 py-2 min-h-[40px]' : 'px-3.5 py-2 min-h-[38px]'
            } ${
              active
                ? 'border-transparent'
                : isDark
                ? 'border-ink-700 bg-ink-900 hover:bg-ink-800'
                : 'border-ink-200 bg-white hover:bg-ink-50'
            }`}
          >
            {icon}
            <Text
              className={`${icon ? 'ml-2' : ''} ${variant === 'chip' ? 'text-sm font-medium' : 'text-[13px] font-semibold'} ${
                active ? (isDark ? 'text-ink-950' : 'text-white') : isDark ? 'text-ink-200' : 'text-ink-700'
              }`}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

