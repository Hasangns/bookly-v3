import { Ionicons } from '@expo/vector-icons';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { CoverImage } from '@/components/ui/CoverImage';
import { DEFAULT_ORDER, resolveLayout, SECTIONS, TEMPLATES, type SectionId } from '@/constants/storefront';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import type { BusinessService, StaffMember } from '@/types';
import { canPickImage, pickImage } from '@/utils/pickImage';
import { tt } from '@/utils/i18n';

/** İşletme sahibinin vitrin düzenleyicisi: düzen, fotoğraflar, bilgiler, hizmetler ve ekip. */
export default function StorefrontEditor() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { user, businesses, currentUserRole, activeBusiness, saveBusiness, uploadBusinessPhoto } = useBooking();
  const { showToast } = useFeedback();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();

  const businessId = currentUserRole === 'admin' && params.id ? params.id : user.linkedBusinessId || activeBusiness?.id;
  const business = businesses.find((b) => b.id === businessId);
  const allowed = user.isLoggedIn && (currentUserRole === 'admin' || (currentUserRole === 'business_owner' && user.linkedBusinessId === businessId));

  const initial = useMemo(() => resolveLayout(business?.storefront), [business?.id]);
  const [order, setOrder] = useState<SectionId[]>(initial.order);
  const [hidden, setHidden] = useState<SectionId[]>(initial.hidden);
  const [template, setTemplate] = useState<string | undefined>(business?.storefront?.template);
  const [photos, setPhotos] = useState<string[]>([]);
  const [info, setInfo] = useState({ name: '', promoText: '', aboutText: '', workingHours: '', phone: '', address: '' });
  const [services, setServices] = useState<BusinessService[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!business) return;
    const l = resolveLayout(business.storefront);
    setOrder(l.order);
    setHidden(l.hidden);
    setTemplate(business.storefront?.template);
    setPhotos([business.imageUrl, ...(business.gallery || [])].filter(Boolean));
    setInfo({
      name: business.name,
      promoText: business.promoText || business.layoutConfig?.promoBannerText || '',
      aboutText: business.aboutText || '',
      workingHours: business.workingHours || '',
      phone: business.phone || '',
      address: business.address || '',
    });
    setServices(business.services || []);
    setStaff(business.staffList || []);
    setDirty(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const field = `h-11 rounded-lg border px-3 text-[15px] ${isDark ? 'bg-ink-950 border-ink-700 text-white' : 'bg-white border-ink-300 text-ink-950'}`;
  const label = `text-[13px] font-semibold mb-1.5 ${isDark ? 'text-ink-200' : 'text-ink-800'}`;
  const iconColor = isDark ? '#E3DBD0' : '#383129';

  if (!allowed || !business) {
    return (
      <PageShell title={tt("Vitrin")} heading={tt("Vitrin düzenleyici")} lead={tt("Bu sayfayı işletme sahipleri kullanır.")}>
        <Seo title={tt("Vitrin")} noindex />
        <View className="flex-row mt-8" style={{ gap: 10 }}>
          {user.isLoggedIn ? null : <Button label={tt("Giriş yap")} variant="dark" onPress={() => router.push('/auth/modal?mode=login' as any)} />}
          <Button label={tt("İşletmeler için")} variant="outline" onPress={() => router.push('/isletmeler-icin' as any)} />
        </View>
      </PageShell>
    );
  }

  const touch = () => setDirty(true);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    setTemplate(undefined);
    touch();
  };
  const toggle = (id: SectionId) => {
    setHidden((h) => (h.includes(id) ? h.filter((x) => x !== id) : [...h, id]));
    setTemplate(undefined);
    touch();
  };
  const applyTemplate = (id: string) => {
    const t = TEMPLATES.find((x) => x.id === id)!;
    setOrder([...t.order]);
    setHidden([...t.hidden]);
    setTemplate(t.id);
    touch();
  };

  const addPhoto = async () => {
    const dataUrl = await pickImage();
    if (!dataUrl) return;
    setUploading(true);
    const res = await uploadBusinessPhoto(dataUrl);
    setUploading(false);
    if (!res.ok || !res.url) return showToast(tt("Fotoğraf yüklenemedi"), res.message, 'error');
    setPhotos((p) => [...p, res.url!].slice(0, 13));
    touch();
  };
  const movePhoto = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= photos.length) return;
    const next = [...photos];
    [next[i], next[j]] = [next[j], next[i]];
    setPhotos(next);
    touch();
  };

  const save = async () => {
    const cleanServices = services.filter((s) => s.name.trim());
    if (!info.name.trim()) return showToast(tt("İşletme adı boş olamaz"), undefined, 'error');
    setSaving(true);
    const res = await saveBusiness(business.id, {
      ...info,
      imageUrl: photos[0] || '',
      gallery: photos.slice(1),
      storefront: { order, hidden, template },
      services: cleanServices,
      staffList: staff.filter((s) => s.name.trim()),
    });
    setSaving(false);
    if (!res.ok) return showToast(tt("Kaydedilemedi"), res.message, 'error');
    setDirty(false);
    showToast(tt("Vitrin güncellendi"), tt("Değişiklikler işletme sayfanda herkese görünüyor."), 'success');
  };

  const Box = ({ title, hint, children, right }: { title: string; hint?: string; children: React.ReactNode; right?: React.ReactNode }) => (
    <View className={`rounded-xl border p-5 mt-6 ${card}`}>
      <View className="flex-row items-start justify-between" style={{ gap: 12 }}>
        <View className="flex-1">
          <Text accessibilityRole="header" aria-level={2} className={`text-[18px] font-semibold ${strong}`}>
            {title}
          </Text>
          {hint ? <Text className={`text-[14px] leading-5 mt-1 ${muted}`}>{hint}</Text> : null}
        </View>
        {right}
      </View>
      <View className="mt-4">{children}</View>
    </View>
  );

  const IconBtn = ({ icon, onPress, label: a11y, disabled }: { icon: any; onPress: () => void; label: string; disabled?: boolean }) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      className={`h-9 w-9 rounded-lg border items-center justify-center ${disabled ? 'opacity-30' : ''} ${isDark ? 'border-ink-700 hover:border-ink-400' : 'border-ink-300 hover:border-ink-950'}`}
    >
      <Ionicons name={icon} size={17} color={iconColor} />
    </Pressable>
  );

  const status = business.verificationStatus;

  return (
    <PageShell
      title={tt("Vitrin")}
      width="wide"
      heading={tt("Vitrinini düzenle")}
      lead={tt("İşletme sayfanda müşterilerin ne göreceğini ve hangi sırayla göreceğini sen belirlersin. Kaydedince değişiklikler herkese görünür.")}
      above={
        <View className="flex-row items-center flex-wrap mb-4" style={{ gap: 10 }}>
          <Link href="/owner/dashboard" className={`text-[14px] underline ${body}`}>
            {tt("İşletme paneli")}
          </Link>
          <Text className={muted}>/</Text>
          <Text className={`text-[14px] ${body}`}>{business.name}</Text>
          <View className={`px-2.5 py-1 rounded-full ${status === 'approved' ? 'bg-emerald-600/15' : 'bg-amber-500/15'}`}>
            <Text className={`text-[12px] font-semibold ${status === 'approved' ? 'text-emerald-700' : 'text-amber-700'}`}>
              {status === 'approved' ? tt("Yayında") : status === 'rejected' ? tt("Yayından kaldırıldı") : tt("Onay bekliyor")}
            </Text>
          </View>
        </View>
      }
    >
      <Seo title={tt("Vitrini düzenle")} noindex />

      <View className="flex-row flex-wrap mt-6" style={{ gap: 10 }}>
        <Button label={dirty ? tt("Değişiklikleri kaydet") : tt("Kaydedildi")} icon={dirty ? 'save-outline' : 'checkmark'} loading={saving} disabled={!dirty} onPress={save} />
        <Button label={tt("Sayfamı gör")} variant="outline" iconRight="open-outline" onPress={() => router.push(`/business/${business.id}` as any)} />
      </View>

      <View className={isDesktop ? 'flex-row items-start' : ''} style={{ gap: 24 }}>
        <View className={isDesktop ? 'flex-[3]' : ''}>
          {Box({ title: tt("Hazır düzenler"), hint: tt("Nereden başlayacağını bilmiyorsan birini seç; sonra istediğin gibi değiştirebilirsin."), children: (
<>
            <View className="flex-row flex-wrap -m-1.5">
              {TEMPLATES.map((t) => {
                const on = template === t.id;
                return (
                  <View key={t.id} className="p-1.5" style={{ width: isDesktop ? '50%' : '100%' }}>
                    <Pressable
                      onPress={() => applyTemplate(t.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      className={`rounded-lg border p-4 ${on ? (isDark ? 'border-white' : 'border-ink-950') : isDark ? 'border-ink-700 hover:border-ink-400' : 'border-ink-200 hover:border-ink-500'}`}
                      style={on ? { borderWidth: 2 } : undefined}
                    >
                      <View className="flex-row items-center justify-between">
                        <Text className={`text-[15px] font-semibold ${strong}`}>{t.name}</Text>
                        {on ? <Ionicons name="checkmark-circle" size={18} color="#C2410C" /> : null}
                      </View>
                      <Text className={`text-[13px] leading-5 mt-1 ${muted}`}>{t.description}</Text>
                      <Text className={`text-[12px] mt-2 ${body}`} numberOfLines={1}>
                        {t.order.filter((x) => !t.hidden.includes(x)).map((x) => SECTIONS.find((s) => s.id === x)!.label).join(' · ')}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </>
) })}

          {Box({ title: tt("Bölümlerin sırası"), hint: tt("Okla yukarı-aşağı taşı, gözle gizle ya da göster. Başlık, puan ve randevu kartı her zaman görünür."), children: (
<>
            <View style={{ gap: 8 }}>
              {order.map((id, i) => {
                const sec = SECTIONS.find((s) => s.id === id)!;
                const off = hidden.includes(id);
                return (
                  <View key={id} className={`flex-row items-center rounded-lg border px-3 py-2.5 ${isDark ? 'border-ink-800' : 'border-ink-200'} ${off ? 'opacity-50' : ''}`} style={{ gap: 12 }}>
                    <Text className={`w-5 text-[13px] tabular-nums ${muted}`}>{i + 1}</Text>
                    <Ionicons name={sec.icon as any} size={18} color={iconColor} />
                    <View className="flex-1">
                      <Text className={`text-[15px] font-medium ${strong}`}>{sec.label}</Text>
                      <Text className={`text-[12px] ${muted}`}>{off ? tt("Gizli") : sec.hint}</Text>
                    </View>
                    <IconBtn icon="arrow-up" label={tt("{0} yukarı", sec.label)} disabled={i === 0} onPress={() => move(i, -1)} />
                    <IconBtn icon="arrow-down" label={tt("{0} aşağı", sec.label)} disabled={i === order.length - 1} onPress={() => move(i, 1)} />
                    <IconBtn icon={off ? 'eye-off-outline' : 'eye-outline'} label={off ? tt("{0} göster", sec.label) : tt("{0} gizle", sec.label)} onPress={() => toggle(id)} />
                  </View>
                );
              })}
            </View>
            <Pressable
              onPress={() => {
                setOrder([...DEFAULT_ORDER]);
                setHidden([]);
                setTemplate('klasik');
                touch();
              }}
              accessibilityRole="button"
              className="mt-3 self-start"
            >
              <Text className={`text-[13px] underline ${body}`}>{tt("Varsayılan sıraya dön")}</Text>
            </Pressable>
          </>
) })}

          {Box({ title: tt("Fotoğraflar"), hint: tt("İlk fotoğraf kapak olur. En fazla 13 fotoğraf; JPG, PNG ya da WebP."), right: canPickImage ? <Button label={tt("Fotoğraf ekle")} icon="add" size="sm" variant="outline" loading={uploading} disabled={photos.length >= 13} onPress={addPhoto} /> : null, children: (
<>
            {!canPickImage ? <Text className={`text-[14px] mb-3 ${muted}`}>{tt("Fotoğraf yüklemek için siteyi bir tarayıcıdan aç.")}</Text> : null}
            <View className="flex-row flex-wrap -m-1.5">
              {photos.map((u, i) => (
                <View key={`${u}-${i}`} className="p-1.5" style={{ width: isDesktop ? '33.33%' : '50%' }}>
                  <View className="rounded-lg overflow-hidden">
                    <CoverImage uri={u} categoryId={business.categoryId} className="w-full" style={{ aspectRatio: 4 / 3 }} iconSize={24} />
                    {i === 0 ? (
                      <View className="absolute top-2 left-2 px-2 py-0.5 rounded bg-ink-950/80">
                        <Text className="text-[11px] font-semibold text-white">{tt("Kapak")}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View className="flex-row mt-1.5" style={{ gap: 6 }}>
                    <IconBtn icon="arrow-back" label={tt("Sola taşı")} disabled={i === 0} onPress={() => movePhoto(i, -1)} />
                    <IconBtn icon="arrow-forward" label={tt("Sağa taşı")} disabled={i === photos.length - 1} onPress={() => movePhoto(i, 1)} />
                    <View className="flex-1" />
                    <IconBtn
                      icon="trash-outline"
                      label={tt("Fotoğrafı kaldır")}
                      onPress={() => {
                        setPhotos((p) => p.filter((_, k) => k !== i));
                        touch();
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
            {photos.length === 0 ? <Text className={`text-[14px] ${muted}`}>{tt("Henüz fotoğraf yok. Kapak fotoğrafı eklemen müşteri ilgisini çok artırır.")}</Text> : null}
          </>
) })}
        </View>

        <View className={isDesktop ? 'flex-[2]' : ''}>
          {Box({ title: tt("İşletme bilgileri"), children: (
<>
            <View style={{ gap: 14 }}>
              {(
                [
                  ['name', tt("İşletme adı"), false],
                  ['promoText', tt("Duyuru (sayfanın en üstünde görünür)"), false],
                  ['workingHours', tt("Çalışma saatleri"), false],
                  ['phone', tt("Telefon"), false],
                  ['address', tt("Adres"), false],
                  ['aboutText', tt("Hakkında"), true],
                ] as const
              ).map(([key, title, multi]) => (
                <View key={key}>
                  <Text className={label}>{title}</Text>
                  <TextInput
                    value={info[key]}
                    onChangeText={(v) => {
                      setInfo((s) => ({ ...s, [key]: v }));
                      touch();
                    }}
                    multiline={multi}
                    textAlignVertical={multi ? 'top' : 'center'}
                    accessibilityLabel={title}
                    placeholderTextColor="#8C8276"
                    className={multi ? `${field.replace('h-11', 'min-h-[120px]')} py-2.5` : field}
                  />
                </View>
              ))}
            </View>
          </>
) })}

          {Box({ title: tt("Hizmetler ve fiyatlar"), right: 
              <Button
                label={tt("Ekle")}
                icon="add"
                size="sm"
                variant="outline"
                onPress={() => {
                  setServices((s) => [...s, { id: `srv-${Date.now()}`, name: '', description: '', price: 0, durationMinutes: 30 }]);
                  touch();
                }}
              />
            , children: (
<>
            <View style={{ gap: 12 }}>
              {services.map((sv, i) => (
                <View key={sv.id} className={`rounded-lg border p-3 ${isDark ? 'border-ink-800' : 'border-ink-200'}`} style={{ gap: 8 }}>
                  <View className="flex-row items-center" style={{ gap: 8 }}>
                    <TextInput
                      value={sv.name}
                      placeholder={tt("Hizmet adı")}
                      placeholderTextColor="#8C8276"
                      accessibilityLabel={tt("Hizmet adı")}
                      onChangeText={(v) => {
                        setServices((s) => s.map((x, k) => (k === i ? { ...x, name: v } : x)));
                        touch();
                      }}
                      className={`${field} flex-1`}
                    />
                    <IconBtn
                      icon="trash-outline"
                      label={tt("Hizmeti sil")}
                      onPress={() => {
                        setServices((s) => s.filter((_, k) => k !== i));
                        touch();
                      }}
                    />
                  </View>
                  <View className="flex-row" style={{ gap: 8 }}>
                    <View className="flex-1">
                      <Text className={`text-[12px] mb-1 ${muted}`}>{tt("Fiyat (₺)")}</Text>
                      <TextInput
                        value={String(sv.price || '')}
                        keyboardType="number-pad"
                        accessibilityLabel={tt("Fiyat")}
                        onChangeText={(v) => {
                          setServices((s) => s.map((x, k) => (k === i ? { ...x, price: Number(v.replace(/\D/g, '')) || 0 } : x)));
                          touch();
                        }}
                        className={field}
                      />
                    </View>
                    <View className="flex-1">
                      <Text className={`text-[12px] mb-1 ${muted}`}>{tt("Süre (dk)")}</Text>
                      <TextInput
                        value={String(sv.durationMinutes || '')}
                        keyboardType="number-pad"
                        accessibilityLabel={tt("Süre")}
                        onChangeText={(v) => {
                          setServices((s) => s.map((x, k) => (k === i ? { ...x, durationMinutes: Number(v.replace(/\D/g, '')) || 0 } : x)));
                          touch();
                        }}
                        className={field}
                      />
                    </View>
                  </View>
                </View>
              ))}
              {services.length === 0 ? <Text className={`text-[14px] ${muted}`}>{tt("Hizmet eklemeden müşteriler randevu alamaz.")}</Text> : null}
            </View>
          </>
) })}

          {Box({ title: tt("Ekip"), right: 
              <Button
                label={tt("Ekle")}
                icon="add"
                size="sm"
                variant="outline"
                onPress={() => {
                  setStaff((s) => [...s, { id: `stf-${Date.now()}`, name: '', title: '', avatarUrl: '', rating: 5 }]);
                  touch();
                }}
              />
            , children: (
<>
            <View style={{ gap: 8 }}>
              {staff.map((st, i) => (
                <View key={st.id} className="flex-row items-center" style={{ gap: 8 }}>
                  <TextInput
                    value={st.name}
                    placeholder={tt("Ad soyad")}
                    placeholderTextColor="#8C8276"
                    accessibilityLabel={tt("Çalışan adı")}
                    onChangeText={(v) => {
                      setStaff((s) => s.map((x, k) => (k === i ? { ...x, name: v } : x)));
                      touch();
                    }}
                    className={`${field} flex-1`}
                  />
                  <TextInput
                    value={st.title}
                    placeholder={tt("Unvan")}
                    placeholderTextColor="#8C8276"
                    accessibilityLabel={tt("Unvan")}
                    onChangeText={(v) => {
                      setStaff((s) => s.map((x, k) => (k === i ? { ...x, title: v } : x)));
                      touch();
                    }}
                    className={`${field} flex-1`}
                  />
                  <IconBtn
                    icon="trash-outline"
                    label={tt("Çalışanı sil")}
                    onPress={() => {
                      setStaff((s) => s.filter((_, k) => k !== i));
                      touch();
                    }}
                  />
                </View>
              ))}
              {staff.length === 0 ? <Text className={`text-[14px] ${muted}`}>{tt("Ekip eklemezsen bu bölüm sayfanda görünmez.")}</Text> : null}
            </View>
          </>
) })}
        </View>
      </View>

      <View className="flex-row flex-wrap mt-8" style={{ gap: 10 }}>
        <Button label={dirty ? tt("Değişiklikleri kaydet") : tt("Kaydedildi")} icon={dirty ? 'save-outline' : 'checkmark'} size="lg" loading={saving} disabled={!dirty} onPress={save} />
        <Button label={tt("Sayfamı gör")} size="lg" variant="outline" iconRight="open-outline" onPress={() => router.push(`/business/${business.id}` as any)} />
      </View>
    </PageShell>
  );
}
