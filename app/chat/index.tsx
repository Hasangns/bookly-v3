import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { api, ApiError } from '@/utils/api';
import { tt, locale } from '@/utils/i18n';

type Thread = {
  businessId: string;
  businessName?: string | null;
  customerId: string;
  customerName?: string;
  lastText: string;
  lastFrom: 'customer' | 'business';
  lastAt: string;
  unread: number;
};

const when = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
};

/** Mesajlar: müşteri için işletmelerle, işletme sahibi için müşterilerle konuşmalar. */
export default function MessagesPage() {
  const { user, businesses, currentUserRole } = useBooking();
  const { isDark } = useTheme();
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const owner = currentUserRole === 'business_owner';

  const load = useCallback(async () => {
    if (!user.isLoggedIn) return;
    try {
      const r = await api<{ threads: Thread[] }>('/api/messages');
      setThreads(r.threads);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : tt("Sunucuya ulaşılamadı."));
    }
  }, [user.isLoggedIn]);

  useEffect(() => {
    load();
    const t = setInterval(load, 15_000);
    return () => clearInterval(t);
  }, [load]);

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const line = isDark ? 'border-ink-800' : 'border-ink-200';

  if (!user.isLoggedIn) {
    return (
      <PageShell title={tt("Mesajlar")} heading={tt("Mesajlar")} lead={tt("İşletmelere randevu öncesi soru sormak için giriş yap.")}>
        <Seo title={tt("Mesajlar")} noindex />
        <View className="flex-row mt-8">
          <Button label={tt("Giriş yap")} variant="dark" onPress={() => router.push('/auth/modal?mode=login' as any)} />
        </View>
      </PageShell>
    );
  }

  return (
    <PageShell
      title={tt("Mesajlar")}
      heading={tt("Mesajlar")}
      lead={owner ? tt("Müşterilerinin sana yazdığı mesajlar. Cevapların müşterinin Mesajlar sayfasına düşer.") : tt("İşletmelere yazdığın mesajlar ve cevapları. Yeni mesaj için işletme sayfasındaki “Soru sor” düğmesini kullan.")}
    >
      <Seo title={tt("Mesajlar")} noindex />
      <View className={`rounded-xl border mt-8 ${card}`}>
        {error ? <Text className="text-[14px] text-red-600 p-5">{error}</Text> : null}
        {threads && threads.length === 0 ? (
          <View className="p-8 items-center">
            <Ionicons name="chatbubbles-outline" size={28} color={isDark ? '#7A7064' : '#A39A8E'} />
            <Text className={`text-[14px] mt-2 text-center ${muted}`}>{owner ? tt("Henüz müşteri mesajı yok.") : tt("Henüz kimseye yazmadın.")}</Text>
          </View>
        ) : null}
        {(threads || []).map((t, i) => {
          const biz = businesses.find((b) => b.id === t.businessId);
          const title = owner ? t.customerName || tt("Müşteri") : biz?.name || t.businessName || tt("İşletme");
          return (
            <Pressable
              key={`${t.businessId}-${t.customerId}`}
              onPress={() => router.push((owner ? `/chat/${t.businessId}?customer=${t.customerId}` : `/chat/${t.businessId}`) as any)}
              accessibilityRole="link"
              className={`flex-row items-center px-5 py-4 ${i ? `border-t ${line}` : ''} ${isDark ? 'hover:bg-ink-800/50' : 'hover:bg-ink-50'}`}
              style={{ gap: 14 }}
            >
              {owner ? (
                <View className={`h-11 w-11 rounded-full items-center justify-center ${isDark ? 'bg-ink-800' : 'bg-ink-100'}`}>
                  <Text className={`text-[15px] font-semibold ${strong}`}>{title.slice(0, 1).toLocaleUpperCase('tr-TR')}</Text>
                </View>
              ) : (
                <CoverImage uri={biz?.imageUrl} categoryId={biz?.categoryId} className="h-11 w-11 rounded-full" iconSize={16} />
              )}
              <View className="flex-1">
                <View className="flex-row items-center justify-between" style={{ gap: 8 }}>
                  <Text className={`text-[15px] ${t.unread ? 'font-bold' : 'font-semibold'} ${strong}`} numberOfLines={1}>
                    {title}
                  </Text>
                  <Text className={`text-[12px] ${muted}`}>{when(t.lastAt)}</Text>
                </View>
                <Text className={`text-[14px] mt-0.5 ${t.unread ? strong : body}`} numberOfLines={1}>
                  {(owner ? t.lastFrom === 'business' : t.lastFrom === 'customer') ? tt("Sen: ") : ''}
                  {t.lastText}
                </Text>
              </View>
              {t.unread ? (
                <View className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand-600 items-center justify-center">
                  <Text className="text-[11px] font-bold text-white">{t.unread}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </PageShell>
  );
}
