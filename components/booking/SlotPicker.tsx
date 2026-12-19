import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { api } from '@/utils/api';
import { buildSlots } from '@/utils/slots';

type Props = {
  businessId: string;
  workingHours?: string;
  durationMinutes: number;
  date: string | null;
  time: string | null;
  onChange: (date: string, time: string | null) => void;
  /** Saat değiştirirken randevunun kendi saati dolu sayılmasın */
  ignore?: { date: string; timeSlot: string };
};

/** Önümüzdeki iki hafta için gün ve saat seçimi. Dolu saatler sunucudan gelir ve seçilemez. */
export function SlotPicker({ businessId, workingHours, durationMinutes, date, time, onChange, ignore }: Props) {
  const { isDark } = useTheme();
  const [busy, setBusy] = useState<{ date: string; timeSlot: string }[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    api<{ busy: { date: string; timeSlot: string }[] }>(`/api/businesses/${businessId}/busy`, { auth: false })
      .then((r) => alive && setBusy(r.busy))
      .catch(() => {})
      .finally(() => alive && setLoaded(true));
    const t = setInterval(() => {
      api<{ busy: { date: string; timeSlot: string }[] }>(`/api/businesses/${businessId}/busy`, { auth: false })
        .then((r) => alive && setBusy(r.busy))
        .catch(() => {});
    }, 30_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [businessId]);

  const days = useMemo(
    () => buildSlots(workingHours, durationMinutes, ignore ? busy.filter((b) => !(b.date === ignore.date && b.timeSlot === ignore.timeSlot)) : busy),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workingHours, durationMinutes, busy, ignore?.date, ignore?.timeSlot]
  );

  // ilk açık günü seç; seçili saat dolduysa temizle
  useEffect(() => {
    const current = days.find((d) => d.date === date);
    if (!current || !current.open) {
      const first = days.find((d) => d.open && d.slots.length);
      if (first) onChange(first.date, null);
    } else if (time && !current.slots.includes(time)) {
      onChange(current.date, null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const selected = days.find((d) => d.date === date);
  const strong = isDark ? 'text-white' : 'text-ink-950';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
        {days.map((d) => {
          const dt = new Date(`${d.date}T12:00:00`);
          const on = d.date === date;
          const disabled = !d.open || d.slots.length === 0;
          return (
            <Pressable
              key={d.date}
              onPress={() => onChange(d.date, null)}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ checked: on, disabled }}
              accessibilityLabel={`${dt.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}${!d.open ? ', kapalı' : d.slots.length === 0 ? ', dolu' : ''}`}
              className={`w-[64px] py-2.5 rounded-xl border items-center ${
                on ? (isDark ? 'bg-white border-white' : 'bg-ink-950 border-ink-950') : isDark ? 'border-ink-700' : 'border-ink-200 bg-white'
              } ${disabled ? 'opacity-40' : ''}`}
            >
              <Text className={`text-[12px] ${on ? (isDark ? 'text-ink-600' : 'text-ink-300') : muted}`}>{dt.toLocaleDateString('tr-TR', { weekday: 'short' })}</Text>
              <Text className={`text-[18px] font-semibold tabular-nums ${on ? (isDark ? 'text-ink-950' : 'text-white') : strong}`}>{dt.getDate()}</Text>
              <Text className={`text-[11px] ${on ? (isDark ? 'text-ink-600' : 'text-ink-300') : muted}`}>{!d.open ? 'Kapalı' : d.slots.length === 0 ? 'Dolu' : dt.toLocaleDateString('tr-TR', { month: 'short' })}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="flex-row flex-wrap mt-4" style={{ gap: 8 }}>
        {selected?.slots.map((t) => {
          const on = t === time;
          return (
            <Pressable
              key={t}
              onPress={() => onChange(selected.date, t)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              className={`h-10 w-[76px] rounded-lg border items-center justify-center ${
                on ? 'bg-brand-600 border-brand-600' : isDark ? 'border-ink-700 hover:border-ink-400' : 'border-ink-300 bg-white hover:border-ink-950'
              }`}
            >
              <Text className={`text-[14px] font-semibold tabular-nums ${on ? 'text-white' : strong}`}>{t}</Text>
            </Pressable>
          );
        })}
        {loaded && selected && selected.slots.length === 0 ? <Text className={`text-[14px] ${muted}`}>Bu gün için boş saat kalmadı. Başka bir gün seç.</Text> : null}
      </View>
    </View>
  );
}
