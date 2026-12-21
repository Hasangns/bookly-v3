import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GoogleSignInButton, googleClientId } from '@/components/auth/GoogleSignInButton';
import { Logo } from '@/components/brand/Logo';
import { Seo } from '@/components/seo/Seo';
import { Button } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/SelectField';
import { PageHeader } from '@/components/ui/PageHeader';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { categories, turkeyCities } from '@/data/mock';
import { useResponsive } from '@/hooks/useResponsive';
import { UserRole } from '@/types';
import { tt } from '@/utils/i18n';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function AuthModalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; role?: string }>();
  const { user, logout, loginWithPassword, loginWithGoogleCredential, registerAccount, backendOnline } = useBooking();
  const { showDialog, showToast } = useFeedback();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();

  const [authMode, setAuthMode] = useState<'login' | 'register'>(params.mode === 'register' ? 'register' : 'login');
  const [registerRole, setRegisterRole] = useState<'customer' | 'business_owner'>(params.role === 'business_owner' ? 'business_owner' : 'customer');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCity, setSelectedCity] = useState('Ankara');
  const availableDistricts = turkeyCities[selectedCity] || turkeyCities['Ankara'];
  const [selectedDistrict, setSelectedDistrict] = useState(availableDistricts[0] || 'Çankaya');
  const [businessName, setBusinessName] = useState('');
  const [businessCategory, setBusinessCategory] = useState('hair');
  const [submitting, setSubmitting] = useState(false);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const labelCls = `text-sm font-semibold mb-2 ${isDark ? 'text-ink-100' : 'text-ink-900'}`;
  const inputCls = `h-12 rounded-lg border px-4 text-[15px] ${isDark ? 'bg-ink-900 border-ink-700 text-white' : 'bg-white border-ink-300 text-ink-950'}`;
  const errCls = `text-[13px] mt-1.5 ${isDark ? 'text-red-400' : 'text-red-700'}`;
  const chip = (on: boolean) =>
    `mr-2 h-9 px-3.5 rounded-full border justify-center ${
      on ? (isDark ? 'bg-white border-white' : 'bg-ink-950 border-ink-950') : isDark ? 'border-ink-700' : 'border-ink-300 bg-white'
    }`;
  const chipText = (on: boolean) =>
    `text-[13px] ${on ? (isDark ? 'text-ink-950 font-semibold' : 'text-white font-semibold') : isDark ? 'text-ink-200' : 'text-ink-700'}`;

  const handleCityChange = (cityName: string) => {
    setSelectedCity(cityName);
    const d = turkeyCities[cityName] || [];
    if (d.length > 0) setSelectedDistrict(d[0]);
  };

  const routeAfterLogin = (role?: UserRole) => {
    if (role === 'admin') router.replace('/admin' as any);
    else if (role === 'business_owner') router.replace('/owner/dashboard');
    else if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const finishLogin = (result: Awaited<ReturnType<typeof loginWithPassword>>) => {
    if (!result.ok) {
      setErrors({ form: result.message });
      return;
    }
    showToast(tt("Giriş yapıldı"), tt("Tekrar hoş geldin."), 'success');
    routeAfterLogin(result.role);
  };

  const handleGoogle = async (credential: string) => {
    setSubmitting(true);
    setErrors({});
    finishLogin(await loginWithGoogleCredential(credential));
    setSubmitting(false);
  };

  const handleLoginSubmit = async () => {
    const next: Record<string, string> = {};
    if (!EMAIL_REGEX.test(email.trim())) next.email = tt("Geçerli bir e-posta adresi yaz.");
    if (!password) next.password = tt("Şifreni yaz.");
    setErrors(next);
    if (Object.keys(next).length) return;
    setSubmitting(true);
    finishLogin(await loginWithPassword(email.trim(), password));
    setSubmitting(false);
  };

  const handleRegisterSubmit = async () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = tt("Adını ve soyadını yaz.");
    if (!EMAIL_REGEX.test(email.trim())) next.email = tt("Geçerli bir e-posta adresi yaz.");
    if (password.length < 6) next.password = tt("Şifren en az 6 karakter olmalı.");
    if (registerRole === 'business_owner' && !businessName.trim()) next.businessName = tt("İşletmenin adını yaz.");
    if (!consent) next.consent = tt("Devam etmek için metinleri okuduğunu onayla.");
    setErrors(next);
    if (Object.keys(next).length) return;

    const cleanEmail = email.trim();
    setSubmitting(true);
    if (registerRole === 'business_owner') {
      const result = await registerAccount({
        name: name.trim(),
        email: cleanEmail,
        password,
        role: 'business_owner',
        extra: { city: selectedCity, district: selectedDistrict, phoneNumber: phone.trim() },
        business: { name: businessName.trim(), categoryId: businessCategory, city: selectedCity, district: selectedDistrict, phone: phone.trim() || undefined },
      });
      setSubmitting(false);
      if (!result.ok) {
        setErrors({ form: result.message });
        return;
      }
      showDialog({
        title: tt("İşletme hesabın açıldı"),
        message: tt("\"{0}\" için panelin hazır. Vitrinine fotoğraf, hizmet ve çalışma saatlerini ekle, sonra vergi levhanı yükle. Bookly ekibi onaylayınca işletmen aramalarda görünür.", businessName.trim()),
        variant: 'success',
        buttons: [
          { text: tt("Vitrini hazırla"), onPress: () => router.replace('/owner/vitrin' as any) },
          { text: tt("İşletme paneli"), style: 'cancel', onPress: () => router.replace('/owner/dashboard') },
        ],
      });
    } else {
      const result = await registerAccount({
        name: name.trim(),
        email: cleanEmail,
        password,
        role: 'customer',
        extra: { city: selectedCity, district: selectedDistrict },
      });
      setSubmitting(false);
      if (!result.ok) {
        setErrors({ form: result.message });
        return;
      }
      showToast(tt("Hesabın oluşturuldu"), tt("Hoş geldin {0}.", name.trim().split(' ')[0]), 'success');
      router.replace('/(tabs)');
    }
  };

  const tabs = (
    <View className={`flex-row border-b mb-7 ${isDark ? 'border-ink-800' : 'border-ink-200'}`} accessibilityRole="tablist">
      {(['login', 'register'] as const).map((m) => {
        const on = authMode === m;
        return (
          <Pressable
            key={m}
            onPress={() => {
              setAuthMode(m);
              setErrors({});
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            className="mr-6 pb-3"
          >
            <Text className={`text-[15px] ${on ? `font-semibold ${strong}` : muted}`}>{m === 'login' ? tt("Giriş yap") : tt("Hesap oluştur")}</Text>
            <View className="absolute left-0 right-0 -bottom-px h-[2px]" style={{ backgroundColor: on ? '#C2410C' : 'transparent' }} />
          </Pressable>
        );
      })}
    </View>
  );

  const passwordField = (onSubmit: () => void, newPassword: boolean) => (
    <View>
      <Text className={labelCls} nativeID="pw-label">
        {tt("Şifre")}
      </Text>
      <View className={`flex-row items-center h-12 rounded-lg border pl-4 ${isDark ? 'bg-ink-900 border-ink-700' : 'bg-white border-ink-300'}`}>
        <TextInput
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={onSubmit}
          secureTextEntry={!showPassword}
          autoComplete={newPassword ? 'new-password' : 'current-password'}
          accessibilityLabelledBy="pw-label"
          placeholder={newPassword ? tt("En az 6 karakter") : ''}
          placeholderTextColor="#8C8276"
          returnKeyType="go"
          className={`flex-1 h-12 text-[15px] ${strong}`}
          style={{ outlineStyle: 'none' } as any}
        />
        <Pressable
          onPress={() => setShowPassword((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={showPassword ? tt("Şifreyi gizle") : tt("Şifreyi göster")}
          className="h-12 w-12 items-center justify-center"
        >
          <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={19} color={isDark ? '#A39A8E' : '#655C52'} />
        </Pressable>
      </View>
      {errors.password ? <Text className={errCls}>{errors.password}</Text> : null}
    </View>
  );

  const googleBlock =
    googleClientId() && backendOnline !== false ? (
      <>
        <GoogleSignInButton onCredential={handleGoogle} text={authMode === 'register' ? 'signup_with' : 'continue_with'} />
        <View className="flex-row items-center my-6">
          <View className={`flex-1 h-px ${isDark ? 'bg-ink-800' : 'bg-ink-200'}`} />
          <Text className={`mx-3 text-[13px] ${muted}`}>{tt("ya da e-posta ile")}</Text>
          <View className={`flex-1 h-px ${isDark ? 'bg-ink-800' : 'bg-ink-200'}`} />
        </View>
      </>
    ) : null;

  const loginForm = (
    <View style={{ gap: 18 }}>
      {googleBlock}
      <View>
        <Text className={labelCls} nativeID="email-label">
          {tt("E-posta")}
        </Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          accessibilityLabelledBy="email-label"
          placeholder={tt("ornek@eposta.com")}
          placeholderTextColor="#8C8276"
          className={inputCls}
        />
        {errors.email ? <Text className={errCls}>{errors.email}</Text> : null}
      </View>
      {passwordField(handleLoginSubmit, false)}
      {errors.form ? <Text className={errCls} accessibilityRole="alert">{errors.form}</Text> : null}
      <Button label={tt("Giriş yap")} size="lg" full loading={submitting} onPress={handleLoginSubmit} />
      <Pressable onPress={() => router.push(`/iletisim?konu=${encodeURIComponent(tt("Hesap ve şifre"))}` as any)} accessibilityRole="link" className="self-center">
        <Text className={`text-[14px] underline ${muted}`}>{tt("Şifreni mi unuttun?")}</Text>
      </Pressable>
    </View>
  );

  const registerForm = (
    <View style={{ gap: 18 }}>
      <View className={`flex-row rounded-lg p-1 ${isDark ? 'bg-ink-900' : 'bg-ink-100'}`} accessibilityRole="radiogroup">
        {(['customer', 'business_owner'] as const).map((r) => {
          const on = registerRole === r;
          return (
            <Pressable
              key={r}
              onPress={() => setRegisterRole(r)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              className={`flex-1 h-10 rounded-md items-center justify-center ${on ? (isDark ? 'bg-ink-700' : 'bg-white shadow-sm') : ''}`}
            >
              <Text className={`text-sm ${on ? `font-semibold ${strong}` : muted}`}>{r === 'customer' ? tt("Randevu almak için") : tt("İşletmem için")}</Text>
            </Pressable>
          );
        })}
      </View>

      {registerRole === 'customer' ? googleBlock : null}

      <View>
        <Text className={labelCls} nativeID="name-label">
          {registerRole === 'business_owner' ? tt("Yetkili adı soyadı") : tt("Ad soyad")}
        </Text>
        <TextInput value={name} onChangeText={setName} autoComplete="name" accessibilityLabelledBy="name-label" className={inputCls} />
        {errors.name ? <Text className={errCls}>{errors.name}</Text> : null}
      </View>

      {registerRole === 'business_owner' ? (
        <>
          <View>
            <Text className={labelCls} nativeID="biz-label">
              {tt("İşletme adı")}
            </Text>
            <TextInput value={businessName} onChangeText={setBusinessName} accessibilityLabelledBy="biz-label" className={inputCls} placeholder={tt("ör. Atlas Kuaför")} placeholderTextColor="#8C8276" />
            {errors.businessName ? <Text className={errCls}>{errors.businessName}</Text> : null}
          </View>
          <View>
            <Text className={labelCls}>{tt("Kategori")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {categories
                .filter((c) => c.id !== 'all')
                .map((c) => (
                  <Pressable key={c.id} onPress={() => setBusinessCategory(c.id)} accessibilityRole="radio" accessibilityState={{ checked: businessCategory === c.id }} className={chip(businessCategory === c.id)}>
                    <Text className={chipText(businessCategory === c.id)}>{tt(c.label)}</Text>
                  </Pressable>
                ))}
            </ScrollView>
          </View>
          <View>
            <Text className={labelCls} nativeID="phone-label">
              {tt("İşletme telefonu")}
            </Text>
            <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" accessibilityLabelledBy="phone-label" placeholder="0 (5xx) xxx xx xx" placeholderTextColor="#8C8276" className={inputCls} />
          </View>
        </>
      ) : null}

      <View className="flex-row" style={{ gap: 12 }}>
        <View className="flex-1">
          <Text className={labelCls}>{tt("İl")}</Text>
          <SelectField label={tt("İl")} value={selectedCity} options={Object.keys(turkeyCities)} onChange={handleCityChange} />
        </View>
        <View className="flex-1">
          <Text className={labelCls}>{tt("İlçe / semt")}</Text>
          <SelectField label={tt("İlçe")} value={selectedDistrict} options={availableDistricts} onChange={setSelectedDistrict} />
        </View>
      </View>

      <View>
        <Text className={labelCls} nativeID="remail-label">
          {tt("E-posta")}
        </Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          accessibilityLabelledBy="remail-label"
          placeholder={tt("ornek@eposta.com")}
          placeholderTextColor="#8C8276"
          className={inputCls}
        />
        {errors.email ? <Text className={errCls}>{errors.email}</Text> : null}
      </View>
      {passwordField(handleRegisterSubmit, true)}

      <Pressable onPress={() => setConsent(!consent)} accessibilityRole="checkbox" accessibilityState={{ checked: consent }} className="flex-row items-start" style={{ gap: 10 }}>
        <View
          className={`mt-0.5 h-5 w-5 rounded border-2 items-center justify-center ${
            consent ? (isDark ? 'bg-white border-white' : 'bg-ink-950 border-ink-950') : isDark ? 'border-ink-500' : 'border-ink-400'
          }`}
        >
          {consent ? <Ionicons name="checkmark" size={14} color={isDark ? '#17130F' : '#FFFFFF'} /> : null}
        </View>
        <Text className={`flex-1 text-[13px] leading-5 ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>
          <Link href="/legal/privacy" className={`underline ${strong}`}>
            {tt("Aydınlatma Metni")}
          </Link>
          {tt("'ni ve")}{' '}
          <Link href="/legal/terms" className={`underline ${strong}`}>
            {tt("Kullanım Koşulları")}
          </Link>
          {tt("'nı okudum, kabul ediyorum.")}
        </Text>
      </Pressable>
      {errors.consent ? <Text className={errCls}>{errors.consent}</Text> : null}
      {errors.form ? <Text className={errCls} accessibilityRole="alert">{errors.form}</Text> : null}

      <Button
        label={registerRole === 'business_owner' ? tt("İşletme hesabını aç") : tt("Hesabımı oluştur")}
        size="lg"
        full
        loading={submitting}
        onPress={handleRegisterSubmit}
      />
    </View>
  );

  const signedIn = (
    <View>
      <Text className={`font-display text-[28px] font-bold ${strong}`}>{user.name}</Text>
      <Text className={`text-[15px] mt-1 ${muted}`}>{user.email}</Text>
      <View className="mt-8" style={{ gap: 10 }}>
        <Button
          label={user.role === 'business_owner' ? tt("İşletme paneline git") : user.role === 'admin' ? tt("Yönetim paneline git") : tt("Hesabıma git")}
          variant="dark"
          full
          onPress={() => router.push((user.role === 'business_owner' ? '/owner/dashboard' : user.role === 'admin' ? '/admin' : '/(tabs)/profile') as any)}
        />
        <Button
          label={tt("Çıkış yap")}
          variant="outline"
          full
          onPress={() => {
            logout();
            showToast(tt("Çıkış yapıldı"), tt("Görüşmek üzere."), 'info');
          }}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-white'}`} edges={isDesktop ? [] : ['top', 'bottom']}>
      <Seo title={authMode === 'register' ? tt("Hesap oluştur") : tt("Giriş yap")} noindex />
      {isDesktop ? null : <PageHeader title={authMode === 'register' ? tt("Hesap oluştur") : tt("Giriş yap")} />}
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 20 }} className={isDesktop ? 'pt-14' : 'pt-6'}>
          {isDesktop ? (
            <View className="mb-8">
              <Logo size={30} inverted={isDark} />
            </View>
          ) : null}
          {user.isLoggedIn ? (
            signedIn
          ) : (
            <>
              <Text accessibilityRole="header" aria-level={1} className={`font-display text-[30px] leading-9 font-bold ${strong}`}>
                {authMode === 'login' ? tt("Tekrar hoş geldin") : registerRole === 'business_owner' ? tt("İşletmeni ekle") : tt("Bookly hesabı oluştur")}
              </Text>
              <Text className={`text-[15px] leading-6 mt-2 mb-7 ${muted}`}>
                {authMode === 'login'
                  ? tt("Randevularını yönetmek için giriş yap.")
                  : registerRole === 'business_owner'
                    ? tt("İşletme hesabınla takvimini, hizmetlerini ve randevularını yönet.")
                    : tt("Randevu almak, favorilerini kaydetmek ve hatırlatma almak için.")}
              </Text>
              {tabs}
              {authMode === 'login' ? loginForm : registerForm}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
