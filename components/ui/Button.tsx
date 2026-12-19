import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

type Variant = 'primary' | 'dark' | 'outline' | 'ghost' | 'inverse';
type Size = 'sm' | 'md' | 'lg';

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  full?: boolean;
  accessibilityLabel?: string;
  role?: 'button' | 'link';
  children?: ReactNode;
};

/**
 * Site genelinde tek tip düğme.
 * primary  → kırmızı (sayfadaki asıl eylem; bir ekranda genelde bir tane)
 * dark     → obsidyen siyah
 * outline  → çerçeveli, ikincil eylem
 * ghost    → yalnızca metin
 * inverse  → koyu zemin üzerinde beyaz
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  disabled,
  loading,
  full,
  accessibilityLabel,
  role = 'button',
}: ButtonProps) {
  const { isDark } = useTheme();

  const sizes: Record<Size, { box: string; text: string; icon: number }> = {
    sm: { box: 'h-9 px-3.5', text: 'text-[13px]', icon: 15 },
    md: { box: 'h-11 px-5', text: 'text-sm', icon: 17 },
    lg: { box: 'h-[52px] px-6', text: 'text-[15px]', icon: 18 },
  };

  const variants: Record<Variant, { box: string; text: string; fg: string }> = {
    primary: { box: 'bg-brand-600 hover:bg-brand-700 active:bg-ink-800', text: 'text-white', fg: '#FFFFFF' },
    dark: {
      box: isDark ? 'bg-white hover:bg-ink-100' : 'bg-ink-950 hover:bg-ink-800',
      text: isDark ? 'text-ink-950' : 'text-white',
      fg: isDark ? '#17130F' : '#FFFFFF',
    },
    outline: {
      box: isDark ? 'border border-ink-700 hover:bg-ink-800' : 'border border-ink-300 bg-white hover:bg-ink-50',
      text: isDark ? 'text-ink-100' : 'text-ink-900',
      fg: isDark ? '#EFE9E1' : '#1C1814',
    },
    ghost: {
      box: isDark ? 'hover:bg-ink-800' : 'hover:bg-ink-100',
      text: isDark ? 'text-ink-100' : 'text-ink-900',
      fg: isDark ? '#EFE9E1' : '#1C1814',
    },
    inverse: { box: 'bg-white hover:bg-ink-100', text: 'text-ink-950', fg: '#17130F' },
  };

  const s = sizes[size];
  const v = variants[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: Boolean(disabled), busy: Boolean(loading) }}
      className={`${s.box} ${v.box} ${full ? 'w-full' : ''} rounded-lg flex-row items-center justify-center ${
        disabled ? 'opacity-50' : ''
      }`}
    >
      {loading ? (
        <ActivityIndicator size="small" color={v.fg} />
      ) : (
        <View className="flex-row items-center" style={{ gap: 8 }}>
          {icon ? <Ionicons name={icon} size={s.icon} color={v.fg} /> : null}
          <Text className={`${s.text} font-semibold ${v.text}`}>{label}</Text>
          {iconRight ? <Ionicons name={iconRight} size={s.icon} color={v.fg} /> : null}
        </View>
      )}
    </Pressable>
  );
}
