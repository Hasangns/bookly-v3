import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Kullanıcı cihazında "hareketi azalt" açıksa true döner; animasyonlar bu durumda atlanır. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') {
      const mq = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : null;
      if (!mq) return;
      setReduced(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
      mq.addEventListener?.('change', onChange);
      return () => mq.removeEventListener?.('change', onChange);
    }
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

/** Web'de native driver yok; mobilde performans için açık. */
export const NATIVE_DRIVER = Platform.OS !== 'web';
