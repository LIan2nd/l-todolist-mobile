import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { useTodoStore } from '../store/useTodoStore.ts';
import { resolveTheme } from './tokens.ts';

export function useAppTheme() {
  const preference = useTodoStore((state) => state.theme);
  const colorScheme = useColorScheme();
  const resolved = useMemo(
    () => resolveTheme(preference, colorScheme),
    [colorScheme, preference],
  );

  return { preference, ...resolved };
}
