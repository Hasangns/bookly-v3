import React, { createContext, useContext, useState } from 'react';
import { loadStoredJSON, saveStoredJSON } from '@/utils/storage';

type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const THEME_STORAGE_KEY = 'bookly_theme_v1';
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() =>
    loadStoredJSON<ThemeMode>(THEME_STORAGE_KEY, 'light')
  );

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    saveStoredJSON(THEME_STORAGE_KEY, mode);
  };

  const toggleTheme = () => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      saveStoredJSON(THEME_STORAGE_KEY, next);
      return next;
    });
  };

  const isDark = theme === 'dark';

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
