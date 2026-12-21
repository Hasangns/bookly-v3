import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Seo } from '@/components/seo/Seo';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { PageHeader } from '@/components/ui/PageHeader';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { api, ApiError } from '@/utils/api';
import { tt, locale } from '@/utils/i18n';

type Msg = { id: string; from: 'customer' | 'business'; text: string; createdAt: string; readAt?: string };

/** Tek konuşma. Müşteri: /chat/<işletme>. İşletme sahibi: /chat/<işletme>?customer=<müşteri>. */
export default function ConversationPage() {
  const { businessId, customer } = useLocalSearchParams<{ businessId: string; customer?: string }>();
  const { user, businesses, currentUserRole } = useBooking();
  const { showToast } = useFeedback();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const owner = currentUserRole === 'business_owner';
  // Mesajlaşma müşteri ile işletme arasında: yönetici yazamaz, işletme sahibi yalnızca kendisine yazan müşteriye cevap verir
  const blocked = user.isLoggedIn && (currentUserRole === 'admin' || (owner && !customer));
  const business = businesses.find((b) => b.id === businessId);

  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [customerName, setCustomerName] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const scroller = useRef<ScrollView>(null);

  const path = owner ? `/api/messages/${businessId}?customer=${encodeURIComponent(customer || '')}` : `/api/messages/${businessId}`;
  const load = useCallback(async () => {
    if (!user.isLoggedIn || blocked) return;
    try {
      const r = await api<{ messages: Msg[]; customerName?: string }>(path);
      setMsgs(r.messages);
      setCustomerName(r.customerName);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : tt("Sunucuya ulaşılamadı."));
    }
  }, [path, user.isLoggedIn, blocked]);

  useEffect(() => {
    load();
    const t = setInterval(load, 8_000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    setTimeout(() => scroller.current?.scrollToEnd({ animated: false }), 50);
  }, [msgs?.length]);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setSending(true);
    try {
      const r = await api<{ message: Msg }>(`/api/messages/${businessId}`, { method: 'POST', body: { text: body, customerId: owner ? customer : undefined } });
      setMsgs((m) => [...(m || []), r.message]);
      setText('');
    } catch (e) {
      showToast(tt("Gönderilemedi"), e instanceof ApiError ? e.message : tt("Sunucuya ulaşılamadı."), 'error');
    } finally {
      setSending(false);
    }
  };

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const title = owner ? customerName || tt("Müşteri") : business?.name || tt("İşletme");

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`} edges={isDesktop ? [] : ['top', 'bottom']}>
      <Seo title={tt("Mesajlar · {0}", title)} noindex />
      {isDesktop ? null : <PageHeader title={title} />}
      <View className="flex-1 w-full self-center" style={{ maxWidth: 760, paddingHorizontal: isDesktop ? 32 : 0 }}>
        {isDesktop ? (
          <View className={`flex-row items-center pt-10 pb-4 border-b ${isDark ? 'border-ink-800' : 'border-ink-200'}`} style={{ gap: 14 }}>
            <Pressable onPress={() => router.push('/chat' as any)} accessibilityRole="link" accessibilityLabel={tt("Tüm mesajlar")}>
              <Ionicons name="arrow-back" size={20} color={isDark ? '#E3DBD0' : '#383129'} />
            </Pressable>
            {owner ? null : <CoverImage uri={business?.imageUrl} categoryId={business?.categoryId} className="h-10 w-10 rounded-full" iconSize={14} />}
            <View className="flex-1">
              <Text accessibilityRole="header" aria-level={1} className={`text-[20px] font-semibold ${strong}`}>
                {title}
              </Text>
              {!owner && business ? (
                <Pressable onPress={() => router.push(`/business/${business.id}` as any)} accessibilityRole="link">
                  <Text className={`text-[13px] underline ${muted}`}>{tt("İşletme sayfası")}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        {!user.isLoggedIn ? (
          <View className="p-6">
            <Text className={`text-[15px] ${strong}`}>{tt("Mesaj göndermek için giriş yap.")}</Text>
            <View className="flex-row mt-4">
              <Button label={tt("Giriş yap")} variant="dark" onPress={() => router.push('/auth/modal?mode=login' as any)} />
            </View>
          </View>
        ) : blocked ? (
          <View className="p-6">
            <Text className={`text-[15px] leading-6 ${strong}`}>
              {currentUserRole === 'admin'
                ? tt("Yönetici hesabıyla işletmelere mesaj gönderilemez. Mesajlaşma müşteri ile işletme arasındadır; denemek için müşteri hesabıyla giriş yap.")
                : tt("İşletme hesabıyla başka işletmelere mesaj gönderilemez. Müşterilerinden gelen mesajları işletme panelindeki Mesajlar bölümünde görebilirsin.")}
            </Text>
            <View className="flex-row mt-4">
              {owner ? (
                <Button label={tt("İşletme paneline git")} variant="dark" onPress={() => router.push('/owner/dashboard' as any)} />
              ) : (
                <Button label={tt("Geri dön")} variant="dark" onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as any))} />
              )}
            </View>
          </View>
        ) : (
          <>
            <ScrollView ref={scroller} className="flex-1" contentContainerStyle={{ padding: 16, gap: 8 }}>
              {error ? <Text className="text-[14px] text-red-600">{error}</Text> : null}
              {msgs && msgs.length === 0 ? (
                <Text className={`text-[14px] text-center mt-8 ${muted}`}>
                  {owner ? tt("Bu müşteriyle henüz mesaj yok.") : tt("{0} işletmesine randevu, fiyat ya da müsaitlik hakkında soru sorabilirsin. Cevaplar Mesajlar sayfana gelir.", title)}
                </Text>
              ) : null}
              {(msgs || []).map((m) => {
                const mine = owner ? m.from === 'business' : m.from === 'customer';
                return (
                  <View key={m.id} className={`max-w-[80%] ${mine ? 'self-end' : 'self-start'}`}>
                    <View className={`rounded-2xl px-4 py-2.5 ${mine ? 'bg-brand-600' : isDark ? 'bg-ink-800' : 'bg-white border border-ink-200'}`}>
                      <Text className={`text-[15px] leading-5 ${mine ? 'text-white' : strong}`}>{m.text}</Text>
                    </View>
                    <Text className={`text-[11px] mt-1 ${mine ? 'text-right' : ''} ${muted}`}>
                      {new Date(m.createdAt).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      {mine && m.readAt ? tt(" · Okundu") : ''}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
            <View className={`flex-row items-end p-3 border-t ${isDark ? 'border-ink-800' : 'border-ink-200'}`} style={{ gap: 8 }}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={tt("Mesajını yaz")}
                placeholderTextColor="#8C8276"
                multiline
                maxLength={2000}
                accessibilityLabel={tt("Mesaj")}
                onKeyPress={(e: any) => {
                  if (e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
                    e.preventDefault?.();
                    send();
                  }
                }}
                className={`flex-1 min-h-[44px] max-h-[140px] rounded-xl border px-3.5 py-2.5 text-[15px] ${isDark ? 'bg-ink-900 border-ink-700 text-white' : 'bg-white border-ink-300 text-ink-950'}`}
              />
              <Button label={tt("Gönder")} icon="send" loading={sending} disabled={!text.trim()} onPress={send} />
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
