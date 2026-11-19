import React from 'react';

export interface UsePersistedStateOptions<T> {
  parse?: (raw: string) => T;
  serialize?: (value: T) => string;
}

/**
 * React state synchronized to `localStorage` with safe SSR/private-browsing fallback.
 */
export function usePersistedState<T>(
  key: string,
  defaultValue: T | (() => T),
  options?: UsePersistedStateOptions<T>
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const parseRef = React.useRef(options?.parse);
  const serializeRef = React.useRef(options?.serialize);
  parseRef.current = options?.parse;
  serializeRef.current = options?.serialize;

  const [value, setValue] = React.useState<T>(() => {
    const resolveFallback = () =>
      typeof defaultValue === 'function' ? (defaultValue as () => T)() : defaultValue;

    if (typeof localStorage === 'undefined') {
      return resolveFallback();
    }
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        if (parseRef.current) {
          return parseRef.current(raw);
        }
        return JSON.parse(raw) as T;
      }
    } catch {
      // Fallback safely when localStorage is unavailable or raw value isn't JSON
    }
    return resolveFallback();
  });

  const isFirstRenderRef = React.useRef(true);
  React.useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    if (typeof localStorage === 'undefined') return;
    try {
      const serialized = serializeRef.current
        ? serializeRef.current(value)
        : JSON.stringify(value);
      localStorage.setItem(key, serialized);
    } catch {
      // Ignore quota / private-mode storage errors
    }
  }, [key, value]);

  return [value, setValue];
}
