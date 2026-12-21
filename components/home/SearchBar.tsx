import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Text, TextInput, View } from 'react-native';

import { useReducedMotion } from '@/components/motion/useReducedMotion';
import { useTheme } from '@/context/ThemeContext';
import { tt } from '@/utils/i18n';

type SearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  /** Vazgeç düğmesi gösterilmesin (ör. masaüstü kahraman alanı) */
  hideCancel?: boolean;
};

/**
 * Arama çubuğu: odaklanınca çerçevesi parlar, hafifçe büyür ve yanında "Vazgeç" kayarak açılır.
 * Yazı varken içeride temizle (×) düğmesi görünür.
 */
export function SearchBar({ value, onChangeText, placeholder, onSubmit, hideCancel }: SearchBarProps) {
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const focus = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) {
      focus.setValue(focused ? 1 : 0);
      return;
    }
    Animated.spring(focus, { toValue: focused ? 1 : 0, useNativeDriver: false, speed: 18, bounciness: 4 }).start();
  }, [focused, reduced, focus]);

  const cancel = () => {
    onChangeText('');
    inputRef.current?.blur();
    setFocused(false);
  };

  return (
    <View className="flex-row items-center">
      <Animated.View
        style={{
          flex: 1,
          transform: [{ scale: focus.interpolate({ inputRange: [0, 1], outputRange: [1, 1.015] }) }],
          borderColor: focus.interpolate({
            inputRange: [0, 1],
            outputRange: [isDark ? '#383129' : '#CBC1B4', isDark ? '#FFFFFF' : '#17130F'],
          }),
          shadowColor: '#17130F',
          shadowOpacity: focus.interpolate({ inputRange: [0, 1], outputRange: [0, 0.08] }) as any,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 2 },
        }}
        className={`flex-row items-center rounded-lg border px-4 h-12 ${isDark ? 'bg-ink-900' : 'bg-white'}`}
      >
        <Ionicons name="search" size={19} color={isDark ? '#A39A8E' : '#655C52'} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder || tt("Hizmet, işletme veya semt ara")}
          placeholderTextColor={isDark ? '#655C52' : '#8C8276'}
          className={`ml-3 flex-1 text-sm font-medium ${isDark ? 'text-white' : 'text-ink-800'}`}
          style={{ outlineStyle: 'none' } as any}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={onSubmit}
          accessibilityLabel={tt("İşletme veya hizmet ara")}
        />
        {value.length > 0 && (
          <Pressable
            onPress={() => onChangeText('')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={tt("Aramayı temizle")}
            className={`h-6 w-6 rounded-full items-center justify-center ${isDark ? 'bg-ink-700' : 'bg-ink-200'}`}
          >
            <Ionicons name="close" size={14} color={isDark ? '#E3DBD0' : '#4E463E'} />
          </Pressable>
        )}
      </Animated.View>

      <Animated.View
        style={{
          overflow: 'hidden',
          width: hideCancel ? 0 : focus.interpolate({ inputRange: [0, 1], outputRange: [0, 76] }),
          opacity: focus,
        }}
      >
        <Pressable onPress={cancel} accessibilityRole="button" accessibilityLabel={tt("Aramadan vazgeç")} className="pl-3 py-3">
          <Text numberOfLines={1} className={`text-sm font-semibold ${isDark ? 'text-ink-200' : 'text-ink-700'}`}>
            {tt("Vazgeç")}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

