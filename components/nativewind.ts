import { Image } from 'expo-image';
import { cssInterop } from 'nativewind';

cssInterop(Image, { className: 'style' });
import { Animated } from 'react-native';

// Animated bileşenler NativeWind'de varsayılan olarak className almaz;
// bu olmadan animasyonlu kartların kenar boşlukları ve arka planları kayboluyordu.
cssInterop(Animated.View, { className: 'style' });
cssInterop(Animated.Text, { className: 'style' });
cssInterop(Animated.ScrollView as any, { className: 'style' });

// expo-router Link web'de gerçek <a href> üretir (arama motorları bağlantıları izleyebilsin diye)
import { Link } from 'expo-router';
cssInterop(Link as any, { className: 'style' });
