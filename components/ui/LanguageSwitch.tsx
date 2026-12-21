import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { lang, setLang, tt, type Lang } from '@/utils/i18n';

/** Türkçe / İngilizce seçimi. Seçim tarayıcıda saklanır ve sayfa yeni dille yeniden yüklenir. */
export function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const { isDark } = useTheme();
  const option = (value: Lang, label: string, full: string) => {
    const on = lang === value;
    return (
      <Pressable
        key={value}
        onPress={() => setLang(value)}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={full}
        className={`${compact ? 'h-7 px-2' : 'h-8 px-2.5'} rounded-md items-center justify-center ${
          on ? (isDark ? 'bg-ink-100' : 'bg-ink-900') : isDark ? 'hover:bg-ink-800' : 'hover:bg-ink-100'
        }`}
      >
        <Text
          className={`text-[12px] font-bold tracking-wide ${
            on ? (isDark ? 'text-ink-950' : 'text-white') : isDark ? 'text-ink-300' : 'text-ink-600'
          }`}
        >
          {label}
        </Text>
      </Pressable>
    );
  };
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={tt('Dil')}
      className={`flex-row items-center rounded-lg border p-0.5 ${isDark ? 'border-ink-700' : 'border-ink-200'}`}
    >
      {option('tr', 'TR', 'Türkçe')}
      {option('en', 'EN', 'English')}
    </View>
  );
}
