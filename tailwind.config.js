const { platformSelect } = require('nativewind/theme');

/**
 * Bookly marka sistemi — "Kiremit" paleti, 60 / 30 / 10
 *  60%  ink-50 (kum) / beyaz yüzeyler (koyu temada ink-950)
 *  30%  ink-900…950 sıcak siyah (üst bant, başlıklar, alt bilgi)
 *  10%  brand (kiremit) — yalnızca ana eylemler ve vurgular
 *
 * Metin üzerinde kontrast: beyaz/brand-600 = 5.18, brand-600/ink-50 = 4.69, brand-400/ink-950 = 7.44
 * Hata ve iptal durumları markadan ayrı, kırmızıdır (red-700).
 */
const brand = {
  50: '#FDF4EE',
  100: '#FAE6D9',
  200: '#F4CBB2',
  300: '#F2A57A',
  400: '#F08A50',
  500: '#DC5A1E',
  600: '#C2410C',
  700: '#A3360A',
  800: '#7F2C0E',
  900: '#67250F',
  950: '#3A1206',
};

const ink = {
  50: '#F7F3EE',
  100: '#EFE9E1',
  200: '#E3DBD0',
  300: '#CBC1B4',
  400: '#8C8276',
  500: '#655C52',
  600: '#4E463E',
  700: '#383129',
  800: '#26211C',
  900: '#1C1814',
  950: '#17130F',
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // Tema uygulamanın kendi anahtarıyla (ThemeContext) değişir. 'class' olmazsa
  // NativeWind web'de geliştirme modunda "dark mode is type 'media'" hatası fırlatır.
  darkMode: 'class',
  theme: {
    extend: {
      colors: { brand, ink },
      fontFamily: {
        // Web: global.css içindeki @font-face aileleri. Mobil: expo-font ile yüklenen ağırlık dosyaları.
        display: platformSelect({
          web: '"Bricolage Grotesque", "Instrument Sans", ui-sans-serif, system-ui, sans-serif',
          default: 'BricolageGrotesque_700Bold',
        }),
        sans: platformSelect({
          web: '"Instrument Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          default: 'System',
        }),
      },
      // Daha keskin köşeler: yumuşak "balon" görünümü yerine kurumsal bir his
      borderRadius: {
        md: '6px',
        lg: '8px',
        xl: '10px',
        '2xl': '12px',
        '3xl': '16px',
      },
      // Düz yüzeyler: gölge yalnızca katmanı belli etmek için
      boxShadow: {
        xs: '0 1px 1px rgba(23,19,15,0.04)',
        sm: '0 1px 2px rgba(23,19,15,0.06)',
        DEFAULT: '0 1px 3px rgba(23,19,15,0.08)',
        md: '0 2px 6px rgba(23,19,15,0.08)',
        lg: '0 6px 16px rgba(23,19,15,0.10)',
        xl: '0 10px 28px rgba(23,19,15,0.12)',
        '2xl': '0 16px 40px rgba(23,19,15,0.16)',
      },
    },
  },
  plugins: [],
};
