import { Text, View } from 'react-native';

type MarkProps = { size?: number };

/** Bookly işareti: kırmızı kare içinde küçük harf "b". Favicon ve uygulama simgesiyle aynı çizim. */
export function BrandMark({ size = 32 }: MarkProps) {
  return (
    <View
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.22), backgroundColor: '#C2410C' }}
      className="items-center justify-center"
      accessible={false}
    >
      <Text
        className="font-display text-white"
        style={{ fontSize: size * 0.72, lineHeight: size * 0.86, fontWeight: '800', marginTop: -size * 0.04 }}
      >
        b
      </Text>
    </View>
  );
}

type LogoProps = { size?: number; inverted?: boolean };

/** İşaret + "bookly" yazısı. inverted: koyu zemin üzerinde beyaz yazı. */
export function Logo({ size = 32, inverted = false }: LogoProps) {
  return (
    <View className="flex-row items-center" style={{ gap: size * 0.3 }} accessibilityRole="image" accessibilityLabel="Bookly">
      <BrandMark size={size} />
      <Text
        className={`font-display ${inverted ? 'text-white' : 'text-ink-950'}`}
        style={{ fontSize: size * 0.78, fontWeight: '800', letterSpacing: -size * 0.03 }}
      >
        bookly
      </Text>
    </View>
  );
}
