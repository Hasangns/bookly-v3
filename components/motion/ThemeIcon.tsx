import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, Platform, View } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './useReducedMotion';

/** Güneş ↔ ay ikonları; dönerek, küçülerek ve bulanıklaşarak yer değiştirir. */
export function ThemeIcon({ isDark, size = 18 }: { isDark: boolean; size?: number }) {
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(isDark ? 1 : 0)).current;

  useEffect(() => {
    if (reduced) t.setValue(isDark ? 1 : 0);
    else Animated.timing(t, { toValue: isDark ? 1 : 0, duration: 320, useNativeDriver: Platform.OS === 'web' ? false : NATIVE_DRIVER }).start();
  }, [isDark, reduced, t]);

  const layer = (show: 0 | 1) => {
    const opacity = t.interpolate({ inputRange: [0, 1], outputRange: show ? [0, 1] : [1, 0] });
    const scale = t.interpolate({ inputRange: [0, 1], outputRange: show ? [0.5, 1] : [1, 0.5] });
    const rotate = t.interpolate({ inputRange: [0, 1], outputRange: show ? ['-90deg', '0deg'] : ['0deg', '90deg'] });
    const style: any = { position: 'absolute', opacity, transform: [{ scale }, { rotate }] };
    if (Platform.OS === 'web') {
      style.filter = t.interpolate({
        inputRange: [0, 0.5, 1],
        outputRange: ['blur(0px)', 'blur(3px)', 'blur(0px)'],
      });
    }
    return style;
  };

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* koyu temadayken güneş gösterilir (açığa geçmek için) */}
      <Animated.View style={layer(0)}>
        <Ionicons name="moon-outline" size={size} color="#383129" />
      </Animated.View>
      <Animated.View style={layer(1)}>
        <Ionicons name="sunny-outline" size={size} color="#E3DBD0" />
      </Animated.View>
    </View>
  );
}
