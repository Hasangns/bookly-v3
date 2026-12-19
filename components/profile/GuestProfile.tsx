import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand/Logo';
import { ThemeIcon } from '@/components/motion/ThemeIcon';
import { Seo } from '@/components/seo/Seo';
import { SiteFooter } from '@/components/site/SiteFooter';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';

/** Giriş yapılmamış ziyaretçinin hesap sayfası. */
export function GuestProfile() {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const { isDesktop } = useResponsive();
  const strong = isDark ? 'text-white' : 'text-ink-950';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const iconColor = isDark ? '#E3DBD0' : '#383129';

  const perks: [keyof typeof Ionicons.glyphMap, string, string][] = [
    ['calendar-outline', 'Randevularını tek yerde gör', 'Saatini değiştir, iptal et, takvimine ekle.'],
    ['notifications-outline', 'Hatırlatma al', 'Randevundan önce ve işletme cevap yazınca haber veririz.'],
    ['star-outline', 'Deneyimini paylaş', 'Gittiğin yerleri değerlendir, başkalarına yol göster.'],
  ];

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`} edges={isDesktop ? [] : ['top']}>
      <Seo title="Hesabım" noindex />
      {isDesktop ? null : (
        <View className={`px-4 py-3 border-b flex-row items-center justify-between ${isDark ? 'bg-ink-950 border-ink-800' : 'bg-white border-ink-200'}`}>
          <View className="flex-row items-center" style={{ gap: 10 }}>
            <BrandMark size={32} />
            <Text accessibilityRole="header" className={`text-[17px] font-semibold ${strong}`}>
              Hesabım
            </Text>
          </View>
          <Pressable onPress={toggleTheme} accessibilityRole="button" accessibilityLabel={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'} className="h-10 w-10 items-center justify-center rounded-full">
            <ThemeIcon isDark={isDark} size={20} />
          </Pressable>
        </View>
      )}
      <ScrollView>
        <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: isDesktop ? 32 : 16 }} className={isDesktop ? 'pt-16 pb-16' : 'pt-8 pb-24'}>
          <Text accessibilityRole="header" aria-level={1} className={`font-display font-extrabold ${isDesktop ? 'text-[44px] leading-[50px]' : 'text-[30px] leading-9'} ${strong}`}>
            Hesabına giriş yap
          </Text>
          <Text className={`mt-3 text-base leading-7 ${muted}`}>Randevu almak, mesaj göndermek ve değerlendirme yazmak için bir hesap gerekiyor. Kayıt bir dakika sürer.</Text>
          <View className="flex-row flex-wrap mt-6" style={{ gap: 10 }}>
            <Button label="Giriş yap" size="lg" variant="dark" onPress={() => router.push('/auth/modal?mode=login' as any)} />
            <Button label="Hesap oluştur" size="lg" variant="outline" onPress={() => router.push('/auth/modal?mode=register' as any)} />
          </View>

          <View className={`rounded-xl border mt-10 ${card}`}>
            {perks.map(([icon, title, text], i) => (
              <View key={title} className={`flex-row items-start p-5 ${i ? (isDark ? 'border-t border-ink-800' : 'border-t border-ink-100') : ''}`} style={{ gap: 14 }}>
                <Ionicons name={icon} size={20} color={iconColor} />
                <View className="flex-1">
                  <Text className={`text-[15px] font-semibold ${strong}`}>{title}</Text>
                  <Text className={`text-[14px] mt-0.5 ${muted}`}>{text}</Text>
                </View>
              </View>
            ))}
          </View>

          <Pressable onPress={() => router.push('/auth/modal?mode=register&role=business_owner' as any)} accessibilityRole="link" className={`rounded-xl border p-5 mt-6 flex-row items-center ${card}`} style={{ gap: 14 }}>
            <Ionicons name="storefront-outline" size={20} color={iconColor} />
            <View className="flex-1">
              <Text className={`text-[15px] font-semibold ${strong}`}>İşletmen mi var?</Text>
              <Text className={`text-[14px] mt-0.5 ${muted}`}>İşletme hesabı aç, vitrinini hazırla, online randevu almaya başla.</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#8C8276" />
          </Pressable>
        </View>
        {isDesktop ? <SiteFooter /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
