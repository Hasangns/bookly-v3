import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand/Logo';
import { HoldToConfirm } from '@/components/motion/HoldToConfirm';
import { PillGlide } from '@/components/motion/PillGlide';
import { AppointmentCardSkeleton, FadeIn } from '@/components/motion/Skeleton';
import { Seo } from '@/components/seo/Seo';
import { Button } from '@/components/ui/Button';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import type { Appointment } from '@/types';
import { openGoogleCalendar } from '@/utils/calendar';
import { canCustomerChange } from '@/utils/dates';
import { tt, locale, lang } from '@/utils/i18n';

const MONTHS = lang === 'en' ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const DAYS = [tt("Pazar"), tt("Pazartesi"), tt("Salı"), tt("Çarşamba"), tt("Perşembe"), tt("Cuma"), tt("Cumartesi")];

const STATUS: Record<Appointment['status'], { label: string; color: string }> = {
  confirmed: { label: tt("Onaylandı"), color: '#059669' },
  pending: { label: tt("Onay bekliyor"), color: '#D97706' },
  completed: { label: tt("Tamamlandı"), color: '#655C52' },
  cancelled: { label: tt("İptal edildi"), color: '#B91C1C' },
};

type Tab = 'upcoming' | 'past' | 'cancelled';

function DateTile({ date, time, dim }: { date: string; time: string; dim?: boolean }) {
  const { isDark } = useTheme();
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    <View className={`w-[72px] items-center justify-center rounded-lg py-2.5 ${isDark ? 'bg-ink-800' : 'bg-ink-100'} ${dim ? 'opacity-60' : ''}`}>
      <Text className={`text-[11px] font-semibold ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>{MONTHS[m - 1]}</Text>
      <Text className={`font-display text-[26px] leading-7 font-extrabold ${isDark ? 'text-white' : 'text-ink-950'}`}>{d}</Text>
      <Text className={`text-[11px] ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>{DAYS[dt.getDay()].slice(0, 3)}</Text>
      <Text className={`text-[13px] font-semibold mt-1 tabular-nums ${isDark ? 'text-brand-400' : 'text-brand-600'}`}>{time}</Text>
    </View>
  );
}

export default function BookingsScreen() {
  const router = useRouter();
  const { appointments, businesses, cancelAppointment, appointmentsSyncing, user } = useBooking();
  const { showToast } = useFeedback();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const [tab, setTab] = useState<Tab>('upcoming');

  const groups = useMemo(() => {
    const key = (a: Appointment) => `${a.date} ${a.timeSlot}`;
    return {
      upcoming: appointments.filter((a) => a.status === 'confirmed' || a.status === 'pending').sort((a, b) => key(a).localeCompare(key(b))),
      past: appointments.filter((a) => a.status === 'completed').sort((a, b) => key(b).localeCompare(key(a))),
      cancelled: appointments.filter((a) => a.status === 'cancelled').sort((a, b) => key(b).localeCompare(key(a))),
    };
  }, [appointments]);
  const list = groups[tab];

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const action = `h-10 px-3.5 rounded-lg flex-row items-center border ${isDark ? 'border-ink-700 hover:bg-ink-800' : 'border-ink-300 hover:bg-ink-50'}`;
  const actionText = `text-[13px] font-semibold ml-1.5 ${isDark ? 'text-ink-100' : 'text-ink-900'}`;
  const icon = isDark ? '#E3DBD0' : '#1C1814';

  const empty = {
    upcoming: { title: tt("Yaklaşan randevun yok"), text: tt("Bir işletme seç, boş saatlerden birine dokun; randevun burada görünür.") },
    past: { title: tt("Henüz tamamlanan randevun yok"), text: tt("Gittiğin randevular burada listelenir; buradan işletmeyi değerlendirebilirsin.") },
    cancelled: { title: tt("İptal edilen randevu yok"), text: tt("İptal ettiğin randevular burada görünür.") },
  }[tab];

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`} edges={isDesktop ? [] : ['top']}>
      <Seo title={tt("Randevularım")} noindex />
      {isDesktop ? null : (
        <View className={`px-4 py-3 border-b flex-row items-center ${isDark ? 'bg-ink-950 border-ink-800' : 'bg-white border-ink-200'}`} style={{ gap: 10 }}>
          <BrandMark size={32} />
          <Text accessibilityRole="header" className={`text-[17px] font-semibold ${strong}`}>
            {tt("Randevularım")}
          </Text>
        </View>
      )}
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
        <View style={{ width: '100%', maxWidth: 880, alignSelf: 'center', paddingHorizontal: isDesktop ? 32 : 16 }} className={isDesktop ? 'pt-12' : 'pt-5'}>
          {isDesktop ? (
            <View className="flex-row items-end justify-between mb-6">
              <Text accessibilityRole="header" aria-level={1} className={`font-display text-[40px] font-extrabold ${strong}`}>
                {tt("Randevularım")}
              </Text>
              <Button label={tt("Yeni randevu")} icon="add" variant="outline" onPress={() => router.push('/')} />
            </View>
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-5">
            <PillGlide
              variant="tab"
              items={[
                { id: 'upcoming', label: tt("Yaklaşan ({0})", groups.upcoming.length) },
                { id: 'past', label: tt("Geçmiş ({0})", groups.past.length) },
                { id: 'cancelled', label: tt("İptal edilen ({0})", groups.cancelled.length) },
              ]}
              selectedId={tab}
              onSelect={(id) => setTab(id as Tab)}
              isDark={isDark}
              accessibilityLabel={tt("Randevu listesi")}
            />
          </ScrollView>

          {!user.isLoggedIn ? (
            <View className={`rounded-xl border p-6 mb-5 ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`}>
              <Text className={`text-[15px] font-semibold ${strong}`}>{tt("Randevularını her cihazda gör")}</Text>
              <Text className={`text-sm mt-1 leading-6 ${muted}`}>{tt("Giriş yaptığında randevuların hesabına kaydedilir ve hatırlatma alırsın.")}</Text>
              <View className="mt-4 items-start">
                <Button label={tt("Giriş yap")} variant="dark" onPress={() => router.push({ pathname: '/auth/modal', params: { mode: 'login' } } as any)} />
              </View>
            </View>
          ) : null}

          {appointmentsSyncing ? (
            <View>
              <AppointmentCardSkeleton />
              <AppointmentCardSkeleton />
            </View>
          ) : list.length === 0 ? (
            <View className={`py-14 px-6 items-center rounded-xl border border-dashed ${isDark ? 'border-ink-700' : 'border-ink-300'}`}>
              <Ionicons name="calendar-outline" size={30} color={isDark ? '#8C8276' : '#655C52'} />
              <Text className={`text-[17px] font-semibold mt-3 ${strong}`}>{empty.title}</Text>
              <Text className={`text-sm text-center mt-1.5 leading-6 ${muted}`} style={{ maxWidth: 380 }}>
                {empty.text}
              </Text>
              {tab === 'upcoming' ? (
                <View className="mt-5">
                  <Button label={tt("İşletmeleri keşfet")} onPress={() => router.push('/')} />
                </View>
              ) : null}
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {list.map((apt, index) => {
                const st = STATUS[apt.status] || STATUS.confirmed;
                const business = businesses.find((b) => b.id === apt.businessId);
                const changeable = apt.status === 'confirmed' && canCustomerChange(apt);
                return (
                  <FadeIn key={apt.id} delay={Math.min(index, 6) * 50}>
                    <View className={`rounded-xl border p-4 ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`}>
                      <Pressable onPress={() => router.push(`/receipt/${apt.id}` as any)} accessibilityRole="link" className="flex-row" style={{ gap: 16 }}>
                        <DateTile date={apt.date} time={apt.timeSlot} dim={apt.status === 'cancelled'} />
                        <View className="flex-1 justify-center">
                          <View className="flex-row items-center" style={{ gap: 6 }}>
                            <View className="h-2 w-2 rounded-full" style={{ backgroundColor: st.color === '#B91C1C' && isDark ? '#F87171' : st.color }} />
                            <Text className="text-[13px] font-semibold" style={{ color: st.color === '#B91C1C' && isDark ? '#F87171' : st.color }}>
                              {st.label}
                            </Text>
                          </View>
                          <Text className={`text-[16px] font-semibold mt-1 ${strong}`} numberOfLines={1}>
                            {apt.businessName}
                          </Text>
                          <Text className={`text-sm mt-0.5 ${muted}`} numberOfLines={1}>
                            {apt.serviceName}
                            {apt.staffMemberName ? ` · ${apt.staffMemberName}` : ''}
                          </Text>
                          <Text className={`text-sm font-semibold mt-1.5 tabular-nums ${strong}`}>{apt.price.toLocaleString(locale)} ₺</Text>
                        </View>
                      </Pressable>

                      <View className={`flex-row flex-wrap items-center mt-4 pt-4 border-t ${isDark ? 'border-ink-800' : 'border-ink-100'}`} style={{ gap: 8 }}>
                        <Pressable onPress={() => router.push(`/receipt/${apt.id}` as any)} className={action} accessibilityRole="link">
                          <Ionicons name="document-text-outline" size={15} color={icon} />
                          <Text className={actionText}>{tt("Ayrıntılar")}</Text>
                        </Pressable>
                        {apt.status === 'confirmed' ? (
                          <Pressable onPress={() => openGoogleCalendar(apt, business)} className={action} accessibilityRole="link">
                            <Ionicons name="calendar-outline" size={15} color={icon} />
                            <Text className={actionText}>{tt("Takvime ekle")}</Text>
                          </Pressable>
                        ) : null}
                        <Pressable onPress={() => router.push(`/chat/${apt.businessId}` as any)} className={action} accessibilityRole="link">
                          <Ionicons name="chatbubble-outline" size={15} color={icon} />
                          <Text className={actionText}>{tt("Mesaj")}</Text>
                        </Pressable>
                        <View className="flex-1" />
                        {changeable ? (
                          <>
                            <Pressable onPress={() => router.push(`/reschedule/${apt.id}` as any)} className={action} accessibilityRole="button">
                              <Ionicons name="time-outline" size={15} color={icon} />
                              <Text className={actionText}>{tt("Saati değiştir")}</Text>
                            </Pressable>
                            <HoldToConfirm
                              label={tt("İptal et")}
                              holdingLabel={tt("Bırakma…")}
                              onConfirm={() => {
                                cancelAppointment(apt.id);
                                showToast(tt("Randevu iptal edildi"), tt("{0} randevun iptal edildi, saat yeniden açıldı.", apt.businessName), 'info');
                              }}
                            />
                          </>
                        ) : null}
                        {apt.status === 'confirmed' && !canCustomerChange(apt) ? (
                          <Text className={`text-[13px] ${muted}`}>{tt("Son 2 saatte değişiklik için işletmeyi ara.")}</Text>
                        ) : null}
                        {apt.status !== 'cancelled' && (apt.status === 'completed' || new Date(`${apt.date}T${apt.timeSlot}:00`).getTime() < Date.now()) ? (
                          businesses.find((b) => b.id === apt.businessId)?.reviews?.some((r) => r.appointmentId === apt.id) ? (
                            <View className="flex-row items-center" style={{ gap: 6 }}>
                              <Ionicons name="checkmark-circle" size={16} color="#059669" />
                              <Text className={`text-[13px] ${muted}`}>{tt("Değerlendirdin")}</Text>
                            </View>
                          ) : (
                            <Button label={tt("Değerlendir")} icon="star-outline" size="sm" variant="dark" onPress={() => router.push(`/review/${apt.id}` as any)} />
                          )
                        ) : null}
                      </View>
                    </View>
                  </FadeIn>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
