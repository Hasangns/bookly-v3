import { Text, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { useTheme } from '@/context/ThemeContext';
import { tt } from '@/utils/i18n';

export type LegalSection = { heading: string; body: string[] };

/** Gizlilik, koşullar ve çerez politikası gibi uzun metin sayfaları için okunaklı tek sütun. */
export function LegalPage({
  title,
  updated,
  intro,
  sections,
  path,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
  path: string;
}) {
  const { isDark } = useTheme();
  return (
    <PageShell title={title} heading={title}>
      <Seo title={title} description={intro.slice(0, 155)} path={path} />
      <Text className={`text-sm mt-3 ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>{tt("Son güncelleme:")}{" "}{updated}</Text>
      <View className={`border-l-2 pl-4 py-1 mt-6 ${isDark ? 'border-ink-600' : 'border-ink-300'}`}>
        <Text className={`text-sm leading-6 ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>
          {tt("Bu metin bir okul projesi için hazırlanmış örnek metindir. Gerçek bir hizmette kullanılmadan önce bir hukukçu tarafından gözden geçirilmelidir.")}
        </Text>
      </View>
      <Text className={`text-[17px] leading-8 mt-8 ${isDark ? 'text-ink-200' : 'text-ink-700'}`}>{intro}</Text>
      {sections.map((s, i) => (
        <View key={s.heading} className="mt-9">
          <Text accessibilityRole="header" aria-level={2} className={`font-display text-xl font-bold mb-3 ${isDark ? 'text-white' : 'text-ink-950'}`}>
            {i + 1}. {s.heading}
          </Text>
          {s.body.map((p, j) => (
            <Text key={j} className={`text-base leading-7 mb-3 ${isDark ? 'text-ink-300' : 'text-ink-700'}`}>
              {p}
            </Text>
          ))}
        </View>
      ))}
    </PageShell>
  );
}
