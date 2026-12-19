import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { SlotPicker } from '@/components/booking/SlotPicker';
import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { canCustomerChange, formatTurkishDate } from '@/utils/dates';

/** Randevunun gününü ve saatini değiştir. */
export default function ReschedulePage() {
  const { appointmentId } = useLocalSearchParams<{ appointmentId: string }>();
  const { appointments, businesses, moveAppointment, currentUserRole } = useBooking();
  const { showToast } = useFeedback();
  const { isDark } = useTheme();
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const apt = appointments.find((a) => a.id === appointmentId);
  const business = businesses.find((b) => b.id === apt?.businessId);
  const strong = isDark ? 'text-white' : 'text-ink-950';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';

  if (!apt || !business) {
    return (
      <PageShell title="Saati değiştir" heading="Randevu bulunamadı" lead="Bu randevu hesabında görünmüyor. Randevularım sayfasından kontrol edebilirsin.">
        <Seo title="Saati değiştir" noindex />
        <View className="flex-row mt-8">
          <Button label="Randevularım" variant="dark" onPress={() => router.replace('/(tabs)/bookings')} />
        </View>
      </PageShell>
    );
  }

  const locked = currentUserRole === 'customer' && !canCustomerChange(apt);
  const service = business.services?.find((s) => apt.serviceName.startsWith(s.name));

  const save = async () => {
    if (!date || !time) return;
    setSaving(true);
    const res = await moveAppointment(apt.id, date, time);
    setSaving(false);
    if (!res.ok) return showToast('Değiştirilemedi', res.message, 'error');
    showToast('Randevun güncellendi', `${formatTurkishDate(date)} ${time}`, 'success');
    router.replace('/(tabs)/bookings');
  };

  return (
    <PageShell title="Saati değiştir" heading="Saati değiştir" lead={`${business.name} · ${apt.serviceName}. Şu anki randevun: ${formatTurkishDate(apt.date)} ${apt.timeSlot}.`}>
      <Seo title="Saati değiştir" noindex />
      {locked ? (
        <View className={`rounded-xl border p-4 mt-8 ${isDark ? 'bg-amber-500/10 border-amber-500/30' : 'bg-amber-50 border-amber-200'}`}>
          <Text className={`text-[14px] leading-5 ${strong}`}>
            Randevuna 2 saatten az kaldığı için saati buradan değiştiremezsin. {business.phone ? `İşletmeyi ara: ${business.phone}` : 'İşletmeye mesaj gönderebilirsin.'}
          </Text>
        </View>
      ) : (
        <>
          <View className={`rounded-xl border p-5 mt-8 ${card}`}>
            <SlotPicker
              businessId={business.id}
              workingHours={business.workingHours}
              durationMinutes={service?.durationMinutes || 30}
              date={date}
              time={time}
              ignore={{ date: apt.date, timeSlot: apt.timeSlot }}
              onChange={(d, t) => {
                setDate(d);
                setTime(t);
              }}
            />
          </View>
          <Text className={`text-[13px] mt-3 ${muted}`}>Randevudan 2 saat öncesine kadar ücretsiz değiştirebilirsin.</Text>
          <View className="flex-row mt-6" style={{ gap: 10 }}>
            <Button label={time && date ? `${formatTurkishDate(date)} ${time} olarak kaydet` : 'Yeni saat seç'} disabled={!time || !date} loading={saving} onPress={save} />
            <Button label="Vazgeç" variant="outline" onPress={() => router.back()} />
          </View>
        </>
      )}
    </PageShell>
  );
}
