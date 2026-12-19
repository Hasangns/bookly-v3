import { Ionicons } from '@expo/vector-icons';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { SITE } from '@/constants/site';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { api, NetworkError } from '@/utils/api';

const TOPICS = ['Genel soru', 'Randevu sorunu', 'İşletme başvurusu', 'Hesap ve şifre', 'KVKK başvurusu'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ContactScreen() {
  const { isDark } = useTheme();
  const { user } = useBooking();
  const [name, setName] = useState(user.isLoggedIn ? user.name : '');
  const [email, setEmail] = useState(user.isLoggedIn ? user.email : '');
  const params = useLocalSearchParams<{ konu?: string }>();
  const [topic, setTopic] = useState(TOPICS.includes(params.konu || '') ? params.konu! : TOPICS[0]);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');

  const field = `h-12 rounded-lg border px-4 text-[15px] ${isDark ? 'bg-ink-900 border-ink-700 text-white' : 'bg-white border-ink-300 text-ink-950'}`;
  const label = `text-sm font-semibold mb-2 ${isDark ? 'text-ink-100' : 'text-ink-900'}`;
  const err = `text-[13px] mt-1.5 ${isDark ? 'text-red-400' : 'text-red-700'}`;

  const submit = async () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Adını yaz.';
    if (!EMAIL_RE.test(email.trim())) next.email = 'Geçerli bir e-posta adresi yaz.';
    if (message.trim().length < 10) next.message = 'Mesajın en az 10 karakter olsun.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const payload = { name: name.trim(), email: email.trim(), topic, message: message.trim() };
    setState('sending');
    try {
      await api('/api/contact', { method: 'POST', body: payload, auth: false });
      setState('sent');
    } catch (e) {
      setErrors({
        form:
          e instanceof NetworkError
            ? `Mesaj gönderilemedi: sunucuya ulaşılamadı. Biraz sonra tekrar dene ya da doğrudan ${SITE.email} adresine yaz.`
            : (e as Error).message || 'Mesaj gönderilemedi. Biraz sonra tekrar dene.',
      });
      setState('idle');
    }
  };

  if (state === 'sent') {
    return (
      <PageShell title="İletişim" heading="Mesajın bize ulaştı">
        <Seo title="İletişim" path="/iletisim" noindex />
        <View className="flex-row items-start mt-6" style={{ gap: 12 }}>
          <Ionicons name="checkmark-circle" size={24} color="#059669" />
          <Text className={`flex-1 text-base leading-7 ${isDark ? 'text-ink-200' : 'text-ink-700'}`}>
            {`Teşekkürler ${name.split(' ')[0]}. Mesajını "${topic}" konusuyla aldık; cevabımızı ${email} adresine göndereceğiz.`}
          </Text>
        </View>
        <View className="flex-row mt-8" style={{ gap: 10 }}>
          <Button label="Ana sayfaya dön" variant="dark" onPress={() => router.push('/')} />
          <Button label="Yeni mesaj" variant="outline" onPress={() => { setMessage(''); setState('idle'); }} />
        </View>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="İletişim"
      heading="Bize ulaşın"
      lead="Bir randevuyla ilgili sorun, işletme başvurusu ya da kişisel verilerinle ilgili bir talep için formu doldur."
    >
      <Seo title="İletişim" description="Bookly ekibine randevu, işletme başvurusu veya KVKK talepleriniz için ulaşın." path="/iletisim" />

      <View className={`mt-8 rounded-xl border px-5 py-4 ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'}`} style={{ gap: 10 }}>
        <View className="flex-row items-center flex-wrap" style={{ gap: 8 }}>
          <Ionicons name="mail-outline" size={18} color={isDark ? '#E3DBD0' : '#383129'} />
          <Text className={`text-[15px] ${isDark ? 'text-ink-200' : 'text-ink-700'}`}>E-posta:</Text>
          <Pressable onPress={() => Linking.openURL(`mailto:${SITE.email}`)} accessibilityRole="link">
            <Text className={`text-[15px] font-semibold underline ${isDark ? 'text-white' : 'text-ink-950'}`}>{SITE.email}</Text>
          </Pressable>
        </View>
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <Ionicons name="school-outline" size={18} color={isDark ? '#E3DBD0' : '#383129'} />
          <Text className={`text-[15px] ${isDark ? 'text-ink-200' : 'text-ink-700'}`}>{SITE.school} öğrenci projesi · Ankara</Text>
        </View>
      </View>

      <View className="mt-10" style={{ gap: 22 }}>
        <View>
          <Text className={label}>Konu</Text>
          <View className="flex-row flex-wrap" style={{ gap: 8 }} accessibilityRole="radiogroup">
            {TOPICS.map((t) => {
              const on = t === topic;
              return (
                <Pressable
                  key={t}
                  onPress={() => setTopic(t)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  className={`h-10 px-4 rounded-full border justify-center ${
                    on ? (isDark ? 'bg-white border-white' : 'bg-ink-950 border-ink-950') : isDark ? 'border-ink-700' : 'border-ink-300 bg-white'
                  }`}
                >
                  <Text className={`text-sm ${on ? (isDark ? 'text-ink-950 font-semibold' : 'text-white font-semibold') : isDark ? 'text-ink-200' : 'text-ink-700'}`}>{t}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View>
          <Text className={label} nativeID="name-label">Ad soyad</Text>
          <TextInput value={name} onChangeText={setName} className={field} autoComplete="name" accessibilityLabelledBy="name-label" placeholder="Adın ve soyadın" placeholderTextColor="#8C8276" />
          {errors.name ? <Text className={err}>{errors.name}</Text> : null}
        </View>
        <View>
          <Text className={label} nativeID="email-label">E-posta</Text>
          <TextInput value={email} onChangeText={setEmail} className={field} autoComplete="email" keyboardType="email-address" autoCapitalize="none" accessibilityLabelledBy="email-label" placeholder="ornek@eposta.com" placeholderTextColor="#8C8276" />
          {errors.email ? <Text className={err}>{errors.email}</Text> : null}
        </View>
        <View>
          <Text className={label} nativeID="msg-label">Mesajın</Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
            accessibilityLabelledBy="msg-label"
            className={`rounded-lg border px-4 py-3 text-[15px] min-h-[150px] ${isDark ? 'bg-ink-900 border-ink-700 text-white' : 'bg-white border-ink-300 text-ink-950'}`}
            placeholder={topic === 'Randevu sorunu' ? 'İşletme adı, randevu tarihi ve yaşadığın sorun' : topic === 'Hesap ve şifre' ? 'Şifreni unuttuysan hesabının e-postasını yukarıya yaz. Geçici şifreni o adrese göndereceğiz.' : 'Nasıl yardımcı olabiliriz?'}
            placeholderTextColor="#8C8276"
          />
          {errors.message ? <Text className={err}>{errors.message}</Text> : null}
        </View>

        <Text className={`text-[13px] leading-5 ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
          Gönderdiğin bilgileri yalnızca talebini yanıtlamak için kullanırız.{' '}
          <Link href="/legal/privacy" className="underline">
            Aydınlatma metni
          </Link>
        </Text>
        {errors.form ? <Text className={err}>{errors.form}</Text> : null}
        <View className="items-start">
          <Button label="Mesajı gönder" size="lg" loading={state === 'sending'} onPress={submit} />
        </View>
      </View>
    </PageShell>
  );
}
