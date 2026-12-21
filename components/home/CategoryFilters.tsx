import React, { useRef, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, View, Platform } from 'react-native';

import { categories } from '@/data/mock';
import type { CategoryId } from '@/types';
import { useTheme } from '@/context/ThemeContext';
import { PillGlide } from '@/components/motion/PillGlide';
import { tt } from '@/utils/i18n';

type CategoryFiltersProps = {
  selectedId: CategoryId;
  onSelect: (id: CategoryId) => void;
};

export function CategoryFilters({ selectedId, onSelect }: CategoryFiltersProps) {
  const { isDark } = useTheme();
  const scrollRef = useRef<ScrollView>(null);

  // Web'de fare tekerleğiyle yatay kaydırma
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const handleWheel = (e: any) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        e.currentTarget.scrollLeft += e.deltaY;
      }
    };
    const domNode = (scrollRef.current as any)?.getScrollableNode?.() || (scrollRef.current as any);
    if (domNode?.addEventListener) {
      domNode.addEventListener('wheel', handleWheel, { passive: false });
      return () => domNode.removeEventListener('wheel', handleWheel);
    }
  }, []);

  return (
    <View className="pb-2">
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="px-4 gap-2 py-1"
      >
        <PillGlide
          items={categories.map((c) => ({
            id: c.id,
            label: tt(c.label),
            icon: (active: boolean) => (
              <Ionicons name={c.icon as any} size={15} color={active ? (isDark ? '#17130F' : '#FFFFFF') : isDark ? '#A39A8E' : '#655C52'} />
            ),
          }))}
          selectedId={selectedId}
          onSelect={(id) => onSelect(id as CategoryId)}
          isDark={isDark}
          accessibilityLabel={tt("Kategoriler")}
        />
      </ScrollView>
    </View>
  );
}
