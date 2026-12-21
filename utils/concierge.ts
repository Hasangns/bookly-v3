/**
 * AI Concierge'in iki modu:
 *  1) Sunucuda ANTHROPIC_API_KEY varsa istek Claude modeline gider (bookly-backend /api/ai/concierge).
 *  2) Yoksa ya da sunucuya ulaşılamazsa, aşağıdaki kural tabanlı eşleştirici çalışır.
 * Kural tabanlı mod; kategori anahtar kelimeleri, semt, bütçe ("600 TL altı") ve puana göre skor verir.
 */
import { categories } from '@/data/mock';
import type { Business } from '@/types';
import { api } from '@/utils/api';
import { tt } from '@/utils/i18n';

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  hair: ['saç', 'kuaför', 'kesim', 'boya', 'fön', 'ombre', 'keratin'],
  barber: ['berber', 'sakal', 'tıraş', 'traş'],
  nail: ['tırnak', 'manikür', 'pedikür', 'protez'],
  spa: ['spa', 'masaj', 'hamam', 'stres', 'rahatla', 'sauna'],
  fitness: ['yoga', 'pilates', 'fitness', 'spor salonu', 'antrenman'],
  pet: ['kedi', 'köpek', 'pet', 'veteriner', 'mama'],
  workshop: ['atölye', 'seramik atölye', 'ahşap', 'sanat', 'resim', 'çömlek'],
  restaurant: ['yemek', 'restoran', 'akşam yemeği', 'masa ayırt', 'balık', 'kebap'],
  cafe: ['kahve', 'kafe', 'çalışma', 'laptop'],
  health: ['diş', 'klinik', 'sağlık', 'muayene', 'doktor'],
  sports: ['halı saha', 'kort', 'tenis', 'basketbol'],
  auto_mechanic: ['oto', 'yağ', 'tamir', 'sanayi', 'motor', 'fren'],
  car_wash: ['yıkama', 'seramik kaplama', 'detailing', 'pasta cila'],
  tutoring: ['ders', 'koç', 'matematik', 'ingilizce', 'sınav'],
  consulting: ['avukat', 'hukuk', 'danışman', 'mali müşavir'],
};

export type ConciergeResult = {
  reply: string;
  businesses: Business[];
  mode: 'ai' | 'rules';
};

function minPrice(b: Business) {
  const prices = (b.services || []).map((s) => s.price).filter((p) => typeof p === 'number');
  return prices.length ? Math.min(...prices) : Infinity;
}

/** "600 TL altı", "500₺'den ucuz", "en fazla 400 tl" gibi ifadelerden bütçe çıkarır. */
export function parseBudget(q: string): number | null {
  const m = q.match(/(\d{2,5})\s*(?:tl|₺|lira)?\s*(?:'?(?:den|dan|ten|tan))?\s*(?:altı|alti|altında|ucuz|az)/i)
    || q.match(/(?:en fazla|maksimum|max|bütçe(?:m)?)\s*(\d{2,5})/i);
  return m ? Number(m[1]) : null;
}

export function ruleBasedMatch(query: string, all: Business[]): ConciergeResult {
  const q = query.toLocaleLowerCase('tr-TR');
  const approved = all.filter((b) => b.verificationStatus === 'approved');
  // Kelime başında eşleşme: "masaj" içindeki "masa" restoran sanılmasın
  const words = q.split(/[^a-zçğıöşü0-9]+/i).filter(Boolean);
  const hasWord = (kw: string) =>
    kw.includes(' ') ? q.includes(kw) : words.some((w) => w.startsWith(kw) && w.length - kw.length <= 4);
  const wantedCats = Object.entries(CATEGORY_KEYWORDS)
    .filter(([, kws]) => kws.some(hasWord))
    .map(([id]) => id);
  const budget = parseBudget(q);
  const placeTokens = (b: Business) =>
    b.location.toLocaleLowerCase('tr-TR').split(/[,\s]+/).filter((t) => t.length > 3);
  // Kullanıcı bir semt/şehir yazdıysa, o yerde olmayan işletmeler geriye düşer
  const mentionsPlace = approved.some((b) => placeTokens(b).some((t) => hasWord(t)));

  // Bir kategori anlaşıldıysa yalnızca o kategorilerdeki işletmeler aday olur
  const candidates = wantedCats.length ? approved.filter((b) => wantedCats.includes(b.categoryId)) : approved;
  const scored = candidates
    .map((b) => {
      let score = 0;
      if (wantedCats.includes(b.categoryId)) score += 5;
      const placeHit = placeTokens(b).some((t) => hasWord(t));
      if (placeHit) score += 3;
      else if (mentionsPlace) score -= 3;
      if (q.includes(b.name.toLocaleLowerCase('tr-TR'))) score += 6;
      if (budget !== null) score += minPrice(b) <= budget ? 2 : -4;
      score += b.rating / 5; // eşitlikte puanı yüksek olan öne
      return { b, score, placeHit };
    })
    .filter((x, _i, arr) => x.score >= 2 && (!mentionsPlace || !arr.some((y) => y.placeHit) || x.placeHit))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.b);

  const catLabel = wantedCats.length && scored[0] ? tt(categories.find((c) => c.id === scored[0].categoryId)?.label || '') : null;
  let reply: string;
  if (scored.length === 0) {
    reply = tt("Bu isteğe uyan onaylı bir işletme bulamadım. Hizmeti veya semti biraz farklı yazmayı dener misin?");
  } else {
    const parts = [catLabel && tt("{0} kategorisinde", catLabel), budget && tt("{0} ₺ bütçeye uygun", budget)].filter(Boolean).join(', ');
    reply = tt("{0}{1} buldum:", parts ? parts + ' ' : '', scored.length === 1 ? tt("bir işletme") : tt("en yüksek puanlı {0} işletme", scored.length));
    reply = reply.charAt(0).toLocaleUpperCase('tr-TR') + reply.slice(1);
  }
  return { reply, businesses: scored, mode: 'rules' };
}

/** Önce Claude'u dener, olmazsa kural tabanlı eşleştiriciye düşer. */
export async function askConcierge(
  query: string,
  all: Business[],
  history: { sender: 'ai' | 'user'; text: string }[],
  aiEnabled: boolean
): Promise<ConciergeResult> {
  if (aiEnabled) {
    const approved = all.filter((b) => b.verificationStatus === 'approved');
    try {
      const res = await api<{ reply: string; businessIds: string[] }>('/api/ai/concierge', {
        method: 'POST',
        auth: false,
        body: {
          message: query,
          history,
          businesses: approved.map((b) => ({
            id: b.id,
            name: b.name,
            category: categories.find((c) => c.id === b.categoryId)?.label || b.categoryId,
            location: b.location,
            rating: b.rating,
            minPrice: Number.isFinite(minPrice(b)) ? minPrice(b) : null,
            services: (b.services || []).map((s) => `${s.name} (${s.price} ₺)`),
          })),
        },
      });
      const picked = res.businessIds
        .map((id) => approved.find((b) => b.id === id))
        .filter((b): b is Business => Boolean(b));
      return { reply: res.reply, businesses: picked, mode: 'ai' };
    } catch {
      // AI geçici olarak cevap vermediyse kural tabanlı moda düş
    }
  }
  return ruleBasedMatch(query, all);
}
