import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { tt } from '@/utils/i18n';

const FEATURES: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = [
  { icon: 'calendar-outline', title: tt("Tek takvim"), text: tt("Bookly ve telefonla gelen randevuları aynı takvimde gör. Gününü saat saat planla.") },
  { icon: 'shield-checkmark-outline', title: tt("Çakışma yok"), text: tt("Bir saat dolduğu anda kapanır. Aynı saate iki müşteri yazılamaz.") },
  { icon: 'notifications-outline', title: tt("Daha az gelmeyen müşteri"), text: tt("Müşterine randevu öncesi hatırlatma gider; iptaller 2 saat öncesine kadar yapılır, boş kalan saat yeniden açılır.") },
  { icon: 'chatbubbles-outline', title: tt("Müşteri mesajları"), text: tt("Randevu öncesi soruları uygulama içinden yanıtla, telefonun gün boyu çalmasın.") },
  { icon: 'stats-chart-outline', title: tt("Doluluk ve gelir"), text: tt("Hangi gün ve saatlerin boş kaldığını gör, kampanyanı ona göre planla.") },
  { icon: 'ribbon-outline', title: tt("Doğrulanmış rozet"), text: tt("Belgelerin onaylandıktan sonra profilinde \"Doğrulanmış işletme\" rozeti görünür.") },
];

const STEPS = [
  { title: tt("Hesabını aç"), text: tt("İşletme adını, adresini ve hizmetlerini gir. 10 dakika sürer.") },
  { title: tt("Belgelerini yükle"), text: tt("Vergi levhası ve adres belgesiyle işletmeni doğrularız.") },
  { title: tt("Yayına çık"), text: tt("Onaydan sonra profilin aramalarda görünür, randevular gelmeye başlar.") },
];

export default function ForBusinessScreen() {
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const register = () => router.push({ pathname: '/auth/modal', params: { mode: 'register', role: 'business_owner' } } as any);

  return (
    <PageShell
      title={tt("İşletmeler için")}
      width="wide"
      heading={tt("Boş saatlerini müşteriye dönüştür.")}
      lead={tt("Bookly'de işletme profilini aç; müşterilerin günün her saatinde randevu alsın, sen takvimini tek ekrandan yönet.")}
    >
      <Seo
        title={tt("İşletmeler için online randevu sistemi")}
        description={tt("Kuaför, berber, klinik, spa ve halı saha gibi işletmeler için online randevu sistemi: tek takvim, çakışma koruması, hatırlatmalar ve doluluk raporları.")}
        path="/isletmeler-icin"
      />
      <View className="flex-row flex-wrap mt-8" style={{ gap: 10 }}>
        <Button label={tt("İşletme hesabı aç")} size="lg" iconRight="arrow-forward" onPress={register} />
        <Button label={tt("Sorularım var")} size="lg" variant="outline" onPress={() => router.push('/iletisim' as any)} />
      </View>

      <View className={`mt-16 ${isDesktop ? 'flex-row flex-wrap -mx-3' : ''}`} style={isDesktop ? undefined : { gap: 28 }}>
        {FEATURES.map((f) => (
          <View key={f.title} className={isDesktop ? 'px-3 mb-10' : ''} style={isDesktop ? { width: '33.33%' } : undefined}>
            <View className={`border-t pt-5 flex-row items-center ${isDark ? 'border-ink-700' : 'border-ink-300'}`} style={{ gap: 10 }}>
              <Ionicons name={f.icon} size={19} color={isDark ? '#E3DBD0' : '#383129'} />
              <Text className={`text-[17px] font-semibold ${strong}`}>{f.title}</Text>
            </View>
            <Text className={`text-[15px] leading-6 mt-2 ${body}`} style={{ maxWidth: 340 }}>
              {f.text}
            </Text>
          </View>
        ))}
      </View>

      <View className="mt-8">
        <Text accessibilityRole="header" aria-level={2} className={`font-display text-[28px] font-bold ${strong}`}>
          {tt("Başvuru nasıl işler?")}
        </Text>
        <View className={`mt-6 rounded-xl border ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`}>
          {STEPS.map((s, i) => (
            <View
              key={s.title}
              className={`flex-row px-6 py-5 ${i ? `border-t ${isDark ? 'border-ink-800' : 'border-ink-200'}` : ''}`}
              style={{ gap: 16 }}
            >
              <View className={`h-7 w-7 rounded-full border items-center justify-center ${isDark ? 'border-ink-600' : 'border-ink-300'}`}>
                <Text className={`text-[13px] font-semibold tabular-nums ${strong}`}>{i + 1}</Text>
              </View>
              <View className="flex-1">
                <Text className={`text-[16px] font-semibold ${strong}`}>{s.title}</Text>
                <Text className={`text-[15px] leading-6 mt-1 ${body}`}>{s.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View className={`mt-16 ${isDesktop ? 'flex-row items-start' : ''}`} style={{ gap: 40 }}>
        <View className={isDesktop ? 'flex-1' : ''}>
          <Text accessibilityRole="header" aria-level={2} className={`font-display text-[28px] font-bold ${strong}`}>
            {tt("Ücretlendirme")}
          </Text>
          <Text className={`text-base leading-7 mt-3 ${body}`} style={{ maxWidth: 480 }}>
            {tt("Pilot dönemi boyunca Bookly işletmeler için ücretsizdir. Randevu başına komisyon almıyoruz; müşterin hizmetin ücretini doğrudan sana öder.")}
          </Text>
        </View>
        <View className={`rounded-xl border p-6 ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'} ${isDesktop ? 'flex-1' : 'mt-6'}`}>
          <Text className={`text-sm font-semibold ${body}`}>{tt("Pilot dönemi")}</Text>
          <Text className={`font-display text-[40px] font-extrabold mt-1 ${strong}`}>0 ₺</Text>
          <View className="mt-4" style={{ gap: 10 }}>
            {[tt("Sınırsız randevu"), tt("Uzman ve hizmet yönetimi"), tt("Müşteri mesajları"), tt("Doluluk raporları")].map((t) => (
              <View key={t} className="flex-row items-center">
                <Ionicons name="checkmark" size={18} color="#C2410C" />
                <Text className={`text-[15px] ml-2.5 ${isDark ? 'text-ink-200' : 'text-ink-800'}`}>{t}</Text>
              </View>
            ))}
          </View>
          <View className="mt-6">
            <Button label={tt("İşletme hesabı aç")} full onPress={register} />
          </View>
        </View>
      </View>
    </PageShell>
  );
}
