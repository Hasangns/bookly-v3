import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SiteFooter } from '@/components/site/SiteFooter';
import { PageHeader } from '@/components/ui/PageHeader';
import { useTheme } from '@/context/ThemeContext';
import { DESKTOP_MAX_WIDTH, useResponsive } from '@/hooks/useResponsive';

type Props = {
  /** Mobil başlık çubuğundaki ad */
  title: string;
  children: ReactNode;
  /** narrow: okuma sayfaları (720px), wide: liste sayfaları */
  width?: 'narrow' | 'wide';
  /** Sayfanın büyük başlığı (H1) ve altındaki açıklama */
  heading?: string;
  lead?: string;
  /** Başlık alanının üstündeki küçük satır (ör. gezinti yolu) */
  above?: ReactNode;
};

/** Kurumsal sayfaların ortak iskeleti: mobilde geri çubuğu, ortalanmış içerik, alt bilgi. */
export function PageShell({ title, children, width = 'narrow', heading, lead, above }: Props) {
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const max = width === 'narrow' ? 760 : DESKTOP_MAX_WIDTH;
  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`} edges={isDesktop ? [] : ['top', 'bottom']}>
      {isDesktop ? null : <PageHeader title={title} headingLevel={heading ? 2 : 1} />}
      <ScrollView>
        <View style={{ width: '100%', maxWidth: max, alignSelf: 'center', paddingHorizontal: isDesktop ? 32 : 20 }} className={isDesktop ? 'pt-12' : 'pt-6'}>
          {above}
          {heading ? (
            <Text
              accessibilityRole="header"
              aria-level={1}
              className={`font-display font-extrabold ${isDesktop ? 'text-[44px] leading-[50px]' : 'text-[30px] leading-9'} ${isDark ? 'text-white' : 'text-ink-950'}`}
            >
              {heading}
            </Text>
          ) : null}
          {lead ? (
            <Text className={`mt-4 ${isDesktop ? 'text-lg leading-8' : 'text-base leading-7'} ${isDark ? 'text-ink-300' : 'text-ink-600'}`} style={{ maxWidth: 680 }}>
              {lead}
            </Text>
          ) : null}
          {children}
        </View>
        <SiteFooter />
      </ScrollView>
    </SafeAreaView>
  );
}
