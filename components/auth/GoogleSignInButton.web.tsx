import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { tt } from '@/utils/i18n';

/**
 * "Google ile devam et" — Google Identity Services (GIS) düğmesi.
 * Düğme Google'ın kendi çizimidir (marka kurallarına uygun); basılınca Google bir ID token verir,
 * biz de onu sunucuda doğrulatırız (bookly-backend: POST /api/auth/google).
 */
let gisLoader: Promise<any> | null = null;

export function googleClientId(): string {
  return process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || '';
}

function loadGis(): Promise<any> {
  const w = window as any;
  if (w.google?.accounts?.id) return Promise.resolve(w.google);
  if (gisLoader) return gisLoader;
  gisLoader = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => (w.google?.accounts?.id ? resolve(w.google) : reject(new Error('gis')));
    s.onerror = () => {
      gisLoader = null;
      reject(new Error('gis-load'));
    };
    document.head.appendChild(s);
  });
  return gisLoader;
}

type Props = {
  onCredential: (credential: string) => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
};

export function GoogleSignInButton({ onCredential, text = 'continue_with' }: Props) {
  const { isDark } = useTheme();
  const host = useRef<any>(null);
  const [failed, setFailed] = useState(false);
  const cb = useRef(onCredential);
  cb.current = onCredential;

  useEffect(() => {
    const clientId = googleClientId();
    if (!clientId) return;
    let alive = true;
    loadGis()
      .then((google) => {
        if (!alive || !host.current) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp: { credential?: string }) => resp.credential && cb.current(resp.credential),
          ux_mode: 'popup',
          context: text === 'signup_with' ? 'signup' : 'signin',
          locale: 'tr',
        });
        const width = Math.min(400, Math.max(240, Math.round(host.current.getBoundingClientRect?.().width || 360)));
        google.accounts.id.renderButton(host.current, {
          type: 'standard',
          theme: isDark ? 'filled_black' : 'outline',
          size: 'large',
          text,
          shape: 'rectangular',
          logo_alignment: 'left',
          width,
          locale: 'tr',
        });
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [isDark, text]);

  if (!googleClientId()) return null;
  if (failed) {
    return (
      <Text className={`text-[13px] text-center ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
        {tt("Google ile giriş şu an yüklenemedi. E-posta ile devam edebilirsin.")}
      </Text>
    );
  }
  return <View ref={host} style={{ minHeight: 44, width: '100%', alignItems: 'center' }} accessibilityLabel={tt("Google ile devam et")} />;
}
