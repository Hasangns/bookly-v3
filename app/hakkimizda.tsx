import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { tt } from '@/utils/i18n';

const PRINCIPLES = [
  {
    title: tt("Gerçek boş saatler"),
    text: tt("Gösterdiğimiz her saat işletmenin takviminden gelir. Bir saat seçildiği anda başkasına kapanır; çift randevu oluşmaz."),
  },
  {
    title: tt("Açık fiyat"),
    text: tt("Hizmetin fiyatını ve süresini randevudan önce görürsün. Sürpriz ücret ya da gizli komisyon yok."),
  },
  {
    title: tt("Kolay iptal"),
    text: tt("Planın değişirse randevuna 2 saat kalana kadar tek dokunuşla ücretsiz iptal edebilir ya da saatini değiştirebilirsin."),
  },
  {
    title: tt("Verin sende"),
    text: tt("Reklam ya da analiz aracı kullanmıyoruz. Hesabını istediğin an silebilir, verilerini KVKK kapsamında sorabilirsin."),
  },
];

export default function AboutScreen() {
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  return (
    <PageShell
      title={tt("Hakkımızda")}
      heading={tt("Randevu almak bir telefon kadar kolay olmalı.")}
      lead={tt("Bookly, mahallendeki kuaförden halı sahaya kadar yerel işletmelerin boş saatlerini tek yerde toplar. Telefonda beklemeden, mesai saatine takılmadan, sana uyan saati seçersin.")}
    >
      <Seo
        title={tt("Hakkımızda")}
        description={tt("Bookly, yerel işletmelerin boş saatlerini tek yerde toplayan bir online randevu platformudur. İlkelerimiz: gerçek boş saatler, açık fiyat, kolay iptal.")}
        path="/hakkimizda"
      />

      <View className={`mt-14 ${isDesktop ? 'flex-row flex-wrap' : ''}`} style={{ gap: 32 }}>
        {PRINCIPLES.map((p, i) => (
          <View key={p.title} style={isDesktop ? { width: '46%' } : undefined}>
            <View className="h-1 w-10 bg-brand-600 rounded-full" />
            <Text className={`text-[19px] font-semibold mt-4 ${strong}`}>{p.title}</Text>
            <Text className={`text-base leading-7 mt-2 ${body}`}>{p.text}</Text>
          </View>
        ))}
      </View>

      <View className={`mt-16 pt-10 border-t ${isDark ? 'border-ink-800' : 'border-ink-200'}`}>
        <Text accessibilityRole="header" aria-level={2} className={`font-display text-[26px] font-bold ${strong}`}>
          {tt("Bu proje hakkında")}
        </Text>
        <Text className={`text-base leading-7 mt-3 ${body}`}>
          {tt("Bookly, OSTİM Teknik Üniversitesi'nde bir yazılım mühendisliği dersi kapsamında geliştirildi. Hesap açabilir, randevu alıp iptal edebilir, işletmelere mesaj yazabilir, işletme hesabıyla randevularını ve vitrinini yönetebilirsin. Ödemeler işletmede yapılır; Bookly ödeme almaz. Başlangıçta listelenen işletmeler ve ilk yorumları kurgusaldır, gerçek kişi ya da işletmelere ait değildir. Kategori sayfalarındaki “Bookly'de olmayan işletmeler” bölümü ise Google Haritalar'dan gelir.")}
        </Text>
        <Text className={`text-base leading-7 mt-3 ${body}`}>
          {tt("Kullanılan teknolojiler: React Native ve Expo (web ve mobil tek kod tabanı), Node.js ve Express (sunucu), JWT ile oturum, Google Haritalar ve Google ile giriş.")}
        </Text>
      </View>

      <View className="flex-row flex-wrap mt-10" style={{ gap: 10 }}>
        <Button label={tt("İşletmeleri keşfet")} variant="dark" onPress={() => router.push('/')} />
        <Button label={tt("Bize ulaşın")} variant="outline" onPress={() => router.push('/iletisim' as any)} />
      </View>
    </PageShell>
  );
}
