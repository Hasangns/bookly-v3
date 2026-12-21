/**
 * Bookly backend istemcisi.
 *
 * Adres EXPO_PUBLIC_API_URL ortam değişkeninden okunur (varsayılan: http://localhost:5000).
 * Sunucuya ulaşılamazsa NetworkError fırlatılır; uygulama bu durumda yerel demo moduna düşer,
 * böylece sunum sırasında internet ya da sunucu sorunu olsa bile uygulama çalışmaya devam eder.
 */
import { loadStoredJSON, removeStoredKey, saveStoredJSON } from '@/utils/storage';
import { tServer, tt } from '@/utils/i18n';

// Web'de varsayılan olarak sayfanın açıldığı makinenin 5000 portu kullanılır; böylece telefondan
// http://192.168.x.x:8081 ile açıldığında da backend'e aynı IP üzerinden ulaşılır.
function defaultApiUrl() {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    return `${window.location.protocol}//${window.location.hostname}:5000`;
  }
  return 'http://localhost:5000';
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || defaultApiUrl()).replace(/\/$/, '');
const TOKEN_KEY = 'bookly_token_v1';
const TIMEOUT_MS = 6000;

/** Sunucu cevap verdi ama hata döndürdü (ör. 401 yanlış şifre, 409 saat dolu). */
export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: any) {
    super(message);
  }
}

/** Sunucuya hiç ulaşılamadı (kapalı, ağ yok, zaman aşımı). */
export class NetworkError extends Error {}

export function getToken(): string | null {
  return loadStoredJSON<string | null>(TOKEN_KEY, null);
}

export function setToken(token: string | null) {
  if (token) saveStoredJSON(TOKEN_KEY, token);
  else removeStoredKey(TOKEN_KEY);
}

export async function api<T = any>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (options.auth !== false && token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch {
    throw new NetworkError(tt("Sunucuya ulaşılamadı."));
  } finally {
    clearTimeout(timer);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(response.status, (data?.error ? tServer(data.error) : '') || tt("İstek başarısız ({0}).", response.status), data);
  }
  return data as T;
}

/** Sunucu ve AI durumunu sorar; ulaşılamazsa null döner. */
export async function checkHealth(): Promise<{ online: boolean; ai: boolean }> {
  try {
    const data = await api<{ status: string; ai?: boolean }>('/api/health', { auth: false });
    return { online: data.status === 'OK', ai: Boolean(data.ai) };
  } catch {
    return { online: false, ai: false };
  }
}

/** Sunucuya yüklenen fotoğraflar "/uploads/..." olarak saklanır; her cihazda sunucunun adresiyle açılır. */
export function mediaUrl(uri?: string | null): string | undefined {
  if (!uri) return undefined;
  return uri.startsWith('/uploads/') ? `${API_URL}${uri}` : uri;
}

/** Oturum gerektiren bir dosyayı (ör. işletme belgesi) indirip yeni sekmede açar. Yalnızca web. */
export async function openPrivateFile(path: string): Promise<string | null> {
  const token = getToken();
  try {
    const res = await fetch(`${API_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) return res.status === 404 ? tt("Belge bulunamadı.") : tt("Belge açılamadı.");
    const url = URL.createObjectURL(await res.blob());
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return null;
  } catch {
    return tt("Sunucuya ulaşılamadı.");
  }
}
