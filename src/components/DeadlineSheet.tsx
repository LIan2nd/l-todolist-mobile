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
import { applyTimeToDate, createDefaultCustomDeadline, createEndOfDayDeadline, isPastDeadline } from '../utils/todoForm.ts';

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
  const [draftDate, setDraftDate] = useState(() => value ?? createDefaultCustomDeadline());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const todayAvailable = !isPastDeadline(createEndOfDayDeadline(0));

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
    const nextDueAt = createEndOfDayDeadline(daysFromToday);
    if (isPastDeadline(nextDueAt)) {
      setErrorMessage("That hour's already behind us — pick one still ahead.");
      return;
    }
    setErrorMessage(null);
    onChange(nextDueAt);
    modalRef.current?.dismiss();
  }, [onChange]);

  const startPicker = useCallback(() => {
    const base = value !== null && !isPastDeadline(value) ? value : createDefaultCustomDeadline();
    setDraftDate(base);
    setErrorMessage(null);
    setPickerMode('date');
  }, [value]);

  const handleDateChange = useCallback((event: DateTimePickerEvent, date?: Date) => {
    if (event.type === 'dismissed' || date === undefined) {
      setPickerMode(null);
      return;
    }
    let nextDraft = applyTimeToDate(date.getTime(), draftDate);
    if (isPastDeadline(nextDraft)) {
      nextDraft = createDefaultCustomDeadline();
    }
    setDraftDate(nextDraft);
    setPickerMode('time');
  }, [draftDate]);

  const handleTimeChange = useCallback((event: DateTimePickerEvent, time?: Date) => {
    setPickerMode(null);
    if (event.type === 'dismissed' || time === undefined) return;
    const nextDueAt = applyTimeToDate(draftDate, time.getTime());
    if (isPastDeadline(nextDueAt)) {
      setErrorMessage("That hour's already behind us — pick one still ahead.");
      return;
    }
    setErrorMessage(null);
    onChange(nextDueAt);
    modalRef.current?.dismiss();
  }, [draftDate, onChange]);

  const clearDeadline = useCallback(() => {
    setErrorMessage(null);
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
      onChange={(index) => {
        setIsOpen(index >= 0);
        if (index >= 0) setErrorMessage(null);
      }}
      onDismiss={() => {
        setPickerMode(null);
        setErrorMessage(null);
      }}
    >
      <BottomSheetView style={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}>
        <Text style={styles.title}>Deadline</Text>
        {errorMessage !== null ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
        <View style={styles.options}>
          {todayAvailable ? <SheetOption label="Today" onPress={() => selectPreset(0)} colors={colors} /> : null}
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
    errorText: {
      color: colors.urgencyUrgent,
      fontFamily: fontFamily.sansMedium,
      fontSize: 13,
      lineHeight: 18,
      marginBottom: spacing.sm,
    },
    clearButton: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
    clearLabel: { color: colors.urgencyUrgent, fontFamily: fontFamily.sansMedium, fontSize: 14 },
  });
}
