import { Asset } from 'expo-asset';

/**
 * Web: Bookly yazı tipleri (Latin + Türkçe karakterlere alt kümelenmiş woff2).
 * Her ağırlık aynı aile adıyla tanımlanır; böylece `font-semibold`, `font-bold` gibi
 * sınıflar doğru dosyayı seçer (sahte kalınlaştırma olmaz).
 */
const FACES: [family: string, weight: number, mod: number][] = [
  ['Instrument Sans', 400, require('../assets/fonts/web/InstrumentSans_400Regular.woff2')],
  ['Instrument Sans', 500, require('../assets/fonts/web/InstrumentSans_500Medium.woff2')],
  ['Instrument Sans', 600, require('../assets/fonts/web/InstrumentSans_600SemiBold.woff2')],
  ['Instrument Sans', 700, require('../assets/fonts/web/InstrumentSans_700Bold.woff2')],
  ['Bricolage Grotesque', 600, require('../assets/fonts/web/BricolageGrotesque_600SemiBold.woff2')],
  ['Bricolage Grotesque', 700, require('../assets/fonts/web/BricolageGrotesque_700Bold.woff2')],
  ['Bricolage Grotesque', 800, require('../assets/fonts/web/BricolageGrotesque_800ExtraBold.woff2')],
];

let injected = false;

export function loadBrandFonts(): Promise<void> {
  if (injected || typeof document === 'undefined') return Promise.resolve();
  injected = true;
  const css = FACES.map(([family, weight, mod]) => {
    const uri = Asset.fromModule(mod).uri;
    return `@font-face{font-family:"${family}";font-style:normal;font-weight:${weight};font-display:swap;src:url("${uri}") format("woff2");}`;
  }).join('\n');
  const style = document.createElement('style');
  style.id = 'bookly-fonts';
  style.textContent = css;
  document.head.appendChild(style);
  // font-display: swap — metin hemen görünür, yazı tipi gelince yerine geçer. Beklemeye gerek yok.
  return Promise.resolve();
}

export const nativeFontMap = {};
