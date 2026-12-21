import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { ThemeIcon } from '@/components/motion/ThemeIcon';
import { BrandMark } from '@/components/brand/Logo';
import { tt } from '@/utils/i18n';

interface PageHeaderProps {
  title?: string;
  subtitle?: string;
  showThemeToggle?: boolean;
  showBackButton?: boolean;
  rightElement?: React.ReactNode;
  /** Sayfada ayrıca büyük bir H1 varsa başlık çubuğu ikinci düzey başlık olur */
  headingLevel?: 1 | 2;
}

/** Alt sayfaların ortak başlığı: solda geri, ortada başlık, sağda eylemler. */
export function PageHeader({
  title,
  subtitle,
  showThemeToggle = true,
  showBackButton = true,
  rightElement,
  headingLevel = 1,
}: PageHeaderProps) {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const iconButton = `h-10 w-10 rounded-full items-center justify-center ${
    isDark ? 'bg-ink-800 active:bg-ink-700' : 'bg-ink-100 active:bg-ink-200'
  }`;

  return (
    <View
      className={`px-3 py-2.5 border-b flex-row items-center gap-2 ${
        isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'
      }`}
    >
      {showBackButton ? (
        <TouchableOpacity onPress={handleBack} accessibilityRole="button" accessibilityLabel={tt("Geri dön")} className={iconButton}>
          <Ionicons name="chevron-back" size={20} color={isDark ? '#E3DBD0' : '#1C1814'} />
        </TouchableOpacity>
      ) : (
        <BrandMark size={36} />
      )}

      <View className="flex-1 px-1">
        <Text
          accessibilityRole="header"
          aria-level={headingLevel}
          className={`text-base font-bold tracking-tight ${isDark ? 'text-white' : 'text-ink-900'}`}
          numberOfLines={1}
        >
          {title || 'Bookly'}
        </Text>
        {subtitle ? (
          <Text className={`text-xs ${isDark ? 'text-ink-400' : 'text-ink-500'}`} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {rightElement}

      {showThemeToggle && (
        <TouchableOpacity
          onPress={toggleTheme}
          accessibilityRole="button"
          accessibilityLabel={isDark ? tt("Açık temaya geç") : tt("Koyu temaya geç")}
          className={iconButton}
        >
          <ThemeIcon isDark={isDark} size={18} />
        </TouchableOpacity>
      )}
    </View>
  );
}
