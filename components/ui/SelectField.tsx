import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';
import { tt } from '@/utils/i18n';

type Props = {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  placeholder?: string;
  /** Erişilebilirlik ve arama kutusu için alan adı, ör. "İl" */
  label: string;
};

/**
 * Uzun listeler (81 il, ilçeler) için açılır seçim alanı. Liste açılınca yerinde genişler
 * (üstteki öğeleri örtmez); 12'den fazla seçenek varsa arama kutusu çıkar.
 */
export function SelectField({ value, options, onChange, placeholder = tt("Seç"), label }: Props) {
  const { isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    return q ? options.filter((o) => o.toLocaleLowerCase('tr-TR').includes(q)) : options;
  }, [options, query]);

  const border = isDark ? 'border-ink-700' : 'border-ink-300';
  const text = isDark ? 'text-white' : 'text-ink-950';
  const muted = isDark ? 'text-ink-400' : 'text-ink-500';

  return (
    <View>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        accessibilityState={{ expanded: open }}
        className={`h-12 rounded-lg border px-4 flex-row items-center ${isDark ? 'bg-ink-900' : 'bg-white'} ${border}`}
      >
        <Text className={`flex-1 text-[15px] ${value ? text : muted}`} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={isDark ? '#CBC1B4' : '#655C52'} />
      </Pressable>
      {open ? (
        <View className={`mt-1.5 rounded-lg border ${isDark ? 'bg-ink-900' : 'bg-white'} ${border}`}>
          {options.length > 12 ? (
            <View className={`flex-row items-center px-3 border-b ${isDark ? 'border-ink-800' : 'border-ink-200'}`}>
              <Ionicons name="search" size={15} color={isDark ? '#8C8276' : '#655C52'} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={tt("{0} ara", label)}
                placeholderTextColor="#8C8276"
                accessibilityLabel={tt("{0} ara", label)}
                autoFocus
                className={`flex-1 h-11 ml-2 text-[15px] ${text}`}
                style={{ outlineStyle: 'none' } as any}
              />
            </View>
          ) : null}
          <ScrollView style={{ maxHeight: 240 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            {shown.length === 0 ? <Text className={`px-4 py-3 text-sm ${muted}`}>{tt("Sonuç yok")}</Text> : null}
            {shown.map((o) => {
              const on = o === value;
              return (
                <Pressable
                  key={o}
                  onPress={() => {
                    onChange(o);
                    setOpen(false);
                    setQuery('');
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  className={`px-4 py-2.5 flex-row items-center justify-between ${isDark ? 'hover:bg-ink-800' : 'hover:bg-ink-50'}`}
                >
                  <Text className={`text-[15px] ${on ? `font-semibold ${text}` : isDark ? 'text-ink-200' : 'text-ink-700'}`}>{o}</Text>
                  {on ? <Ionicons name="checkmark" size={16} color="#C2410C" /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}
