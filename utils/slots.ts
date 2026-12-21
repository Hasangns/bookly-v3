import type { Business } from '@/types';
import { toISODate } from '@/utils/dates';
import { locale, tt } from '@/utils/i18n';

/** Gün adları → JS gün numarası (0 = Pazar). Uzun adlar önce denenir: "Cumartesi" "Cuma"dan, "Pazartesi" "Pazar"dan önce. */
const DAY_TOKENS: [RegExp, number][] = [
  [/^(pazartesi|pzt)/, 1],
  [/^(salı|sali|sal)/, 2],
  [/^(çarşamba|carsamba|çar|car)/, 3],
  [/^(perşembe|persembe|per)/, 4],
  [/^(cumartesi|cmt)/, 6],
  [/^(cuma|cum)/, 5],
  [/^(pazar|paz)/, 0],
];

function dayOf(token: string): number | null {
  const t = token.trim().toLocaleLowerCase('tr-TR');
  for (const [re, n] of DAY_TOKENS) if (re.test(t)) return n;
  return null;
}

export type Hours = { days: Set<number>; open: number; close: number };

/**
 * "Pzt - Cmt: 09:00 - 19:00", "Salı - Pazar: 10:00 - 20:00", "Her gün: 09:00 - 21:00" gibi metinleri çözer.
 * Saat dakikaya çevrilir; gece yarısını geçen kapanış 24:00 kabul edilir. Çözülemezse her gün 09:00-19:00.
 */
export function parseHours(label?: string): Hours {
  const all = new Set([0, 1, 2, 3, 4, 5, 6]);
  const fallback: Hours = { days: all, open: 9 * 60, close: 19 * 60 };
  if (!label) return fallback;
  const times = [...label.matchAll(/(\d{1,2})[:.](\d{2})/g)].map((m) => Number(m[1]) * 60 + Number(m[2]));
  if (times.length < 2) return fallback;
  let [open, close] = times;
  if (close <= open) close = 24 * 60;

  const before = label.split(/\d{1,2}[:.]\d{2}/)[0].replace(/:\s*$/, '');
  let days = all;
  const range = before.split(/\s*[-–]\s*/);
  if (range.length === 2) {
    const a = dayOf(range[0]);
    const b = dayOf(range[1]);
    if (a !== null && b !== null) {
      days = new Set<number>();
      for (let d = a; ; d = (d + 1) % 7) {
        days.add(d);
        if (d === b) break;
      }
    }
  }
  if (/pazar\s+kapal/i.test(label)) days.delete(0);
  return { days, open, close };
}

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export type DaySlots = { date: string; open: boolean; slots: string[] };

/**
 * Önümüzdeki `days` gün için randevu saatleri: çalışma saatleri içinde 30 dakikada bir, hizmet süresi kapanıştan taşmayacak şekilde.
 * Bugünün geçmiş (ve 30 dakikadan yakın) saatleri ile dolu saatler çıkarılır.
 */
export type Busy = { date: string; timeSlot: string; durationMinutes?: number };

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
};

export function buildSlots(label: string | undefined, durationMinutes: number, busy: Busy[], days = 14, now = new Date()): DaySlots[] {
  const h = parseHours(label);
  // Gün gün dolu aralıklar [başlangıç, bitiş), dakika cinsinden
  const taken = new Map<string, [number, number][]>();
  for (const b of busy) {
    const s = toMin(b.timeSlot);
    const list = taken.get(b.date) || [];
    list.push([s, s + (b.durationMinutes && b.durationMinutes > 0 ? b.durationMinutes : 30)]);
    taken.set(b.date, list);
  }
  const need = Math.max(5, durationMinutes || 30);
  const minStart = now.getHours() * 60 + now.getMinutes() + 30;
  const lastStart = h.close - Math.max(30, Math.min(durationMinutes || 30, 240));
  const out: DaySlots[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const date = toISODate(d);
    if (!h.days.has(d.getDay())) {
      out.push({ date, open: false, slots: [] });
      continue;
    }
    const slots: string[] = [];
    for (let m = Math.ceil(h.open / 30) * 30; m <= lastStart; m += 30) {
      if (i === 0 && m < minStart) continue;
      // Seçilen hizmet [m, m + süre) aralığını kaplar; dolu bir aralıkla kesişiyorsa o saat gösterilmez
      const clash = (taken.get(date) || []).some(([s, e]) => s < m + need && m < e);
      if (!clash) slots.push(hhmm(m));
    }
    out.push({ date, open: true, slots });
  }
  return out;
}

/** İşletmenin bugünden itibaren ilk boş saati (çalışma saatlerine göre; doluluk randevu ekranında kontrol edilir). */
export function firstOpenSlot(b: Business): { date: string; time: string; label: string; times: string[] } | null {
  const duration = b.services?.length ? Math.min(...b.services.map((s) => s.durationMinutes || 30)) : 30;
  const days = buildSlots(b.workingHours, duration, [], 7);
  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    if (d.slots.length) {
      const day = i === 0 ? tt('Bugün') : i === 1 ? tt('Yarın') : new Date(`${d.date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long' });
      return { date: d.date, time: d.slots[0], label: `${day} ${d.slots[0]}`, times: d.slots.slice(0, 3) };
    }
  }
  return null;
}

export function minPrice(b: Business): number | null {
  return b.services?.length ? Math.min(...b.services.map((s) => s.price)) : null;
}

export function formatPrice(value: number): string {
  return `${value.toLocaleString(locale)} ₺`;
}
