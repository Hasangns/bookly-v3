/**
 * Cross-platform safe storage helper (uses localStorage on web, in-memory fallback elsewhere).
 */
const memoryStore: Record<string, string> = {};

export function loadStoredJSON<T>(key: string, fallback: T): T {
  try {
    let raw: string | null = null;
    if (typeof window !== 'undefined' && window.localStorage) {
      raw = window.localStorage.getItem(key);
    } else if (key in memoryStore) {
      raw = memoryStore[key];
    }
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveStoredJSON<T>(key: string, value: T): void {
  try {
    const serialized = JSON.stringify(value);
    memoryStore[key] = serialized;
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, serialized);
    }
  } catch {
    // Ignore quota or serialization errors safely
  }
}

export function removeStoredKey(key: string): void {
  try {
    delete memoryStore[key];
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore safely
  }
}
