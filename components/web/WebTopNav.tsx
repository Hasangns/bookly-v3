import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { usePathname, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Logo } from '@/components/brand/Logo';
import { ThemeIcon } from '@/components/motion/ThemeIcon';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { DESKTOP_MAX_WIDTH } from '@/hooks/useResponsive';
import { tt } from '@/utils/i18n';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';

type NavItem = { label: string; href: string; match: (p: string) => boolean; auth?: boolean };

const NAV: NavItem[] = [
  { label: tt("Keşfet"), href: '/', match: (p) => p === '/' || p.startsWith('/business') || p.startsWith('/hizmet') },
  { label: tt("Randevularım"), href: '/bookings', match: (p) => p.startsWith('/bookings'), auth: true },
  { label: tt("İşletmeler için"), href: '/isletmeler-icin', match: (p) => p.startsWith('/isletmeler-icin') },
  { label: tt("Yardım"), href: '/yardim', match: (p) => p.startsWith('/yardim') || p.startsWith('/iletisim') },
];

/** Masaüstü web üst menüsü (mobildeki alt sekme çubuğunun yerini alır). */
export function WebTopNav() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, inboxUnread, currentUserRole } = useBooking();
  const { isDark, toggleTheme } = useTheme();
  const unread = inboxUnread;

  const iconBtn = `h-10 w-10 items-center justify-center rounded-lg ${isDark ? 'hover:bg-ink-800' : 'hover:bg-ink-100'}`;
  const iconColor = isDark ? '#CBC1B4' : '#383129';
  const outlineBtn = `flex-row items-center h-10 px-3.5 rounded-lg border mr-1 ${
    isDark ? 'border-ink-700 hover:bg-ink-800' : 'border-ink-300 hover:bg-ink-50'
  }`;

  return (
    <View
      className={`w-full border-b ${isDark ? 'bg-ink-950 border-ink-800' : 'bg-white border-ink-200'}`}
      style={{ position: 'sticky' as any, top: 0, zIndex: 50 } as any}
    >
      <View className="h-[68px] flex-row items-center px-8" style={{ maxWidth: DESKTOP_MAX_WIDTH, width: '100%', alignSelf: 'center' }}>
        <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel={tt("Bookly ana sayfa")}>
          <Logo size={30} inverted={isDark} />
        </Pressable>

        <View className="flex-row items-center h-full ml-10 flex-1" style={{ gap: 4 }}>
          {NAV.filter((item) => !item.auth || user.isLoggedIn).map((item) => {
            const active = item.match(pathname);
            return (
              <Pressable
                key={item.href}
                onPress={() => router.push(item.href as any)}
                accessibilityRole="link"
                accessibilityState={{ selected: active }}
                className="h-full justify-center px-3"
              >
                <Text
                  className={`text-[15px] ${active ? 'font-semibold' : 'font-medium'} ${
                    active ? (isDark ? 'text-white' : 'text-ink-950') : isDark ? 'text-ink-300 hover:text-white' : 'text-ink-600 hover:text-ink-950'
                  }`}
                >
                  {item.label}
                </Text>
                <View
                  className="absolute left-3 right-3 bottom-0 h-[2px] rounded-full"
                  style={{ backgroundColor: active ? '#C2410C' : 'transparent' }}
                />
              </Pressable>
            );
          })}
        </View>

        <View className="flex-row items-center" style={{ gap: 6 }}>
          {user.isLoggedIn && currentUserRole === 'business_owner' && (
            <Pressable onPress={() => router.push('/owner/dashboard')} className={outlineBtn} style={{ gap: 6 }}>
              <Ionicons name="storefront-outline" size={16} color={iconColor} />
              <Text className={`text-sm font-semibold ${isDark ? 'text-ink-100' : 'text-ink-900'}`}>{tt("İşletme paneli")}</Text>
            </Pressable>
          )}
          {user.isLoggedIn && currentUserRole === 'admin' && (
            <Pressable onPress={() => router.push('/profile')} className={outlineBtn} style={{ gap: 6 }}>
              <Ionicons name="shield-checkmark-outline" size={16} color={iconColor} />
              <Text className={`text-sm font-semibold ${isDark ? 'text-ink-100' : 'text-ink-900'}`}>{tt("Yönetim")}</Text>
            </Pressable>
          )}

          <View className="mr-1">
            <LanguageSwitch />
          </View>
          <Pressable onPress={toggleTheme} className={iconBtn} accessibilityRole="button" accessibilityLabel={isDark ? tt("Açık temaya geç") : tt("Koyu temaya geç")}>
            <ThemeIcon isDark={isDark} size={19} />
          </Pressable>

          {user.isLoggedIn ? (
            <>
              <Pressable
                onPress={() => router.push('/notifications')}
                className={iconBtn}
                accessibilityRole="button"
                accessibilityLabel={tt("Bildirimler{0}", unread ? tt(", {0} okunmamış", unread) : '')}
              >
                <Ionicons name="notifications-outline" size={20} color={iconColor} />
                {unread > 0 && (
                  <View className="absolute right-1.5 top-1.5 min-w-[16px] h-4 px-1 rounded-full bg-brand-600 items-center justify-center">
                    <Text className="text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</Text>
                  </View>
                )}
              </Pressable>
              <Pressable
                onPress={() => router.push('/profile')}
                className={`flex-row items-center pl-1 pr-3 h-10 rounded-lg ml-1 ${isDark ? 'hover:bg-ink-800' : 'hover:bg-ink-100'}`}
                style={{ gap: 8 }}
                accessibilityRole="link"
                accessibilityLabel={tt("Hesabım")}
              >
                <View className={`h-8 w-8 rounded-full overflow-hidden items-center justify-center ${isDark ? 'bg-ink-800' : 'bg-ink-200'}`}>
                  <Text className={`text-xs font-bold ${isDark ? 'text-ink-100' : 'text-ink-700'}`}>
                    {user.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
                  </Text>
                  {user.avatarUrl ? (
                    <Image source={{ uri: user.avatarUrl }} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />
                  ) : null}
                </View>
                <Text className={`text-sm font-semibold ${isDark ? 'text-ink-100' : 'text-ink-800'}`} numberOfLines={1}>
                  {user.name.split(' ')[0]}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                onPress={() => router.push({ pathname: '/auth/modal', params: { mode: 'login' } } as any)}
                className={`h-10 px-4 rounded-lg justify-center ml-1 ${isDark ? 'hover:bg-ink-800' : 'hover:bg-ink-100'}`}
                accessibilityRole="button"
              >
                <Text className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-ink-900'}`}>{tt("Giriş yap")}</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push({ pathname: '/auth/modal', params: { mode: 'register' } } as any)}
                className="h-10 px-4 rounded-lg justify-center bg-brand-600 hover:bg-brand-700"
                accessibilityRole="button"
              >
                <Text className="text-sm font-semibold text-white">{tt("Kayıt ol")}</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
