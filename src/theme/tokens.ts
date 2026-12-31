import type { ColorSchemeName } from 'react-native';

import type {
  ConcreteThemeFamily,
  SeasonId,
  ThemeFamily,
  ThemeMode,
  ThemePreference,
} from '../types/todo.ts';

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

export const springLightColors: ThemeColors = {
  bgCanvas: '#FDF5F7', bgSurface: '#FFFBFD', bgSubtle: '#F8E5EC', textPrimary: '#342129',
  textSecondary: '#735360', textMuted: '#886775', borderHairline: '#F0D6E0', inputBorderIdle: '#AC8293',
  inputBorderFocus: '#C85F82', accent: '#C85F82', accentSoft: '#F5D5E1', urgencyNormal: '#A88090',
  urgencyHigh: '#C77D32', urgencyUrgent: '#C44D58', checkboxDone: '#558B6E', toastBg: '#342129',
  toastText: '#FFFBFD', backdrop: 'rgba(52, 33, 41, 0.34)',
};

export const springDarkColors: ThemeColors = {
  bgCanvas: '#231920', bgSurface: '#2D2029', bgSubtle: '#3D2A37', textPrimary: '#FDEFF4',
  textSecondary: '#D8B4C2', textMuted: '#A88393', borderHairline: '#45303E', inputBorderIdle: '#825F6E',
  inputBorderFocus: '#F097B5', accent: '#F097B5', accentSoft: '#4A2F3F', urgencyNormal: '#A88393',
  urgencyHigh: '#F0B464', urgencyUrgent: '#F0828C', checkboxDone: '#7EC49E', toastBg: '#FDEFF4',
  toastText: '#231920', backdrop: 'rgba(15, 9, 13, 0.64)',
};

export const summerLightColors: ThemeColors = {
  bgCanvas: '#F2F8FB', bgSurface: '#FAFDFF', bgSubtle: '#DCECF5', textPrimary: '#1B303D',
  textSecondary: '#506B7B', textMuted: '#658090', borderHairline: '#CEE2EE', inputBorderIdle: '#6D90A3',
  inputBorderFocus: '#2B7A9B', accent: '#2B7A9B', accentSoft: '#CBE4F0', urgencyNormal: '#6D90A3',
  urgencyHigh: '#C9822B', urgencyUrgent: '#C4514E', checkboxDone: '#3D8A70', toastBg: '#1B303D',
  toastText: '#FAFDFF', backdrop: 'rgba(27, 48, 61, 0.33)',
};

export const summerDarkColors: ThemeColors = {
  bgCanvas: '#14222B', bgSurface: '#1B2D38', bgSubtle: '#253D4B', textPrimary: '#EAF6FC',
  textSecondary: '#A9C9D9', textMuted: '#7B9FB2', borderHairline: '#2A4554', inputBorderIdle: '#54788C',
  inputBorderFocus: '#6EC3E6', accent: '#6EC3E6', accentSoft: '#244354', urgencyNormal: '#7B9FB2',
  urgencyHigh: '#F2BD5C', urgencyUrgent: '#EF8480', checkboxDone: '#72C7A8', toastBg: '#EAF6FC',
  toastText: '#14222B', backdrop: 'rgba(7, 15, 20, 0.64)',
};

export const autumnLightColors: ThemeColors = {
  bgCanvas: '#FBF3E8', bgSurface: '#FFFAF2', bgSubtle: '#F4E1C8', textPrimary: '#382417',
  textSecondary: '#75553E', textMuted: '#8A684F', borderHairline: '#EAD5BA', inputBorderIdle: '#A68063',
  inputBorderFocus: '#B85A28', accent: '#B85A28', accentSoft: '#F0D0B5', urgencyNormal: '#A68063',
  urgencyHigh: '#C67D1E', urgencyUrgent: '#BE4638', checkboxDone: '#628253', toastBg: '#382417',
  toastText: '#FFFAF2', backdrop: 'rgba(56, 36, 23, 0.35)',
};

export const autumnDarkColors: ThemeColors = {
  bgCanvas: '#251B14', bgSurface: '#30231A', bgSubtle: '#422F22', textPrimary: '#FBF0E2',
  textSecondary: '#D5B79B', textMuted: '#A6866A', borderHairline: '#473325', inputBorderIdle: '#82634A',
  inputBorderFocus: '#E88D55', accent: '#E88D55', accentSoft: '#4E3422', urgencyNormal: '#A6866A',
  urgencyHigh: '#F0B254', urgencyUrgent: '#EE7E6E', checkboxDone: '#8AB577', toastBg: '#FBF0E2',
  toastText: '#251B14', backdrop: 'rgba(16, 10, 6, 0.65)',
};

export const winterLightColors: ThemeColors = {
  bgCanvas: '#F3F6FA', bgSurface: '#FBFCFF', bgSubtle: '#E1EAF4', textPrimary: '#1E2938',
  textSecondary: '#56687E', textMuted: '#6C7E94', borderHairline: '#D3DFEC', inputBorderIdle: '#778CA6',
  inputBorderFocus: '#4673A3', accent: '#4673A3', accentSoft: '#D1E0F2', urgencyNormal: '#778CA6',
  urgencyHigh: '#C47E2C', urgencyUrgent: '#C25158', checkboxDone: '#48806B', toastBg: '#1E2938',
  toastText: '#FBFCFF', backdrop: 'rgba(30, 41, 56, 0.34)',
};

export const winterDarkColors: ThemeColors = {
  bgCanvas: '#141B26', bgSurface: '#1B2433', bgSubtle: '#263347', textPrimary: '#EDF3FC',
  textSecondary: '#ADC0D9', textMuted: '#7E94B0', borderHairline: '#2B3A50', inputBorderIdle: '#576D8A',
  inputBorderFocus: '#85B4E8', accent: '#85B4E8', accentSoft: '#293B54', urgencyNormal: '#7E94B0',
  urgencyHigh: '#EEB45E', urgencyUrgent: '#EE828A', checkboxDone: '#79BEA4', toastBg: '#EDF3FC',
  toastText: '#141B26', backdrop: 'rgba(7, 11, 18, 0.66)',
};

export const lightColors = peachLightColors;
export const darkColors = peachDarkColors;

export type ResolvedThemeId = `${ConcreteThemeFamily}-${Exclude<ThemeMode, 'system'>}`;

export interface ResolvedTheme {
  id: ResolvedThemeId;
  family: ConcreteThemeFamily;
  season: SeasonId | null;
  isAutoSeason: boolean;
  label: string;
  isDark: boolean;
  colors: ThemeColors;
}

export const seasonLabels: Record<SeasonId, { label: string; subtitle: string; swatches: readonly [string, string] }> = {
  spring: { label: 'Spring', subtitle: 'Sakura blossom', swatches: [springLightColors.accent, springDarkColors.accent] },
  summer: { label: 'Summer', subtitle: 'Sunlit breeze', swatches: [summerLightColors.accent, summerDarkColors.accent] },
  autumn: { label: 'Autumn', subtitle: 'Harvest foliage', swatches: [autumnLightColors.accent, autumnDarkColors.accent] },
  winter: { label: 'Winter', subtitle: 'Alpine snowfall', swatches: [winterLightColors.accent, winterDarkColors.accent] },
};

export function getSeasonForDate(date = new Date()): SeasonId {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if (month >= 8 && month <= 10) return 'autumn';
  return 'winter';
}

const THEMES: Record<ResolvedThemeId, Omit<ResolvedTheme, 'isAutoSeason'>> = {
  'peach-light': { id: 'peach-light', family: 'peach', season: null, label: 'Peach Light', isDark: false, colors: peachLightColors },
  'peach-dark': { id: 'peach-dark', family: 'peach', season: null, label: 'Peach Dark', isDark: true, colors: peachDarkColors },
  'mint-light': { id: 'mint-light', family: 'mint', season: null, label: 'Mint Light', isDark: false, colors: mintLightColors },
  'mint-dark': { id: 'mint-dark', family: 'mint', season: null, label: 'Mint Dark', isDark: true, colors: mintDarkColors },
  'spring-light': { id: 'spring-light', family: 'spring', season: 'spring', label: 'Spring Light', isDark: false, colors: springLightColors },
  'spring-dark': { id: 'spring-dark', family: 'spring', season: 'spring', label: 'Spring Dark', isDark: true, colors: springDarkColors },
  'summer-light': { id: 'summer-light', family: 'summer', season: 'summer', label: 'Summer Light', isDark: false, colors: summerLightColors },
  'summer-dark': { id: 'summer-dark', family: 'summer', season: 'summer', label: 'Summer Dark', isDark: true, colors: summerDarkColors },
  'autumn-light': { id: 'autumn-light', family: 'autumn', season: 'autumn', label: 'Autumn Light', isDark: false, colors: autumnLightColors },
  'autumn-dark': { id: 'autumn-dark', family: 'autumn', season: 'autumn', label: 'Autumn Dark', isDark: true, colors: autumnDarkColors },
  'winter-light': { id: 'winter-light', family: 'winter', season: 'winter', label: 'Winter Light', isDark: false, colors: winterLightColors },
  'winter-dark': { id: 'winter-dark', family: 'winter', season: 'winter', label: 'Winter Dark', isDark: true, colors: winterDarkColors },
};

export const classicThemeFamilies: readonly { id: 'peach' | 'mint'; label: string; swatches: readonly [string, string] }[] = [
  { id: 'peach', label: 'Peach', swatches: [peachLightColors.accent, peachDarkColors.accent] },
  { id: 'mint', label: 'Mint', swatches: [mintLightColors.accent, mintDarkColors.accent] },
];

export const seasonalThemeFamilies: readonly { id: SeasonId; label: string; subtitle: string; swatches: readonly [string, string] }[] = [
  { id: 'spring', ...seasonLabels.spring },
  { id: 'summer', ...seasonLabels.summer },
  { id: 'autumn', ...seasonLabels.autumn },
  { id: 'winter', ...seasonLabels.winter },
];

export const themeFamilies: readonly { id: ThemeFamily; label: string; swatches: readonly [string, string] }[] = [
  ...classicThemeFamilies,
  ...seasonalThemeFamilies.map(({ id, label, swatches }) => ({ id, label, swatches })),
];

export const themeModes: readonly { id: ThemeMode; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

export function getThemeFamily(preference: ThemePreference): ThemeFamily {
  if (preference.startsWith('mint-')) return 'mint';
  if (preference.startsWith('seasonal-')) return 'seasonal';
  if (preference.startsWith('spring-')) return 'spring';
  if (preference.startsWith('summer-')) return 'summer';
  if (preference.startsWith('autumn-')) return 'autumn';
  if (preference.startsWith('winter-')) return 'winter';
  return 'peach';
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

export function resolveTheme(
  preference: ThemePreference,
  colorScheme: ColorSchemeName,
  now = new Date(),
): ResolvedTheme {
  const family = getThemeFamily(preference);
  const mode = getThemeMode(preference);
  const resolvedMode = mode === 'system' ? (colorScheme === 'dark' ? 'dark' : 'light') : mode;
  const isAutoSeason = family === 'seasonal';
  const concreteFamily: ConcreteThemeFamily = isAutoSeason ? getSeasonForDate(now) : family;
  const resolvedId: ResolvedThemeId = `${concreteFamily}-${resolvedMode}`;
  return { ...THEMES[resolvedId], isAutoSeason };
}
