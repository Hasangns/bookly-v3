import { tt } from '@/utils/i18n';
/**
 * Tarayıcıda fotoğraf seçtirir; en uzun kenarı 1600 piksele küçültüp JPEG (%85) olarak döndürür.
 * Böylece telefondan çekilmiş 10 MB'lık fotoğraflar da hızlıca yüklenir.
 */
export function pickImage(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = () => resolve(null);
        img.src = String(reader.result);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    };
    input.click();
  });
}
export const canPickImage = true;

/** PDF ya da fotoğraf belgesi seçtirir (en fazla 5 MB); fotoğraflar küçültülmeden gönderilir. */
export function pickDocument(): Promise<{ dataUrl: string; name: string; size: number } | { error: string } | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf,image/jpeg,image/png,image/webp';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      if (file.size > 5 * 1024 * 1024) return resolve({ error: tt("Dosya 5 MB’tan büyük. Daha küçük bir PDF ya da fotoğraf seç.") });
      const reader = new FileReader();
      reader.onload = () => resolve({ dataUrl: String(reader.result), name: file.name, size: file.size });
      reader.onerror = () => resolve({ error: tt("Dosya okunamadı.") });
      reader.readAsDataURL(file);
    };
    input.click();
  });
}
