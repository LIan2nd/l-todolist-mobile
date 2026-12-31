import { useEffect, useMemo, useState } from 'react';
import { AppState, useColorScheme } from 'react-native';

import { useTodoStore } from '../store/useTodoStore.ts';
import { resolveTheme } from './tokens.ts';

export function useAppTheme() {
  const preference = useTodoStore((state) => state.theme);
  const colorScheme = useColorScheme();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!preference.startsWith('seasonal-')) return undefined;
    const refresh = () => setNow(new Date());
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timer = setTimeout(refresh, Math.max(50, midnight.getTime() - Date.now()));
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [now, preference]);

  const resolved = useMemo(
    () => resolveTheme(preference, colorScheme, now),
    [colorScheme, now, preference],
  );

  return { preference, ...resolved };
}
