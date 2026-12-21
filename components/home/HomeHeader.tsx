import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Logo } from '@/components/brand/Logo';
import { ThemeIcon } from '@/components/motion/ThemeIcon';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { tt } from '@/utils/i18n';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';

type HomeHeaderProps = {
  onNotificationsPress?: () => void;
  onProfilePress?: () => void;
};

/** Mobil ana sayfa başlığı: logo, tema, bildirimler, hesap. */
export function HomeHeader({ onNotificationsPress, onProfilePress }: HomeHeaderProps) {
  const router = useRouter();
  const { user, notifications, currentUserRole } = useBooking();
  const { isDark, toggleTheme } = useTheme();
  const unread = notifications.filter((n) => !n.read).length;
  const btn = `h-10 w-10 items-center justify-center rounded-full ${isDark ? 'active:bg-ink-800' : 'active:bg-ink-100'}`;
  const iconColor = isDark ? '#E3DBD0' : '#26211C';

  return (
    <View className="flex-row items-center justify-between px-4 pb-3 pt-2">
      <Pressable onPress={() => router.push('/(tabs)')} accessibilityRole="link" accessibilityLabel={tt("Bookly ana sayfa")}>
        <Logo size={28} inverted={isDark} />
      </Pressable>

      <View className="flex-row items-center" style={{ gap: 2 }}>
        {user.isLoggedIn && currentUserRole === 'business_owner' ? (
          <Pressable onPress={() => router.push('/owner/dashboard')} className={btn} accessibilityRole="button" accessibilityLabel={tt("İşletme paneli")}>
            <Ionicons name="storefront-outline" size={20} color={iconColor} />
          </Pressable>
        ) : null}
        <LanguageSwitch compact />
        <Pressable onPress={toggleTheme} className={btn} accessibilityRole="button" accessibilityLabel={isDark ? tt("Açık temaya geç") : tt("Koyu temaya geç")}>
          <ThemeIcon isDark={isDark} size={20} />
        </Pressable>
        {user.isLoggedIn ? (
          <>
            <Pressable
              onPress={onNotificationsPress}
              className={btn}
              accessibilityRole="button"
              accessibilityLabel={tt("Bildirimler{0}", unread ? tt(", {0} okunmamış", unread) : '')}
            >
              <Ionicons name="notifications-outline" size={21} color={iconColor} />
              {unread > 0 ? <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-brand-600 border-2 border-white" /> : null}
            </Pressable>
            <Pressable onPress={onProfilePress} className="ml-1" accessibilityRole="link" accessibilityLabel={tt("Hesabım")}>
              <View className={`h-9 w-9 rounded-full overflow-hidden items-center justify-center ${isDark ? 'bg-ink-800' : 'bg-ink-200'}`}>
                <Text className={`text-xs font-bold ${isDark ? 'text-ink-100' : 'text-ink-700'}`}>
                  {user.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
                </Text>
                {user.avatarUrl ? (
                  <Image source={{ uri: user.avatarUrl }} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />
                ) : null}
              </View>
            </Pressable>
          </>
        ) : (
          <Pressable
            onPress={() => router.push({ pathname: '/auth/modal', params: { mode: 'login' } } as any)}
            className="ml-1 h-9 px-3.5 rounded-lg justify-center bg-ink-950"
            accessibilityRole="button"
          >
            <Text className="text-[13px] font-semibold text-white">{tt("Giriş yap")}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
