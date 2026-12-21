import { tt, lang } from '@/utils/i18n';
const TURKISH_MONTHS = lang === 'en' ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const TURKISH_DAYS = [tt("Paz"), tt("Pzt"), tt("Sal"), tt("Çar"), tt("Per"), tt("Cum"), tt("Cmt")];

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getRelativeISODate(offsetDays: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return toISODate(d);
}

/**
 * Formats YYYY-MM-DD into a readable Turkish label like "Bugün • 14 Ara" or "Yarın • 15 Ara".
 */
export function formatTurkishDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const todayIso = getRelativeISODate(0);
  const tomorrowIso = getRelativeISODate(1);
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const monthLabel = TURKISH_MONTHS[m - 1] || '';

  if (isoDate === todayIso) return tt("Bugün • {0} {1}", d, monthLabel);
  if (isoDate === tomorrowIso) return tt("Yarın • {0} {1}", d, monthLabel);
  const dayLabel = TURKISH_DAYS[dt.getDay()] || '';
  return `${dayLabel} • ${d} ${monthLabel}`;
}

/**
 * Normalizes legacy mock slot dates ('2026-08-27', '2026-08-28', '2026-08-29')
 * into dynamic upcoming dates starting from today so slots are always live.
 */
export function normalizeMockSlots(slots: { [date: string]: string[] } | undefined): { [date: string]: string[] } {
  const today = getRelativeISODate(0);
  const tomorrow = getRelativeISODate(1);
  const dayAfter = getRelativeISODate(2);

  if (!slots || Object.keys(slots).length === 0) {
    return {
      [today]: ['10:00', '11:30', '14:00', '16:00', '17:30'],
      [tomorrow]: ['09:30', '11:00', '13:30', '15:30', '18:00'],
      [dayAfter]: ['10:00', '12:00', '14:30', '16:30'],
    };
  }

  const legacyMap: Record<string, string> = {
    '2026-08-27': today,
    '2026-08-28': tomorrow,
    '2026-08-29': dayAfter,
  };

  const result: { [date: string]: string[] } = {};
  const entries = Object.entries(slots);
  for (const [key, times] of entries) {
    const mappedKey = legacyMap[key] || (key < today ? today : key);
    if (result[mappedKey]) {
      const merged = Array.from(new Set([...result[mappedKey], ...times])).sort();
      result[mappedKey] = merged;
    } else {
      result[mappedKey] = [...times];
    }
  }

  // Ensure at least 2 upcoming date options exist for smooth UX
  if (!result[today]) {
    result[today] = ['10:00', '12:00', '14:30', '16:30'];
  }
  if (!result[tomorrow]) {
    result[tomorrow] = ['09:30', '11:30', '14:00', '17:00'];
  }

  // Return sorted by date
  return Object.keys(result)
    .sort()
    .reduce((acc, k) => {
      acc[k] = result[k];
      return acc;
    }, {} as { [date: string]: string[] });
}

/** Müşteri randevuyu başlangıcından en az 2 saat önceye kadar iptal edebilir / erteleyebilir (Kullanım Koşulları). */
export const FREE_CHANGE_HOURS = 2;

export function canCustomerChange(apt: { date: string; timeSlot: string }, now: Date = new Date()): boolean {
  const start = new Date(`${apt.date}T${apt.timeSlot || '00:00'}:00`);
  return start.getTime() - now.getTime() >= FREE_CHANGE_HOURS * 60 * 60 * 1000;
}
