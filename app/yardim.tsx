import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { useReducedMotion } from '@/components/motion/useReducedMotion';
import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { useTheme } from '@/context/ThemeContext';
import { tt } from '@/utils/i18n';

type QA = { q: string; a: string };

const GROUPS: { title: string; items: QA[] }[] = [
  {
    title: tt("Randevular"),
    items: [
      {
        q: tt("Randevu almak ücretli mi?"),
        a: tt("Hayır. Bookly üzerinden randevu almak ücretsizdir; hizmetin ücretini işletmeye ödersin. Bazı işletmeler yoğun saatler için kapora isteyebilir, bu durumda randevu ekranında açıkça yazar."),
      },
      {
        q: tt("Randevumu nasıl iptal ederim?"),
        a: tt("Randevularım sayfasında ilgili randevuyu bul ve \"İptal et\" düğmesini basılı tut. Randevu saatine 2 saatten fazla varsa iptal ücretsizdir. Son 2 saatte iptal için doğrudan işletmeyi araman gerekir."),
      },
      {
        q: tt("Saatimi değiştirebilir miyim?"),
        a: tt("Evet. Randevularım sayfasında \"Saati değiştir\"e dokun, yeni bir boş saat seç. İptalde olduğu gibi randevuya 2 saatten az kaldıysa değişikliği işletme üzerinden yapabilirsin."),
      },
      {
        q: tt("Randevumu takvimime ekleyebilir miyim?"),
        a: tt("Randevu onaylandıktan sonra makbuz ekranındaki \"Google Takvim'e ekle\" ya da \".ics indir\" seçenekleriyle randevunu Google Takvim, Apple Takvim veya Outlook'a ekleyebilirsin."),
      },
      {
        q: tt("Aynı saate iki kişi randevu alabilir mi?"),
        a: tt("Hayır. Bir saat seçip onayladığın anda o saat işletmenin takviminde kapanır. Aynı anda başka biri aynı saati seçerse ikinci kişiye \"Bu saat az önce doldu\" uyarısı gösterilir."),
      },
    ],
  },
  {
    title: tt("Hesap ve güvenlik"),
    items: [
      {
        q: tt("Google ile giriş yapamıyorum, ne yapmalıyım?"),
        a: tt("Google ile giriş şu an test aşamasında ve yalnızca test listesine eklenmiş hesaplarla çalışıyor. E-posta adresinle birkaç saniyede kayıt olup aynı özellikleri kullanabilirsin."),
      },
      {
        q: tt("Şifrem güvende mi?"),
        a: tt("Şifren hiçbir zaman açık metin olarak saklanmaz; yalnızca geri döndürülemez bir özeti (bcrypt) tutulur. Google ile girişte şifren Bookly'ye hiç gelmez."),
      },
      {
        q: tt("Hesabımı nasıl silerim?"),
        a: tt("Profil > Hesap ayarları > \"Hesabımı sil\" düğmesini basılı tut. Kişisel bilgilerin anonim hale getirilir ve ileri tarihli randevuların iptal edilir."),
      },
    ],
  },
  {
    title: tt("İşletmeler ve yorumlar"),
    items: [
      {
        q: tt("İşletmemi Bookly'ye nasıl eklerim?"),
        a: tt("İşletmeler için sayfasından işletme hesabı aç. Belgelerini yükledikten sonra ekibimiz işletmeni doğrular ve profilin yayına alınır."),
      },
      {
        q: tt("\"Doğrulanmış işletme\" ne demek?"),
        a: tt("İşletmenin vergi levhası ve adres bilgileri kontrol edilmiş demektir. Doğrulanmamış işletmeler aramada listelenmez."),
      },
      {
        q: tt("Yorumlar gerçek mi?"),
        a: tt("Yalnızca Bookly üzerinden randevu alıp o randevuya gitmiş kişiler değerlendirme yazabilir; her randevu için bir kez. Başlangıçta listelenen işletmeler ve ilk yorumları kurgusaldır, gerçek kişi ya da işletmelere ait değildir."),
      },
    ],
  },
];

function Item({ qa, last }: { qa: QA; last: boolean }) {
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [rot] = useState(() => new Animated.Value(0));
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (reduced) rot.setValue(next ? 1 : 0);
    else Animated.timing(rot, { toValue: next ? 1 : 0, duration: 180, useNativeDriver: false }).start();
  };
  return (
    <View className={last ? '' : isDark ? 'border-b border-ink-800' : 'border-b border-ink-200'}>
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityState={{ expanded: open }} className="flex-row items-center py-5">
        <Text className={`flex-1 text-[17px] font-semibold pr-4 ${isDark ? 'text-white' : 'text-ink-950'}`}>{qa.q}</Text>
        <Animated.View style={{ transform: [{ rotate: rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }] }}>
          <Ionicons name="add" size={22} color={isDark ? '#E3DBD0' : '#1C1814'} />
        </Animated.View>
      </Pressable>
      {open ? (
        <Text className={`text-base leading-7 pb-5 pr-8 ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>{qa.a}</Text>
      ) : null}
    </View>
  );
}

export default function HelpScreen() {
  const { isDark } = useTheme();
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: GROUPS.flatMap((g) => g.items).map((qa) => ({
      '@type': 'Question',
      name: qa.q,
      acceptedAnswer: { '@type': 'Answer', text: qa.a },
    })),
  };
  return (
    <PageShell title={tt("Yardım")} heading={tt("Yardım ve sık sorulan sorular")} lead={tt("Randevu, hesap ve işletmelerle ilgili en çok sorulan soruların cevapları burada.")}>
      <Seo title={tt("Yardım ve sık sorulan sorular")} description={tt("Bookly'de randevu alma, iptal, saat değiştirme, hesap güvenliği ve işletme doğrulama hakkında sık sorulan sorular.")} path="/yardim" jsonLd={faqLd} />
      {GROUPS.map((g) => (
        <View key={g.title} className="mt-12">
          <Text accessibilityRole="header" aria-level={2} className={`text-sm font-semibold mb-1 ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
            {g.title}
          </Text>
          <View className={`border-t ${isDark ? 'border-ink-800' : 'border-ink-200'}`}>
            {g.items.map((qa, i) => (
              <Item key={qa.q} qa={qa} last={i === g.items.length - 1} />
            ))}
          </View>
        </View>
      ))}
      <View className={`mt-14 rounded-xl border p-6 flex-row items-center ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`} style={{ gap: 16 }}>
        <View className="flex-1">
          <Text className={`text-[17px] font-semibold ${isDark ? 'text-white' : 'text-ink-950'}`}>{tt("Cevabını bulamadın mı?")}</Text>
          <Text className={`text-sm mt-1 ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>{tt("İletişim formundan yaz, mesajın doğrudan ekibe ulaşsın.")}</Text>
        </View>
        <Link href="/iletisim" className="h-10 px-4 rounded-lg bg-ink-950 text-white text-sm font-semibold leading-10">
          {tt("İletişime geç")}
        </Link>
      </View>
    </PageShell>
  );
}
