import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import type { Appointment } from '@/types';
import { api } from '@/utils/api';
import { formatTurkishDate, toISODate } from '@/utils/dates';
import { locale, relDate, tt } from '@/utils/i18n';

type Filter = 'upcoming' | 'past' | 'cancelled';

const startOf = (a: Appointment) => new Date(`${a.date}T${a.timeSlot}:00`).getTime();
const money = (n: number) => `${n.toLocaleString(locale)} ₺`;

/** İşletme paneli: bugünün özeti, randevu yönetimi, son yorumlar ve vitrine geçiş. */
export default function OwnerDashboard() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { user, businesses, appointments, currentUserRole, activeBusiness, cancelAppointment, completeAppointment, confirmAppointment, refreshAppointments, refreshBusinessState, appointmentsSyncing } =
    useBooking();
  const { showDialog, showToast } = useFeedback();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [unread, setUnread] = useState(0);

  const businessId = currentUserRole === 'admin' && params.id ? params.id : user.linkedBusinessId || activeBusiness?.id;
  const business = businesses.find((b) => b.id === businessId);
  const allowed = user.isLoggedIn && (currentUserRole === 'admin' || (currentUserRole === 'business_owner' && user.linkedBusinessId === businessId));

  useEffect(() => {
    if (allowed) {
      refreshAppointments();
      refreshBusinessState();
      if (currentUserRole === 'business_owner')
        api<{ threads: { unread: number }[] }>('/api/messages')
          .then((r) => setUnread(r.threads.reduce((n, t) => n + t.unread, 0)))
          .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed]);

  const now = Date.now();
  const today = toISODate(new Date());
  const mine = useMemo(() => appointments.filter((a) => a.businessId === businessId), [appointments, businessId]);

  const stats = useMemo(() => {
    const monthPrefix = today.slice(0, 7);
    const weekEnd = now + 7 * 864e5;
    const live = mine.filter((a) => a.status !== 'cancelled');
    return {
      today: live.filter((a) => a.date === today).length,
      week: live.filter((a) => startOf(a) >= now && startOf(a) <= weekEnd).length,
      revenue: live.filter((a) => a.date.startsWith(monthPrefix) && (a.status === 'completed' || startOf(a) < now)).reduce((s, a) => s + (a.price || 0), 0),
      waiting: live.filter((a) => a.status === 'pending').length,
    };
  }, [mine, today, now]);

  const days = useMemo(() => {
    const out: { label: string; iso: string; count: number }[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const iso = toISODate(d);
      out.push({
        iso,
        label: i === 0 ? tt("Bugün") : d.toLocaleDateString(locale, { weekday: 'short' }),
        count: mine.filter((a) => a.date === iso && a.status !== 'cancelled').length,
      });
    }
    return out;
  }, [mine]);

  const list = useMemo(() => {
    if (filter === 'cancelled') return mine.filter((a) => a.status === 'cancelled').sort((a, b) => startOf(b) - startOf(a));
    if (filter === 'past') return mine.filter((a) => a.status !== 'cancelled' && (a.status === 'completed' || startOf(a) < now)).sort((a, b) => startOf(b) - startOf(a));
    return mine.filter((a) => a.status !== 'cancelled' && a.status !== 'completed' && startOf(a) >= now).sort((a, b) => startOf(a) - startOf(b));
  }, [mine, filter, now]);

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const line = isDark ? 'border-ink-800' : 'border-ink-200';

  if (!allowed || !business) {
    return (
      <PageShell title={tt("İşletme paneli")} heading={tt("İşletme paneli")} lead={tt("Randevularını, vitrinini ve yorumlarını buradan yönetirsin. Devam etmek için işletme hesabınla giriş yap.")}>
        <Seo title={tt("İşletme paneli")} noindex />
        <View className="flex-row flex-wrap mt-8" style={{ gap: 10 }}>
          {user.isLoggedIn ? null : <Button label={tt("Giriş yap")} variant="dark" onPress={() => router.push('/auth/modal?mode=login' as any)} />}
          <Button label={tt("İşletmeni ekle")} variant="outline" onPress={() => router.push('/isletmeler-icin' as any)} />
        </View>
      </PageShell>
    );
  }

  const status = business.verificationStatus;
  const reviews = (business.reviews || []).slice(0, 4);

  const askCancel = (a: Appointment) =>
    showDialog({
      title: tt("Randevu iptal edilsin mi?"),
      message: tt("{0} · {1} {2} · {3}. Saat yeniden boşa çıkar.", a.customerName || tt("Müşteri"), formatTurkishDate(a.date), a.timeSlot, a.serviceName),
      variant: 'warning',
      buttons: [
        { text: tt("Vazgeç"), style: 'cancel' },
        {
          text: tt("İptal et"),
          style: 'destructive',
          onPress: () => {
            cancelAppointment(a.id);
            showToast(tt("Randevu iptal edildi"), undefined, 'success');
          },
        },
      ],
    });

  const Stat = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
    <View className={`rounded-xl border p-4 ${card}`} style={{ flexBasis: isDesktop ? 0 : '47%', flexGrow: 1 }}>
      <Text className={`text-[13px] ${muted}`}>{label}</Text>
      <Text className={`text-[28px] font-display font-extrabold mt-1 tabular-nums ${strong}`}>{value}</Text>
      {hint ? <Text className={`text-[12px] mt-0.5 ${muted}`}>{hint}</Text> : null}
    </View>
  );

  const Badge = ({ a }: { a: Appointment }) => {
    const past = startOf(a) < now;
    const [text, cls] =
      a.status === 'cancelled'
        ? [tt("İptal"), 'bg-ink-500/15 text-ink-500']
        : a.status === 'completed'
          ? [tt("Tamamlandı"), 'bg-emerald-600/15 text-emerald-700']
          : a.status === 'pending'
            ? [tt("Onay bekliyor"), 'bg-amber-500/15 text-amber-700']
            : past
              ? [tt("Saati geçti"), 'bg-amber-500/15 text-amber-700']
              : [tt("Onaylı"), 'bg-brand-600/10 text-brand-700'];
    const [bg, fg] = cls.split(' ');
    return (
      <View className={`px-2 py-0.5 rounded-full ${bg}`}>
        <Text className={`text-[12px] font-semibold ${fg}`}>{text}</Text>
      </View>
    );
  };

  const max = Math.max(1, ...days.map((d) => d.count));

  return (
    <PageShell
      title={tt("İşletme paneli")}
      width="wide"
      heading={business.name}
      lead={
        stats.today
          ? tt("Bugün {0} randevun var. Önümüzdeki 7 günde toplam {1}.", stats.today, stats.week)
          : stats.week
            ? tt("Bugün randevun yok. Önümüzdeki 7 günde {0} randevun var.", stats.week)
            : tt("Önümüzdeki 7 gün için henüz randevu yok. Vitrinini güncel tutmak görünürlüğünü artırır.")
      }
      above={
        <View className="flex-row items-center flex-wrap mb-4" style={{ gap: 10 }}>
          <Text className={`text-[14px] font-semibold uppercase tracking-wider ${muted}`}>{tt("İşletme paneli")}</Text>
          <View className={`px-2.5 py-1 rounded-full ${status === 'approved' ? 'bg-emerald-600/15' : 'bg-amber-500/15'}`}>
            <Text className={`text-[12px] font-semibold ${status === 'approved' ? 'text-emerald-700' : 'text-amber-700'}`}>
              {status === 'approved' ? tt("Yayında") : status === 'rejected' ? tt("Yayından kaldırıldı") : tt("Onay bekliyor")}
            </Text>
          </View>
        </View>
      }
    >
      <Seo title={tt("İşletme paneli")} noindex />

      <View className="flex-row flex-wrap mt-6" style={{ gap: 10 }}>
        <Button label={tt("Vitrini düzenle")} icon="color-palette-outline" onPress={() => router.push((currentUserRole === 'admin' ? `/owner/vitrin?id=${business.id}` : '/owner/vitrin') as any)} />
        {currentUserRole === 'business_owner' ? (
          <Button label={unread ? tt("Mesajlar ({0})", unread) : tt("Mesajlar")} variant={unread ? 'dark' : 'outline'} icon="chatbubbles-outline" onPress={() => router.push('/chat' as any)} />
        ) : null}
        <Button label={tt("Sayfamı gör")} variant="outline" iconRight="open-outline" onPress={() => router.push(`/business/${business.id}` as any)} />
        <Button label={tt("Belgeler")} variant="outline" icon="document-text-outline" onPress={() => router.push((currentUserRole === 'admin' ? `/owner/verification?id=${business.id}` : '/owner/verification') as any)} />
      </View>

      {status !== 'approved' ? (
        <View className={`rounded-xl border p-4 mt-6 flex-row items-start ${isDark ? 'bg-amber-500/10 border-amber-500/30' : 'bg-amber-50 border-amber-200'}`} style={{ gap: 12 }}>
          <Ionicons name="time-outline" size={20} color="#B45309" />
          <View className="flex-1">
            <Text className={`text-[15px] font-semibold ${strong}`}>{status === 'rejected' ? tt("İşletmen şu an yayında değil") : tt("İşletmen inceleniyor")}</Text>
            <Text className={`text-[14px] leading-5 mt-1 ${body}`}>
              {status === 'rejected'
                ? tt("Bookly ekibi işletmeni yayından kaldırdı. Ayrıntı için iletişim sayfasından bize yaz.")
                : tt("Onaylanınca aramalarda ve kategori sayfalarında görünürsün. Bu sırada vitrinini hazırlayabilir, belgelerini yükleyebilirsin.")}
            </Text>
          </View>
        </View>
      ) : null}

      <View className="flex-row flex-wrap mt-6" style={{ gap: 12 }}>
        <Stat label={tt("Bugün")} value={String(stats.today)} hint={tt("randevu")} />
        <Stat label={tt("Önümüzdeki 7 gün")} value={String(stats.week)} hint={tt("randevu")} />
        <Stat label={tt("Bu ay")} value={money(stats.revenue)} hint={tt("gerçekleşen randevular")} />
        <Stat label={tt("Puan")} value={business.reviewCount ? business.rating.toFixed(1).replace('.', ',') : '–'} hint={tt("{0} değerlendirme", business.reviewCount)} />
      </View>

      <View className={isDesktop ? 'flex-row items-start mt-6' : 'mt-6'} style={{ gap: 24 }}>
        <View className={`rounded-xl border ${card} ${isDesktop ? 'flex-[3]' : ''}`}>
          <View className={`flex-row items-center justify-between px-5 pt-5 pb-3`}>
            <Text accessibilityRole="header" aria-level={2} className={`text-[18px] font-semibold ${strong}`}>
              {tt("Randevular")}
            </Text>
            <Pressable onPress={() => refreshAppointments()} accessibilityRole="button" accessibilityLabel={tt("Randevuları yenile")} className="flex-row items-center" style={{ gap: 6 }}>
              <Ionicons name="refresh" size={15} color={isDark ? '#B8AE9F' : '#6B6157'} />
              <Text className={`text-[13px] ${muted}`}>{appointmentsSyncing ? tt("Yenileniyor…") : tt("Yenile")}</Text>
            </Pressable>
          </View>
          <View accessibilityRole="tablist" className={`flex-row px-5 border-b ${line}`} style={{ gap: 20 }}>
            {(
              [
                ['upcoming', tt("Yaklaşan")],
                ['past', tt("Geçmiş")],
                ['cancelled', tt("İptal edilen")],
              ] as const
            ).map(([id, label]) => {
              const on = filter === id;
              return (
                <Pressable key={id} onPress={() => setFilter(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} className="pb-2.5" style={{ borderBottomWidth: 2, borderBottomColor: on ? '#C2410C' : 'transparent' }}>
                  <Text className={`text-[14px] font-semibold ${on ? strong : muted}`}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          {list.length === 0 ? (
            <View className="px-5 py-10 items-center">
              <Ionicons name="calendar-clear-outline" size={28} color={isDark ? '#7A7064' : '#A39A8E'} />
              <Text className={`text-[14px] mt-2 ${muted}`}>
                {filter === 'upcoming' ? tt("Yaklaşan randevu yok.") : filter === 'past' ? tt("Geçmiş randevu yok.") : tt("İptal edilen randevu yok.")}
              </Text>
            </View>
          ) : (
            list.slice(0, 60).map((a, i) => {
              const past = startOf(a) < now;
              return (
                <View key={a.id} className={`px-5 py-4 ${i ? `border-t ${line}` : ''} ${isDesktop ? 'flex-row items-center' : ''}`} style={{ gap: 14 }}>
                  <View style={{ width: isDesktop ? 120 : undefined }}>
                    <Text className={`text-[15px] font-semibold tabular-nums ${strong}`}>{a.timeSlot}</Text>
                    <Text className={`text-[13px] ${muted}`}>{a.date === today ? tt("Bugün") : formatTurkishDate(a.date)}</Text>
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center flex-wrap" style={{ gap: 8 }}>
                      <Text className={`text-[15px] font-medium ${strong}`}>{a.customerName || tt("Müşteri")}</Text>
                      <Badge a={a} />
                    </View>
                    <Text className={`text-[13px] mt-0.5 ${body}`}>
                      {a.serviceName}
                      {a.staffMemberName ? ` · ${a.staffMemberName}` : ''} · {money(a.price)}
                      {a.personCount && a.personCount > 1 ? tt(" · {0} kişi", a.personCount) : ''}
                    </Text>
                    {a.customerPhone ? <Text className={`text-[13px] mt-0.5 ${muted}`}>{a.customerPhone}</Text> : null}
                  </View>
                  {a.status === 'cancelled' || a.status === 'completed' ? null : (
                    <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                      {a.status === 'pending' ? (
                        <Button label={tt("Onayla")} size="sm" icon="checkmark" onPress={() => { confirmAppointment(a.id); showToast(tt("Randevu onaylandı"), undefined, 'success'); }} />
                      ) : null}
                      {past ? (
                        <Button label={tt("Tamamlandı")} size="sm" variant="dark" icon="checkmark-done" onPress={() => { completeAppointment(a.id); showToast(tt("Randevu tamamlandı olarak işaretlendi"), tt("Müşteri artık değerlendirme yapabilir."), 'success'); }} />
                      ) : null}
                      <Button label={past ? tt("Gelmedi") : tt("İptal et")} size="sm" variant="outline" onPress={() => askCancel(a)} />
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>

        <View className={isDesktop ? 'flex-[2]' : 'mt-6'} style={{ gap: 24 }}>
          <View className={`rounded-xl border p-5 ${card}`}>
            <Text accessibilityRole="header" aria-level={2} className={`text-[18px] font-semibold ${strong}`}>
              {tt("Önümüzdeki 7 gün")}
            </Text>
            <View className="flex-row items-end mt-4" style={{ gap: 8, height: 120 }}>
              {days.map((d) => (
                <View key={d.iso} className="flex-1 items-center justify-end" style={{ height: '100%' }}>
                  <Text className={`text-[12px] tabular-nums mb-1 ${d.count ? strong : muted}`}>{d.count}</Text>
                  <View className="w-full rounded-t" style={{ height: `${Math.max(4, (d.count / max) * 80)}%`, backgroundColor: d.count ? '#C2410C' : isDark ? '#2A241F' : '#EDE7DF' }} />
                </View>
              ))}
            </View>
            <View className="flex-row mt-2" style={{ gap: 8 }}>
              {days.map((d) => (
                <Text key={d.iso} className={`flex-1 text-center text-[12px] ${muted}`}>
                  {d.label}
                </Text>
              ))}
            </View>
          </View>

          <View className={`rounded-xl border p-5 ${card}`}>
            <View className="flex-row items-center justify-between">
              <Text accessibilityRole="header" aria-level={2} className={`text-[18px] font-semibold ${strong}`}>
                {tt("Son yorumlar")}
              </Text>
              {business.reviews?.length ? (
                <Pressable onPress={() => router.push(`/business/${business.id}` as any)} accessibilityRole="link">
                  <Text className={`text-[13px] underline ${body}`}>{tt("Tümü")}</Text>
                </Pressable>
              ) : null}
            </View>
            {reviews.length === 0 ? (
              <Text className={`text-[14px] mt-3 ${muted}`}>{tt("Henüz yorum yok. Tamamlanan randevulardan sonra müşterilerin değerlendirme yapabilir.")}</Text>
            ) : (
              reviews.map((r, i) => (
                <View key={r.id} className={`pt-3 mt-3 ${i ? `border-t ${line}` : ''}`}>
                  <View className="flex-row items-center justify-between">
                    <Text className={`text-[14px] font-semibold ${strong}`}>{r.userName}</Text>
                    <View className="flex-row" style={{ gap: 1 }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Ionicons key={n} name={n <= r.rating ? 'star' : 'star-outline'} size={12} color="#C2410C" />
                      ))}
                    </View>
                  </View>
                  <Text className={`text-[14px] leading-5 mt-1 ${body}`} numberOfLines={3}>
                    {r.comment}
                  </Text>
                  <Text className={`text-[12px] mt-1 ${muted}`}>{relDate(r.date)}</Text>
                </View>
              ))
            )}
          </View>
        </View>
      </View>
    </PageShell>
  );
}
