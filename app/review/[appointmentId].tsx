import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { tt } from '@/utils/i18n';

const LABELS = ['', tt("Çok kötü"), tt("Kötü"), tt("İdare eder"), tt("İyi"), tt("Çok iyi")];
const MONTHS = [tt("Ocak"), tt("Şubat"), tt("Mart"), tt("Nisan"), tt("Mayıs"), tt("Haziran"), tt("Temmuz"), tt("Ağustos"), tt("Eylül"), tt("Ekim"), tt("Kasım"), tt("Aralık")];

export default function ReviewScreen() {
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const { user, appointments, businesses, submitReview } = useBooking();
  const { showToast } = useFeedback();
  const { isDark } = useTheme();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const apt = appointments.find((a) => a.id === appointmentId);
  const business = apt ? businesses.find((b) => b.id === apt.businessId) : undefined;
  const already = Boolean(business?.reviews?.some((r) => r.appointmentId === appointmentId));
  const happened = apt ? apt.status === 'completed' || new Date(`${apt.date}T${apt.timeSlot}:00`).getTime() < Date.now() : false;

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';

  const blocked = !user.isLoggedIn
    ? tt("Yorum yazmak için giriş yapmalısın.")
    : !apt
      ? tt("Bu randevu bulunamadı.")
      : apt.status === 'cancelled'
        ? tt("İptal edilen randevular değerlendirilemez.")
        : !happened
          ? tt("Yorumunu randevundan sonra yazabilirsin.")
          : already
            ? tt("Bu randevu için yorumunu zaten yazdın. Teşekkürler!")
            : '';

  const send = async () => {
    if (!rating) return setError(tt("Bir puan seç."));
    if (comment.trim().length < 10) return setError(tt("Yorumun en az 10 karakter olsun."));
    setError('');
    setSending(true);
    const res = await submitReview(appointmentId!, rating, comment.trim());
    setSending(false);
    if (!res.ok) return setError(res.message);
    showToast(tt("Yorumun yayınlandı"), tt("İşletme sayfasında herkes görebilir."), 'success');
    router.replace(`/business/${apt!.businessId}` as any);
  };

  const [y, m, d] = (apt?.date || '').split('-').map(Number);

  return (
    <PageShell title={tt("Değerlendir")} heading={tt("Hizmetini değerlendir")} lead={tt("Yorumun işletme sayfasında adının baş harfiyle görünür ve diğer müşterilere yol gösterir.")}>
      <Seo title={tt("Hizmetini değerlendir")} path={`/review/${appointmentId}`} noindex />
      {apt ? (
        <View className={`mt-8 rounded-xl border p-4 flex-row items-center ${card}`} style={{ gap: 14 }}>
          <CoverImage uri={business?.imageUrl || apt.businessImage} categoryId={business?.categoryId} className="h-16 w-16 rounded-lg" iconSize={22} />
          <View className="flex-1">
            <Text className={`text-[16px] font-semibold ${strong}`} numberOfLines={1}>
              {apt.businessName}
            </Text>
            <Text className={`text-[14px] mt-0.5 ${body}`} numberOfLines={1}>
              {apt.serviceName}
            </Text>
            {d ? (
              <Text className={`text-[13px] mt-0.5 ${muted}`}>
                {d} {MONTHS[m - 1]} {y} · {apt.timeSlot}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {blocked ? (
        <View className="mt-8" style={{ gap: 16 }}>
          <Text className={`text-base leading-7 ${body}`}>{blocked}</Text>
          <View className="flex-row" style={{ gap: 10 }}>
            {!user.isLoggedIn ? (
              <Button label={tt("Giriş yap")} variant="dark" onPress={() => router.push('/auth/modal?mode=login' as any)} />
            ) : (
              <Button label={tt("Randevularıma dön")} variant="dark" onPress={() => router.push('/(tabs)/bookings' as any)} />
            )}
            {apt ? <Button label={tt("İşletme sayfası")} variant="outline" onPress={() => router.push(`/business/${apt.businessId}` as any)} /> : null}
          </View>
        </View>
      ) : (
        <View className="mt-8" style={{ gap: 22 }}>
          <View>
            <Text className={`text-sm font-semibold mb-3 ${isDark ? 'text-ink-100' : 'text-ink-900'}`}>{tt("Puanın")}</Text>
            <View className="flex-row items-center" style={{ gap: 6 }} accessibilityRole="radiogroup">
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setRating(n)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: rating === n }}
                  accessibilityLabel={tt("{0} yıldız, {1}", n, LABELS[n])}
                  className="p-1"
                >
                  <Ionicons name={n <= rating ? 'star' : 'star-outline'} size={34} color={n <= rating ? '#F59E0B' : isDark ? '#655C52' : '#CBC1B4'} />
                </Pressable>
              ))}
              <Text className={`text-[15px] ml-3 ${body}`}>{LABELS[rating]}</Text>
            </View>
          </View>

          <View>
            <Text nativeID="review-label" className={`text-sm font-semibold mb-2 ${isDark ? 'text-ink-100' : 'text-ink-900'}`}>
              {tt("Yorumun")}
            </Text>
            <TextInput
              value={comment}
              onChangeText={(t) => setComment(t.slice(0, 1000))}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              accessibilityLabelledBy="review-label"
              placeholder={tt("Hizmet nasıldı? Randevu saatine uyuldu mu, ortam nasıldı?")}
              placeholderTextColor="#8C8276"
              className={`rounded-lg border px-4 py-3 text-[15px] min-h-[160px] ${isDark ? 'bg-ink-900 border-ink-700 text-white' : 'bg-white border-ink-300 text-ink-950'}`}
            />
            <Text className={`text-xs mt-1.5 text-right tabular-nums ${muted}`}>{comment.length} / 1000</Text>
          </View>

          {error ? <Text className={`text-[14px] ${isDark ? 'text-red-400' : 'text-red-700'}`}>{error}</Text> : null}

          <View className="flex-row items-center flex-wrap" style={{ gap: 12 }}>
            <Button label={tt("Yorumu yayınla")} size="lg" loading={sending} onPress={send} />
            <Text className={`text-[13px] flex-1 ${muted}`} style={{ minWidth: 220 }}>
              {tt("Hakaret, kişisel bilgi ya da reklam içeren yorumlar yönetici tarafından kaldırılır.")}
            </Text>
          </View>
        </View>
      )}
    </PageShell>
  );
}
