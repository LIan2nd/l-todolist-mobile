import type { ColorSchemeName } from 'react-native';

import type { ThemeFamily, ThemeMode, ThemePreference } from '../types/todo.ts';

export const fontFamily = {
  sansRegular: 'DMSans_400Regular',
  sansMedium: 'DMSans_500Medium',
  sansSemiBold: 'DMSans_600SemiBold',
  editorialMedium: 'Lora_500Medium',
  editorialItalic: 'Lora_500Medium_Italic',
} as const;

export const typography = {
  editorialDate: { fontFamily: fontFamily.editorialMedium, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  inputText: { fontFamily: fontFamily.sansRegular, fontSize: 17, lineHeight: 24, letterSpacing: -0.1 },
  taskTitle: { fontFamily: fontFamily.sansRegular, fontSize: 16, lineHeight: 23, letterSpacing: -0.1 },
  taskCompleted: { fontFamily: fontFamily.sansRegular, fontSize: 16, lineHeight: 23, letterSpacing: -0.1 },
  sheetTitle: { fontFamily: fontFamily.editorialMedium, fontSize: 19, lineHeight: 26, letterSpacing: -0.2 },
  controlLabel: { fontFamily: fontFamily.sansMedium, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  deadlineMeta: { fontFamily: fontFamily.sansMedium, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
} as const;

export const notePaper = {
  yellow: '#F9E8AD', mint: '#CBE9D5', blue: '#CFE5F5', pink: '#F5D2DA',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radii = { md: 12, sheet: 24, pill: 999 } as const;

export const touchTargetMin = 44;

export interface ThemeColors {
  bgCanvas: string;
  bgSurface: string;
  bgSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderHairline: string;
  inputBorderIdle: string;
  inputBorderFocus: string;
  accent: string;
  accentSoft: string;
  urgencyNormal: string;
  urgencyHigh: string;
  urgencyUrgent: string;
  checkboxDone: string;
  toastBg: string;
  toastText: string;
  backdrop: string;
}

export const peachLightColors: ThemeColors = {
  bgCanvas: '#FFF4EC', bgSurface: '#FFF9F5', bgSubtle: '#FDE4D5', textPrimary: '#392620',
  textSecondary: '#76574E', textMuted: '#87675D', borderHairline: '#EFD7CC', inputBorderIdle: '#A98274',
  inputBorderFocus: '#C96E59', accent: '#C96E59', accentSoft: '#F8D3C2', urgencyNormal: '#A78377',
  urgencyHigh: '#C8792F', urgencyUrgent: '#C44F48', checkboxDone: '#5D8B72', toastBg: '#392620',
  toastText: '#FFF9F5', backdrop: 'rgba(57, 38, 32, 0.34)',
};

export const mintLightColors: ThemeColors = {
  bgCanvas: '#EFF9F3', bgSurface: '#F8FCFA', bgSubtle: '#DCEFE4', textPrimary: '#20352A',
  textSecondary: '#587064', textMuted: '#597266', borderHairline: '#D2E7DA', inputBorderIdle: '#6F927F',
  inputBorderFocus: '#4D8B68', accent: '#4D8B68', accentSoft: '#CDE8D7', urgencyNormal: '#6F927F',
  urgencyHigh: '#C78335', urgencyUrgent: '#C95555', checkboxDone: '#4D8B68', toastBg: '#20352A',
  toastText: '#F8FCFA', backdrop: 'rgba(32, 53, 42, 0.32)',
};

export const peachDarkColors: ThemeColors = {
  bgCanvas: '#2A1F1D', bgSurface: '#342724', bgSubtle: '#49332E', textPrimary: '#FFF2EA',
  textSecondary: '#D9B8AA', textMuted: '#AB877A', borderHairline: '#4A3530', inputBorderIdle: '#84645A',
  inputBorderFocus: '#F1A38C', accent: '#F1A38C', accentSoft: '#54362F', urgencyNormal: '#AB877A',
  urgencyHigh: '#F0B563', urgencyUrgent: '#F0847D', checkboxDone: '#83B79A', toastBg: '#FFF2EA',
  toastText: '#2A1F1D', backdrop: 'rgba(17, 10, 8, 0.62)',
};

export const mintDarkColors: ThemeColors = {
  bgCanvas: '#18251F', bgSurface: '#203129', bgSubtle: '#2A4135', textPrimary: '#EFFBF3',
  textSecondary: '#B4D2C1', textMuted: '#86A994', borderHairline: '#2F473A', inputBorderIdle: '#557866',
  inputBorderFocus: '#81C59A', accent: '#81C59A', accentSoft: '#31513F', urgencyNormal: '#86A994',
  urgencyHigh: '#EDB15E', urgencyUrgent: '#EF827B', checkboxDone: '#81C59A', toastBg: '#EFFBF3',
  toastText: '#18251F', backdrop: 'rgba(8, 18, 12, 0.62)',
};

export const lightColors = peachLightColors;
export const darkColors = peachDarkColors;

export type ResolvedThemeId = `${ThemeFamily}-${Exclude<ThemeMode, 'system'>}`;

export interface ResolvedTheme {
  id: ResolvedThemeId;
  label: string;
  isDark: boolean;
  colors: ThemeColors;
}

const THEMES: Record<ResolvedThemeId, ResolvedTheme> = {
  'peach-light': { id: 'peach-light', label: 'Peach Light', isDark: false, colors: peachLightColors },
  'peach-dark': { id: 'peach-dark', label: 'Peach Dark', isDark: true, colors: peachDarkColors },
  'mint-light': { id: 'mint-light', label: 'Mint Light', isDark: false, colors: mintLightColors },
  'mint-dark': { id: 'mint-dark', label: 'Mint Dark', isDark: true, colors: mintDarkColors },
};

export const themeFamilies: readonly { id: ThemeFamily; label: string; swatches: readonly [string, string] }[] = [
  { id: 'peach', label: 'Peach', swatches: [peachLightColors.accent, peachDarkColors.accent] },
  { id: 'mint', label: 'Mint', swatches: [mintLightColors.accent, mintDarkColors.accent] },
];

export const themeModes: readonly { id: ThemeMode; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

export function getThemeFamily(preference: ThemePreference): ThemeFamily {
  return preference.startsWith('mint-') ? 'mint' : 'peach';
}

export function getThemeMode(preference: ThemePreference): ThemeMode {
  if (preference.endsWith('-light')) return 'light';
  if (preference.endsWith('-dark')) return 'dark';
  return 'system';
}

export function withThemeFamily(preference: ThemePreference, family: ThemeFamily): ThemePreference {
  return `${family}-${getThemeMode(preference)}`;
}

export function withThemeMode(preference: ThemePreference, mode: ThemeMode): ThemePreference {
  return `${getThemeFamily(preference)}-${mode}`;
}

export function resolveTheme(preference: ThemePreference, colorScheme: ColorSchemeName): ResolvedTheme {
  const family = getThemeFamily(preference);
  const mode = getThemeMode(preference);
  const resolvedMode = mode === 'system' ? colorScheme === 'dark' ? 'dark' : 'light' : mode;
  const resolvedId: ResolvedThemeId = `${family}-${resolvedMode}`;
  return THEMES[resolvedId];
}
