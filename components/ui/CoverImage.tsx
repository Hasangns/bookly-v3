import { mediaUrl } from '@/utils/api';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { categories } from '@/data/mock';

type CoverImageProps = {
  uri?: string;
  categoryId?: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
  /** Görselin ekran okuyucu açıklaması (alt metin) */
  alt?: string;
};

/** Görsel + kategori ikonlu sade yedek zemin. Görsel yüklenince ikonun üstünü kapatır. */
export function CoverImage({ uri: rawUri, categoryId, className = '', style, iconSize = 28, alt }: CoverImageProps) {
  const uri = mediaUrl(rawUri);
  const { isDark } = useTheme();
  const icon = (categories.find((c) => c.id === categoryId)?.icon || 'storefront-outline') as any;
  return (
    <View
      className={`overflow-hidden items-center justify-center ${isDark ? 'bg-ink-800' : 'bg-ink-100'} ${className}`}
      style={style}
    >
      <Ionicons name={icon} size={iconSize} color={isDark ? '#4E463E' : '#CBC1B4'} />
      {uri ? (
        <Image
          source={{ uri }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          contentFit="cover"
          transition={250}
          accessibilityIgnoresInvertColors
          accessible={Boolean(alt)}
          accessibilityLabel={alt}
          alt={alt}
        />
      ) : null}
    </View>
  );
}
