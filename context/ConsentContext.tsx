import { Link } from 'expo-router';
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { loadStoredJSON, saveStoredJSON } from '@/utils/storage';
import { tt } from '@/utils/i18n';

/**
 * Çerez / üçüncü taraf içerik izni (KVKK ve ePrivacy'ye uygun, varsayılan: yalnızca zorunlu).
 * - Zorunlu: oturum anahtarı, tema ve randevu tercihleri (localStorage). Kapatılamaz.
 * - Harita: Google Haritalar yüklenirken Google tarafından çerez ve IP adresi işlenir; izin gerekir.
 */
type Consent = { decided: boolean; maps: boolean; at?: string };

type ConsentContextType = {
  consent: Consent;
  allowMaps: () => void;
  acceptAll: () => void;
  rejectOptional: () => void;
  openPreferences: () => void;
};

const KEY = 'bookly_consent_v1';
const ConsentContext = createContext<ConsentContextType | undefined>(undefined);

export function ConsentProvider({ children }: { children: React.ReactNode }) {
  const [consent, setConsent] = useState<Consent>(() => loadStoredJSON<Consent>(KEY, { decided: false, maps: false }));
  const [open, setOpen] = useState(false);

  const save = useCallback((next: Consent) => {
    const value = { ...next, decided: true, at: new Date().toISOString() };
    setConsent(value);
    saveStoredJSON(KEY, value);
    setOpen(false);
  }, []);

  const value = useMemo<ConsentContextType>(
    () => ({
      consent,
      allowMaps: () => save({ ...consent, maps: true, decided: true }),
      acceptAll: () => save({ decided: true, maps: true }),
      rejectOptional: () => save({ decided: true, maps: false }),
      openPreferences: () => setOpen(true),
    }),
    [consent, save]
  );

  const showBanner = Platform.OS === 'web' && (!consent.decided || open);

  return (
    <ConsentContext.Provider value={value}>
      {children}
      {showBanner ? <CookieBanner onAccept={value.acceptAll} onReject={value.rejectOptional} /> : null}
    </ConsentContext.Provider>
  );
}

function CookieBanner({ onAccept, onReject }: { onAccept: () => void; onReject: () => void }) {
  const { isDark } = useTheme();
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'fixed' as any, left: 0, right: 0, bottom: 0, zIndex: 100, padding: 16, alignItems: 'center' }}
    >
      <View
        accessibilityRole={'dialog' as any}
        accessibilityLabel={tt("Çerez tercihleri")}
        className={`w-full rounded-xl border p-5 shadow-2xl ${isDark ? 'bg-ink-900 border-ink-700' : 'bg-white border-ink-200'}`}
        style={{ maxWidth: 760 }}
      >
        <Text className={`text-[15px] font-semibold ${isDark ? 'text-white' : 'text-ink-950'}`}>{tt("Çerez tercihlerin")}</Text>
        <Text className={`text-sm leading-6 mt-1.5 ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>
          {tt("Oturumunu ve tercihlerini hatırlamak için yalnızca zorunlu depolama kullanıyoruz. İşletme konumlarını göstermek için Google Haritalar'ı yüklememize izin verirsen Google kendi çerezlerini kullanabilir.")}{' '}
          <Link href="/legal/cookies" className={`underline ${isDark ? 'text-white' : 'text-ink-950'}`}>
            {tt("Çerez politikası")}
          </Link>
        </Text>
        <View className="flex-row flex-wrap justify-end mt-4" style={{ gap: 8 }}>
          <Pressable
            onPress={onReject}
            accessibilityRole="button"
            className={`h-10 px-4 rounded-lg justify-center border ${isDark ? 'border-ink-600 hover:bg-ink-800' : 'border-ink-300 hover:bg-ink-50'}`}
          >
            <Text className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-ink-900'}`}>{tt("Yalnızca zorunlu")}</Text>
          </Pressable>
          <Pressable onPress={onAccept} accessibilityRole="button" className="h-10 px-4 rounded-lg justify-center bg-ink-950 hover:bg-ink-800">
            <Text className="text-sm font-semibold text-white">{tt("Haritaya da izin ver")}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function useConsent() {
  const ctx = useContext(ConsentContext);
  if (!ctx) throw new Error('useConsent must be used within ConsentProvider');
  return ctx;
}
