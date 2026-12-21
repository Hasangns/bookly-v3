import React, { useState, useRef } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { Business } from '@/types';
import { CoverImage } from '@/components/ui/CoverImage';
import { askConcierge } from '@/utils/concierge';
import { tt } from '@/utils/i18n';

interface AIChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  suggestedBusinesses?: Business[];
  mode?: 'ai' | 'rules';
  timestamp: string;
}

export default function AIAssistantScreen() {
  const router = useRouter();
  const { user, businesses, aiEnabled } = useBooking();
  const { isDark } = useTheme();
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const greetingName = user.name && user.name !== 'Misafir Kullanıcı' ? user.name : tt("Misafir");

  const [messages, setMessages] = useState<AIChatMessage[]>([
    {
      id: 'ai-init',
      sender: 'ai',
      text: tt("Merhaba {0}! Ben Bookly asistanı. Size nasıl yardımcı olabilirim? Aradığınız hizmeti, semti veya bütçenizi doğal dille yazabilirsiniz.", greetingName),
      timestamp: tt("Şimdi"),
    },
  ]);

  const quickPrompts = [
    tt("Şaşmaz sanayide periyodik yağ bakımı"),
    tt("Urla’da gün batımı akşam yemeği"),
    tt("Kadıköy’de seramik kaplama & oto yıkama"),
    tt("Tunalı’da sessiz çalışma locası ve kahve"),
    tt("Çankaya’da diş taşı temizliği & muayene"),
    tt("Yenimahalle’de kapalı halı saha rezervasyonu"),
    tt("Çankaya’da 600 TL altı saç kesimi"),
  ];

  const handleSendPrompt = (promptText?: string) => {
    const query = (promptText || inputText).trim();
    if (!query || isTyping) return;

    const userMsg: AIChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);
    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 60);

    const history = messages.map((m) => ({ sender: m.sender, text: m.text }));
    askConcierge(query, businesses, history, aiEnabled).then((result) => {
      const aiReply: AIChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: result.reply,
        suggestedBusinesses: result.businesses,
        mode: result.mode,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiReply]);
      setIsTyping(false);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    });
  };

  return (
    <SafeAreaView className={`flex-1 ${isDark ? 'bg-ink-950' : 'bg-ink-50'}`} edges={['top', 'bottom']}>
      <View
        className={`w-full self-center max-w-4xl flex-1 shadow-xs ${
          isDark ? 'bg-ink-950' : 'bg-white'
        }`}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
          <PageHeader title={tt("Asistan")} subtitle={aiEnabled ? tt("Ne istediğini yaz, sana uygun işletmeleri bulalım") : tt("Ne istediğini yaz, anahtar kelimelere göre bulalım")} />

          <ScrollView
            ref={scrollViewRef}
            className="flex-1 p-4"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          >
            {messages.map((m) => {
              const isMe = m.sender === 'user';
              return (
                <View key={m.id} className={`mb-4 ${isMe ? 'items-end' : 'items-start'}`}>
                  <View
                    className={`p-4 rounded-3xl max-w-[85%] ${
                      isMe
                        ? 'bg-brand-600 rounded-tr-none shadow-sm'
                        : isDark
                        ? 'bg-ink-900 border border-ink-800 rounded-tl-none shadow-sm'
                        : 'bg-ink-50 border border-ink-200 rounded-tl-none shadow-sm'
                    }`}
                  >
                    <Text
                      className={`text-xs leading-5 ${
                        isMe ? 'text-white font-medium' : isDark ? 'text-ink-200' : 'text-ink-800'
                      }`}
                    >
                      {m.text}
                    </Text>
                  </View>
                  <Text
                    className={`text-[9px] mt-1 px-1 ${isDark ? 'text-ink-500' : 'text-ink-500'} ${
                      isMe ? 'text-right' : 'text-left'
                    }`}
                  >
                    {m.timestamp}
                  </Text>

                  {m.suggestedBusinesses && m.suggestedBusinesses.length > 0 && (
                    <View className="w-full mt-3 gap-2.5">
                      {m.suggestedBusinesses.map((b) => (
                        <View
                          key={b.id}
                          className={`rounded-2xl p-3.5 border shadow-sm flex-row items-center ${
                            isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'
                          }`}
                        >
                          <CoverImage alt={tt("{0} fotoğrafı", b.name)} uri={b.imageUrl} categoryId={b.categoryId} className="w-16 h-16 rounded-xl mr-3" iconSize={24} />
                          <View className="flex-1">
                            <Text className={`text-xs font-bold ${isDark ? 'text-white' : 'text-ink-900'}`} numberOfLines={1}>
                              {b.name}
                            </Text>
                            <Text className={`text-[11px] mt-0.5 ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
                              {b.location}
                            </Text>
                            <View className="flex-row items-center mt-1 gap-2">
                              <Text className={`text-[10px] font-bold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                                ★ {b.reviewCount ? b.rating.toFixed(1) : tt("Yeni")}
                              </Text>
                              <Text className={`text-[10px] ${isDark ? 'text-ink-400' : 'text-ink-500'}`}>
                                {b.reviewCount ? tt("{0} değerlendirme", b.reviewCount) : ''}
                              </Text>
                            </View>
                            <View className="flex-row gap-2 mt-2">
                              <TouchableOpacity
                                onPress={() => router.push(`/business/${b.id}` as any)}
                                className={`px-2.5 py-1 rounded-lg border ${
                                  isDark ? 'bg-ink-800 border-ink-700' : 'bg-ink-100 border-ink-200'
                                }`}
                              >
                                <Text className={`text-[10px] font-bold ${isDark ? 'text-ink-300' : 'text-ink-700'}`}>
                                  {tt("Detay")}
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => router.push(`/booking/${b.id}` as any)}
                                className="px-3 py-1 bg-brand-600 rounded-lg shadow-xs"
                              >
                                <Text className="text-[10px] font-bold text-white">{tt("Randevu Al")}</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}

            {isTyping && (
              <View
                className={`p-3.5 rounded-2xl border self-start shadow-sm mb-4 ${
                  isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'
                }`}
              >
                <Text className={`text-xs font-bold italic ${isDark ? 'text-brand-400' : 'text-brand-600'}`}>
                  {tt("Uygun işletmeler aranıyor…")}
                </Text>
              </View>
            )}
          </ScrollView>

          <View className={`px-3 py-2 border-t ${isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-100'}`}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {quickPrompts.map((p, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => handleSendPrompt(p)}
                  className={`mr-2 px-3 py-1.5 rounded-full border ${
                    isDark ? 'bg-ink-800 border-ink-700' : 'bg-ink-50 border-ink-200'
                  }`}
                >
                  <Text className={`text-[11px] font-semibold ${isDark ? 'text-brand-300' : 'text-brand-700'}`}>
                    {p}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View
            className={`p-3 border-t flex-row items-center gap-2 ${
              isDark ? 'bg-ink-900 border-ink-800' : 'bg-white border-ink-200'
            }`}
          >
            <TextInput
              placeholder={tt("Ne tür bir hizmet arıyorsunuz? (Örn: Çankaya'da masaj...)")}
              placeholderTextColor={isDark ? '#655C52' : '#8C8276'}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => handleSendPrompt()}
              returnKeyType="send"
              className={`flex-1 p-3 rounded-2xl border text-xs ${
                isDark ? 'bg-ink-800 border-ink-700 text-white' : 'bg-ink-50 border-ink-200 text-ink-800'
              }`}
            />
            <TouchableOpacity
              onPress={() => handleSendPrompt()}
              disabled={!inputText.trim() || isTyping}
              className={`w-11 h-11 rounded-2xl items-center justify-center ${
                inputText.trim() && !isTyping ? 'bg-brand-600 shadow-md' : isDark ? 'bg-ink-800' : 'bg-ink-200'
              }`}
            >
              <Ionicons name="arrow-up" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}
