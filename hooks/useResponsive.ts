import { Platform, useWindowDimensions } from 'react-native';

/**
 * Ekran genişliğine göre düzen bilgisi.
 * - isDesktop: web'de 1024px ve üstü → üst menü, çok sütunlu ızgaralar
 * - columns: işletme kartı ızgarasının sütun sayısı
 */
export function useResponsive() {
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktop = isWeb && width >= 1024;
  const columns = width >= 1400 ? 4 : width >= 1024 ? 3 : width >= 640 ? 2 : 1;
  return { width, isWeb, isDesktop, columns };
}

/** Masaüstünde sayfa içeriğinin en fazla genişliği. */
export const DESKTOP_MAX_WIDTH = 1240;
