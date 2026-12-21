import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand/Logo';
import { Seo } from '@/components/seo/Seo';
import { Button } from '@/components/ui/Button';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { locale, notifText, tServer, tt } from '@/utils/i18n';

const ago = (iso: string) => {
  const diff = (Date.now() - Date.parse(iso)) / 60000;
  if (diff < 1) return tt("şimdi");
  if (diff < 60) return tt("{0} dk önce", Math.round(diff));
  if (diff < 24 * 60) return tt("{0} sa önce", Math.round(diff / 60));
  if (diff < 7 * 24 * 60) return tt("{0} gün önce", Math.round(diff / 1440));
  return new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
};

/** Bildirimler: randevu, değerlendirme ve mesaj hareketleri. Sayfa açılınca hepsi okunmuş sayılır. */
export default function NotificationsPage() {
  const { user, inbox, inboxUnread, refreshInbox, markInboxSeen } = useBooking();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const [refreshing, setRefreshing] = useState(false);
  const [unreadIds, setUnreadIds] = useState<Set<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      if (!user.isLoggedIn) return;
      refreshInbox().then(() => {});
      // vurguyu bu ziyaret boyunca koru, sayacı sıfırla
      const t = setTimeout(() => markInboxSeen(), 1500);
      return () => clearTimeout(t);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user.isLoggedIn])
  );

  // sayfa açıldığında okunmamış olanları hatırla (işaretlendikten sonra da vurgulu kalsın)
  if (inboxUnread && inbox.some((n) => n.unread && !unreadIds.has(n.id))) {
    setUnreadIds(new Set([...unreadIds, ...inbox.filter((n) => n.unread).map((n) => n.id)]));
  }

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const line = isDark ? 'border-ink-800' : 'border-ink-200';
  const iconColor = isDark ? '#E3DBD0' : '#383129';

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`} edges={isDesktop ? [] : ['top']}>
      <Seo title={tt("Bildirimler")} noindex />
      {isDesktop ? null : (
        <View className={`px-4 py-3 border-b flex-row items-center ${isDark ? 'bg-ink-950 border-ink-800' : 'bg-white border-ink-200'}`} style={{ gap: 10 }}>
          <BrandMark size={32} />
          <Text accessibilityRole="header" className={`text-[17px] font-semibold ${strong}`}>
            {tt("Bildirimler")}
          </Text>
        </View>
      )}
      <ScrollView
        contentContainerStyle={{ paddingBottom: 90 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refreshInbox();
              setRefreshing(false);
            }}
          />
        }
      >
        <View style={{ width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: isDesktop ? 32 : 16 }} className={isDesktop ? 'pt-12' : 'pt-5'}>
          {isDesktop ? (
            <Text accessibilityRole="header" aria-level={1} className={`font-display font-extrabold text-[44px] leading-[50px] ${strong}`}>
              {tt("Bildirimler")}
            </Text>
          ) : null}

          {!user.isLoggedIn ? (
            <View className={`rounded-xl border p-6 mt-6 ${card}`}>
              <Text className={`text-[15px] ${strong}`}>{tt("Randevu hatırlatmaları ve işletmelerden gelen cevaplar burada görünür.")}</Text>
              <View className="flex-row mt-4" style={{ gap: 10 }}>
                <Button label={tt("Giriş yap")} variant="dark" onPress={() => router.push('/auth/modal?mode=login' as any)} />
                <Button label={tt("Hesap oluştur")} variant="outline" onPress={() => router.push('/auth/modal?mode=register' as any)} />
              </View>
            </View>
          ) : inbox.length === 0 ? (
            <View className={`rounded-xl border p-8 mt-6 items-center ${card}`}>
              <Ionicons name="notifications-off-outline" size={28} color={isDark ? '#7A7064' : '#A39A8E'} />
              <Text className={`text-[14px] mt-2 text-center ${muted}`}>{tt("Henüz bildirim yok. Randevu aldığında hatırlatmalar burada görünür.")}</Text>
            </View>
          ) : (
            <View className={`rounded-xl border mt-6 ${card}`}>
              {inbox.map((n, i) => {
                const fresh = unreadIds.has(n.id) || n.unread;
                return (
                  <Pressable
                    key={n.id}
                    onPress={() => router.push(n.href as any)}
                    accessibilityRole="link"
                    className={`flex-row items-start px-5 py-4 ${i ? `border-t ${line}` : ''} ${isDark ? 'hover:bg-ink-800/50' : 'hover:bg-ink-50'}`}
                    style={{ gap: 14 }}
                  >
                    <View className={`h-9 w-9 rounded-full items-center justify-center ${isDark ? 'bg-ink-800' : 'bg-ink-100'}`}>
                      <Ionicons name={`${n.icon}-outline` as any} size={17} color={iconColor} />
                    </View>
                    <View className="flex-1">
                      <View className="flex-row items-center justify-between" style={{ gap: 8 }}>
                        <Text className={`text-[15px] ${fresh ? 'font-bold' : 'font-semibold'} ${strong}`}>{tServer(n.title)}</Text>
                        <Text className={`text-[12px] ${muted}`}>{ago(n.at)}</Text>
                      </View>
                      <Text className={`text-[14px] leading-5 mt-0.5 ${body}`} numberOfLines={2}>
                        {notifText(n.text)}
                      </Text>
                    </View>
                    {fresh ? <View className="h-2 w-2 rounded-full bg-brand-600 mt-2" accessibilityLabel={tt("Yeni")} /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
