import { Linking, Platform } from 'react-native';

import type { Appointment, Business } from '@/types';
import { tt } from '@/utils/i18n';

/**
 * Randevuyu takvime ekleme.
 * - Google Takvim: hazır doldurulmuş "etkinlik oluştur" bağlantısı (API anahtarı gerekmez).
 * - .ics dosyası: Apple Takvim, Outlook ve diğer takvim uygulamaları için.
 * Saatler Türkiye saatidir (UTC+3, yaz saati uygulaması yok).
 */

const TR_OFFSET_HOURS = 3;

function durationFor(apt: Appointment, business?: Business): number {
  const service = business?.services?.find((s) => s.name === apt.serviceName);
  return service?.durationMinutes || 60;
}

function utcStamp(date: string, time: string, addMinutes = 0): string {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const ms = Date.UTC(y, m - 1, d, hh - TR_OFFSET_HOURS, mm + addMinutes);
  return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function details(apt: Appointment, business?: Business) {
  const lines = [
    `${apt.serviceName}${apt.staffMemberName ? ` · ${apt.staffMemberName}` : ''}`,
    business?.phone ? tt("Telefon: {0}", business.phone) : '',
    tt("Bookly üzerinden alınan randevu. Ücretsiz iptal randevudan 2 saat öncesine kadar."),
  ];
  return lines.filter(Boolean).join('\n');
}

export function googleCalendarUrl(apt: Appointment, business?: Business): string {
  const start = utcStamp(apt.date, apt.timeSlot);
  const end = utcStamp(apt.date, apt.timeSlot, durationFor(apt, business));
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${apt.serviceName} – ${apt.businessName}`,
    dates: `${start}/${end}`,
    details: details(apt, business),
    location: business?.address || business?.location || apt.businessName,
    ctz: 'Europe/Istanbul',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function icsEscape(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function icsContent(apt: Appointment, business?: Business): string {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bookly//Randevu//TR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${apt.id}@bookly`,
    `DTSTAMP:${now}`,
    `DTSTART:${utcStamp(apt.date, apt.timeSlot)}`,
    `DTEND:${utcStamp(apt.date, apt.timeSlot, durationFor(apt, business))}`,
    `SUMMARY:${icsEscape(`${apt.serviceName} – ${apt.businessName}`)}`,
    `DESCRIPTION:${icsEscape(details(apt, business))}`,
    `LOCATION:${icsEscape(business?.address || business?.location || apt.businessName)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    tt("DESCRIPTION:Randevuna 1 saat kaldı"),
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function openGoogleCalendar(apt: Appointment, business?: Business) {
  const url = googleCalendarUrl(apt, business);
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
  else Linking.openURL(url);
}

/** Web'de .ics dosyasını indirir. Mobilde Google Takvim bağlantısına düşer. */
export function downloadIcs(apt: Appointment, business?: Business) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    openGoogleCalendar(apt, business);
    return;
  }
  const blob = new Blob([icsContent(apt, business)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bookly-randevu-${apt.date}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function directionsUrl(business: Business): string {
  if (business.coordinates) {
    return `https://www.google.com/maps/dir/?api=1&destination=${business.coordinates.lat},${business.coordinates.lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.name}, ${business.address || business.location}`)}`;
}
