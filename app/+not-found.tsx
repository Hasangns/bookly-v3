import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/context/ThemeContext';

export default function NotFoundScreen() {
  const { isDark } = useTheme();
  return (
    <PageShell title="Sayfa bulunamadı">
      <Seo title="Sayfa bulunamadı" noindex />
      <Text className="font-display text-[96px] leading-[100px] font-extrabold text-brand-600 mt-6">404</Text>
      <Text accessibilityRole="header" aria-level={1} className={`font-display text-[32px] font-bold mt-2 ${isDark ? 'text-white' : 'text-ink-950'}`}>
        Aradığın sayfa burada değil
      </Text>
      <Text className={`text-base leading-7 mt-3 ${isDark ? 'text-ink-300' : 'text-ink-600'}`} style={{ maxWidth: 520 }}>
        Bağlantı eski ya da hatalı olabilir. Ana sayfadan işletme aramaya devam edebilir veya yardım sayfasına bakabilirsin.
      </Text>
      <View className="flex-row flex-wrap mt-8 mb-6" style={{ gap: 10 }}>
        <Button label="Ana sayfaya dön" variant="dark" onPress={() => router.push('/')} />
        <Button label="Yardım" variant="outline" onPress={() => router.push('/yardim' as any)} />
      </View>
    </PageShell>
  );
}
