import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { fontFamily, radii, type ThemeColors } from '../../theme/tokens.ts';
import { useAppTheme } from '../../theme/useAppTheme.ts';
import { months, yearPageStart } from '../../utils/calendarGrid.ts';
import { calendarEaseOut } from './calendarMotion.ts';

interface CalendarMonthYearPickerProps {
  visible: boolean;
  topOffset: number;
  mode: 'month' | 'year';
  selected: Date;
  now: Date;
  onChangeMode(mode: 'month' | 'year'): void;
  onSelectMonthYear(month: number, year: number): void;
  onRequestClose(): void;
  onClosed(): void;
}

const MONTH_ROW_STARTS = [0, 2, 4, 6, 8, 10] as const;
const YEAR_ROW_STARTS = [0, 3, 6, 9] as const;

export function CalendarMonthYearPicker({
  visible,
  topOffset,
  mode,
  selected,
  now,
  onChangeMode,
  onSelectMonthYear,
  onRequestClose,
  onClosed,
}: CalendarMonthYearPickerProps) {
  const { colors } = useAppTheme();
  const reduced = useReducedMotion();
  const [draftYear, setDraftYear] = useState(() => selected.getFullYear());
  const [pageStart, setPageStart] = useState(() => yearPageStart(selected.getFullYear()));
  const progress = useSharedValue(0);
  const latestOnClosedRef = useRef(onClosed);
  latestOnClosedRef.current = onClosed;

  const notifyClosed = useCallback(() => {
    latestOnClosedRef.current();
  }, []);

  useEffect(() => {
    if (visible) {
      const year = selected.getFullYear();
      setDraftYear(year);
      setPageStart(yearPageStart(year));
    }
  }, [visible, selected]);

  useEffect(() => {
    if (visible) {
      progress.set(
        withTiming(1, {
          duration: reduced ? 0 : 195,
          easing: calendarEaseOut,
        }),
      );
    } else if (reduced) {
      progress.set(0);
      notifyClosed();
    } else {
      progress.set(
        withTiming(
          0,
          {
            duration: 155,
            easing: calendarEaseOut,
          },
          (finished) => {
            if (finished) scheduleOnRN(notifyClosed);
          },
        ),
      );
    }
  }, [visible, reduced, progress, notifyClosed]);

  const cardAnimatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (reduced) {
      return { opacity: p };
    }
    return {
      opacity: p,
      transform: [{ translateY: (1 - p) * 8 }, { scale: 0.965 + 0.035 * p }],
    };
  });

  const selectedMonth = selected.getMonth();
  const selectedYear = selected.getFullYear();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityViewIsModal={visible}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onRequestClose}
        accessibilityRole="button"
        accessibilityLabel="Close month and year picker"
      />
      <View pointerEvents="none" style={{ height: topOffset, flexShrink: 1 }} />
      <View pointerEvents="box-none" style={styles.stageViewport}>
        <Animated.View
          needsOffscreenAlphaCompositing
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
            cardAnimatedStyle,
          ]}
        >
          <View style={styles.header}>
            <View style={styles.tabs}>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === 'month' }}
                onPress={() => onChangeMode('month')}
                style={({ pressed }) => [
                  styles.tab,
                  mode === 'month' && { backgroundColor: colors.accentSoft },
                  pressed && { opacity: 0.78 },
                ]}
              >
                <Text style={[styles.monthTabLabel, { color: colors.textPrimary }]}>
                  {months[selectedMonth]}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === 'year' }}
                onPress={() => onChangeMode('year')}
                style={({ pressed }) => [
                  styles.tab,
                  mode === 'year' && { backgroundColor: colors.accentSoft },
                  pressed && { opacity: 0.78 },
                ]}
              >
                <Text style={[styles.yearTabLabel, { color: colors.textPrimary }]}>
                  {draftYear}
                </Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={6}
              onPress={onRequestClose}
              style={styles.closeButton}
            >
              <X strokeWidth={1.75} color={colors.textSecondary} size={20} />
            </Pressable>
          </View>

          {mode === 'month' ? (
            <View style={styles.body}>
              <View style={styles.stepper}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous year"
                  hitSlop={4}
                  onPress={() => setDraftYear((year) => year - 1)}
                  style={({ pressed }) => [
                    styles.stepButton,
                    pressed && { backgroundColor: colors.bgSubtle },
                  ]}
                >
                  <ChevronLeft size={18} strokeWidth={1.8} color={colors.textPrimary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Switch to year list, currently ${draftYear}`}
                  onPress={() => {
                    setPageStart(yearPageStart(draftYear));
                    onChangeMode('year');
                  }}
                  style={styles.stepperLabelButton}
                >
                  <Text style={[styles.stepperLabel, { color: colors.textSecondary }]}>
                    {draftYear}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next year"
                  hitSlop={4}
                  onPress={() => setDraftYear((year) => year + 1)}
                  style={({ pressed }) => [
                    styles.stepButton,
                    pressed && { backgroundColor: colors.bgSubtle },
                  ]}
                >
                  <ChevronRight size={18} strokeWidth={1.8} color={colors.textPrimary} />
                </Pressable>
              </View>

              <View style={styles.grid}>
                {MONTH_ROW_STARTS.map((rowStart) => (
                  <View key={rowStart} style={styles.gridRow}>
                    {[rowStart, rowStart + 1].map((monthIndex) => {
                      const name = months[monthIndex]!;
                      const isSelected = monthIndex === selectedMonth && draftYear === selectedYear;
                      const isCurrentRealMonth =
                        monthIndex === currentMonth && draftYear === currentYear;
                      return (
                        <Pressable
                          key={name}
                          accessibilityRole="button"
                          accessibilityLabel={`${name} ${draftYear}`}
                          accessibilityState={{ selected: isSelected }}
                          onPress={() => onSelectMonthYear(monthIndex, draftYear)}
                          style={({ pressed }) => [
                            styles.monthCell,
                            cellSurface(colors, isSelected, pressed),
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.monthCellLabel,
                              {
                                color: colors.textPrimary,
                                fontFamily: isSelected
                                  ? fontFamily.sansSemiBold
                                  : fontFamily.sansMedium,
                              },
                            ]}
                          >
                            {name}
                          </Text>
                          {isSelected ? (
                            <Check size={15} strokeWidth={2} color={colors.accent} />
                          ) : isCurrentRealMonth ? (
                            <View style={[styles.currentDot, { backgroundColor: colors.accent }]} />
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.body}>
              <View style={styles.stepper}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Earlier years"
                  hitSlop={4}
                  onPress={() => setPageStart((start) => start - 12)}
                  style={({ pressed }) => [
                    styles.stepButton,
                    pressed && { backgroundColor: colors.bgSubtle },
                  ]}
                >
                  <ChevronLeft size={18} strokeWidth={1.8} color={colors.textPrimary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Jump to current year range"
                  onPress={() => setPageStart(yearPageStart(currentYear))}
                  style={styles.stepperLabelButton}
                >
                  <Text style={[styles.stepperLabel, { color: colors.textSecondary }]}>
                    {pageStart} – {pageStart + 11}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Later years"
                  hitSlop={4}
                  onPress={() => setPageStart((start) => start + 12)}
                  style={({ pressed }) => [
                    styles.stepButton,
                    pressed && { backgroundColor: colors.bgSubtle },
                  ]}
                >
                  <ChevronRight size={18} strokeWidth={1.8} color={colors.textPrimary} />
                </Pressable>
              </View>

              <View style={styles.grid}>
                {YEAR_ROW_STARTS.map((offset) => (
                  <View key={offset} style={styles.gridRow}>
                    {[0, 1, 2].map((column) => {
                      const year = pageStart + offset + column;
                      const isSelected = year === selectedYear;
                      const isCurrentRealYear = year === currentYear;
                      return (
                        <Pressable
                          key={year}
                          accessibilityRole="button"
                          accessibilityLabel={`Year ${year}`}
                          accessibilityState={{ selected: isSelected }}
                          onPress={() => onSelectMonthYear(selectedMonth, year)}
                          style={({ pressed }) => [
                            styles.yearCell,
                            cellSurface(colors, isSelected, pressed),
                          ]}
                        >
                          <Text
                            style={[
                              styles.yearCellLabel,
                              {
                                color: isSelected
                                  ? colors.textPrimary
                                  : isCurrentRealYear
                                    ? colors.accent
                                    : colors.textPrimary,
                                fontFamily:
                                  isSelected || isCurrentRealYear
                                    ? fontFamily.sansSemiBold
                                    : fontFamily.sansMedium,
                              },
                            ]}
                          >
                            {year}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

function cellSurface(colors: ThemeColors, isSelected: boolean, pressed: boolean) {
  return {
    backgroundColor: isSelected
      ? colors.accentSoft
      : pressed
        ? colors.borderHairline
        : colors.bgSubtle,
    borderColor: isSelected ? colors.accent : 'transparent',
  };
}

const styles = StyleSheet.create({
  stageViewport: {
    flexGrow: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radii.sheet,
    borderWidth: 1,
    padding: 18,
    gap: 12,
    boxShadow: '0px 12px 28px rgba(0, 0, 0, 0.11)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tabs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  tab: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTabLabel: {
    fontFamily: fontFamily.editorialMedium,
    fontSize: 17,
    lineHeight: 22,
  },
  yearTabLabel: {
    fontFamily: fontFamily.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  body: {
    gap: 10,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperLabelButton: {
    minHeight: 38,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperLabel: {
    fontFamily: fontFamily.sansSemiBold,
    fontSize: 13,
    letterSpacing: 0.3,
  },
  grid: {
    gap: 8,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 8,
  },
  monthCell: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthCellLabel: {
    fontSize: 14,
    lineHeight: 19,
  },
  currentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  yearCell: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearCellLabel: {
    fontSize: 15,
    lineHeight: 20,
  },
});
