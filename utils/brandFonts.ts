/** Mobil (iOS/Android): başlık yazı tipi expo-font ile yüklenir; gövde metni sistem yazı tipidir. */
export function loadBrandFonts(): Promise<void> {
  return Promise.resolve();
}

export const nativeFontMap = {
  BricolageGrotesque_600SemiBold: require('@expo-google-fonts/bricolage-grotesque/600SemiBold/BricolageGrotesque_600SemiBold.ttf'),
  BricolageGrotesque_700Bold: require('@expo-google-fonts/bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.ttf'),
  BricolageGrotesque_800ExtraBold: require('@expo-google-fonts/bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf'),
};
