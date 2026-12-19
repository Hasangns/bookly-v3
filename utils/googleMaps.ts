/**
 * Google Maps JavaScript API yükleyicisi (yalnızca web).
 * Betik bir kez eklenir; anahtar reddedilirse (gm_authFailure) ya da 15 sn içinde yüklenmezse hata döner.
 */
let loader: Promise<any> | null = null;
let failed = false;

export function mapsKey(): string {
  return process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY || '';
}

export function loadGoogleMaps(): Promise<any> {
  const w = typeof window !== 'undefined' ? (window as any) : null;
  if (!w || !mapsKey()) return Promise.reject(new Error('no-key'));
  if (failed) return Promise.reject(new Error('auth'));
  if (w.google?.maps?.importLibrary) return Promise.resolve(w.google);
  if (loader) return loader;

  loader = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      failed = true;
      reject(new Error('timeout'));
    }, 15000);
    w.__booklyMapsReady = () => {
      clearTimeout(timer);
      resolve(w.google);
    };
    // Google, anahtar geçersizse ya da bu adrese izin verilmemişse bu işlevi çağırır
    w.gm_authFailure = () => {
      failed = true;
      clearTimeout(timer);
      reject(new Error('auth'));
      w.dispatchEvent?.(new Event('bookly-maps-auth-failure'));
    };
    const script = document.createElement('script');
    script.src =
      'https://maps.googleapis.com/maps/api/js?key=' +
      encodeURIComponent(mapsKey()) +
      '&v=weekly&loading=async&language=tr&region=TR&libraries=marker&callback=__booklyMapsReady';
    script.async = true;
    script.onerror = () => {
      failed = true;
      clearTimeout(timer);
      reject(new Error('load'));
    };
    document.head.appendChild(script);
  });
  return loader;
}
