import { useEffect, useRef } from 'react';
import { Animated, Pressable } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './useReducedMotion';

type Props = {
  value: boolean;
  onValueChange: (v: boolean) => void;
  activeColor?: string;
  accessibilityLabel?: string;
};

const W = 50;
const H = 30;
const KNOB = 24;

/** Anahtar: düğme kayarken yatayda uzayıp (ezilip) yerine oturur. */
export function SquashSwitch({ value, onValueChange, activeColor = '#10B981', accessibilityLabel }: Props) {
  const reduced = useReducedMotion();
  const pos = useRef(new Animated.Value(value ? 1 : 0)).current;
  const squash = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) {
      pos.setValue(value ? 1 : 0);
      return;
    }
    Animated.parallel([
      Animated.spring(pos, { toValue: value ? 1 : 0, useNativeDriver: false, speed: 18, bounciness: 6 }),
      Animated.sequence([
        Animated.timing(squash, { toValue: 1.35, duration: 90, useNativeDriver: NATIVE_DRIVER }),
        Animated.spring(squash, { toValue: 1, useNativeDriver: NATIVE_DRIVER, speed: 22, bounciness: 10 }),
      ]),
    ]).start();
  }, [value, reduced, pos, squash]);

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
    >
      <Animated.View
        style={{
          width: W,
          height: H,
          borderRadius: H / 2,
          padding: (H - KNOB) / 2,
          backgroundColor: pos.interpolate({ inputRange: [0, 1], outputRange: ['#CBC1B4', activeColor] }),
        }}
      >
        <Animated.View
          style={{
            width: KNOB,
            height: KNOB,
            borderRadius: KNOB / 2,
            backgroundColor: '#FFFFFF',
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 3,
            shadowOffset: { width: 0, height: 1 },
            transform: [
              { translateX: pos.interpolate({ inputRange: [0, 1], outputRange: [0, W - KNOB - (H - KNOB)] }) },
              { scaleX: squash },
            ],
          }}
        />
      </Animated.View>
    </Pressable>
  );
}
