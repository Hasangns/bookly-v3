import React, { createContext, useContext, useState, useRef, useCallback } from 'react';
import { Animated, Modal, Platform, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { tt } from '@/utils/i18n';

export type FeedbackVariant = 'success' | 'error' | 'warning' | 'info';

export interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export interface DialogOptions {
  title: string;
  message?: string;
  variant?: FeedbackVariant;
  buttons?: DialogButton[];
}

interface ToastState {
  id: number;
  title: string;
  message?: string;
  variant: FeedbackVariant;
}

interface FeedbackContextType {
  showToast: (title: string, message?: string, variant?: FeedbackVariant) => void;
  showDialog: (options: DialogOptions) => void;
}

const FeedbackContext = createContext<FeedbackContextType | undefined>(undefined);

const VARIANT_META: Record<FeedbackVariant, { icon: keyof typeof Ionicons.glyphMap; color: string; bgDark: string; bgLight: string; borderDark: string; borderLight: string }> = {
  success: {
    icon: 'checkmark-circle',
    color: '#10B981',
    bgDark: 'bg-emerald-950/95',
    bgLight: 'bg-white',
    borderDark: 'border-emerald-700',
    borderLight: 'border-emerald-300',
  },
  error: {
    icon: 'alert-circle',
    color: '#F43F5E',
    bgDark: 'bg-rose-950/95',
    bgLight: 'bg-white',
    borderDark: 'border-rose-700',
    borderLight: 'border-rose-300',
  },
  warning: {
    icon: 'warning',
    color: '#F59E0B',
    bgDark: 'bg-amber-950/95',
    bgLight: 'bg-white',
    borderDark: 'border-amber-700',
    borderLight: 'border-amber-300',
  },
  info: {
    icon: 'information-circle',
    color: '#DC5A1E',
    bgDark: 'bg-ink-900',
    bgLight: 'bg-white',
    borderDark: 'border-brand-700',
    borderLight: 'border-brand-200',
  },
};

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const { isDark } = useTheme();
  const [toast, setToast] = useState<ToastState | null>(null);
  const [dialog, setDialog] = useState<DialogOptions | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastAnim = useRef(new Animated.Value(-80)).current;
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const dialogScale = useRef(new Animated.Value(0.92)).current;

  const useNative = Platform.OS !== 'web';

  const hideToast = useCallback(() => {
    Animated.parallel([
      Animated.timing(toastAnim, { toValue: -80, duration: 200, useNativeDriver: useNative }),
      Animated.timing(toastOpacity, { toValue: 0, duration: 200, useNativeDriver: useNative }),
    ]).start(() => setToast(null));
  }, [toastAnim, toastOpacity, useNative]);

  const showToast = useCallback(
    (title: string, message?: string, variant: FeedbackVariant = 'success') => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), title, message, variant });
      toastAnim.setValue(-60);
      toastOpacity.setValue(0);
      Animated.parallel([
        Animated.spring(toastAnim, { toValue: 0, tension: 90, friction: 12, useNativeDriver: useNative }),
        Animated.timing(toastOpacity, { toValue: 1, duration: 220, useNativeDriver: useNative }),
      ]).start();

      toastTimerRef.current = setTimeout(() => {
        hideToast();
      }, 3200);
    },
    [hideToast, toastAnim, toastOpacity, useNative]
  );

  const showDialog = useCallback(
    (options: DialogOptions) => {
      setDialog(options);
      dialogScale.setValue(0.92);
      Animated.spring(dialogScale, {
        toValue: 1,
        tension: 120,
        friction: 12,
        useNativeDriver: useNative,
      }).start();
    },
    [dialogScale, useNative]
  );

  const handleDialogButtonPress = (btn?: DialogButton) => {
    const callback = btn?.onPress;
    setDialog(null);
    if (callback) {
      setTimeout(callback, 40);
    }
  };

  const toastMeta = toast ? VARIANT_META[toast.variant] : VARIANT_META.info;
  const dialogMeta = dialog ? VARIANT_META[dialog.variant || 'info'] : VARIANT_META.info;
  const dialogButtons: DialogButton[] =
    dialog?.buttons && dialog.buttons.length > 0
      ? dialog.buttons
      : [{ text: tt("Tamam"), style: 'default' }];

  return (
    <FeedbackContext.Provider value={{ showToast, showDialog }}>
      {children}

      {/* FLOATING TOAST NOTIFICATION */}
      {toast && (
        <View
          style={{ position: 'absolute', top: 16, left: 16, right: 16, zIndex: 9999, alignItems: 'center', pointerEvents: 'box-none' as any }}
        >
          <Animated.View
            style={{
              transform: [{ translateY: toastAnim }],
              opacity: toastOpacity,
              maxWidth: 460,
              width: '100%',
            }}
          >
            <Pressable
              onPress={hideToast}
              className={`rounded-2xl p-3.5 border shadow-lg flex-row items-center ${
                isDark
                  ? `${toastMeta.bgDark} ${toastMeta.borderDark}`
                  : `${toastMeta.bgLight} ${toastMeta.borderLight}`
              }`}
            >
              <Ionicons name={toastMeta.icon} size={22} color={toastMeta.color} />
              <View className="flex-1 ml-3">
                <Text className={`text-xs font-bold ${isDark ? 'text-white' : 'text-ink-900'}`}>
                  {toast.title}
                </Text>
                {toast.message ? (
                  <Text className={`text-[11px] mt-0.5 leading-4 ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>
                    {toast.message}
                  </Text>
                ) : null}
              </View>
              <Ionicons name="close" size={16} color={isDark ? '#8C8276' : '#655C52'} />
            </Pressable>
          </Animated.View>
        </View>
      )}

      {/* CROSS-PLATFORM DIALOG MODAL */}
      <Modal
        visible={!!dialog}
        transparent
        animationType="fade"
        onRequestClose={() => setDialog(null)}
      >
        {/* Odağı sahneye al: arka plan kararır ve (web'de) bulanıklaşır, dışarı tıklamak vazgeç sayılır */}
        <View
          className="flex-1 items-center justify-center p-5"
          style={{ backgroundColor: 'rgba(2,6,23,0.55)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' } as any}
        >
          <Pressable
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            accessibilityLabel={tt("Kapat")}
            onPress={() => {
              const cancelBtn = dialogButtons.find((b) => b.style === 'cancel');
              if (cancelBtn) handleDialogButtonPress(cancelBtn);
            }}
          />
          <Animated.View
            accessibilityRole={'alertdialog' as any}
            accessibilityViewIsModal
            style={{ transform: [{ scale: dialogScale }], maxWidth: 420, width: '100%' }}
            className={`rounded-3xl p-6 border shadow-xl ${
              isDark ? 'bg-ink-900 border-ink-700' : 'bg-white border-ink-200'
            }`}
          >
            <View className="items-center mb-3">
              <View
                className={`w-12 h-12 rounded-2xl items-center justify-center mb-3 ${
                  isDark ? 'bg-ink-800' : 'bg-ink-100'
                }`}
              >
                <Ionicons name={dialogMeta.icon} size={28} color={dialogMeta.color} />
              </View>
              <Text className={`text-base font-bold text-center ${isDark ? 'text-white' : 'text-ink-900'}`}>
                {dialog?.title}
              </Text>
              {dialog?.message ? (
                <Text className={`text-xs text-center mt-2 leading-5 ${isDark ? 'text-ink-300' : 'text-ink-600'}`}>
                  {dialog.message}
                </Text>
              ) : null}
            </View>

            <View className={`mt-4 gap-2 ${dialogButtons.length === 2 ? 'flex-row' : 'flex-col'}`}>
              {dialogButtons.map((btn, idx) => {
                const isCancel = btn.style === 'cancel';
                const isDestructive = btn.style === 'destructive';
                return (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => handleDialogButtonPress(btn)}
                    accessibilityRole="button"
                    className={`${dialogButtons.length === 2 ? 'flex-1' : 'w-full'} min-h-[46px] py-3 px-4 rounded-2xl items-center justify-center ${
                      isDestructive
                        ? 'bg-rose-600'
                        : isCancel
                        ? isDark
                          ? 'bg-ink-800 border border-ink-700'
                          : 'bg-ink-100 border border-ink-200'
                        : 'bg-brand-600'
                    }`}
                  >
                    <Text
                      className={`text-sm font-bold text-center ${
                        isCancel
                          ? isDark
                            ? 'text-ink-200'
                            : 'text-ink-700'
                          : 'text-white'
                      }`}
                    >
                      {btn.text}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        </View>
      </Modal>
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error('useFeedback must be used within FeedbackProvider');
  }
  return ctx;
}
