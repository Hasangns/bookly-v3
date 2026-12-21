import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand/Logo';
import { HoldToConfirm } from '@/components/motion/HoldToConfirm';
import { ThemeIcon } from '@/components/motion/ThemeIcon';
import { GuestProfile } from '@/components/profile/GuestProfile';
import { Seo } from '@/components/seo/Seo';
import { SiteFooter } from '@/components/site/SiteFooter';
import { Button } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/SelectField';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { categories, turkeyCities } from '@/data/mock';
import { useResponsive } from '@/hooks/useResponsive';
import { locale, tt } from '@/utils/i18n';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&h=200&fit=crop&crop=face',
];
const ROLE_LABEL = { customer: tt("Müşteri hesabı"), business_owner: tt("İşletme hesabı"), admin: tt("Yönetici hesabı") } as const;

type Panel = 'info' | 'password' | 'interests' | 'danger' | null;

export default function ProfileScreen() {
  const router = useRouter();
  const { user, currentUserRole, userInterests, setUserInterests, saveProfile, changePassword, logout, deleteAccount, appointments, favorites, businesses, inboxUnread } = useBooking();
  const { showToast } = useFeedback();
  const { isDark, toggleTheme } = useTheme();
  const { isDesktop } = useResponsive();

  const [open, setOpen] = useState<Panel>(null);
  const [editingPhoto, setEditingPhoto] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [form, setForm] = useState({ name: '', phoneNumber: '', birthDate: '', city: 'Ankara', district: 'Çankaya' });
  const [pw, setPw] = useState({ current: '', next: '', repeat: '' });
  const [interests, setInterests] = useState<string[]>(userInterests);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const city = user.city && turkeyCities[user.city] ? user.city : 'Ankara';
    setForm({ name: user.name || '', phoneNumber: user.phoneNumber || '', birthDate: user.birthDate || '', city, district: user.district || turkeyCities[city]?.[0] || '' });
    setAvatarUrl(user.avatarUrl || '');
    setInterests(user.interests?.length ? user.interests : userInterests);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, user.name, user.city, user.district, user.phoneNumber, user.birthDate, user.avatarUrl]);

  const stats = useMemo(() => {
    const done = appointments.filter((a) => a.status === 'completed' || (a.status !== 'cancelled' && new Date(`${a.date}T${a.timeSlot}:00`).getTime() < Date.now()));
    const ids = new Set(appointments.map((a) => a.id));
    const reviews = businesses.reduce((n, b) => n + (b.reviews || []).filter((r) => r.appointmentId && ids.has(r.appointmentId)).length, 0);
    return { done: done.length, spent: done.reduce((s, a) => s + (a.price || 0), 0), reviews, upcoming: appointments.filter((a) => a.status === 'confirmed' && new Date(`${a.date}T${a.timeSlot}:00`).getTime() > Date.now()).length };
  }, [appointments, businesses]);

  if (!user.isLoggedIn) return <GuestProfile />;

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const line = isDark ? 'border-ink-800' : 'border-ink-100';
  const iconColor = isDark ? '#E3DBD0' : '#1C1814';
  const field = `h-11 rounded-lg border px-3 text-[15px] ${isDark ? 'bg-ink-950 border-ink-700 text-white' : 'bg-white border-ink-300 text-ink-950'}`;
  const label = `text-[13px] font-semibold mb-1.5 ${isDark ? 'text-ink-200' : 'text-ink-800'}`;
  const initials = (user.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toLocaleUpperCase('tr-TR');

  const menu: { icon: keyof typeof Ionicons.glyphMap; label: string; meta?: string; href: string }[] = [
    ...(currentUserRole === 'admin' ? [{ icon: 'shield-checkmark-outline' as const, label: tt("Yönetim"), meta: tt("Kullanıcılar, işletmeler, mesajlar"), href: '/admin' }] : []),
    ...(currentUserRole === 'business_owner'
      ? [
          { icon: 'storefront-outline' as const, label: tt("İşletme paneli"), meta: tt("Randevular ve özet"), href: '/owner/dashboard' },
          { icon: 'color-palette-outline' as const, label: tt("Vitrinim"), meta: tt("Fotoğraflar, hizmetler, düzen"), href: '/owner/vitrin' },
        ]
      : []),
    { icon: 'calendar-outline', label: tt("Randevularım"), meta: stats.upcoming ? tt("{0} yaklaşan", stats.upcoming) : undefined, href: '/(tabs)/bookings' },
    { icon: 'notifications-outline', label: tt("Bildirimler"), meta: inboxUnread ? tt("{0} yeni", inboxUnread) : undefined, href: '/(tabs)/notifications' },
    { icon: 'chatbubble-outline', label: tt("Mesajlar"), href: '/chat' },
    { icon: 'heart-outline', label: tt("Favorilerim"), meta: favorites.length ? tt("{0} işletme", favorites.length) : undefined, href: '/favorites' },
    { icon: 'chatbubble-ellipses-outline', label: tt("Asistan"), meta: tt("Ne istediğini yaz, işletme bulalım"), href: '/ai-assistant' },
  ];

  const saveInfo = async () => {
    if (form.name.trim().length < 2) return showToast(tt("Adını yaz"), tt("Ad soyad en az 2 harf olmalı."), 'error');
    setBusy(true);
    const r = await saveProfile({ ...form, name: form.name.trim(), phoneNumber: form.phoneNumber.trim(), birthDate: form.birthDate.trim() });
    setBusy(false);
    showToast(r.ok ? tt("Bilgilerin kaydedildi") : tt("Kaydedilemedi"), r.ok ? undefined : r.message, r.ok ? 'success' : 'error');
  };

  const savePassword = async () => {
    if (pw.next.length < 6) return showToast(tt("Şifre kısa"), tt("Yeni şifre en az 6 karakter olmalı."), 'error');
    if (pw.next !== pw.repeat) return showToast(tt("Şifreler aynı değil"), tt("Yeni şifreyi iki kez aynı yaz."), 'error');
    setBusy(true);
    const r = await changePassword(pw.current, pw.next);
    setBusy(false);
    if (r.ok) setPw({ current: '', next: '', repeat: '' });
    showToast(r.ok ? tt("Şifren değiştirildi") : tt("Değiştirilemedi"), r.ok ? undefined : r.message, r.ok ? 'success' : 'error');
  };

  const saveInterests = async () => {
    if (!interests.length) return showToast(tt("En az bir alan seç"), undefined, 'error');
    setBusy(true);
    setUserInterests(interests);
    const r = await saveProfile({ interests });
    setBusy(false);
    showToast(r.ok ? tt("İlgi alanların kaydedildi") : tt("Kaydedilemedi"), r.ok ? tt("Keşfet sayfası buna göre sıralanır.") : r.message, r.ok ? 'success' : 'error');
  };

  const saveAvatar = async (url: string) => {
    if (url && !/^https:\/\//.test(url)) return showToast(tt("Geçersiz adres"), tt("Görsel adresi https:// ile başlamalı."), 'error');
    const r = await saveProfile({ avatarUrl: url });
    if (r.ok) setEditingPhoto(false);
    showToast(r.ok ? tt("Fotoğraf güncellendi") : tt("Kaydedilemedi"), r.ok ? undefined : r.message, r.ok ? 'success' : 'error');
  };

  const Accordion = ({ id, icon, title, hint, children }: { id: Exclude<Panel, null>; icon: keyof typeof Ionicons.glyphMap; title: string; hint: string; children: React.ReactNode }) => {
    const on = open === id;
    return (
      <View className={`border-t ${line}`}>
        <Pressable onPress={() => setOpen(on ? null : id)} accessibilityRole="button" accessibilityState={{ expanded: on }} className="flex-row items-center px-4 min-h-[60px] py-3" style={{ gap: 14 }}>
          <Ionicons name={icon} size={20} color={iconColor} />
          <View className="flex-1">
            <Text className={`text-[15px] font-medium ${strong}`}>{title}</Text>
            <Text className={`text-[13px] ${muted}`}>{hint}</Text>
          </View>
          <Ionicons name={on ? 'chevron-up' : 'chevron-down'} size={16} color="#8C8276" />
        </Pressable>
        {on ? <View className="px-4 pb-5">{children}</View> : null}
      </View>
    );
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`} edges={isDesktop ? [] : ['top']}>
      <Seo title={tt("Hesabım")} noindex />
      {isDesktop ? null : (
        <View className={`px-4 py-3 border-b flex-row items-center justify-between ${isDark ? 'bg-ink-950 border-ink-800' : 'bg-white border-ink-200'}`}>
          <View className="flex-row items-center" style={{ gap: 10 }}>
            <BrandMark size={32} />
            <Text accessibilityRole="header" className={`text-[17px] font-semibold ${strong}`}>
              {tt("Hesabım")}
            </Text>
          </View>
          <Pressable onPress={toggleTheme} accessibilityRole="button" accessibilityLabel={isDark ? tt("Açık temaya geç") : tt("Koyu temaya geç")} className="h-10 w-10 items-center justify-center rounded-full">
            <ThemeIcon isDark={isDark} size={20} />
          </Pressable>
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ width: '100%', maxWidth: 880, alignSelf: 'center', paddingHorizontal: isDesktop ? 32 : 16 }} className={isDesktop ? 'pt-12 pb-16' : 'pt-5 pb-24'}>
          <View className="flex-row items-center mb-6" style={{ gap: 16 }}>
            <View>
              <View className={`h-[72px] w-[72px] rounded-full overflow-hidden items-center justify-center ${isDark ? 'bg-ink-800' : 'bg-ink-200'}`}>
                <Text className={`text-xl font-bold ${isDark ? 'text-ink-100' : 'text-ink-700'}`}>{initials}</Text>
                {user.avatarUrl ? <Image source={{ uri: user.avatarUrl }} style={{ position: 'absolute', width: '100%', height: '100%' }} /> : null}
              </View>
              <Pressable
                onPress={() => setEditingPhoto((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={tt("Profil fotoğrafını değiştir")}
                className={`absolute -bottom-1 -right-1 w-8 h-8 rounded-full items-center justify-center border-2 ${isDark ? 'bg-white border-ink-950' : 'bg-ink-950 border-white'}`}
              >
                <Ionicons name="camera-outline" size={14} color={isDark ? '#17130F' : '#FFFFFF'} />
              </Pressable>
            </View>
            <View className="flex-1">
              <Text accessibilityRole="header" aria-level={1} className={`font-display ${isDesktop ? 'text-[32px]' : 'text-2xl'} font-extrabold ${strong}`}>
                {user.name}
              </Text>
              <Text className={`text-sm mt-0.5 ${muted}`}>{user.email}</Text>
              <Text className={`text-[13px] mt-1 ${muted}`}>
                {[user.district, user.city].filter(Boolean).join(', ')} · {ROLE_LABEL[currentUserRole]}
              </Text>
            </View>
            {isDesktop ? (
              <Button
                label={tt("Çıkış yap")}
                variant="outline"
                onPress={() => {
                  logout();
                  showToast(tt("Çıkış yapıldı"), tt("Görüşmek üzere."), 'info');
                }}
              />
            ) : null}
          </View>

          {editingPhoto ? (
            <View className={`mb-6 p-4 rounded-xl border ${card}`}>
              <Text className={`text-sm font-semibold mb-3 ${strong}`}>{tt("Profil fotoğrafı")}</Text>
              <View className="flex-row flex-wrap mb-3" style={{ gap: 8 }}>
                {PRESET_AVATARS.map((av) => (
                  <Pressable
                    key={av}
                    onPress={() => setAvatarUrl(av)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: avatarUrl === av }}
                    className={`p-0.5 rounded-full border-2 ${avatarUrl === av ? (isDark ? 'border-white' : 'border-ink-950') : 'border-transparent'}`}
                  >
                    <Image source={{ uri: av }} className="w-11 h-11 rounded-full" />
                  </Pressable>
                ))}
              </View>
              <TextInput value={avatarUrl} onChangeText={setAvatarUrl} placeholder={tt("ya da bir görsel adresi yapıştır (https://…)")} placeholderTextColor="#8C8276" className={`${field} mb-3`} accessibilityLabel={tt("Görsel adresi")} />
              <View className="flex-row" style={{ gap: 8 }}>
                <Button label={tt("Kaydet")} size="sm" onPress={() => saveAvatar(avatarUrl.trim())} />
                {user.avatarUrl ? <Button label={tt("Fotoğrafı kaldır")} size="sm" variant="outline" onPress={() => saveAvatar('')} /> : null}
                <Button label={tt("Vazgeç")} size="sm" variant="ghost" onPress={() => setEditingPhoto(false)} />
              </View>
            </View>
          ) : null}

          <View className={`flex-row flex-wrap rounded-xl border mb-6 ${card}`}>
            {[
              { label: tt("Gerçekleşen randevu"), value: String(stats.done) },
              { label: tt("Toplam harcama"), value: `${stats.spent.toLocaleString(locale)} ₺` },
              { label: tt("Değerlendirme"), value: String(stats.reviews) },
              { label: tt("Favori"), value: String(favorites.length) },
            ].map((s, i) => (
              <View key={s.label} className={`p-4 ${i ? `border-l ${line}` : ''}`} style={{ width: isDesktop ? '25%' : '50%' }}>
                <Text className={`text-[13px] ${muted}`}>{s.label}</Text>
                <Text className={`text-xl font-semibold mt-1 tabular-nums ${strong}`}>{s.value}</Text>
              </View>
            ))}
          </View>

          <View className={`rounded-xl border mb-6 ${card}`}>
            {menu.map((m, i) => (
              <Pressable key={m.href} onPress={() => router.push(m.href as any)} accessibilityRole="link" className={`flex-row items-center px-4 h-[60px] ${i ? `border-t ${line}` : ''} ${isDark ? 'hover:bg-ink-800/50' : 'hover:bg-ink-50'}`}>
                <Ionicons name={m.icon} size={20} color={iconColor} />
                <Text className={`text-[15px] font-medium ml-3.5 flex-1 ${strong}`}>{m.label}</Text>
                {m.meta ? (
                  <Text className={`text-[13px] mr-2 ${muted}`} numberOfLines={1}>
                    {m.meta}
                  </Text>
                ) : null}
                <Ionicons name="chevron-forward" size={16} color="#8C8276" />
              </Pressable>
            ))}
          </View>

          <Text accessibilityRole="header" aria-level={2} className={`text-[18px] font-semibold mb-3 ${strong}`}>
            {tt("Hesap ayarları")}
          </Text>
          <View className={`rounded-xl border mb-6 overflow-hidden ${card}`} style={{ borderTopWidth: 0 }}>
            {Accordion({ id: "info", icon: "person-outline", title: tt("Kişisel bilgiler"), hint: tt("Ad, telefon, doğum tarihi, şehir"), children: (
<>
              <View style={{ gap: 14 }}>
                <View>
                  <Text className={label}>{tt("Ad soyad")}</Text>
                  <TextInput value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} className={field} accessibilityLabel={tt("Ad soyad")} autoComplete="name" />
                </View>
                <View className={isDesktop ? 'flex-row' : ''} style={{ gap: 14 }}>
                  <View className="flex-1">
                    <Text className={label}>{tt("Telefon")}</Text>
                    <TextInput value={form.phoneNumber} onChangeText={(v) => setForm((f) => ({ ...f, phoneNumber: v }))} placeholder="05xx xxx xx xx" placeholderTextColor="#8C8276" keyboardType="phone-pad" autoComplete="tel" className={field} accessibilityLabel={tt("Telefon")} />
                  </View>
                  <View className="flex-1">
                    <Text className={label}>{tt("Doğum tarihi")}</Text>
                    <TextInput value={form.birthDate} onChangeText={(v) => setForm((f) => ({ ...f, birthDate: v }))} placeholder={tt("GG.AA.YYYY")} placeholderTextColor="#8C8276" className={field} accessibilityLabel={tt("Doğum tarihi")} />
                  </View>
                </View>
                <View className={isDesktop ? 'flex-row' : ''} style={{ gap: 14 }}>
                  <View className="flex-1">
                    <Text className={label}>{tt("İl")}</Text>
                    <SelectField label={tt("İl")} value={form.city} options={Object.keys(turkeyCities)} onChange={(c) => setForm((f) => ({ ...f, city: c, district: turkeyCities[c]?.[0] || '' }))} />
                  </View>
                  <View className="flex-1">
                    <Text className={label}>{tt("İlçe")}</Text>
                    <SelectField label={tt("İlçe")} value={form.district} options={turkeyCities[form.city] || []} onChange={(d) => setForm((f) => ({ ...f, district: d }))} />
                  </View>
                </View>
                <Text className={`text-[13px] ${muted}`}>{tt("E-posta adresin (")}{user.email}{tt(") giriş için kullanılır ve buradan değiştirilemez. Değiştirmek için iletişim sayfasından bize yaz.")}</Text>
                <View className="flex-row">
                  <Button label={tt("Kaydet")} loading={busy} onPress={saveInfo} />
                </View>
              </View>
            </>
) })}

            {Accordion({ id: "password", icon: "key-outline", title: tt("Şifre"), hint: tt("Şifreni değiştir"), children: (
<>
              <View style={{ gap: 14 }}>
                <View>
                  <Text className={label}>{tt("Mevcut şifre")}</Text>
                  <TextInput value={pw.current} onChangeText={(v) => setPw((p) => ({ ...p, current: v }))} secureTextEntry autoComplete="current-password" className={field} accessibilityLabel={tt("Mevcut şifre")} />
                  <Text className={`text-[12px] mt-1 ${muted}`}>{tt("Google ile kaydolduysan ve hiç şifre belirlemediysen boş bırak.")}</Text>
                </View>
                <View className={isDesktop ? 'flex-row' : ''} style={{ gap: 14 }}>
                  <View className="flex-1">
                    <Text className={label}>{tt("Yeni şifre")}</Text>
                    <TextInput value={pw.next} onChangeText={(v) => setPw((p) => ({ ...p, next: v }))} secureTextEntry autoComplete="new-password" className={field} accessibilityLabel={tt("Yeni şifre")} />
                  </View>
                  <View className="flex-1">
                    <Text className={label}>{tt("Yeni şifre (tekrar)")}</Text>
                    <TextInput value={pw.repeat} onChangeText={(v) => setPw((p) => ({ ...p, repeat: v }))} secureTextEntry autoComplete="new-password" className={field} accessibilityLabel={tt("Yeni şifre tekrar")} />
                  </View>
                </View>
                <View className="flex-row">
                  <Button label={tt("Şifreyi değiştir")} loading={busy} disabled={!pw.next || !pw.repeat} onPress={savePassword} />
                </View>
              </View>
            </>
) })}

            {Accordion({ id: "interests", icon: "options-outline", title: tt("İlgi alanları"), hint: tt("Keşfet sayfasında önce bunlar gösterilir"), children: (
<>
              <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                {categories
                  .filter((c) => c.id !== 'all')
                  .map((c) => {
                    const on = interests.includes(c.id);
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => setInterests((l) => (on ? l.filter((x) => x !== c.id) : [...l, c.id]))}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: on }}
                        className={`h-9 px-3.5 rounded-full border flex-row items-center ${on ? (isDark ? 'bg-white border-white' : 'bg-ink-950 border-ink-950') : isDark ? 'border-ink-700' : 'border-ink-300 bg-white'}`}
                        style={{ gap: 6 }}
                      >
                        <Ionicons name={c.icon as any} size={14} color={on ? (isDark ? '#17130F' : '#FFFFFF') : iconColor} />
                        <Text className={`text-[13px] font-semibold ${on ? (isDark ? 'text-ink-950' : 'text-white') : body}`}>{tt(c.label)}</Text>
                      </Pressable>
                    );
                  })}
              </View>
              <View className="flex-row mt-4">
                <Button label={tt("Kaydet")} loading={busy} onPress={saveInterests} />
              </View>
            </>
) })}

            {currentUserRole !== 'admin' ? (
              Accordion({ id: "danger", icon: "trash-outline", title: tt("Hesabı sil"), hint: tt("Hesabın ve kişisel verilerin kalıcı olarak silinir"), children: (
<>
                <Text className={`text-[14px] leading-5 mb-4 ${body}`}>
                  {tt("Hesabın, mesajların ve kişisel bilgilerin silinir; gelecekteki randevuların iptal edilir. Geçmiş randevular işletmenin kayıtları için isimsiz olarak saklanır. Bu işlem geri alınamaz.")}
                </Text>
                <HoldToConfirm
                  label={tt("Hesabımı kalıcı olarak sil")}
                  holdingLabel={tt("Siliniyor… bırakırsan vazgeçilir")}
                  icon="trash-outline"
                  durationMs={1800}
                  onConfirm={async () => {
                    const r = await deleteAccount();
                    showToast(r.ok ? tt("Hesabın silindi") : tt("Silinemedi"), r.message, r.ok ? 'success' : 'error');
                  }}
                />
              </>
) })
            ) : null}
          </View>

          {isDesktop ? null : (
            <Button
              label={tt("Çıkış yap")}
              variant="outline"
              full
              onPress={() => {
                logout();
                showToast(tt("Çıkış yapıldı"), tt("Görüşmek üzere."), 'info');
              }}
            />
          )}
        </View>
        {isDesktop ? <SiteFooter /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
