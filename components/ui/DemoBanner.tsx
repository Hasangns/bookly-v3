import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { tt } from '@/utils/i18n';

/** Sunucuya ulaşılamadığında üstte görünen ince uyarı: ziyaretçiye işlemlerin neden çalışmadığını söyler. */
export function DemoBanner() {
  const { backendOnline } = useBooking();
  const { isDark } = useTheme();
  if (backendOnline !== false) return null;
  return (
    <View
      accessibilityRole="alert"
      className={`w-full flex-row items-center justify-center px-4 py-2 border-b ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-ink-100 border-ink-200'}`}
      style={{ gap: 8 }}
    >
      <Ionicons name="information-circle-outline" size={15} color={isDark ? '#A39A8E' : '#4E463E'} />
      <Text className={`text-xs text-center flex-shrink ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>
        {tt("Bookly sunucusuna şu an ulaşılamıyor. Giriş, randevu ve yorum işlemleri bağlantı gelince yeniden çalışır.")}
      </Text>
    </View>
  );
}
