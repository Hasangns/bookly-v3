import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { useTheme } from '@/context/ThemeContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { CoverImage } from '@/components/ui/CoverImage';
import { tt } from '@/utils/i18n';

export default function FavoritesScreen() {
  const router = useRouter();
  const { businesses, favorites, toggleFavorite } = useBooking();
  const { showToast } = useFeedback();
  const { isDark } = useTheme();

  const favoriteBusinesses = businesses.filter((b) => favorites.includes(b.id));

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`} edges={['top', 'bottom']}>
      <View className="w-full self-center max-w-5xl flex-1">
        <PageHeader title={tt("Favori İşletmelerim")} />

        <ScrollView className="p-4" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
          <View className="mb-4">
            <Text className={`text-xl font-bold ${isDark ? 'text-white' : 'text-ink-900'}`}>{tt("Favori İşletmelerim")}</Text>
            <Text className={`text-xs mt-0.5 ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
              {tt("Sık ziyaret ettiğiniz ve kaydettiğiniz stüdyolar (")}{favoriteBusinesses.length})
            </Text>
          </View>

          {favoriteBusinesses.length === 0 ? (
            <View
              className={`py-16 items-center justify-center rounded-3xl border border-dashed ${
                isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-300'
              }`}
            >
              <View className={`w-16 h-16 rounded-full items-center justify-center mb-3 ${isDark ? 'bg-rose-950/60' : 'bg-rose-50'}`}>
                <Ionicons name="heart-outline" size={32} color="#E11D48" />
              </View>
              <Text className={`text-base font-bold ${isDark ? 'text-white' : 'text-ink-800'}`}>{tt("Henüz favoriniz yok")}</Text>
              <Text className={`text-xs text-center mt-1 px-8 ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
                {tt("Keşfet veya harita ekranında beğendiğiniz işletmeleri kalp simgesine basarak buraya ekleyebilirsiniz.")}
              </Text>
              <TouchableOpacity onPress={() => router.push('/' as any)} className="mt-4 px-5 py-2.5 bg-brand-600 rounded-xl">
                <Text className="text-white text-xs font-bold">{tt("Hizmetleri Keşfet")}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="flex-row flex-wrap -mx-2">
              {favoriteBusinesses.map((b) => (
                <View key={b.id} className="w-full p-2">
                  <View
                    className={`rounded-3xl p-4 border shadow-sm h-full justify-between ${
                      isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'
                    }`}
                  >
                    <View className="flex-row items-center">
                      <CoverImage alt={tt("{0} fotoğrafı", b.name)} uri={b.imageUrl} categoryId={b.categoryId} className="w-16 h-16 rounded-2xl mr-3" iconSize={24} />
                      <View className="flex-1">
                        <Text className={`text-sm font-bold ${isDark ? 'text-white' : 'text-ink-900'}`} numberOfLines={1}>
                          {b.name}
                        </Text>
                        <Text className={`text-xs mt-0.5 ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
                          {b.location}
                        </Text>
                        <View className="flex-row items-center mt-1.5 gap-2">
                          <View
                            className={`flex-row items-center px-2 py-0.5 rounded-md border ${
                              isDark ? 'bg-amber-950/60 border-amber-800' : 'bg-amber-50 border-amber-200'
                            }`}
                          >
                            <Ionicons name="star" size={11} color="#F59E0B" />
                            <Text className={`text-[10px] font-bold ml-1 ${isDark ? 'text-amber-300' : 'text-amber-900'}`}>
                              {b.rating.toFixed(1)}
                            </Text>
                          </View>
                          <Text className={`text-[11px] font-bold ${isDark ? 'text-brand-400' : 'text-brand-600'}`}>
                            {b.priceRange}
                          </Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() => {
                          toggleFavorite(b.id);
                          showToast(tt("Favorilerden Çıkarıldı"), b.name, 'info');
                        }}
                        className="p-2"
                      >
                        <Ionicons name="heart" size={22} color="#E11D48" />
                      </TouchableOpacity>
                    </View>

                    <View className={`mt-3 pt-2.5 border-t flex-row gap-2 ${isDark ? 'border-ink-800' : 'border-ink-100'}`}>
                      <TouchableOpacity
                        onPress={() => router.push(`/business/${b.id}` as any)}
                        className={`flex-1 py-2 rounded-xl items-center border ${
                          isDark ? 'bg-ink-800 border-ink-700' : 'bg-ink-100 border-ink-200'
                        }`}
                      >
                        <Text className={`text-xs font-bold ${isDark ? 'text-ink-200' : 'text-ink-700'}`}>{tt("Detay")}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => router.push(`/booking/${b.id}` as any)}
                        className="flex-1 py-2 bg-brand-600 rounded-xl items-center shadow-sm"
                      >
                        <Text className="text-xs font-bold text-white">{tt("Randevu Al")}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
