/**
 * Basit dil desteği (Türkçe / İngilizce).
 * - Metinler kodda Türkçe yazılır ve tt('...') ile sarılır; İngilizcesi utils/i18n-en.ts dosyasındadır.
 * - Seçilen dil tarayıcıda saklanır; dil değişince sayfa yeniden yüklenir, böylece her metin yeni dille çizilir.
 * - '{0}', '{1}' yer tutucuları tt('{0} randevu', sayi) gibi doldurulur.
 */
import en from './i18n-en';

export type Lang = 'tr' | 'en';
const KEY = 'bookly_lang';

function initial(): Lang {
  try {
    if (typeof localStorage !== 'undefined') {
      const v = localStorage.getItem(KEY);
      if (v === 'en' || v === 'tr') return v;
    }
  } catch {
    /* depolama kapalı olabilir */
  }
  return 'tr';
}

export const lang: Lang = initial();
/** Tarih ve sayı biçimleri için */
export const locale = lang === 'en' ? 'en-GB' : 'tr-TR';

if (typeof document !== 'undefined') document.documentElement.lang = lang;

export function tt(key: string, ...args: unknown[]): string {
  // Aynı Türkçe kelime farklı anlamdaysa ("Ara": arama / telefon) ikinci argüman 'search' gibi bir bağlam adı olabilir
  if (lang === 'en' && args.length === 1 && typeof args[0] === 'string' && en[`${key}|${args[0]}`]) return en[`${key}|${args[0]}`];
  let s = lang === 'en' ? en[key] ?? key : key;
  if (args.length) s = s.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? ''));
  return s;
}

/** Sunucudan gelen (Türkçe) mesajları çevirir; içinde ad ya da e-posta geçen birkaç mesaj kalıpla çevrilir. */
const SERVER_PATTERNS: [RegExp, string][] = [
  [/^(.+) henüz kayıtlı değil\. Bu adresle hesap açıldığında yönetici olacak\.$/, '$1 isn\'t registered yet. They become an admin when an account is opened with this address.'],
  [/^(.+) artık yönetici\.$/, '$1 is now an admin.'],
  [/^(.+) artık işletme sahibi\.$/, '$1 is now a business owner.'],
  [/^(.+) artık müşteri\.$/, '$1 is now a customer.'],
  [/^(.+) silindi\.$/, '$1 was deleted.'],
  [/^(.+) için geçici şifre oluşturuldu\.$/, 'A temporary password was created for $1.'],
  [/^İstek başarısız \((\d+)\)\.$/, 'Request failed ($1).'],
  [/^Yeni değerlendirme · (\d)\/5$/, 'New review · $1/5'],
  [/^(.+) mesaj yazdı$/, '$1 sent a message'],
  [/^İletişim formu: (.+)$/, 'Contact form: $1'],
];
export function tServer(msg: string): string {
  if (lang !== 'en' || !msg) return msg;
  if (en[msg]) return en[msg];
  for (const [re, out] of SERVER_PATTERNS) if (re.test(msg)) return msg.replace(re, out);
  return msg;
}

export function setLang(next: Lang) {
  if (next === lang) return;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* yoksay */
  }
  if (typeof window !== 'undefined') window.location.reload();
}

/** "Kuaför · Çankaya" gibi etiketlerde kategori adını çevirir */
export function popularLabel(label: string): string {
  const [first, ...rest] = label.split(' · ');
  return [tt(first), ...rest].join(' · ');
}

/** Çalışma saatleri etiketini ("Pzt - Cmt: 09:00 - 20:00") İngilizce gösterir; veri Türkçe kalır */
const HOUR_WORDS: [RegExp, string][] = [
  [/Hafta içi/gi, 'Weekdays'], [/Hafta sonu/gi, 'Weekends'], [/Her ?gün/gi, 'Every day'], [/kapalı/gi, 'closed'],
  [/Pazartesi/g, 'Monday'], [/Salı/g, 'Tuesday'], [/Çarşamba/g, 'Wednesday'], [/Perşembe/g, 'Thursday'], [/Cumartesi/g, 'Saturday'], [/Cuma/g, 'Friday'], [/Pazar/g, 'Sunday'],
  [/Pzt/g, 'Mon'], [/Sal\b/g, 'Tue'], [/Çar\b/g, 'Wed'], [/Per\b/g, 'Thu'], [/Cmt/g, 'Sat'], [/Cum\b/g, 'Fri'], [/Paz\b/g, 'Sun'],
];
export function hoursLabel(label?: string): string {
  if (!label || lang !== 'en') return label || '';
  return HOUR_WORDS.reduce((s, [re, out]) => s.replace(re, out), label);
}

/** Bildirim metinlerindeki sabit Türkçe parçaları çevirir (işletme ve hizmet adları olduğu gibi kalır) */
export function notifText(text: string): string {
  if (lang !== 'en' || !text) return text;
  return text
    .replace('Başka bir saat seçebilirsin.', 'You can pick another time.')
    .replace(/yeni saat /g, 'new time ')
    .replace('Artık aramalarda ve kategori sayfalarında görünüyorsun.', 'You now appear in search and category pages.');
}

/** "2 gün önce", "Dün" gibi göreli tarihleri çevirir */
export function relDate(text?: string): string {
  if (!text || lang !== 'en') return text || '';
  if (en[text]) return en[text];
  const m = text.match(/^(\d+) (dk|sa|saat|gün|hafta|ay|yıl) önce$/);
  if (!m) return text;
  const unit = ({ dk: 'min', sa: 'h', saat: 'hours', gün: 'days', hafta: 'weeks', ay: 'months', yıl: 'years' } as Record<string, string>)[m[2]];
  return `${m[1]} ${unit} ago`;
}
