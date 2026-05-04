import { useState, useEffect } from 'react';
export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const [stored, setStored] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch { return initialValue; }
  });
  const setValue = (value: T) => {
    try {
      setStored(value);
      if (typeof window !== 'undefined') window.localStorage.setItem(key, JSON.stringify(value));
    } catch { /* ignore */ }
  };
  return [stored, setValue];
}
