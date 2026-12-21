import { tt } from '@/utils/i18n';
/** Mobil uygulamada fotoğraf yükleme şimdilik yok: fotoğraflar siteden (bilgisayar ya da telefon tarayıcısı) yüklenir. */
export async function pickImage(): Promise<string | null> {
  return null;
}
export const canPickImage = false;

export async function pickDocument(): Promise<{ dataUrl: string; name: string; size: number } | { error: string } | null> {
  return { error: tt("Belge yüklemek için siteyi bir tarayıcıdan aç.") };
}
