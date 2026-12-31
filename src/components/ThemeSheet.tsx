import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { Check, Sparkles } from 'lucide-react-native';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  classicThemeFamilies,
  fontFamily,
  getSeasonForDate,
  getThemeFamily,
  getThemeMode,
  radii,
  seasonLabels,
  seasonalThemeFamilies,
  spacing,
  themeModes,
  withThemeFamily,
  withThemeMode,
  type ThemeColors,
} from '../theme/tokens.ts';
import type { ThemeFamily, ThemeMode, ThemePreference } from '../types/todo.ts';
import { SeasonGlyph } from './seasonal/SeasonalEnvironment.tsx';

export interface ThemeSheetHandle {
  present(): void;
  dismiss(): void;
}

interface ThemeSheetProps {
  colors: ThemeColors;
  value: ThemePreference;
  onChange(theme: ThemePreference): void;
}

const SEASON_ROWS = [
  [0, 1],
  [2, 3],
] as const;

export const ThemeSheet = forwardRef<ThemeSheetHandle, ThemeSheetProps>(function ThemeSheet(
  { colors, value, onChange },
  forwardedRef,
) {
  const modalRef = useRef<BottomSheetModal>(null);
  const [isOpen, setIsOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      modalRef.current?.dismiss();
      return true;
    });
    return () => subscription.remove();
  }, [isOpen]);

  useImperativeHandle(forwardedRef, () => ({
    present: () => modalRef.current?.present(),
    dismiss: () => modalRef.current?.dismiss(),
  }), []);

  const renderBackdrop = useCallback((props: BottomSheetBackdropProps) => (
    <BottomSheetBackdrop
      {...props}
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      opacity={1}
      style={[props.style, { backgroundColor: colors.backdrop }]}
    />
  ), [colors.backdrop]);

  const selectFamily = useCallback((family: ThemeFamily) => {
    onChange(withThemeFamily(value, family));
  }, [onChange, value]);

  const selectMode = useCallback((mode: ThemeMode) => {
    onChange(withThemeMode(value, mode));
  }, [onChange, value]);

  const selectedFamily = getThemeFamily(value);
  const selectedMode = getThemeMode(value);
  const liveSeason = getSeasonForDate(new Date());
  const liveMeta = seasonLabels[liveSeason];
  const isLiveSelected = selectedFamily === 'seasonal';

  return (
    <BottomSheetModal
      ref={modalRef}
      index={0}
      enableDynamicSizing
      enablePanDownToClose
      topInset={insets.top}
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.background}
      handleIndicatorStyle={styles.handle}
      onChange={(index) => setIsOpen(index >= 0)}
    >
      <BottomSheetView style={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}>
        <Text style={styles.title}>Theme</Text>

        <Text style={styles.sectionLabel}>Classic</Text>
        <View style={styles.optionRow}>
          {classicThemeFamilies.map((choice) => {
            const selected = choice.id === selectedFamily;
            return (
              <Pressable
                key={choice.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => selectFamily(choice.id)}
                style={({ pressed }) => [
                  styles.option,
                  selected && styles.optionSelected,
                  pressed && styles.optionPressed,
                ]}
              >
                <View style={styles.swatches}>
                  <View style={[styles.swatch, { backgroundColor: choice.swatches[0] }]} />
                  <View style={[styles.swatch, styles.swatchOverlap, { backgroundColor: choice.swatches[1] }]} />
                </View>
                <Text style={styles.optionLabel}>{choice.label}</Text>
                {selected ? <Check color={colors.accent} size={17} strokeWidth={2} /> : null}
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, styles.groupSpacing]}>Seasons</Text>
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: isLiveSelected }}
          onPress={() => selectFamily('seasonal')}
          style={({ pressed }) => [
            styles.liveOption,
            isLiveSelected && styles.optionSelected,
            pressed && styles.optionPressed,
          ]}
        >
          <View style={styles.liveIconWrap}>
            <SeasonGlyph season={liveSeason} size={18} color={liveMeta.swatches[0]} />
          </View>
          <View style={styles.liveCopy}>
            <View style={styles.liveTitleRow}>
              <Text style={styles.optionLabel}>Live Season</Text>
              <Sparkles size={13} strokeWidth={1.9} color={colors.accent} />
            </View>
            <Text style={styles.liveSubline}>
              Follows real-world cycle · {liveMeta.label} now
            </Text>
          </View>
          <View style={styles.swatches}>
            <View style={[styles.swatch, { backgroundColor: liveMeta.swatches[0] }]} />
            <View style={[styles.swatch, styles.swatchOverlap, { backgroundColor: liveMeta.swatches[1] }]} />
          </View>
          {isLiveSelected ? <Check color={colors.accent} size={17} strokeWidth={2} /> : null}
        </Pressable>

        <View style={styles.seasonGrid}>
          {SEASON_ROWS.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.optionRow}>
              {row.map((idx) => {
                const choice = seasonalThemeFamilies[idx]!;
                const selected = choice.id === selectedFamily;
                return (
                  <Pressable
                    key={choice.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => selectFamily(choice.id)}
                    style={({ pressed }) => [
                      styles.seasonOption,
                      selected && styles.optionSelected,
                      pressed && styles.optionPressed,
                    ]}
                  >
                    <SeasonGlyph season={choice.id} size={15} color={choice.swatches[0]} />
                    <View style={styles.seasonCopy}>
                      <Text style={styles.seasonLabel} numberOfLines={1}>
                        {choice.label}
                      </Text>
                    </View>
                    <View style={styles.swatchesSmall}>
                      <View style={[styles.swatchSmall, { backgroundColor: choice.swatches[0] }]} />
                      <View style={[styles.swatchSmall, styles.swatchSmallOverlap, { backgroundColor: choice.swatches[1] }]} />
                    </View>
                    {selected ? <Check color={colors.accent} size={15} strokeWidth={2.1} /> : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <Text style={[styles.sectionLabel, styles.groupSpacing]}>Appearance</Text>
        <View style={styles.optionRow}>
          {themeModes.map((choice) => {
            const selected = choice.id === selectedMode;
            return (
              <Pressable
                key={choice.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => selectMode(choice.id)}
                style={({ pressed }) => [
                  styles.modeOption,
                  selected && styles.optionSelected,
                  pressed && styles.optionPressed,
                ]}
              >
                <Text style={styles.modeLabel}>{choice.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
});

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    background: { backgroundColor: colors.bgSurface, borderRadius: radii.sheet },
    handle: { backgroundColor: colors.borderHairline, width: 36 },
    content: { paddingBottom: spacing.xl, paddingHorizontal: spacing.xl },
    title: {
      color: colors.textPrimary,
      fontFamily: fontFamily.editorialMedium,
      fontSize: 19,
      lineHeight: 26,
      marginBottom: spacing.md,
    },
    sectionLabel: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 12,
      lineHeight: 18,
      marginBottom: spacing.sm,
    },
    groupSpacing: { marginTop: spacing.md },
    optionRow: { flexDirection: 'row', gap: spacing.sm },
    option: {
      alignItems: 'center',
      borderRadius: radii.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderHairline,
      flex: 1,
      flexDirection: 'row',
      gap: spacing.sm,
      minHeight: 46,
      paddingHorizontal: spacing.md,
    },
    liveOption: {
      alignItems: 'center',
      borderRadius: radii.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderHairline,
      flexDirection: 'row',
      gap: 10,
      minHeight: 54,
      paddingHorizontal: spacing.md,
      paddingVertical: 9,
      marginBottom: spacing.sm,
    },
    liveIconWrap: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.bgSubtle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    liveCopy: { flex: 1 },
    liveTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    liveSubline: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansRegular,
      fontSize: 12,
      lineHeight: 16,
      marginTop: 1,
    },
    seasonGrid: { gap: spacing.sm },
    seasonOption: {
      alignItems: 'center',
      borderRadius: radii.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderHairline,
      flex: 1,
      flexDirection: 'row',
      gap: 7,
      minHeight: 44,
      paddingHorizontal: 11,
    },
    seasonCopy: { flex: 1 },
    seasonLabel: {
      color: colors.textPrimary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 14,
      lineHeight: 19,
    },
    optionSelected: {
      backgroundColor: colors.accentSoft,
      borderColor: colors.accent + '66',
    },
    optionPressed: { opacity: 0.72 },
    swatches: { flexDirection: 'row', width: 27 },
    swatch: { borderRadius: 9, height: 18, width: 18 },
    swatchOverlap: { marginLeft: -9 },
    swatchesSmall: { flexDirection: 'row', width: 22 },
    swatchSmall: { borderRadius: 7, height: 14, width: 14 },
    swatchSmallOverlap: { marginLeft: -6 },
    optionLabel: {
      color: colors.textPrimary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 15,
      lineHeight: 20,
    },
    modeOption: {
      alignItems: 'center',
      borderRadius: radii.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.borderHairline,
      flex: 1,
      justifyContent: 'center',
      minHeight: 44,
    },
    modeLabel: {
      color: colors.textPrimary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 14,
      lineHeight: 20,
    },
  });
}
