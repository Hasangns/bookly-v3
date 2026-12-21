import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useBooking } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { DESKTOP_MAX_WIDTH, useResponsive } from '@/hooks/useResponsive';
import { tt } from '@/utils/i18n';

export default function TabLayout() {
  const { isDark } = useTheme();
  const { isDesktop } = useResponsive();
  const { inboxUnread } = useBooking();
  // Masaüstünde gezinme üst çubuktadır (WebTopNav); ana sayfa dışındaki sekmeler ortalanır.
  const centered = isDesktop ? { width: '100%' as const, maxWidth: DESKTOP_MAX_WIDTH, alignSelf: 'center' as const } : undefined;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: isDark ? '#F08A50' : '#C2410C',
        tabBarInactiveTintColor: isDark ? '#655C52' : '#8C8276',
        sceneStyle: { backgroundColor: isDark ? '#17130F' : '#F7F3EE' },
        tabBarStyle: isDesktop ? { display: 'none' } : {
          backgroundColor: isDark ? '#1C1814' : '#ffffff',
          borderTopColor: isDark ? '#26211C' : '#E3DBD0',
          height: Platform.OS === 'ios' ? 88 : 70,
          paddingBottom: Platform.OS === 'ios' ? 28 : 12,
          paddingTop: 8,
        },
        headerShown: false,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: tt("Keşfet"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="compass-outline" size={size || 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          sceneStyle: [{ backgroundColor: isDark ? '#17130F' : '#F7F3EE' }, centered] as any,
          title: tt("Randevularım"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size || 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          sceneStyle: [{ backgroundColor: isDark ? '#17130F' : '#F7F3EE' }, centered] as any,
          title: tt("Bildirimler"),
          tabBarBadge: inboxUnread ? (inboxUnread > 9 ? '9+' : inboxUnread) : undefined,
          tabBarBadgeStyle: { backgroundColor: '#C2410C', fontSize: 10 },
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="notifications-outline" size={size || 22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          sceneStyle: [{ backgroundColor: isDark ? '#17130F' : '#F7F3EE' }, centered] as any,
          title: tt("Profil"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size || 22} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
