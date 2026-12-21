import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useBooking } from '@/context/BookingContext';
import { useFeedback } from '@/context/FeedbackContext';
import { SelectField } from '@/components/ui/SelectField';
import { useTheme } from '@/context/ThemeContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { categories, turkeyCities } from '@/data/mock';
import { tt } from '@/utils/i18n';

export default function InterestsOnboardingScreen() {
  const router = useRouter();
  const { user, userInterests, setUserInterests, updateUserProfile } = useBooking();
  const { showDialog, showToast } = useFeedback();
  const { isDark } = useTheme();

  const [selectedCity, setSelectedCity] = useState(user.city || 'Ankara');
  const availableDistricts = turkeyCities[selectedCity] || turkeyCities['Ankara'];
  const [district, setDistrict] = useState(user.district || availableDistricts[0]);

  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    userInterests.length > 0 ? userInterests : ['hair', 'restaurant', 'auto_mechanic', 'spa']
  );

  const [smsNotification, setSmsNotification] = useState(true);
  const [promoNotification, setPromoNotification] = useState(true);

  const cityList = Object.keys(turkeyCities);

  const handleCityChange = (cityName: string) => {
    setSelectedCity(cityName);
    const newDistricts = turkeyCities[cityName] || [];
    if (newDistricts.length > 0) {
      setDistrict(newDistricts[0]);
    }
  };

  const toggleInterest = (id: string) => {
    if (id === 'all') return;
    if (selectedInterests.includes(id)) {
      if (selectedInterests.length <= 1) {
        showToast(tt("Uyarı"), tt("En az bir ilgi kategorisi seçili olmalıdır."), 'warning');
        return;
      }
      setSelectedInterests(selectedInterests.filter((item) => item !== id));
    } else {
      setSelectedInterests([...selectedInterests, id]);
    }
  };

  const handleSave = () => {
    updateUserProfile({
      city: selectedCity,
      district,
    });
    setUserInterests(selectedInterests);

    showDialog({
      title: tt("Tercihler Kaydedildi!"),
      message: tt("{0} ({1}) bölgesine ve seçtiğiniz {2} kategoriye göre keşif akışınız güncellendi.", selectedCity, district, selectedInterests.length),
      variant: 'success',
      buttons: [{ text: tt("Bookly’yi Keşfet"), onPress: () => router.replace('/(tabs)') }],
    });
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`} edges={['top', 'bottom']}>
      <View className="w-full self-center max-w-4xl flex-1 relative">
        <PageHeader title={tt("İlgi Alanı Tercihleri")} />

        <ScrollView className="p-4" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
          <View className="items-center my-4">
            <View className="w-16 h-16 rounded-3xl bg-brand-600 items-center justify-center mb-3 shadow-md">
              <Ionicons name="sparkles" size={30} color="#FFFFFF" />
            </View>
            <Text className={`text-2xl font-bold text-center ${isDark ? 'text-white' : 'text-ink-900'}`}>
              {tt("Hesabınızı Kişiselleştirin")}
            </Text>
            <Text className={`text-xs text-center mt-1.5 px-4 leading-4 ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
              {tt("Türkiye genelinde restoran, kafe, oto sanayi, yıkama, klinik, spor ve kuaför randevularınızı konumunuza göre önceliklendirin.")}
            </Text>
          </View>

          <View
            className={`${
              isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'
            } rounded-3xl p-5 border mb-5 shadow-sm`}
          >
            <View className="flex-row items-center mb-3">
              <View className={`w-8 h-8 rounded-xl items-center justify-center mr-2.5 ${isDark ? 'bg-ink-800' : 'bg-ink-100'}`}>
                <Ionicons name="location" size={16} color={isDark ? '#F08A50' : '#C2410C'} />
              </View>
              <View className="flex-1">
                <Text className={`text-sm font-bold ${isDark ? 'text-white' : 'text-ink-900'}`}>
                  {tt("1. Bulunduğunuz Şehir & İlçe (Tüm Türkiye)")}
                </Text>
                <Text className={`text-[11px] ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
                  {tt("Harita ve yakındaki işletmeler için kullanılır")}
                </Text>
              </View>
            </View>

            <View className="flex-row mb-2" style={{ gap: 10 }}>
              <View className="flex-1">
                <Text className={`text-xs font-bold mb-2 ${isDark ? 'text-ink-300' : 'text-ink-700'}`}>{tt("İl")}</Text>
                <SelectField label={tt("İl")} value={selectedCity} options={cityList} onChange={handleCityChange} />
              </View>
              <View className="flex-1">
                <Text className={`text-xs font-bold mb-2 ${isDark ? 'text-ink-300' : 'text-ink-700'}`}>{tt("İlçe")}</Text>
                <SelectField label={tt("İlçe")} value={district} options={availableDistricts} onChange={setDistrict} />
              </View>
            </View>
          </View>

          <View
            className={`${
              isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'
            } rounded-3xl p-5 border mb-5 shadow-sm`}
          >
            <View className="flex-row items-center mb-3">
              <View className={`w-8 h-8 rounded-xl items-center justify-center mr-2.5 ${isDark ? 'bg-amber-950/70' : 'bg-amber-100'}`}>
                <Ionicons name="grid" size={16} color={isDark ? '#FBBF24' : '#D97706'} />
              </View>
              <View className="flex-1">
                <Text className={`text-sm font-bold ${isDark ? 'text-white' : 'text-ink-900'}`}>
                  {tt("2. İlgi Duyduğunuz Hizmet Kategorileri")}
                </Text>
                <Text className={`text-[11px] ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
                  {tt("Size özel öneri kartları bu seçimlere göre oluşur")}
                </Text>
              </View>
            </View>

            <View className="gap-2">
              {categories
                .filter((c) => c.id !== 'all')
                .map((cat) => {
                  const isSelected = selectedInterests.includes(cat.id);
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => toggleInterest(cat.id)}
                      activeOpacity={0.8}
                      className={`p-3.5 rounded-2xl border flex-row items-center justify-between ${
                        isSelected
                          ? isDark
                            ? 'bg-ink-800 border-ink-300'
                            : 'bg-ink-50 border-brand-600 shadow-xs'
                          : isDark
                          ? 'bg-ink-800 border-ink-700'
                          : 'bg-ink-50 border-ink-200'
                      }`}
                    >
                      <View className="flex-row items-center">
                        <View
                          className={`w-9 h-9 rounded-xl items-center justify-center mr-3 border ${
                            isSelected
                              ? (isDark ? 'bg-ink-600 border-ink-500' : 'bg-ink-950 border-ink-950')
                              : isDark
                              ? 'bg-ink-900 border-ink-700'
                              : 'bg-white border-ink-200'
                          }`}
                        >
                          <Ionicons
                            name={cat.icon as any}
                            size={18}
                            color={isSelected ? '#FFFFFF' : isDark ? '#8C8276' : '#655C52'}
                          />
                        </View>
                        <Text
                          className={`text-xs font-bold ${
                            isSelected
                              ? isDark
                                ? 'text-ink-200'
                                : 'text-ink-900'
                              : isDark
                              ? 'text-ink-200'
                              : 'text-ink-700'
                          }`}
                        >
                          {tt(cat.label)}
                        </Text>
                      </View>

                      <Ionicons
                        name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                        size={20}
                        color={isSelected ? (isDark ? '#F08A50' : '#C2410C') : isDark ? '#4E463E' : '#CBC1B4'}
                      />
                    </TouchableOpacity>
                  );
                })}
            </View>
          </View>

          <View
            className={`${
              isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'
            } rounded-3xl p-5 border mb-5 shadow-sm`}
          >
            <View className="flex-row items-center mb-3">
              <View className={`w-8 h-8 rounded-xl items-center justify-center mr-2.5 ${isDark ? 'bg-emerald-950/60' : 'bg-emerald-100'}`}>
                <Ionicons name="notifications" size={16} color={isDark ? '#34D399' : '#059669'} />
              </View>
              <View className="flex-1">
                <Text className={`text-sm font-bold ${isDark ? 'text-white' : 'text-ink-900'}`}>
                  {tt("3. Bildirim & Fırsat Tercihleri")}
                </Text>
                <Text className={`text-[11px] ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
                  {tt("İndirim kuponları ve randevu saatleri")}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setSmsNotification(!smsNotification)}
              className={`flex-row items-center justify-between p-3 rounded-xl border mb-2 ${
                isDark ? 'bg-ink-800 border-ink-700' : 'bg-ink-50 border-ink-200'
              }`}
            >
              <View className="flex-row items-center flex-1 mr-2">
                <Ionicons name="chatbox-ellipses-outline" size={18} color={isDark ? '#F08A50' : '#C2410C'} />
                <Text className={`text-xs font-bold ml-2 flex-1 ${isDark ? 'text-ink-200' : 'text-ink-700'}`}>
                  {tt("Randevu Öncesi SMS & WhatsApp Hatırlatıcı")}
                </Text>
              </View>
              <Ionicons
                name={smsNotification ? 'checkbox' : 'square-outline'}
                size={20}
                color={smsNotification ? (isDark ? '#F08A50' : '#C2410C') : '#8C8276'}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setPromoNotification(!promoNotification)}
              className={`flex-row items-center justify-between p-3 rounded-xl border ${
                isDark ? 'bg-ink-800 border-ink-700' : 'bg-ink-50 border-ink-200'
              }`}
            >
              <View className="flex-row items-center flex-1 mr-2">
                <Ionicons name="gift-outline" size={18} color={isDark ? '#FBBF24' : '#D97706'} />
                <Text className={`text-xs font-bold ml-2 flex-1 ${isDark ? 'text-ink-200' : 'text-ink-700'}`}>
                  {tt("Happy Hour & Doğum Günü İndirim Kuponları")}
                </Text>
              </View>
              <Ionicons
                name={promoNotification ? 'checkbox' : 'square-outline'}
                size={20}
                color={promoNotification ? (isDark ? '#FBBF24' : '#D97706') : '#8C8276'}
              />
            </TouchableOpacity>
          </View>
        </ScrollView>

        <View
          className={`absolute bottom-0 left-0 right-0 p-4 ${
            isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'
          } border-t shadow-lg`}
        >
          <TouchableOpacity
            onPress={handleSave}
            className="w-full bg-brand-600 py-3.5 rounded-2xl items-center justify-center shadow-md flex-row"
          >
            <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
            <Text className="text-white font-bold text-sm ml-2">{tt("Tercihlerimi Kaydet & Bookly'yi Başlat")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
