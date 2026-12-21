import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { SlotPicker } from '@/components/booking/SlotPicker';
import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { formatTurkishDate } from '@/utils/dates';
import { hoursLabel, locale, tt } from '@/utils/i18n';

const GROUP_CATEGORIES = ['restaurant', 'cafe', 'workshop', 'sports', 'tutoring'];
const ANY_STAFF = tt("Fark etmez");

/** Randevu al: hizmet, uzman, gün ve saat seçilir; ödeme işletmede yapılır. */
export default function BookingPage() {
  const { id, serviceId } = useLocalSearchParams<{ id: string; serviceId?: string }>();
  const { businesses, user, createAppointment } = useBooking();
  const { showDialog, showToast } = useFeedback();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();

  const business = businesses.find((b) => b.id === id);
  const services = business?.services || [];
  const [serviceIdSel, setServiceIdSel] = useState<string | undefined>(services.find((s) => s.id === serviceId)?.id || services[0]?.id);
  const [staff, setStaff] = useState(ANY_STAFF);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [people, setPeople] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const line = isDark ? 'border-ink-800' : 'border-ink-200';

  if (!business) {
    return (
      <PageShell title={tt("Randevu")} heading={tt("İşletme bulunamadı")} lead={tt("Aradığın işletme kaldırılmış ya da adres hatalı olabilir.")}>
        <Seo title={tt("Randevu")} noindex />
        <View className="flex-row mt-8">
          <Button label={tt("İşletmeleri keşfet")} variant="dark" onPress={() => router.replace('/' as any)} />
        </View>
      </PageShell>
    );
  }

  const service = services.find((s) => s.id === serviceIdSel);
  const group = GROUP_CATEGORIES.includes(business.categoryId);
  const total = (service?.price || 0) * (group ? people : 1);
  const closed = business.isOpenForBooking === false || business.verificationStatus === 'rejected';

  const submit = async () => {
    if (!service || !date || !time) return;
    if (!user.isLoggedIn) {
      showDialog({
        title: tt("Randevu için giriş yap"),
        message: tt("Randevunu kaydedebilmemiz ve işletmenin sana ulaşabilmesi için bir hesap gerekiyor. Seçimlerin bu sayfada kalır."),
        buttons: [
          { text: tt("Vazgeç"), style: 'cancel' },
          { text: tt("Hesap oluştur"), onPress: () => router.push('/auth/modal?mode=register' as any) },
          { text: tt("Giriş yap"), onPress: () => router.push('/auth/modal?mode=login' as any) },
        ],
      });
      return;
    }
    setSubmitting(true);
    const res = await createAppointment({
      business,
      serviceName: service.name,
      unitPrice: service.price,
      date,
      timeSlot: time,
      staffMemberName: staff === ANY_STAFF ? undefined : staff,
      personCount: group ? people : 1,
      durationMinutes: service.durationMinutes || 30,
    });
    setSubmitting(false);
    if (!res.ok) {
      if (res.needLogin) return router.push('/auth/modal?mode=login' as any);
      showToast(tt("Randevu oluşturulamadı"), res.message, 'error');
      if (/doldu/i.test(res.message)) setTime(null);
      return;
    }
    showDialog({
      title: tt("Randevun hazır"),
      message: tt("{0} · {1} {2} · {3}. Ödemeyi işletmede yaparsın. Planın değişirse randevudan 2 saat öncesine kadar ücretsiz iptal edebilirsin.", business.name, formatTurkishDate(date), time, service.name),
      variant: 'success',
      buttons: [
        { text: tt("Randevu belgesi"), onPress: () => router.replace(`/receipt/${res.appointmentId}` as any) },
        { text: tt("Randevularım"), style: 'cancel', onPress: () => router.replace('/(tabs)/bookings') },
      ],
    });
  };

  const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
    <View className={`rounded-xl border p-5 mt-5 ${card}`}>
      <View className="flex-row items-center mb-4" style={{ gap: 10 }}>
        <View className={`h-6 w-6 rounded-full items-center justify-center ${isDark ? 'bg-ink-800' : 'bg-ink-100'}`}>
          <Text className={`text-[12px] font-semibold ${strong}`}>{n}</Text>
        </View>
        <Text accessibilityRole="header" aria-level={2} className={`text-[17px] font-semibold ${strong}`}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );

  const summary = (
    <View className={`rounded-xl border overflow-hidden ${card}`}>
      <CoverImage uri={business.imageUrl} categoryId={business.categoryId} className="w-full" style={{ aspectRatio: 16 / 7 }} iconSize={28} />
      <View className="p-5">
        <Text className={`text-[17px] font-semibold ${strong}`}>{business.name}</Text>
        <Text className={`text-[13px] mt-0.5 ${muted}`}>{business.address || business.location}</Text>
        <View className={`mt-4 pt-4 border-t ${line}`} style={{ gap: 10 }}>
          {[
            [tt("Hizmet"), service ? `${service.name}${service.durationMinutes ? tt(" · {0} dk", service.durationMinutes) : ''}` : '–'],
            [tt("Uzman"), staff],
            [tt("Tarih"), date ? formatTurkishDate(date) : '–'],
            [tt("Saat"), time || tt("Seçilmedi")],
            ...(group ? [[tt("Kişi"), String(people)]] : []),
          ].map(([k, v]) => (
            <View key={k} className="flex-row justify-between" style={{ gap: 12 }}>
              <Text className={`text-[14px] ${muted}`}>{k}</Text>
              <Text className={`text-[14px] font-medium text-right flex-shrink ${strong}`}>{v}</Text>
            </View>
          ))}
        </View>
        <View className={`mt-4 pt-4 border-t flex-row justify-between items-baseline ${line}`}>
          <Text className={`text-[15px] font-semibold ${strong}`}>{tt("Toplam")}</Text>
          <Text className={`text-[22px] font-display font-extrabold tabular-nums ${strong}`}>{total.toLocaleString(locale)} ₺</Text>
        </View>
        <View className="flex-row items-start mt-3" style={{ gap: 8 }}>
          <Ionicons name="storefront-outline" size={15} color={isDark ? '#B8AE9F' : '#6B6157'} style={{ marginTop: 2 }} />
          <Text className={`flex-1 text-[13px] leading-5 ${muted}`}>{tt("Ödemeyi randevu günü işletmede nakit ya da kartla yaparsın. Bookly ödeme almaz.")}</Text>
        </View>
        <View className="mt-5">
          <Button
            label={closed ? tt("Şu an randevu alınmıyor") : !time ? tt("Saat seç") : user.isLoggedIn ? tt("Randevuyu onayla") : tt("Giriş yap ve onayla")}
            size="lg"
            full
            disabled={closed || !service || !date || !time}
            loading={submitting}
            onPress={submit}
          />
        </View>
        <Text className={`text-[12px] text-center mt-3 ${muted}`}>{tt("Randevudan 2 saat öncesine kadar ücretsiz iptal")}</Text>
      </View>
    </View>
  );

  return (
    <PageShell
      title={tt("Randevu al")}
      width="wide"
      heading={tt("Randevu al")}
      above={
        <Pressable onPress={() => router.push(`/business/${business.id}` as any)} accessibilityRole="link" className="flex-row items-center mb-4" style={{ gap: 6 }}>
          <Ionicons name="arrow-back" size={15} color={isDark ? '#B8AE9F' : '#6B6157'} />
          <Text className={`text-[14px] ${body}`}>{business.name}</Text>
        </Pressable>
      }
    >
      <Seo title={tt("{0} randevu", business.name)} noindex />
      {closed ? (
        <View className={`rounded-xl border p-4 mt-6 ${isDark ? 'bg-amber-500/10 border-amber-500/30' : 'bg-amber-50 border-amber-200'}`}>
          <Text className={`text-[14px] ${strong}`}>{tt("Bu işletme şu an online randevu almıyor. Telefonla ulaşabilirsin")}{business.phone ? `: ${business.phone}` : '.'}</Text>
        </View>
      ) : null}

      <View className={isDesktop ? 'flex-row items-start' : ''} style={{ gap: 28 }}>
        <View className={isDesktop ? 'flex-[3]' : ''}>
          {Step({ n: 1, title: tt("Hizmet"), children: (
<>
            {services.length === 0 ? (
              <Text className={`text-[14px] ${muted}`}>{tt("İşletme henüz hizmet eklememiş.")}</Text>
            ) : (
              <View style={{ gap: 8 }}>
                {services.map((s) => {
                  const on = s.id === serviceIdSel;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => setServiceIdSel(s.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      className={`flex-row items-center rounded-lg border px-4 py-3 ${on ? (isDark ? 'border-white' : 'border-ink-950') : isDark ? 'border-ink-700 hover:border-ink-500' : 'border-ink-200 hover:border-ink-400'}`}
                      style={[{ gap: 12 }, on ? { borderWidth: 2, paddingHorizontal: 15, paddingVertical: 11 } : null]}
                    >
                      <View className="flex-1">
                        <Text className={`text-[15px] font-medium ${strong}`}>{s.name}</Text>
                        {s.description || s.durationMinutes ? (
                          <Text className={`text-[13px] mt-0.5 ${muted}`} numberOfLines={2}>
                            {[s.durationMinutes ? tt("{0} dk", s.durationMinutes) : '', s.description].filter(Boolean).join(' · ')}
                          </Text>
                        ) : null}
                      </View>
                      <Text className={`text-[15px] font-semibold tabular-nums ${strong}`}>{s.price.toLocaleString(locale)} ₺</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
) })}

          {business.staffList?.length ? (
            Step({ n: 2, title: tt("Uzman"), children: (
<>
              <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                {[ANY_STAFF, ...business.staffList.map((s) => s.name)].map((n) => {
                  const on = staff === n;
                  const title = business.staffList?.find((s) => s.name === n)?.title;
                  return (
                    <Pressable
                      key={n}
                      onPress={() => setStaff(n)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      className={`rounded-lg border px-3.5 py-2 ${on ? (isDark ? 'bg-white border-white' : 'bg-ink-950 border-ink-950') : isDark ? 'border-ink-700' : 'border-ink-300 bg-white'}`}
                    >
                      <Text className={`text-[14px] font-semibold ${on ? (isDark ? 'text-ink-950' : 'text-white') : strong}`}>{n}</Text>
                      {title ? <Text className={`text-[12px] ${on ? (isDark ? 'text-ink-600' : 'text-ink-300') : muted}`}>{title}</Text> : null}
                    </Pressable>
                  );
                })}
              </View>
            </>
) })
          ) : null}

          {Step({ n: business.staffList?.length ? 3 : 2, title: tt("Gün ve saat"), children: (
<>
            <SlotPicker
              businessId={business.id}
              workingHours={business.workingHours}
              durationMinutes={service?.durationMinutes || 30}
              date={date}
              time={time}
              onChange={(d, t) => {
                setDate(d);
                setTime(t);
              }}
            />
            {business.workingHours ? <Text className={`text-[13px] mt-4 ${muted}`}>{tt("Çalışma saatleri:")}{" "}{hoursLabel(business.workingHours)}</Text> : null}
          </>
) })}

          {group ? (
            Step({ n: business.staffList?.length ? 4 : 3, title: tt("Kişi sayısı"), children: (
<>
              <View className="flex-row items-center" style={{ gap: 14 }}>
                <Button label="" icon="remove" size="sm" variant="outline" disabled={people <= 1} onPress={() => setPeople((p) => Math.max(1, p - 1))} />
                <Text className={`text-[20px] font-semibold tabular-nums w-8 text-center ${strong}`} accessibilityLabel={tt("{0} kişi", people)}>
                  {people}
                </Text>
                <Button label="" icon="add" size="sm" variant="outline" disabled={people >= 12} onPress={() => setPeople((p) => Math.min(12, p + 1))} />
              </View>
            </>
) })
          ) : null}
        </View>

        <View className={isDesktop ? 'flex-[2] mt-5' : 'mt-6'} style={isDesktop ? ({ position: 'sticky', top: 24 } as any) : undefined}>
          {summary}
        </View>
      </View>
    </PageShell>
  );
}
