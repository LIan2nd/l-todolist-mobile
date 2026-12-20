import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { Check } from 'lucide-react-native';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import {
  fontFamily,
  getThemeFamily,
  getThemeMode,
  radii,
  spacing,
  themeFamilies,
  themeModes,
  withThemeFamily,
  withThemeMode,
  type ThemeColors,
} from '../theme/tokens.ts';
import type { ThemeFamily, ThemeMode, ThemePreference } from '../types/todo.ts';

export interface ThemeSheetHandle {
  present(): void;
  dismiss(): void;
}

interface ThemeSheetProps {
  colors: ThemeColors;
  value: ThemePreference;
  onChange(theme: ThemePreference): void;
}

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
    void Haptics.selectionAsync();
  }, [onChange, value]);

  const selectMode = useCallback((mode: ThemeMode) => {
    onChange(withThemeMode(value, mode));
    void Haptics.selectionAsync();
  }, [onChange, value]);

  const selectedFamily = getThemeFamily(value);
  const selectedMode = getThemeMode(value);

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
        <Text style={styles.sectionLabel}>Color</Text>
        <View style={styles.optionRow}>
          {themeFamilies.map((choice) => {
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
        <Text style={[styles.sectionLabel, styles.appearanceLabel]}>Appearance</Text>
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
      marginBottom: spacing.lg,
    },
    sectionLabel: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 12,
      lineHeight: 18,
      marginBottom: spacing.sm,
    },
    appearanceLabel: { marginTop: spacing.lg },
    optionRow: { flexDirection: 'row', gap: spacing.sm },
    option: {
      alignItems: 'center',
      borderRadius: radii.md,
      flex: 1,
      flexDirection: 'row',
      gap: spacing.sm,
      minHeight: 48,
      paddingHorizontal: spacing.md,
    },
    optionSelected: { backgroundColor: colors.accentSoft },
    optionPressed: { opacity: 0.72 },
    swatches: { flexDirection: 'row', width: 27 },
    swatch: { borderRadius: 9, height: 18, width: 18 },
    swatchOverlap: { marginLeft: -9 },
    optionLabel: {
      color: colors.textPrimary,
      flex: 1,
      fontFamily: fontFamily.sansMedium,
      fontSize: 15,
      lineHeight: 20,
    },
    modeOption: {
      alignItems: 'center',
      borderRadius: radii.md,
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
