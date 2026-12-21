import { Ionicons } from '@expo/vector-icons';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Seo } from '@/components/seo/Seo';
import { PageShell } from '@/components/site/PageShell';
import { Button } from '@/components/ui/Button';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { api, ApiError, openPrivateFile } from '@/utils/api';
import { pickDocument } from '@/utils/pickImage';
import { tt, locale } from '@/utils/i18n';

type Doc = { id: string; kind: string; name: string; mime: string; size: number; uploadedAt: string };

const KINDS = [tt("Vergi levhası"), tt("İşyeri açma ve çalışma ruhsatı"), tt("İmza sirküleri"), tt("Diğer")] as const;
const sizeText = (n: number) => (n > 1024 * 1024 ? tt("{0} MB", (n / 1024 / 1024).toFixed(1).replace('.', ',')) : tt("{0} KB", Math.max(1, Math.round(n / 1024))));

/** İşletme belgeleri: yalnızca işletme sahibi ve Bookly yöneticileri görebilir. */
export default function VerificationPage() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { user, businesses, currentUserRole, activeBusiness } = useBooking();
  const { showDialog, showToast } = useFeedback();
  const { isDark } = useTheme();

  const businessId = currentUserRole === 'admin' && params.id ? params.id : user.linkedBusinessId || activeBusiness?.id;
  const business = businesses.find((b) => b.id === businessId);
  const allowed = user.isLoggedIn && (currentUserRole === 'admin' || (currentUserRole === 'business_owner' && user.linkedBusinessId === businessId));

  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState<(typeof KINDS)[number]>(tt("Vergi levhası"));
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    if (!allowed || !businessId) return;
    try {
      const res = await api<{ documents: Doc[] }>(`/api/businesses/${businessId}/documents`);
      setDocs(res.documents);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : tt("Sunucuya ulaşılamadı."));
    }
  }, [allowed, businessId]);

  useEffect(() => {
    load();
  }, [load]);

  const strong = isDark ? 'text-white' : 'text-ink-950';
  const body = isDark ? 'text-ink-300' : 'text-ink-600';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';
  const card = isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200';
  const line = isDark ? 'border-ink-800' : 'border-ink-200';
  const iconColor = isDark ? '#B8AE9F' : '#6B6157';

  if (!allowed || !business) {
    return (
      <PageShell title={tt("Belgeler")} heading={tt("İşletme belgeleri")} lead={tt("Bu sayfayı işletme sahipleri kullanır.")}>
        <Seo title={tt("Belgeler")} noindex />
        <View className="flex-row mt-8" style={{ gap: 10 }}>
          {user.isLoggedIn ? null : <Button label={tt("Giriş yap")} variant="dark" onPress={() => router.push('/auth/modal?mode=login' as any)} />}
        </View>
      </PageShell>
    );
  }

  const upload = async () => {
    const picked = await pickDocument();
    if (!picked) return;
    if ('error' in picked) return showToast(tt("Yüklenemedi"), picked.error, 'error');
    setUploading(true);
    try {
      await api('/api/owner/documents', { method: 'POST', body: { businessId: business.id, kind, name: picked.name, dataUrl: picked.dataUrl } });
      showToast(tt("Belge yüklendi"), tt("{0} incelemeye gönderildi.", kind), 'success');
      load();
    } catch (e) {
      showToast(tt("Yüklenemedi"), e instanceof ApiError ? e.message : tt("Sunucuya ulaşılamadı."), 'error');
    } finally {
      setUploading(false);
    }
  };

  const remove = (d: Doc) =>
    showDialog({
      title: tt("Belge silinsin mi?"),
      message: tt("{0} ({1}) kalıcı olarak silinir.", d.kind, d.name),
      variant: 'warning',
      buttons: [
        { text: tt("Vazgeç"), style: 'cancel' },
        {
          text: tt("Sil"),
          style: 'destructive',
          onPress: async () => {
            try {
              await api(`/api/owner/documents/${d.id}`, { method: 'DELETE' });
              showToast(tt("Belge silindi"), undefined, 'success');
              load();
            } catch (e) {
              showToast(tt("Silinemedi"), e instanceof ApiError ? e.message : tt("Sunucuya ulaşılamadı."), 'error');
            }
          },
        },
      ],
    });

  const status = business.verificationStatus;
  const hasTax = (docs || []).some((d) => d.kind === 'Vergi levhası');

  return (
    <PageShell
      title={tt("Belgeler")}
      heading={tt("İşletme belgeleri")}
      lead={tt("Bookly’de yayınlanan her işletmeyi bir yönetici inceler. Vergi levhanı yüklemen yeterli; ruhsat ve imza sirküleri süreci hızlandırır.")}
      above={
        <View className="flex-row items-center flex-wrap mb-4" style={{ gap: 10 }}>
          <Link href={(currentUserRole === 'admin' ? `/owner/dashboard?id=${business.id}` : '/owner/dashboard') as any} className={`text-[14px] underline ${body}`}>
            {tt("İşletme paneli")}
          </Link>
          <Text className={muted}>/</Text>
          <Text className={`text-[14px] ${body}`}>{business.name}</Text>
        </View>
      }
    >
      <Seo title={tt("İşletme belgeleri")} noindex />

      <View className={`rounded-xl border p-5 mt-8 flex-row items-start ${card}`} style={{ gap: 14 }}>
        <Ionicons name={status === 'approved' ? 'shield-checkmark' : 'time-outline'} size={22} color={status === 'approved' ? '#059669' : '#B45309'} />
        <View className="flex-1">
          <Text className={`text-[16px] font-semibold ${strong}`}>
            {status === 'approved' ? tt("İşletmen onaylı ve yayında") : status === 'rejected' ? tt("İşletmen yayında değil") : hasTax ? tt("Belgelerin inceleniyor") : tt("Onay için vergi levhanı yükle")}
          </Text>
          <Text className={`text-[14px] leading-5 mt-1 ${body}`}>
            {status === 'approved'
              ? tt("Sayfan aramalarda ve kategori listelerinde görünüyor. Belgelerin güncellenirse buradan yenisini yükleyebilirsin.")
              : status === 'rejected'
                ? tt("Eksik ya da hatalı bir belge olabilir. Belgeni yenileyip iletişim sayfasından bize haber ver.")
                : tt("İnceleme genellikle 1 iş günü sürer. Bu sırada vitrinini hazırlamaya devam edebilirsin.")}
          </Text>
        </View>
      </View>

      <View className={`rounded-xl border mt-6 ${card}`}>
        <View className="px-5 pt-5">
          <Text accessibilityRole="header" aria-level={2} className={`text-[18px] font-semibold ${strong}`}>
            {tt("Belge yükle")}
          </Text>
          <Text className={`text-[14px] mt-1 ${muted}`}>{tt("PDF, JPG, PNG ya da WebP · en fazla 5 MB. Belgeleri yalnızca sen ve Bookly yöneticileri görebilir.")}</Text>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap mt-4" style={{ gap: 8 }}>
            {KINDS.map((k) => {
              const on = kind === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => setKind(k)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  className={`h-9 px-3.5 rounded-full border justify-center ${on ? (isDark ? 'bg-white border-white' : 'bg-ink-950 border-ink-950') : isDark ? 'border-ink-700' : 'border-ink-300'}`}
                >
                  <Text className={`text-[13px] font-semibold ${on ? (isDark ? 'text-ink-950' : 'text-white') : body}`}>{k}</Text>
                </Pressable>
              );
            })}
          </View>
          <View className="flex-row mt-4 mb-5">
            <Button label={tt("Dosya seç ve yükle")} icon="cloud-upload-outline" loading={uploading} onPress={upload} />
          </View>
        </View>

        <View className={`border-t ${line}`}>
          {error ? <Text className="text-[14px] text-red-600 px-5 py-4">{error}</Text> : null}
          {docs && docs.length === 0 ? <Text className={`text-[14px] px-5 py-4 ${muted}`}>{tt("Henüz belge yüklemedin.")}</Text> : null}
          {(docs || []).map((d, i) => (
            <View key={d.id} className={`px-5 py-3.5 flex-row items-center ${i ? `border-t ${line}` : ''}`} style={{ gap: 12 }}>
              <Ionicons name={d.mime === 'application/pdf' ? 'document-text-outline' : 'image-outline'} size={20} color={iconColor} />
              <View className="flex-1">
                <Text className={`text-[15px] font-medium ${strong}`}>{d.kind}</Text>
                <Text className={`text-[13px] ${muted}`} numberOfLines={1}>
                  {d.name} · {sizeText(d.size)} · {new Date(d.uploadedAt).toLocaleDateString(locale)}
                </Text>
              </View>
              <Button
                label={tt("Aç")}
                size="sm"
                variant="ghost"
                onPress={async () => {
                  const err = await openPrivateFile(`/api/documents/${d.id}/file`);
                  if (err) showToast(tt("Açılamadı"), err, 'error');
                }}
              />
              <Button label={tt("Sil")} size="sm" variant="outline" onPress={() => remove(d)} />
            </View>
          ))}
        </View>
      </View>
    </PageShell>
  );
}
