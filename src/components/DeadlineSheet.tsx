import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fontFamily, radii, spacing, type ThemeColors } from '../theme/tokens.ts';
import { applyTimeToDate, createEndOfDayDeadline } from '../utils/todoForm.ts';

interface DeadlineSheetProps {
  colors: ThemeColors;
  value: number | null;
  onChange(value: number | null): void;
}

type PickerMode = 'date' | 'time' | null;

export const DeadlineSheet = forwardRef<BottomSheetModal, DeadlineSheetProps>(function DeadlineSheet(
  { colors, value, onChange },
  forwardedRef,
) {
  const modalRef = useRef<BottomSheetModal>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [pickerMode, setPickerMode] = useState<PickerMode>(null);
  const [draftDate, setDraftDate] = useState(value ?? Date.now());
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);

  useImperativeHandle(forwardedRef, () => modalRef.current as BottomSheetModal, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      modalRef.current?.dismiss();
      return true;
    });
    return () => subscription.remove();
  }, [isOpen]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={1}
        style={[props.style, { backgroundColor: colors.backdrop }]}
      />
    ),
    [colors.backdrop],
  );

  const selectPreset = useCallback((daysFromToday: number) => {
    onChange(createEndOfDayDeadline(daysFromToday));
    modalRef.current?.dismiss();
  }, [onChange]);

  const startPicker = useCallback(() => {
    setDraftDate(value ?? Date.now());
    setPickerMode('date');
  }, [value]);

  const handleDateChange = useCallback((event: DateTimePickerEvent, date?: Date) => {
    if (event.type === 'dismissed' || date === undefined) {
      setPickerMode(null);
      return;
    }
    setDraftDate(date.getTime());
    setPickerMode('time');
  }, []);

  const handleTimeChange = useCallback((event: DateTimePickerEvent, time?: Date) => {
    setPickerMode(null);
    if (event.type === 'dismissed' || time === undefined) return;
    onChange(applyTimeToDate(draftDate, time.getTime()));
    modalRef.current?.dismiss();
  }, [draftDate, onChange]);

  const clearDeadline = useCallback(() => {
    onChange(null);
    modalRef.current?.dismiss();
  }, [onChange]);

  return (
    <BottomSheetModal
      ref={modalRef}
      stackBehavior="push"
      index={0}
      enableDynamicSizing
      enablePanDownToClose
      topInset={insets.top}
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.background}
      handleIndicatorStyle={styles.handle}
      onChange={(index) => setIsOpen(index >= 0)}
      onDismiss={() => setPickerMode(null)}
    >
      <BottomSheetView style={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}>
        <Text style={styles.title}>Deadline</Text>
        <View style={styles.options}>
          <SheetOption label="Today" onPress={() => selectPreset(0)} colors={colors} />
          <SheetOption label="Tomorrow" onPress={() => selectPreset(1)} colors={colors} />
          <SheetOption label="Pick Date & Time" onPress={startPicker} colors={colors} />
          {value !== null ? (
            <Pressable accessibilityRole="button" onPress={clearDeadline} style={styles.clearButton}>
              <Text style={styles.clearLabel}>Clear</Text>
            </Pressable>
          ) : null}
        </View>
        {pickerMode === 'date' ? (
          <DateTimePicker value={new Date(draftDate)} mode="date" minimumDate={new Date()} onChange={handleDateChange} />
        ) : null}
        {pickerMode === 'time' ? (
          <DateTimePicker value={new Date(draftDate)} mode="time" onChange={handleTimeChange} />
        ) : null}
      </BottomSheetView>
    </BottomSheetModal>
  );
});

interface SheetOptionProps {
  label: string;
  colors: ThemeColors;
  onPress(): void;
}

function SheetOption({ label, colors, onPress }: SheetOptionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [stylesBase.option, { backgroundColor: pressed ? colors.borderHairline : colors.bgSubtle }]}
    >
      <Text style={[stylesBase.optionLabel, { color: colors.textPrimary }]}>{label}</Text>
    </Pressable>
  );
}

const stylesBase = StyleSheet.create({
  option: {
    minHeight: 48,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  optionLabel: {
    fontFamily: fontFamily.sansMedium,
    fontSize: 15,
    lineHeight: 20,
  },
});

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    background: { backgroundColor: colors.bgSurface, borderRadius: radii.sheet },
    handle: { backgroundColor: colors.borderHairline, width: 36 },
    content: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl },
    title: {
      color: colors.textPrimary,
      fontFamily: fontFamily.editorialMedium,
      fontSize: 19,
      lineHeight: 26,
      letterSpacing: -0.2,
      marginBottom: spacing.lg,
    },
    options: { gap: spacing.sm },
    clearButton: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
    clearLabel: { color: colors.urgencyUrgent, fontFamily: fontFamily.sansMedium, fontSize: 14 },
  });
}
