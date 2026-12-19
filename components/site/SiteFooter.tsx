import { Link } from 'expo-router';
import { Linking, Pressable, Text, View } from 'react-native';

import { Logo } from '@/components/brand/Logo';
import { CATEGORY_SEO, categoryPath, popularSearches } from '@/constants/seo';
import { SITE } from '@/constants/site';
import { useConsent } from '@/context/ConsentContext';
import { useTheme } from '@/context/ThemeContext';
import { DESKTOP_MAX_WIDTH, useResponsive } from '@/hooks/useResponsive';

// Tüm hizmet sayfalarına bağlantı (ana sayfadaki kategori karoları kaldırıldı, iç bağlantılar burada)
const ALL_CATEGORIES = Object.keys(CATEGORY_SEO);
const HALF = Math.ceil(ALL_CATEGORIES.length / 2);
const POPULAR = popularSearches(6);

function useFooterTone() {
  const { isDark } = useTheme();
  return isDark
    ? { bg: 'bg-ink-950 border-ink-800', link: 'text-ink-300 hover:text-white', head: 'text-ink-100', soft: 'text-ink-400', faint: 'text-ink-400', line: 'border-ink-800', isDark }
    : { bg: 'bg-white border-ink-200', link: 'text-ink-600 hover:text-ink-950', head: 'text-ink-950', soft: 'text-ink-500', faint: 'text-ink-500', line: 'border-ink-200', isDark };
}

function FooterLink({ href, label }: { href: string; label: string }) {
  const t = useFooterTone();
  return (
    <Link href={href as any} className={`text-sm py-1 ${t.link}`}>
      {label}
    </Link>
  );
}

function Column({ title, children, wide }: { title: string; children: React.ReactNode; wide?: boolean }) {
  const t = useFooterTone();
  return (
    <View style={{ minWidth: wide ? 300 : 160 }} className={wide ? 'flex-[2]' : 'flex-1'}>
      <Text className={`text-sm font-semibold mb-3 ${t.head}`}>{title}</Text>
      <View style={{ gap: 2 }}>{children}</View>
    </View>
  );
}

/** Sitenin alt bilgisi: temaya uyar (açıkta beyaz, koyuda siyah), kategori/şehir bağlantıları, kurumsal ve yasal sayfalar. */
export function SiteFooter() {
  const { isDesktop } = useResponsive();
  const { openPreferences } = useConsent();
  const t = useFooterTone();
  return (
    <View className={`mt-16 border-t ${t.bg}`} accessibilityRole={'contentinfo' as any}>
      <View style={{ maxWidth: DESKTOP_MAX_WIDTH, width: '100%', alignSelf: 'center' }} className={isDesktop ? 'px-8 pt-14 pb-8' : 'px-5 pt-10 pb-28'}>
        <View className={isDesktop ? 'flex-row' : ''} style={{ gap: isDesktop ? 48 : 32 }}>
          <View style={{ maxWidth: 300 }} className={isDesktop ? 'flex-[1.3]' : ''}>
            <Logo size={28} inverted={t.isDark} />
            <Text className={`text-sm mt-4 leading-6 ${t.soft}`}>
              Kuaförden kliniğe, yakınındaki işletmelerin boş saatlerini gör ve online randevu al.
            </Text>
          </View>

          <View className={isDesktop ? 'flex-[3] flex-row' : 'flex-row flex-wrap'} style={{ gap: isDesktop ? 32 : 28 }}>
            <Column title="Hizmetler" wide>
              <View className="flex-row" style={{ gap: 24 }}>
                {[ALL_CATEGORIES.slice(0, HALF), ALL_CATEGORIES.slice(HALF)].map((ids, i) => (
                  <View key={i} className="flex-1" style={{ gap: 2 }}>
                    {ids.map((id) => (
                      <FooterLink key={id} href={categoryPath(id)} label={CATEGORY_SEO[id].name} />
                    ))}
                  </View>
                ))}
              </View>
            </Column>
            <Column title="Sık arananlar">
              {POPULAR.map((p) => (
                <FooterLink key={p.path} href={p.path} label={p.label} />
              ))}
            </Column>
            <Column title="Bookly">
              <FooterLink href="/hakkimizda" label="Hakkımızda" />
              <FooterLink href="/isletmeler-icin" label="İşletmeler için" />
              <FooterLink href="/yardim" label="Yardım ve SSS" />
              <FooterLink href="/iletisim" label="İletişim" />
            </Column>
            <Column title="Yasal">
              <FooterLink href="/legal/privacy" label="Gizlilik ve KVKK" />
              <FooterLink href="/legal/terms" label="Kullanım koşulları" />
              <FooterLink href="/legal/cookies" label="Çerez politikası" />
              <Pressable onPress={openPreferences} accessibilityRole="button" className="py-1">
                <Text className={`text-sm ${t.link}`}>Çerez tercihleri</Text>
              </Pressable>
            </Column>
          </View>
        </View>

        <View className={`border-t mt-12 pt-6 ${t.line}`} style={{ gap: 6 }}>
          <View className={isDesktop ? 'flex-row justify-between items-center' : ''} style={{ gap: 8 }}>
            <Text className={`text-xs ${t.soft}`}>© {new Date().getFullYear()} {SITE.name}. Tüm hakları saklıdır.</Text>
            <View className="flex-row" style={{ gap: 16 }}>
              <Pressable onPress={() => Linking.openURL('https://unsplash.com/license')} accessibilityRole="link">
                <Text className={`text-xs ${t.soft} ${t.isDark ? 'hover:text-white' : 'hover:text-ink-950'}`}>Fotoğraflar: Unsplash</Text>
              </Pressable>
            </View>
          </View>
          <Text className={`text-xs leading-5 ${t.faint}`}>{SITE.projectNote}</Text>
        </View>
      </View>
    </View>
  );
}
