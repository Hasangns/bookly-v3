import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BeforeAfterItem } from '@/types';
import { useTheme } from '@/context/ThemeContext';
import { tt } from '@/utils/i18n';

interface BeforeAfterShowcaseProps {
  items: BeforeAfterItem[];
}

export function BeforeAfterShowcase({ items }: BeforeAfterShowcaseProps) {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<{ [key: string]: 'after' | 'before' }>({});

  if (!items || items.length === 0) return null;

  return (
    <View
      className={`my-4 rounded-3xl p-5 border shadow-sm ${
        isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'
      }`}
    >
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center">
          <View
            className={`w-8 h-8 rounded-xl items-center justify-center mr-2.5 ${
              isDark ? 'bg-ink-950/80' : 'bg-ink-100'
            }`}
          >
            <Ionicons name="images" size={16} color={isDark ? '#CBC1B4' : '#383129'} />
          </View>
          <View>
            <Text className={`text-sm font-bold ${isDark ? 'text-white' : 'text-ink-900'}`}>
              {tt("Dönüşüm & Önce / Sonra Vitrini")}
            </Text>
            <Text className={`text-[11px] ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
              {tt("Gerçek müşteri sonuçları ve tasarım kalitesi")}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
        {items.map((item) => {
          const currentView = activeTab[item.id] || 'after';
          const isAfter = currentView === 'after';

          return (
            <View
              key={item.id}
              className={`w-72 mr-4 rounded-2xl border overflow-hidden shadow-xs ${
                isDark ? 'bg-ink-950 border-ink-800' : 'bg-ink-50 border-ink-200'
              }`}
            >
              <View className={`h-44 w-full relative ${isDark ? 'bg-ink-800' : 'bg-ink-200'}`}>
                <Image
                  source={{ uri: isAfter ? item.afterImage : item.beforeImage }}
                  className="w-full h-full"
                  resizeMode="cover"
                />

                <View
                  className={`absolute top-3 left-3 px-3 py-1 rounded-full shadow-md ${
                    isAfter ? 'bg-emerald-600' : 'bg-ink-800'
                  }`}
                >
                  <Text className="text-[11px] font-bold text-white">
                    {isAfter ? tt("Sonrası (After)") : tt("Öncesi (Before)")}
                  </Text>
                </View>

                <View className="absolute bottom-2.5 right-2.5 bg-black/70 rounded-full p-1 flex-row gap-1">
                  <TouchableOpacity
                    onPress={() => setActiveTab((prev) => ({ ...prev, [item.id]: 'before' }))}
                    className={`px-2.5 py-1 rounded-full ${!isAfter ? 'bg-white' : ''}`}
                  >
                    <Text className={`text-[10px] font-bold ${!isAfter ? 'text-ink-900' : 'text-white'}`}>
                      {tt("Öncesi")}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setActiveTab((prev) => ({ ...prev, [item.id]: 'after' }))}
                    className={`px-2.5 py-1 rounded-full ${isAfter ? 'bg-brand-600' : ''}`}
                  >
                    <Text className="text-[10px] font-bold text-white">{tt("Sonrası")}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View className="p-3.5">
                <Text className={`text-xs font-bold ${isDark ? 'text-white' : 'text-ink-900'}`}>
                  {item.title}
                </Text>
                <Text className={`text-[11px] mt-1 leading-4 ${isDark ? 'text-ink-400' : 'text-ink-600'}`}>
                  {item.description}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
