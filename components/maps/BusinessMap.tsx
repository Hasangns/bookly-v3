import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { Business } from '@/types';

export type BusinessMapProps = {
  businesses: Business[];
  /** Kapsayıcıyı doldur (liste/harita görünümü) */
  fill?: boolean;
  height?: number;
  /** Tek işletme sayfasında yakın plan */
  single?: boolean;
  /** Google Haritalar kullanılamazsa gösterilecek içerik */
  fallback?: ReactNode;
};

/** Mobil (iOS/Android): Google Maps JS yalnızca web'de; burada uygulamanın kendi harita görünümü kullanılır. */
export function BusinessMap({ fallback, fill, height }: BusinessMapProps) {
  return <View style={fill ? { flex: 1 } : { height: height || 260 }}>{fallback}</View>;
}
