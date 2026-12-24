import { ChevronDown } from 'lucide-react-native';
import { memo, useCallback, useEffect, useMemo, useRef, type ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  ReduceMotion,
  cubicBezier,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { fontFamily, radii, type ThemeColors } from '../../theme/tokens.ts';
import { useAppTheme } from '../../theme/useAppTheme.ts';
import type { TodoItem } from '../../types/todo.ts';
import { dateKey, monthGrid, months, shiftMonth, weekdays } from '../../utils/calendarGrid.ts';
import { CalendarDayCell } from './CalendarDayCell.tsx';
import { calendarEaseOut, returnSheet } from './calendarMotion.ts';

interface TearOffMonthSheetProps {
  selected: Date;
  slot: 0 | 1;
  transitionDir: -1 | 0 | 1;
  transitionSeq: number;
  frosted: boolean;
  today: string;
  days: Map<string, TodoItem[]>;
  onSelect(date: Date): void;
  onMove(date: Date, options?: { torn?: boolean }): void;
  onOpenPicker(mode: 'month' | 'year'): void;
}

interface PaperProps {
  patternId: string;
  sheetDate: Date;
  today: string;
  days: Map<string, TodoItem[]>;
  colors: ThemeColors;
  frosted: boolean;
  reduced: boolean;
  gridAnimatedStyle?: ComponentProps<typeof Animated.View>['style'];
  onSelect(date: Date): void;
  onOpenPicker(mode: 'month' | 'year'): void;
}

const WEEK_STARTS = [0, 7, 14, 21, 28, 35] as const;
const FROST_EASE = cubicBezier(0.23, 1, 0.32, 1);

function project(velocity: number, decelerationRate = 0.996): number {
  'worklet';
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

function PerforationDots({ id, color }: { id: string; color: string }) {
  return (
    <View style={styles.perforationWrap} pointerEvents="none">
      <Svg width="100%" height={6}>
        <Defs>
          <Pattern id={id} width={8} height={6} patternUnits="userSpaceOnUse">
            <Circle cx={4} cy={3} r={1.15} fill={color} opacity={0.55} />
          </Pattern>
        </Defs>
        <Rect width="100%" height={6} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const Paper = memo(function Paper({
  patternId,
  sheetDate,
  today,
  days,
  colors,
  frosted,
  reduced,
  gridAnimatedStyle,
  onSelect,
  onOpenPicker,
}: PaperProps) {
  const ink = colors.textPrimary;
  const month = sheetDate.getMonth();
  const year = sheetDate.getFullYear();
  const selectedKey = dateKey(sheetDate);
  const cells = useMemo(() => monthGrid(sheetDate), [sheetDate]);

  return (
    <View style={[styles.paper, { backgroundColor: colors.bgSurface }]}>
      <PerforationDots id={patternId} color={colors.inputBorderIdle} />
      <Animated.View
        pointerEvents={frosted ? 'none' : 'auto'}
        style={[
          styles.paperBody,
          {
            transitionProperty: ['filter', 'opacity'],
            transitionDuration: reduced ? 0 : 185,
            transitionTimingFunction: FROST_EASE,
          },
          frosted
            ? reduced
              ? styles.paperBodyFrostedReduced
              : styles.paperBodyFrosted
            : styles.paperBodySharp,
        ]}
      >
        <View style={[styles.row, styles.heading]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Select month, currently ${months[month]}`}
            onPress={() => onOpenPicker('month')}
            style={({ pressed }) => [
              styles.pickerTrigger,
              pressed && { backgroundColor: colors.bgSubtle },
            ]}
          >
            <Text numberOfLines={1} style={[styles.month, { color: ink }]}>
              {months[month]}
            </Text>
            <ChevronDown size={15} strokeWidth={1.75} color={colors.textSecondary} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Select year, currently ${year}`}
            onPress={() => onOpenPicker('year')}
            style={({ pressed }) => [
              styles.pickerTrigger,
              pressed && { backgroundColor: colors.bgSubtle },
            ]}
          >
            <Text numberOfLines={1} style={[styles.year, { color: colors.textSecondary }]}>
              {year}
            </Text>
            <ChevronDown size={14} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>
        </View>
        <View style={[styles.row, styles.weekdays, { borderColor: colors.borderHairline }]}>
          {weekdays.map((day) => (
            <Text key={day} style={[styles.small, styles.weekday, { color: colors.textSecondary }]}>
              {day.slice(0, 3).toUpperCase()}
            </Text>
          ))}
        </View>
        <Animated.View style={[styles.gridArea, gridAnimatedStyle]}>
          {WEEK_STARTS.map((start) => (
            <View key={start} style={styles.week}>
              {cells.slice(start, start + 7).map((date) => {
                const key = dateKey(date);
                return (
                  <CalendarDayCell
                    key={key}
                    date={date}
                    today={key === today}
                    selected={key === selectedKey}
                    muted={month !== date.getMonth()}
                    past={key < today}
                    colors={colors}
                    todos={days.get(key) ?? []}
                    onPress={onSelect}
                  />
                );
              })}
            </View>
          ))}
        </Animated.View>
      </Animated.View>
    </View>
  );
});

export function TearOffMonthSheet({
  selected,
  slot,
  transitionDir,
  transitionSeq,
  frosted,
  today,
  days,
  onSelect,
  onMove,
  onOpenPicker,
}: TearOffMonthSheetProps) {
  const { height } = useWindowDimensions();
  const { colors } = useAppTheme();
  const reduced = useReducedMotion();

  const next = useMemo(() => shiftMonth(selected, 1), [selected]);
  const slot0Date = slot === 0 ? selected : next;
  const slot1Date = slot === 1 ? selected : next;

  const x0 = useSharedValue(0);
  const y0 = useSharedValue(0);
  const x1 = useSharedValue(0);
  const y1 = useSharedValue(0);
  const contextX = useSharedValue(0);
  const contextY = useSharedValue(0);
  const activeSlotSV = useSharedValue<0 | 1>(slot);
  const falling = useSharedValue(false);
  const deckHeightSV = useSharedValue(Math.max(360, Math.round(height * 0.56)));
  const contentX = useSharedValue(0);
  const contentOpacity = useSharedValue(1);

  const latestAdvanceRef = useRef<() => void>(() => {});
  latestAdvanceRef.current = () => onMove(next, { torn: true });

  const commitTear = useCallback(() => {
    latestAdvanceRef.current();
  }, []);

  useEffect(() => {
    activeSlotSV.set(slot);
    if (slot === 0) {
      x1.set(0);
      y1.set(0);
    } else {
      x0.set(0);
      y0.set(0);
    }
    falling.set(false);
  }, [slot, activeSlotSV, x0, y0, x1, y1, falling]);

  useEffect(() => {
    if (transitionSeq === 0) return;
    x0.set(0);
    y0.set(0);
    x1.set(0);
    y1.set(0);
    falling.set(false);
    contentX.set(reduced ? 0 : transitionDir * 14);
    contentOpacity.set(0.28);
    contentX.set(withTiming(0, { duration: 180, easing: calendarEaseOut }));
    contentOpacity.set(withTiming(1, { duration: 180, easing: calendarEaseOut }));
  }, [transitionSeq, transitionDir, reduced, contentX, contentOpacity, x0, y0, x1, y1, falling]);

  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!frosted)
        .activeOffsetY(10)
        .failOffsetX([-34, 34])
        .onStart(() => {
          if (falling.get()) return;
          const ax = activeSlotSV.get() === 0 ? x0 : x1;
          const ay = activeSlotSV.get() === 0 ? y0 : y1;
          contextX.set(ax.get());
          contextY.set(ay.get());
        })
        .onUpdate((event) => {
          if (falling.get() || reduced) return;
          const ax = activeSlotSV.get() === 0 ? x0 : x1;
          const ay = activeSlotSV.get() === 0 ? y0 : y1;
          const rawY = contextY.get() + event.translationY;
          ax.set((contextX.get() + event.translationX) * 0.38);
          ay.set(Math.max(0, rawY) * 0.94);
        })
        .onEnd((event, success) => {
          if (falling.get()) return;
          const ax = activeSlotSV.get() === 0 ? x0 : x1;
          const ay = activeSlotSV.get() === 0 ? y0 : y1;
          const currentY = ay.get();
          const projectedY = currentY + (event.velocityY > 0 ? project(event.velocityY) : 0);
          const shouldTear =
            success &&
            event.velocityY > -300 &&
            (currentY >= 78 || (currentY >= 22 && event.velocityY > 420 && projectedY >= 96));

          if (shouldTear) {
            if (reduced) {
              scheduleOnRN(commitTear);
              return;
            }
            falling.set(true);
            const targetY = deckHeightSV.get() + 90;
            const driftDir = ax.get() > 10 ? 1 : -1;
            const targetX = ax.get() + driftDir * 54;
            ax.set(
              withSpring(targetX, {
                duration: 280,
                dampingRatio: 1,
                velocity: event.velocityX,
                overshootClamping: true,
                reduceMotion: ReduceMotion.System,
              }),
            );
            ay.set(
              withSpring(
                targetY,
                {
                  duration: 280,
                  dampingRatio: 1,
                  velocity: Math.max(event.velocityY, 260),
                  overshootClamping: true,
                  reduceMotion: ReduceMotion.System,
                },
                (finished) => {
                  if (finished) scheduleOnRN(commitTear);
                },
              ),
            );
          } else {
            ax.set(
              withSpring(0, {
                ...returnSheet,
                velocity: event.velocityX,
              }),
            );
            ay.set(
              withSpring(0, {
                ...returnSheet,
                velocity: event.velocityY,
              }),
            );
          }
        }),
    [activeSlotSV, commitTear, contextX, contextY, deckHeightSV, falling, frosted, reduced, x0, x1, y0, y1],
  );

  const slot0Style = useAnimatedStyle(() => {
    if (reduced) {
      return { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { rotateZ: '0deg' }] };
    }
    const currentX = x0.get();
    const currentY = y0.get();
    const travel = deckHeightSV.get() + 90;
    const progress = Math.min(1, Math.max(0, currentY / 180));
    const naturalPeel = -2.4 * progress;
    const dragTilt = Math.max(-12, Math.min(12, currentX * 0.075));
    const tilt = Math.max(-14, Math.min(14, naturalPeel + dragTilt));
    const opacity =
      currentY <= 0
        ? 1
        : interpolate(currentY, [travel * 0.48, travel * 0.95], [1, 0], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [{ translateX: currentX }, { translateY: currentY }, { rotateZ: `${tilt}deg` }],
    };
  });

  const slot1Style = useAnimatedStyle(() => {
    if (reduced) {
      return { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { rotateZ: '0deg' }] };
    }
    const currentX = x1.get();
    const currentY = y1.get();
    const travel = deckHeightSV.get() + 90;
    const progress = Math.min(1, Math.max(0, currentY / 180));
    const naturalPeel = -2.4 * progress;
    const dragTilt = Math.max(-12, Math.min(12, currentX * 0.075));
    const tilt = Math.max(-14, Math.min(14, naturalPeel + dragTilt));
    const opacity =
      currentY <= 0
        ? 1
        : interpolate(currentY, [travel * 0.48, travel * 0.95], [1, 0], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [{ translateX: currentX }, { translateY: currentY }, { rotateZ: `${tilt}deg` }],
    };
  });

  const backShade0Style = useAnimatedStyle(() => {
    if (reduced || activeSlotSV.get() === 0) return { opacity: 0 };
    return {
      opacity: interpolate(y1.get(), [0, 170], [0.045, 0], Extrapolation.CLAMP),
    };
  });

  const backShade1Style = useAnimatedStyle(() => {
    if (reduced || activeSlotSV.get() === 1) return { opacity: 0 };
    return {
      opacity: interpolate(y0.get(), [0, 170], [0.045, 0], Extrapolation.CLAMP),
    };
  });

  const gridAnimatedStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.get(),
    transform: [{ translateX: contentX.get() }],
  }));

  const isSlot0Active = slot === 0;

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.deck}
        onLayout={(event) => {
          const measured = event.nativeEvent.layout.height;
          if (measured > 0) deckHeightSV.set(measured);
        }}
      >
        <View
          pointerEvents="none"
          style={[
            styles.stackSheetDeep,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.stackSheetMid,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
          ]}
        />

        <Animated.View
          needsOffscreenAlphaCompositing
          pointerEvents={isSlot0Active ? 'auto' : 'none'}
          importantForAccessibility={isSlot0Active ? 'auto' : 'no-hide-descendants'}
          style={[
            styles.sheetSlot,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderHairline,
              zIndex: isSlot0Active ? 2 : 1,
            },
            slot0Style,
          ]}
        >
          <Paper
            patternId="perf-slot-0"
            sheetDate={slot0Date}
            today={today}
            days={days}
            colors={colors}
            frosted={isSlot0Active && frosted}
            reduced={reduced}
            gridAnimatedStyle={isSlot0Active ? gridAnimatedStyle : undefined}
            onSelect={onSelect}
            onOpenPicker={onOpenPicker}
          />
          <Animated.View pointerEvents="none" style={[styles.backShade, backShade0Style]} />
        </Animated.View>

        <Animated.View
          needsOffscreenAlphaCompositing
          pointerEvents={!isSlot0Active ? 'auto' : 'none'}
          importantForAccessibility={!isSlot0Active ? 'auto' : 'no-hide-descendants'}
          style={[
            styles.sheetSlot,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderHairline,
              zIndex: !isSlot0Active ? 2 : 1,
            },
            slot1Style,
          ]}
        >
          <Paper
            patternId="perf-slot-1"
            sheetDate={slot1Date}
            today={today}
            days={days}
            colors={colors}
            frosted={!isSlot0Active && frosted}
            reduced={reduced}
            gridAnimatedStyle={!isSlot0Active ? gridAnimatedStyle : undefined}
            onSelect={onSelect}
            onOpenPicker={onOpenPicker}
          />
          <Animated.View pointerEvents="none" style={[styles.backShade, backShade1Style]} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  deck: { flex: 1, marginBottom: 16 },
  stackSheetDeep: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: -8,
    height: 24,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    opacity: 0.78,
  },
  stackSheetMid: {
    position: 'absolute',
    left: 5,
    right: 5,
    bottom: -4,
    height: 24,
    borderBottomLeftRadius: 17,
    borderBottomRightRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    opacity: 0.92,
  },
  sheetSlot: {
    ...StyleSheet.absoluteFill,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderTopWidth: 0,
    boxShadow: '0px 6px 18px rgba(0, 0, 0, 0.07)',
  },
  backShade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  paper: {
    flex: 1,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    paddingHorizontal: 10,
    paddingBottom: 10,
    overflow: 'hidden',
  },
  paperBody: {
    flex: 1,
  },
  paperBodySharp: {
    filter: [{ blur: 0 }],
    opacity: 1,
  },
  paperBodyFrosted: {
    filter: [{ blur: 6.5 }],
    opacity: 0.42,
  },
  paperBodyFrostedReduced: {
    filter: [{ blur: 0 }],
    opacity: 0.28,
  },
  perforationWrap: {
    marginHorizontal: -10,
    marginTop: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  heading: {
    paddingTop: 6,
    paddingHorizontal: 2,
    gap: 2,
  },
  pickerTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: radii.md,
  },
  month: {
    fontFamily: fontFamily.editorialMedium,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  year: {
    fontFamily: fontFamily.sansRegular,
    fontSize: 20,
    lineHeight: 26,
  },
  small: { fontFamily: fontFamily.sansSemiBold, fontSize: 10, letterSpacing: 0.65 },
  weekdays: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, paddingBottom: 8, marginTop: 4 },
  weekday: { flex: 1, textAlign: 'center' },
  gridArea: { flex: 1 },
  week: { flexDirection: 'row', flex: 1 },
});
