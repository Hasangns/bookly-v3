import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { categories } from '@/data/mock';
import { useResponsive } from '@/hooks/useResponsive';
import type { Business, VerificationStatus } from '@/types';
import { api, ApiError } from '@/utils/api';
import { formatTurkishDate } from '@/utils/dates';
import { locale, tServer, tt } from '@/utils/i18n';

type Tab = 'overview' | 'users' | 'businesses' | 'appointments' | 'reviews' | 'messages';
type Role = 'customer' | 'business_owner' | 'admin';

type Overview = {
  users: number;
  customers: number;
  owners: number;
  admins: number;
  appointments: number;
  upcoming: number;
  cancelled: number;
  reviews: number;
  newBusinesses: number;
  pendingBusinesses: number;
  messages: number;
  unreadMessages: number;
  adminInvites: string[];
  protectedAdmins: string[];
  documentCounts?: Record<string, number>;
};
type AdminUser = { id: string; name: string; email: string; role: Role; linkedBusinessId?: string; createdAt?: string; google: boolean; appointments: number; protected: boolean };
type AdminAppointment = { id: string; businessId: string; businessName: string; serviceName: string; date: string; timeSlot: string; price: number; status: string; userName?: string; userEmail?: string };
type AdminReview = { id: string; businessId: string; userName: string; userEmail?: string; rating: number; comment: string; createdAt?: string; date?: string };
type Message = { id: string; name: string; email: string; topic: string; message: string; createdAt: string; status: 'new' | 'read' };

const ROLE_LABEL: Record<Role, string> = { admin: tt("Yönetici"), business_owner: tt("İşletme sahibi"), customer: tt("Müşteri") };
const STATUS_LABEL: Record<VerificationStatus, string> = { approved: tt("Yayında"), pending: tt("Onay bekliyor"), rejected: tt("Kaldırıldı") };
const catLabel = (id: string) => tt(categories.find((c) => c.id === id)?.label || id);
const errText = (e: unknown) => (e instanceof ApiError ? e.message : tt("Sunucuya ulaşılamadı. Bookly sunucusunun açık olduğundan emin ol."));
const dateTime = (iso?: string) => (iso ? new Date(iso).toLocaleString(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

/** Sunucudan bir yönetici listesini yükler; reload ile yenilenir. */
function useAdminData<T>(path: string, enabled: boolean) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      setData(await api<T>(path));
      setError(null);
    } catch (e) {
      setError(errText(e));
    } finally {
      setLoading(false);
    }
  }, [path, enabled]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, loading, reload };
}

export default function AdminPage() {
  const { user, currentUserRole, businesses, updateBusinessVerification, refreshBusinessState } = useBooking();
  const { showDialog, showToast } = useFeedback();
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const [tab, setTab] = useState<Tab>('overview');
  const isAdmin = Boolean(user.isLoggedIn) && currentUserRole === 'admin';

  const overview = useAdminData<Overview>('/api/admin/overview', isAdmin);
  const [userQuery, setUserQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebounced(userQuery.trim()), 250);
    return () => clearTimeout(t);
  }, [userQuery]);
  const users = useAdminData<{ users: AdminUser[]; total: number }>(`/api/admin/users?q=${encodeURIComponent(debounced)}`, isAdmin && tab === 'users');
  const appts = useAdminData<{ appointments: AdminAppointment[]; total: number }>('/api/admin/appointments', isAdmin && tab === 'appointments');
  const reviews = useAdminData<{ reviews: AdminReview[] }>('/api/admin/reviews', isAdmin && tab === 'reviews');
  const messages = useAdminData<{ messages: Message[] }>('/api/admin/contact-messages', isAdmin && (tab === 'messages' || tab === 'overview'));

  // e-postayla yetki formu
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('admin');
  const [bizQuery, setBizQuery] = useState('');
  const [bizPick, setBizPick] = useState<Business | null>(null);
  const [granting, setGranting] = useState(false);

  // işletmeler
  const [bizFilter, setBizFilter] = useState<'pending' | 'approved' | 'rejected' | 'new'>('pending');
  const [bizSearch, setBizSearch] = useState('');

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const line = isDark ? 'border-ink-800' : 'border-ink-200';
  const field = `h-11 rounded-lg border px-3 text-[15px] ${isDark ? 'bg-ink-950 border-ink-700 text-white' : 'bg-white border-ink-300 text-ink-950'}`;
  const iconColor = isDark ? '#B8AE9F' : '#6B6157';

  const bizMatches = useMemo(() => {
    const q = bizQuery.trim().toLocaleLowerCase('tr-TR');
    if (q.length < 2 || bizPick) return [];
    return businesses.filter((b) => b.name.toLocaleLowerCase('tr-TR').includes(q) || b.id === q).slice(0, 6);
  }, [bizQuery, bizPick, businesses]);

  const bizList = useMemo(() => {
    const q = bizSearch.trim().toLocaleLowerCase('tr-TR');
    let list = businesses;
    if (bizFilter === 'new') list = list.filter((b) => b.ownerId || b.id.startsWith('biz-'));
    else list = list.filter((b) => b.verificationStatus === bizFilter);
    if (q) list = list.filter((b) => b.name.toLocaleLowerCase('tr-TR').includes(q) || b.location.toLocaleLowerCase('tr-TR').includes(q));
    return list;
  }, [businesses, bizFilter, bizSearch]);

  const bizCounts = useMemo(
    () => ({
      pending: businesses.filter((b) => b.verificationStatus === 'pending').length,
      approved: businesses.filter((b) => b.verificationStatus === 'approved').length,
      rejected: businesses.filter((b) => b.verificationStatus === 'rejected').length,
      new: businesses.filter((b) => b.ownerId || b.id.startsWith('biz-')).length,
    }),
    [businesses]
  );

  if (!isAdmin) {
    return (
      <PageShell title={tt("Yönetim")} heading={tt("Yönetim")} lead={tt("Bu sayfa Bookly yöneticileri içindir. Yönetici hesabınla giriş yaptıysan sayfayı yenile.")}>
        <Seo title={tt("Yönetim")} noindex />
        <View className="flex-row mt-8" style={{ gap: 10 }}>
          {user.isLoggedIn ? (
            <Button label={tt("Ana sayfa")} variant="outline" onPress={() => router.replace('/' as any)} />
          ) : (
            <Button label={tt("Giriş yap")} variant="dark" onPress={() => router.push('/auth/modal?mode=login' as any)} />
          )}
        </View>
      </PageShell>
    );
  }

  const grant = async (targetEmail: string, targetRole: Role, businessId?: string) => {
    setGranting(true);
    try {
      const res = await api<{ message: string; invited?: boolean }>('/api/admin/roles', { method: 'PUT', body: { email: targetEmail, role: targetRole, linkedBusinessId: businessId } });
      showToast(res.invited ? tt("Davet kaydedildi") : tt("Yetki güncellendi"), tServer(res.message), 'success');
      setEmail('');
      setBizPick(null);
      setBizQuery('');
      overview.reload();
      users.reload();
    } catch (e) {
      showToast(tt("Yapılamadı"), errText(e), 'error');
    } finally {
      setGranting(false);
    }
  };

  const confirm = (title: string, message: string, action: string, run: () => void) =>
    showDialog({ title, message, variant: 'warning', buttons: [{ text: tt("Vazgeç"), style: 'cancel' }, { text: action, style: 'destructive', onPress: run }] });

  const call = async (fn: () => Promise<any>, ok: string, after?: () => void) => {
    try {
      await fn();
      showToast(ok, undefined, 'success');
      after?.();
    } catch (e) {
      showToast(tt("Yapılamadı"), errText(e), 'error');
    }
  };

  const setVerification = (b: Business, status: VerificationStatus) => {
    updateBusinessVerification(b.id, status);
    showToast(status === 'approved' ? tt("İşletme yayında") : tt("İşletme yayından kaldırıldı"), b.name, 'success');
    setTimeout(() => {
      refreshBusinessState();
      overview.reload();
    }, 600);
  };

  const Section = ({ title, right, children, pad = true }: { title: string; right?: React.ReactNode; children: React.ReactNode; pad?: boolean }) => (
    <View className={`rounded-xl border mt-6 ${card}`}>
      <View className="flex-row items-center justify-between px-5 pt-5 pb-3" style={{ gap: 12 }}>
        <Text accessibilityRole="header" aria-level={2} className={`text-[18px] font-semibold ${strong}`}>
          {title}
        </Text>
        {right}
      </View>
      <View className={pad ? 'px-5 pb-5' : ''}>{children}</View>
    </View>
  );

  const Pill = ({ text, tone }: { text: string; tone: 'green' | 'amber' | 'grey' | 'brand' }) => {
    const map = {
      green: ['bg-emerald-600/15', 'text-emerald-700'],
      amber: ['bg-amber-500/15', 'text-amber-700'],
      grey: ['bg-ink-500/15', isDark ? 'text-ink-300' : 'text-ink-600'],
      brand: ['bg-brand-600/10', 'text-brand-700'],
    }[tone];
    return (
      <View className={`px-2 py-0.5 rounded-full ${map[0]}`}>
        <Text className={`text-[12px] font-semibold ${map[1]}`}>{text}</Text>
      </View>
    );
  };

  const Empty = ({ text }: { text: string }) => <Text className={`text-[14px] px-5 pb-6 ${muted}`}>{text}</Text>;
  const ErrorLine = ({ text }: { text: string | null }) => (text ? <Text className="text-[14px] text-red-600 px-5 pb-4">{text}</Text> : null);
  const Reload = ({ onPress, loading }: { onPress: () => void; loading: boolean }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tt("Yenile")} className="flex-row items-center" style={{ gap: 6 }}>
      <Ionicons name="refresh" size={15} color={iconColor} />
      <Text className={`text-[13px] ${muted}`}>{loading ? tt("Yükleniyor…") : tt("Yenile")}</Text>
    </Pressable>
  );

  const o = overview.data;
  const unread = (messages.data?.messages || []).filter((m) => m.status !== 'read').length;

  const TABS: [Tab, string, number?][] = [
    ['overview', tt("Genel bakış")],
    ['users', tt("Kullanıcılar"), o?.users],
    ['businesses', tt("İşletmeler"), bizCounts.pending || undefined],
    ['appointments', tt("Randevular"), o?.appointments],
    ['reviews', tt("Yorumlar"), o?.reviews],
    ['messages', tt("Mesajlar"), unread || o?.unreadMessages || undefined],
  ];

  const Tile = ({ label, value, hint, go }: { label: string; value: number | string | undefined; hint?: string; go?: Tab }) => (
    <Pressable
      onPress={go ? () => setTab(go) : undefined}
      disabled={!go}
      accessibilityRole={go ? 'button' : undefined}
      className={`rounded-xl border p-4 ${card} ${go ? (isDark ? 'hover:border-ink-500' : 'hover:border-ink-400') : ''}`}
      style={{ flexBasis: isDesktop ? '23%' : '47%', flexGrow: 1 }}
    >
      <Text className={`text-[13px] ${muted}`}>{label}</Text>
      <Text className={`text-[28px] font-display font-extrabold mt-1 tabular-nums ${strong}`}>{value ?? '–'}</Text>
      {hint ? <Text className={`text-[12px] mt-0.5 ${muted}`}>{hint}</Text> : null}
    </Pressable>
  );

  const BusinessRow = ({ b, i }: { b: Business; i: number }) => {
    const st = b.verificationStatus;
    return (
      <View className={`px-5 py-4 ${i ? `border-t ${line}` : ''} ${isDesktop ? 'flex-row items-center' : ''}`} style={{ gap: 12 }}>
        <View className="flex-1">
          <View className="flex-row items-center flex-wrap" style={{ gap: 8 }}>
            <Text className={`text-[15px] font-semibold ${strong}`}>{b.name}</Text>
            <Pill text={STATUS_LABEL[st]} tone={st === 'approved' ? 'green' : st === 'pending' ? 'amber' : 'grey'} />
            {b.ownerId || b.id.startsWith('biz-') ? <Pill text={tt("Sahibi ekledi")} tone="brand" /> : null}
            {overview.data?.documentCounts?.[b.id] ? <Pill text={tt("{0} belge", overview.data.documentCounts[b.id])} tone="green" /> : null}
          </View>
          <Text className={`text-[13px] mt-0.5 ${body}`}>
            {catLabel(b.categoryId)} · {b.location} · No: {b.id}
          </Text>
        </View>
        <View className="flex-row flex-wrap" style={{ gap: 8 }}>
          {st !== 'approved' ? <Button label={tt("Onayla")} size="sm" icon="checkmark" onPress={() => setVerification(b, 'approved')} /> : null}
          {st !== 'rejected' ? (
            <Button label={tt("Yayından kaldır")} size="sm" variant="outline" onPress={() => confirm(tt("Yayından kaldırılsın mı?"), tt("{0} aramalarda ve kategori sayfalarında görünmeyecek.", b.name), tt("Kaldır"), () => setVerification(b, 'rejected'))} />
          ) : null}
          <Button label={tt("Sayfa")} size="sm" variant="ghost" iconRight="open-outline" onPress={() => router.push(`/business/${b.id}` as any)} />
          <Button label={tt("Vitrin")} size="sm" variant="ghost" onPress={() => router.push(`/owner/vitrin?id=${b.id}` as any)} />
          <Button label={tt("Belgeler")} size="sm" variant="ghost" onPress={() => router.push(`/owner/verification?id=${b.id}` as any)} />
          <Button label={tt("Panel")} size="sm" variant="ghost" onPress={() => router.push(`/owner/dashboard?id=${b.id}` as any)} />
        </View>
      </View>
    );
  };

  return (
    <PageShell
      title={tt("Yönetim")}
      width="wide"
      heading={tt("Yönetim")}
      lead={tt("Hoş geldin {0}. Kullanıcıları, işletmeleri, randevuları ve gelen mesajları buradan yönetirsin.", user.name.split(' ')[0])}
    >
      <Seo title={tt("Yönetim")} noindex />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className={`mt-8 border-b ${line}`} contentContainerStyle={{ gap: 22 }}>
        <View accessibilityRole="tablist" className="flex-row" style={{ gap: 22 }}>
          {TABS.map(([id, label, count]) => {
            const on = tab === id;
            return (
              <Pressable key={id} onPress={() => setTab(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} className="pb-3 flex-row items-center" style={{ gap: 6, borderBottomWidth: 2, borderBottomColor: on ? '#C2410C' : 'transparent' }}>
                <Text className={`text-[15px] font-semibold ${on ? strong : muted}`}>{label}</Text>
                {count ? (
                  <View className={`px-1.5 rounded-full ${isDark ? 'bg-ink-800' : 'bg-ink-100'}`}>
                    <Text className={`text-[12px] tabular-nums ${body}`}>{count}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {overview.error ? (
        <View className={`rounded-xl border p-4 mt-6 ${isDark ? 'bg-red-500/10 border-red-500/30' : 'bg-red-50 border-red-200'}`}>
          <Text className={`text-[14px] ${strong}`}>{overview.error}</Text>
        </View>
      ) : null}

      {tab === 'overview' ? (
        <>
          <View className="flex-row flex-wrap mt-6" style={{ gap: 12 }}>
            <Tile label={tt("Kullanıcılar")} value={o?.users} hint={o ? tt("{0} müşteri · {1} işletme · {2} yönetici", o.customers, o.owners, o.admins) : undefined} go="users" />
            <Tile label={tt("Onay bekleyen işletme")} value={bizCounts.pending} hint={tt("{0} işletmeyi sahipleri ekledi", bizCounts.new)} go="businesses" />
            <Tile label={tt("Randevular")} value={o?.appointments} hint={o ? tt("{0} yaklaşan · {1} iptal", o.upcoming, o.cancelled) : undefined} go="appointments" />
            <Tile label={tt("Okunmamış mesaj")} value={o ? unread || o.unreadMessages : undefined} hint={o ? tt("toplam {0} mesaj · {1} yorum", o.messages, o.reviews) : undefined} go="messages" />
          </View>

          {Section({ title: tt("Onay bekleyen işletmeler"), right: bizCounts.pending > 5 ? <Button label={tt("Tümü")} size="sm" variant="ghost" onPress={() => { setBizFilter('pending'); setTab('businesses'); }} /> : null, pad: false, children: (
<>
            {bizCounts.pending === 0 ? (
              <Empty text={tt("Bekleyen başvuru yok.")} />
            ) : (
              businesses.filter((b) => b.verificationStatus === 'pending').slice(0, 5).map((b, i) => <BusinessRow key={b.id} b={b} i={i} />)
            )}
          </>
) })}

          {Section({ title: tt("Son mesajlar"), right: <Button label={tt("Mesajlara git")} size="sm" variant="ghost" onPress={() => setTab('messages')} />, pad: false, children: (
<>
            {(messages.data?.messages || []).length === 0 ? (
              <Empty text={tt("İletişim formundan gelen mesaj yok.")} />
            ) : (
              (messages.data?.messages || []).slice(0, 3).map((m, i) => (
                <View key={m.id} className={`px-5 py-3 ${i ? `border-t ${line}` : ''}`}>
                  <View className="flex-row items-center" style={{ gap: 8 }}>
                    <Text className={`text-[14px] font-semibold ${strong}`}>{m.name}</Text>
                    {m.status !== 'read' ? <Pill text={tt("Yeni")} tone="brand" /> : null}
                    <Text className={`text-[12px] ${muted}`}>{dateTime(m.createdAt)}</Text>
                  </View>
                  <Text className={`text-[14px] mt-0.5 ${body}`} numberOfLines={1}>
                    {m.topic}: {m.message}
                  </Text>
                </View>
              ))
            )}
          </>
) })}
        </>
      ) : null}

      {tab === 'users' ? (
        <>
          {Section({ title: tt("E-postayla yetki ver"), children: (
<>
            <Text className={`text-[14px] leading-5 -mt-1 mb-4 ${muted}`}>
              {tt("Hesabı varsa yetki hemen geçerli olur. Yönetici yapacağın kişinin henüz hesabı yoksa davet kaydedilir; o e-postayla kayıt olunca ya da Google ile girince yönetici olur.")}
            </Text>
            <View className={isDesktop ? 'flex-row items-start' : ''} style={{ gap: 12 }}>
              <View className={isDesktop ? 'flex-[2]' : ''}>
                <Text className={`text-[13px] font-semibold mb-1.5 ${isDark ? 'text-ink-200' : 'text-ink-800'}`}>{tt("E-posta")}</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder={tt("ornek@gmail.com")}
                  placeholderTextColor="#8C8276"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  accessibilityLabel={tt("E-posta")}
                  className={field}
                />
              </View>
              <View className={isDesktop ? 'flex-[2]' : 'mt-3'}>
                <Text className={`text-[13px] font-semibold mb-1.5 ${isDark ? 'text-ink-200' : 'text-ink-800'}`}>{tt("Rol")}</Text>
                <View accessibilityRole="radiogroup" className={`flex-row rounded-lg border p-1 ${isDark ? 'border-ink-700' : 'border-ink-300'}`} style={{ gap: 4 }}>
                  {(['admin', 'business_owner', 'customer'] as Role[]).map((r) => {
                    const on = role === r;
                    return (
                      <Pressable
                        key={r}
                        onPress={() => setRole(r)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: on }}
                        className={`flex-1 h-9 rounded-md items-center justify-center ${on ? (isDark ? 'bg-white' : 'bg-ink-950') : ''}`}
                      >
                        <Text className={`text-[13px] font-semibold ${on ? (isDark ? 'text-ink-950' : 'text-white') : body}`}>{ROLE_LABEL[r]}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
            {role === 'business_owner' ? (
              <View className="mt-3">
                <Text className={`text-[13px] font-semibold mb-1.5 ${isDark ? 'text-ink-200' : 'text-ink-800'}`}>{tt("Hangi işletme?")}</Text>
                {bizPick ? (
                  <View className={`flex-row items-center rounded-lg border px-3 h-11 ${isDark ? 'border-ink-700' : 'border-ink-300'}`} style={{ gap: 8 }}>
                    <Ionicons name="storefront-outline" size={16} color={iconColor} />
                    <Text className={`flex-1 text-[15px] ${strong}`}>
                      {bizPick.name} <Text className={muted}>· {bizPick.location}</Text>
                    </Text>
                    <Pressable onPress={() => { setBizPick(null); setBizQuery(''); }} accessibilityRole="button" accessibilityLabel={tt("Seçimi kaldır")}>
                      <Ionicons name="close" size={18} color={iconColor} />
                    </Pressable>
                  </View>
                ) : (
                  <TextInput value={bizQuery} onChangeText={setBizQuery} placeholder={tt("İşletme adını yaz")} placeholderTextColor="#8C8276" accessibilityLabel={tt("İşletme ara")} className={field} />
                )}
                {bizMatches.length ? (
                  <View className={`rounded-lg border mt-1 ${card}`}>
                    {bizMatches.map((b, i) => (
                      <Pressable key={b.id} onPress={() => setBizPick(b)} className={`px-3 py-2.5 ${i ? `border-t ${line}` : ''} ${isDark ? 'hover:bg-ink-800' : 'hover:bg-ink-50'}`}>
                        <Text className={`text-[14px] ${strong}`}>{b.name}</Text>
                        <Text className={`text-[12px] ${muted}`}>{b.location}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
            <View className="flex-row mt-4">
              <Button
                label={role === 'admin' ? tt("Yönetici yap") : role === 'business_owner' ? tt("İşletme sahibi yap") : tt("Müşteri yap")}
                icon="shield-checkmark-outline"
                loading={granting}
                disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || (role === 'business_owner' && !bizPick)}
                onPress={() => grant(email.trim(), role, bizPick?.id)}
              />
            </View>

            {o?.adminInvites?.length ? (
              <View className={`mt-5 pt-4 border-t ${line}`}>
                <Text className={`text-[13px] font-semibold mb-2 ${strong}`}>{tt("Bekleyen yönetici davetleri")}</Text>
                {o.adminInvites.map((inv) => (
                  <View key={inv} className="flex-row items-center py-1.5" style={{ gap: 10 }}>
                    <Ionicons name="mail-outline" size={16} color={iconColor} />
                    <Text className={`flex-1 text-[14px] ${body}`}>{inv}</Text>
                    <Pressable onPress={() => call(() => api(`/api/admin/invites/${encodeURIComponent(inv)}`, { method: 'DELETE' }), tt("Davet kaldırıldı"), overview.reload)} accessibilityRole="button">
                      <Text className={`text-[13px] underline ${muted}`}>{tt("Kaldır")}</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}
          </>
) })}

          {Section({ title: tt("Kullanıcılar{0}", users.data ? ` (${users.data.total})` : ''), right: <Reload onPress={users.reload} loading={users.loading} />, pad: false, children: (
<>
            <View className="px-5 pb-3">
              <TextInput value={userQuery} onChangeText={setUserQuery} placeholder={tt("Ad ya da e-posta ara")} placeholderTextColor="#8C8276" accessibilityLabel={tt("Kullanıcı ara")} className={field} />
            </View>
            <ErrorLine text={users.error} />
            {users.data?.users.length === 0 ? <Empty text={tt("Eşleşen kullanıcı yok.")} /> : null}
            {(users.data?.users || []).map((u, i) => (
              <View key={u.id} className={`px-5 py-3.5 border-t ${line} ${isDesktop ? 'flex-row items-center' : ''}`} style={{ gap: 12 }}>
                <View className="flex-1">
                  <View className="flex-row items-center flex-wrap" style={{ gap: 8 }}>
                    <Text className={`text-[15px] font-semibold ${strong}`}>{u.name}</Text>
                    <Pill text={ROLE_LABEL[u.role]} tone={u.role === 'admin' ? 'brand' : u.role === 'business_owner' ? 'amber' : 'grey'} />
                    {u.protected ? <Pill text={tt("Ana yönetici")} tone="brand" /> : null}
                    {u.google ? <Ionicons name="logo-google" size={13} color={iconColor} /> : null}
                  </View>
                  <Text className={`text-[13px] mt-0.5 ${body}`}>
                    {u.email}
                    {u.role === 'business_owner' && u.linkedBusinessId ? ` · ${businesses.find((b) => b.id === u.linkedBusinessId)?.name || tt("İşletme {0}", u.linkedBusinessId)}` : ''}
                  </Text>
                  <Text className={`text-[12px] mt-0.5 ${muted}`}>
                    {u.appointments} randevu{u.createdAt ? tt(" · {0} katıldı", dateTime(u.createdAt)) : ''}
                  </Text>
                </View>
                {u.protected || u.id === user.id ? null : (
                  <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                    {u.role !== 'admin' ? <Button label={tt("Yönetici yap")} size="sm" variant="outline" onPress={() => confirm(tt("Yönetici yapılsın mı?"), tt("{0} ({1}) tüm yönetim sayfasına erişebilecek.", u.name, u.email), tt("Yönetici yap"), () => grant(u.email, 'admin'))} /> : null}
                    {u.role !== 'customer' ? <Button label={tt("Müşteri yap")} size="sm" variant="outline" onPress={() => grant(u.email, 'customer')} /> : null}
                    <Button
                      label={tt("Şifre sıfırla")}
                      size="sm"
                      variant="ghost"
                      onPress={() =>
                        confirm(tt("Geçici şifre oluşturulsun mu?"), tt("{0} hesabının mevcut şifresi geçersiz olur.", u.email), tt("Oluştur"), async () => {
                          try {
                            const r = await api<{ tempPassword: string }>(`/api/admin/users/${u.id}/reset-password`, { method: 'POST' });
                            showDialog({
                              title: tt("Geçici şifre"),
                              message: tt("{0}\n\n{1}\n\nBu şifreyi kişiye e-postayla ilet. Giriş yaptıktan sonra Profil > Hesap bölümünden değiştirebilir.", u.email, r.tempPassword),
                              variant: 'success',
                              buttons: [
                                { text: tt("E-posta yaz"), onPress: () => Linking.openURL(`mailto:${u.email}?subject=${encodeURIComponent(tt("Bookly geçici şifren"))}&body=${encodeURIComponent(tt("Merhaba {0},\n\nBookly hesabın için geçici şifren: {1}\n\nGiriş yaptıktan sonra Profil > Hesap bölümünden yeni bir şifre belirleyebilirsin.", u.name.split(' ')[0], r.tempPassword))}`) },
                                { text: tt("Kapat"), style: 'cancel' },
                              ],
                            });
                          } catch (e) {
                            showToast(tt("Yapılamadı"), errText(e), 'error');
                          }
                        })
                      }
                    />
                    <Button
                      label={tt("Sil")}
                      size="sm"
                      variant="ghost"
                      onPress={() =>
                        confirm(tt("Hesap silinsin mi?"), tt("{0} hesabı, randevuları ve yorumlarıyla birlikte silinir. Bu geri alınamaz.", u.email), tt("Sil"), () =>
                          call(() => api(`/api/admin/users/${u.id}`, { method: 'DELETE' }), tt("Hesap silindi"), () => {
                            users.reload();
                            overview.reload();
                          })
                        )
                      }
                    />
                  </View>
                )}
              </View>
            ))}
          </>
) })}
        </>
      ) : null}

      {tab === 'businesses' ? (
        Section({ title: tt("İşletmeler"), pad: false, children: (
<>
          <View className="px-5 pb-3" style={{ gap: 12 }}>
            <View className="flex-row flex-wrap" style={{ gap: 8 }}>
              {(
                [
                  ['pending', tt("Onay bekleyen")],
                  ['new', tt("Sahibi ekledi")],
                  ['approved', tt("Yayında")],
                  ['rejected', tt("Kaldırılan")],
                ] as const
              ).map(([id, label]) => {
                const on = bizFilter === id;
                return (
                  <Pressable
                    key={id}
                    onPress={() => setBizFilter(id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    className={`h-9 px-3.5 rounded-full border flex-row items-center ${on ? (isDark ? 'bg-white border-white' : 'bg-ink-950 border-ink-950') : isDark ? 'border-ink-700' : 'border-ink-300'}`}
                    style={{ gap: 6 }}
                  >
                    <Text className={`text-[13px] font-semibold ${on ? (isDark ? 'text-ink-950' : 'text-white') : body}`}>{label}</Text>
                    <Text className={`text-[12px] tabular-nums ${on ? (isDark ? 'text-ink-600' : 'text-ink-300') : muted}`}>{bizCounts[id]}</Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput value={bizSearch} onChangeText={setBizSearch} placeholder={tt("İşletme adı, il ya da ilçe ara")} placeholderTextColor="#8C8276" accessibilityLabel={tt("İşletme ara")} className={field} />
          </View>
          {bizList.length === 0 ? <Empty text={tt("Bu filtrede işletme yok.")} /> : null}
          {bizList.slice(0, 50).map((b, i) => (
            <View key={b.id} className={`border-t ${line}`}>
              <BusinessRow b={b} i={0} />
            </View>
          ))}
          {bizList.length > 50 ? <Text className={`text-[13px] px-5 py-4 border-t ${line} ${muted}`}>{tt("İlk 50 işletme gösteriliyor (")}{bizList.length} {tt("sonuç). Aramayı daraltabilirsin.")}</Text> : null}
        </>
) })
      ) : null}

      {tab === 'appointments' ? (
        Section({ title: tt("Randevular{0}", appts.data ? ` (${appts.data.total})` : ''), right: <Reload onPress={appts.reload} loading={appts.loading} />, pad: false, children: (
<>
          <ErrorLine text={appts.error} />
          {appts.data?.appointments.length === 0 ? <Empty text={tt("Henüz randevu yok.")} /> : null}
          {(appts.data?.appointments || []).map((a) => {
            const past = new Date(`${a.date}T${a.timeSlot}:00`).getTime() < Date.now();
            return (
              <View key={a.id} className={`px-5 py-3.5 border-t ${line} ${isDesktop ? 'flex-row items-center' : ''}`} style={{ gap: 12 }}>
                <View style={{ width: isDesktop ? 130 : undefined }}>
                  <Text className={`text-[14px] font-semibold tabular-nums ${strong}`}>
                    {formatTurkishDate(a.date)} {a.timeSlot}
                  </Text>
                </View>
                <View className="flex-1">
                  <View className="flex-row items-center flex-wrap" style={{ gap: 8 }}>
                    <Text className={`text-[15px] font-medium ${strong}`}>{a.businessName}</Text>
                    <Pill
                      text={a.status === 'cancelled' ? tt("İptal") : a.status === 'completed' ? tt("Tamamlandı") : past ? tt("Saati geçti") : tt("Onaylı")}
                      tone={a.status === 'cancelled' ? 'grey' : a.status === 'completed' ? 'green' : past ? 'amber' : 'brand'}
                    />
                  </View>
                  <Text className={`text-[13px] mt-0.5 ${body}`}>
                    {a.serviceName} · {a.price.toLocaleString(locale)} ₺ · {a.userName || tt("Silinmiş hesap")}
                    {a.userEmail ? ` (${a.userEmail})` : ''}
                  </Text>
                </View>
                {a.status === 'cancelled' || a.status === 'completed' ? null : (
                  <Button
                    label={tt("İptal et")}
                    size="sm"
                    variant="outline"
                    onPress={() =>
                      confirm(tt("Randevu iptal edilsin mi?"), `${a.businessName} · ${formatTurkishDate(a.date)} ${a.timeSlot}`, tt("İptal et"), () =>
                        call(() => api(`/api/owner/appointments/${a.id}/status`, { method: 'PUT', body: { status: 'cancelled' } }), tt("Randevu iptal edildi"), appts.reload)
                      )
                    }
                  />
                )}
              </View>
            );
          })}
        </>
) })
      ) : null}

      {tab === 'reviews' ? (
        Section({ title: tt("Yorumlar"), right: <Reload onPress={reviews.reload} loading={reviews.loading} />, pad: false, children: (
<>
          <ErrorLine text={reviews.error} />
          {reviews.data?.reviews.length === 0 ? <Empty text={tt("Kullanıcıların yazdığı yorum yok.")} /> : null}
          {[...(reviews.data?.reviews || [])].reverse().map((r) => {
            const biz = businesses.find((b) => b.id === r.businessId);
            return (
              <View key={r.id} className={`px-5 py-3.5 border-t ${line} ${isDesktop ? 'flex-row items-start' : ''}`} style={{ gap: 12 }}>
                <View className="flex-1">
                  <View className="flex-row items-center flex-wrap" style={{ gap: 8 }}>
                    <Text className={`text-[15px] font-semibold ${strong}`}>{biz?.name || tt("İşletme {0}", r.businessId)}</Text>
                    <View className="flex-row" style={{ gap: 1 }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Ionicons key={n} name={n <= r.rating ? 'star' : 'star-outline'} size={12} color="#C2410C" />
                      ))}
                    </View>
                  </View>
                  <Text className={`text-[14px] leading-5 mt-1 ${body}`}>{r.comment}</Text>
                  <Text className={`text-[12px] mt-1 ${muted}`}>
                    {r.userName}
                    {r.userEmail ? ` · ${r.userEmail}` : ''}
                    {r.createdAt ? ` · ${dateTime(r.createdAt)}` : ''}
                  </Text>
                </View>
                <View className="flex-row" style={{ gap: 8 }}>
                  {biz ? <Button label={tt("Sayfa")} size="sm" variant="ghost" onPress={() => router.push(`/business/${biz.id}` as any)} /> : null}
                  <Button
                    label={tt("Kaldır")}
                    size="sm"
                    variant="outline"
                    onPress={() =>
                      confirm(tt("Yorum kaldırılsın mı?"), tt("Yorum işletme sayfasından silinir ve puan yeniden hesaplanır."), tt("Kaldır"), () =>
                        call(() => api(`/api/admin/reviews/${r.id}`, { method: 'DELETE' }), tt("Yorum kaldırıldı"), () => {
                          reviews.reload();
                          refreshBusinessState();
                        })
                      )
                    }
                  />
                </View>
              </View>
            );
          })}
        </>
) })
      ) : null}

      {tab === 'messages' ? (
        Section({ title: tt("İletişim formu"), right: <Reload onPress={messages.reload} loading={messages.loading} />, pad: false, children: (
<>
          <ErrorLine text={messages.error} />
          {messages.data?.messages.length === 0 ? <Empty text={tt("Gelen mesaj yok.")} /> : null}
          {(messages.data?.messages || []).map((m) => (
            <View key={m.id} className={`px-5 py-4 border-t ${line}`}>
              <View className="flex-row items-center flex-wrap" style={{ gap: 8 }}>
                <Text className={`text-[15px] font-semibold ${strong}`}>{m.name}</Text>
                {m.status !== 'read' ? <Pill text={tt("Yeni")} tone="brand" /> : null}
                <Pill text={m.topic} tone="grey" />
                <Text className={`text-[12px] ${muted}`}>{dateTime(m.createdAt)}</Text>
              </View>
              <Pressable onPress={() => Linking.openURL(`mailto:${m.email}?subject=${encodeURIComponent(tt("Bookly: {0}", m.topic))}`)} accessibilityRole="link">
                <Text className={`text-[13px] mt-0.5 underline ${body}`}>{m.email}</Text>
              </Pressable>
              <Text className={`text-[14px] leading-6 mt-2 ${body}`}>{m.message}</Text>
              <View className="flex-row flex-wrap mt-3" style={{ gap: 8 }}>
                <Button label={tt("Yanıtla")} size="sm" icon="mail-outline" variant="outline" onPress={() => Linking.openURL(`mailto:${m.email}?subject=${encodeURIComponent(tt("Bookly: {0}", m.topic))}`)} />
                <Button
                  label={m.status === 'read' ? tt("Okunmadı yap") : tt("Okundu")}
                  size="sm"
                  variant="ghost"
                  onPress={() => call(() => api(`/api/admin/contact-messages/${m.id}`, { method: 'PUT', body: { status: m.status === 'read' ? 'new' : 'read' } }), tt("Güncellendi"), () => { messages.reload(); overview.reload(); })}
                />
                <Button
                  label={tt("Sil")}
                  size="sm"
                  variant="ghost"
                  onPress={() => confirm(tt("Mesaj silinsin mi?"), tt("{0} adlı kişinin mesajı silinir.", m.name), tt("Sil"), () => call(() => api(`/api/admin/contact-messages/${m.id}`, { method: 'DELETE' }), tt("Mesaj silindi"), () => { messages.reload(); overview.reload(); }))}
                />
              </View>
            </View>
          ))}
        </>
) })
      ) : null}
    </PageShell>
  );
}
