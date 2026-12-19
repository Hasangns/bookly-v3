import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Platform, Text, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { formatTurkishDate } from '@/utils/dates';

const STATUS: Record<string, string> = { confirmed: 'Onaylı', pending: 'Onay bekliyor', completed: 'Tamamlandı', cancelled: 'İptal edildi' };

/** Randevu belgesi: işletmede gösterilebilecek özet. Ödeme işletmede yapıldığı için fatura değildir. */
export default function AppointmentSlip() {
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const { appointments, businesses } = useBooking();
  const { isDark } = useTheme();
  const apt = appointments.find((a) => a.id === appointmentId);
  const business = businesses.find((b) => b.id === apt?.businessId);

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const line = isDark ? 'border-ink-800' : 'border-ink-200';

  if (!apt) {
    return (
      <PageShell title="Randevu belgesi" heading="Randevu bulunamadı" lead="Bu randevu hesabında görünmüyor.">
        <Seo title="Randevu belgesi" noindex />
        <View className="flex-row mt-8">
          <Button label="Randevularım" variant="dark" onPress={() => router.replace('/(tabs)/bookings')} />
        </View>
      </PageShell>
    );
  }

  const code = apt.id.replace(/^apt-/, '').slice(-8).toUpperCase();
  const rows: [string, string][] = [
    ['Randevu no', `BK-${code}`],
    ['Durum', STATUS[apt.status] || apt.status],
    ['Tarih', formatTurkishDate(apt.date)],
    ['Saat', apt.timeSlot],
    ['Hizmet', apt.serviceName],
    ...(apt.staffMemberName && !/müsait|fark etmez/i.test(apt.staffMemberName) ? ([['Uzman', apt.staffMemberName]] as [string, string][]) : []),
    ['Tutar', `${apt.price.toLocaleString('tr-TR')} ₺`],
    ['Ödeme', 'İşletmede, randevu günü'],
  ];

  return (
    <PageShell title="Randevu belgesi" heading="Randevu belgesi" lead="Randevu günü işletmede bu sayfayı ya da randevu numaranı göstermen yeterli.">
      <Seo title="Randevu belgesi" noindex />
      <View className={`rounded-xl border mt-8 ${card}`}>
        <View className={`p-5 border-b ${line}`}>
          <Text className={`text-[18px] font-semibold ${strong}`}>{apt.businessName}</Text>
          {business?.address || business?.location ? <Text className={`text-[14px] mt-0.5 ${muted}`}>{business.address || business.location}</Text> : null}
          {business?.phone ? <Text className={`text-[14px] mt-0.5 ${muted}`}>{business.phone}</Text> : null}
        </View>
        <View className="p-5" style={{ gap: 12 }}>
          {rows.map(([k, v]) => (
            <View key={k} className="flex-row justify-between" style={{ gap: 16 }}>
              <Text className={`text-[14px] ${muted}`}>{k}</Text>
              <Text className={`text-[14px] font-medium text-right flex-shrink tabular-nums ${strong}`}>{v}</Text>
            </View>
          ))}
        </View>
        <View className={`p-5 border-t flex-row items-start ${line}`} style={{ gap: 8 }}>
          <Ionicons name="information-circle-outline" size={16} color={isDark ? '#B8AE9F' : '#6B6157'} style={{ marginTop: 1 }} />
          <Text className={`flex-1 text-[13px] leading-5 ${muted}`}>Bu belge fatura yerine geçmez. Faturanı ödeme sırasında işletmeden alabilirsin.</Text>
        </View>
      </View>
      <View className="flex-row flex-wrap mt-6" style={{ gap: 10 }}>
        {Platform.OS === 'web' ? <Button label="Yazdır" icon="print-outline" variant="outline" onPress={() => window.print()} /> : null}
        <Button label="Randevularım" variant="dark" onPress={() => router.replace('/(tabs)/bookings')} />
        {business ? <Button label="İşletme sayfası" variant="ghost" onPress={() => router.push(`/business/${business.id}` as any)} /> : null}
      </View>
    </PageShell>
  );
}
