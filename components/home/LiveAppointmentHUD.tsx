import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Linking, Pressable, Text, View } from 'react-native';

import { CoverImage } from '@/components/ui/CoverImage';
import { FadeIn } from '@/components/motion/Skeleton';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { directionsUrl, openGoogleCalendar } from '@/utils/calendar';
import { formatTurkishDate } from '@/utils/dates';
import { tt } from '@/utils/i18n';

/** Giriş yapmış kullanıcının sıradaki randevusu: yol tarifi, takvime ekle, ayrıntılar. */
export function LiveAppointmentHUD({ inset = true }: { inset?: boolean }) {
  const router = useRouter();
  const { appointments, businesses, user } = useBooking();
  const { isDark } = useTheme();

  if (!user.isLoggedIn) return null;
  const upcoming = appointments
    .filter((a) => a.status === 'confirmed')
    .sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`))[0];
  if (!upcoming) return null;
  const business = businesses.find((b) => b.id === upcoming.businessId);

  const action = `flex-1 h-10 rounded-lg flex-row items-center justify-center border ${
    isDark ? 'border-ink-700 hover:bg-ink-800' : 'border-ink-200 hover:bg-ink-50'
  }`;
  const actionText = `text-[13px] font-semibold ml-1.5 ${isDark ? 'text-ink-100' : 'text-ink-800'}`;
  const iconColor = isDark ? '#E3DBD0' : '#383129';

  return (
    <FadeIn>
      <View className={`${inset ? 'mx-4 mb-4' : ''} rounded-xl border p-4 ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`}>
        <View className="flex-row items-center justify-between">
          <Text className={`text-xs font-semibold ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>{tt("Sıradaki randevun")}</Text>
          <Text className={`text-xs font-semibold tabular-nums ${isDark ? 'text-brand-400' : 'text-brand-600'}`}>
            {formatTurkishDate(upcoming.date)} · {upcoming.timeSlot}
          </Text>
        </View>

        <Pressable onPress={() => router.push(`/receipt/${upcoming.id}` as any)} className="flex-row items-center mt-3" accessibilityRole="link">
          <CoverImage uri={upcoming.businessImage} categoryId={business?.categoryId} className="h-12 w-12 rounded-lg" iconSize={20} />
          <View className="flex-1 ml-3">
            <Text className={`text-[15px] font-semibold ${isDark ? 'text-white' : 'text-ink-950'}`} numberOfLines={1}>
              {upcoming.businessName}
            </Text>
            <Text className={`text-[13px] mt-0.5 ${isDark ? 'text-ink-300' : 'text-ink-600'}`} numberOfLines={1}>
              {upcoming.serviceName}
              {upcoming.staffMemberName ? ` · ${upcoming.staffMemberName}` : ''}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={isDark ? '#8C8276' : '#8C8276'} />
        </Pressable>

        <View className="flex-row mt-3.5" style={{ gap: 8 }}>
          {business ? (
            <Pressable onPress={() => Linking.openURL(directionsUrl(business))} className={action} accessibilityRole="link">
              <Ionicons name="navigate-outline" size={15} color={iconColor} />
              <Text className={actionText}>{tt("Yol tarifi")}</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => openGoogleCalendar(upcoming, business)} className={action} accessibilityRole="link">
            <Ionicons name="calendar-outline" size={15} color={iconColor} />
            <Text className={actionText}>{tt("Takvime ekle")}</Text>
          </Pressable>
        </View>
      </View>
    </FadeIn>
  );
}
