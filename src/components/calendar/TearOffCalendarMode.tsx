import { ArrowLeft } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useTodoStore } from '../../store/useTodoStore.ts';
import { fontFamily } from '../../theme/tokens.ts';
import { useAppTheme } from '../../theme/useAppTheme.ts';
import type { TodoItem } from '../../types/todo.ts';
import {
  dateKey,
  groupDeadlines,
  pinnedCount,
  setMonthYear,
  shiftMonth,
  type CalendarRequest,
} from '../../utils/calendarGrid.ts';
import { CalendarHeaderCard } from './CalendarHeaderCard.tsx';
import { CalendarMonthYearPicker } from './CalendarMonthYearPicker.tsx';
import { DayStickyNoteOverlay } from './DayStickyNoteOverlay.tsx';
import { TearOffMonthSheet } from './TearOffMonthSheet.tsx';
import { calendarEaseOut } from './calendarMotion.ts';
import { SeasonalAtmosphere } from '../seasonal/SeasonalEnvironment.tsx';

interface ModeProps {
  request: CalendarRequest;
  onClose(): void;
}

interface CalendarViewState {
  selected: Date;
  slot: 0 | 1;
  transitionDir: -1 | 0 | 1;
  transitionSeq: number;
}

function sanitizeOverlay(
  request: CalendarRequest,
  todayKey: string,
  days: Map<string, TodoItem[]>,
): 'day' | 'compose' | null {
  const targetKey = dateKey(request.date);
  if (targetKey < todayKey) {
    if (request.overlay === 'day' && (days.get(targetKey) ?? []).length > 0) {
      return 'day';
    }
    return null;
  }
  return request.overlay;
}

export function TearOffCalendarMode({ request, onClose }: ModeProps) {
  const { colors, season, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const active = useTodoStore((state) => state.activeTodos);
  const completed = useTodoStore((state) => state.completedTodos);
  const [now, setNow] = useState(() => new Date());
  const [clockMs, setClockMs] = useState(() => Date.now());
  const days = useMemo(() => groupDeadlines([...active, ...completed]), [active, completed]);
  const today = dateKey(now);

  const initialOverlay = sanitizeOverlay(request, today, days);
  const [viewState, setViewState] = useState<CalendarViewState>(() => ({
    selected: request.date,
    slot: 0,
    transitionDir: 0,
    transitionSeq: 0,
  }));
  const [mountedOverlay, setMountedOverlay] = useState<'day' | 'compose' | null>(initialOverlay);
  const [overlayVisible, setOverlayVisible] = useState(initialOverlay !== null);
  const [mountedPicker, setMountedPicker] = useState<'month' | 'year' | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [deckTop, setDeckTop] = useState(236);
  const [closingMode, setClosingMode] = useState(false);

  const overlayVisibleRef = useRef(overlayVisible);
  overlayVisibleRef.current = overlayVisible;
  const pickerVisibleRef = useRef(pickerVisible);
  pickerVisibleRef.current = pickerVisible;
  const latestOnCloseRef = useRef(onClose);
  latestOnCloseRef.current = onClose;

  const modeProgress = useSharedValue(reduced ? 1 : 0);

  const selected = viewState.selected;
  const key = dateKey(selected);
  const isPast = key < today;
  const tasks = days.get(key) ?? [];

  useEffect(() => {
    modeProgress.set(
      withTiming(1, {
        duration: reduced ? 0 : 190,
        easing: calendarEaseOut,
      }),
    );
  }, [modeProgress, reduced]);

  const finishCloseMode = useCallback(() => {
    latestOnCloseRef.current();
  }, []);

  const requestCloseMode = useCallback(() => {
    if (closingMode) return;
    setClosingMode(true);
    setOverlayVisible(false);
    setPickerVisible(false);
    if (reduced) {
      finishCloseMode();
      return;
    }
    modeProgress.set(
      withTiming(
        0,
        {
          duration: 155,
          easing: calendarEaseOut,
        },
        (finished) => {
          if (finished) scheduleOnRN(finishCloseMode);
        },
      ),
    );
  }, [closingMode, finishCloseMode, modeProgress, reduced]);

  const openOverlay = useCallback((next: 'day' | 'compose') => {
    setPickerVisible(false);
    setMountedOverlay(next);
    setOverlayVisible(true);
  }, []);

  const requestCloseOverlay = useCallback(() => {
    setOverlayVisible(false);
  }, []);

  const handleOverlayClosed = useCallback(() => {
    if (!overlayVisibleRef.current) {
      setMountedOverlay(null);
    }
  }, []);

  const openPicker = useCallback((next: 'month' | 'year') => {
    setOverlayVisible(false);
    setMountedPicker(next);
    setPickerVisible(true);
  }, []);

  const requestClosePicker = useCallback(() => {
    setPickerVisible(false);
  }, []);

  const handlePickerClosed = useCallback(() => {
    if (!pickerVisibleRef.current) {
      setMountedPicker(null);
    }
  }, []);

  useEffect(() => {
    setViewState((prev) => ({
      selected: request.date,
      slot: prev.slot,
      transitionDir: 0,
      transitionSeq: prev.transitionSeq,
    }));
    const nextOverlay = sanitizeOverlay(request, dateKey(new Date()), days);
    setMountedOverlay(nextOverlay);
    setOverlayVisible(nextOverlay !== null);
    setPickerVisible(false);
    setMountedPicker(null);
  }, [request]);

  useEffect(() => {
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
  }, [now]);

  useEffect(() => {
    // Deadlines pass minute by minute; keep overdue marks honest without waiting for midnight.
    const tick = () => setClockMs(Date.now());
    const timer = setInterval(tick, 60_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pickerVisible) requestClosePicker();
      else if (overlayVisible) requestCloseOverlay();
      else requestCloseMode();
      return true;
    });
    return () => subscription.remove();
  }, [overlayVisible, pickerVisible, requestCloseMode, requestCloseOverlay, requestClosePicker]);

  const move = useCallback((date: Date, options?: { torn?: boolean }) => {
    setViewState((prev) => {
      if (options?.torn) {
        return {
          selected: date,
          slot: prev.slot === 0 ? 1 : 0,
          transitionDir: 0,
          transitionSeq: prev.transitionSeq,
        };
      }
      const prevMonthKey = dateKey(prev.selected).slice(0, 7);
      const nextMonthKey = dateKey(date).slice(0, 7);
      if (prevMonthKey === nextMonthKey) {
        return { ...prev, selected: date, transitionDir: 0 };
      }
      const dir: -1 | 1 = nextMonthKey > prevMonthKey ? 1 : -1;
      return {
        selected: date,
        slot: prev.slot,
        transitionDir: dir,
        transitionSeq: prev.transitionSeq + 1,
      };
    });
  }, []);

  const handleSelectDay = useCallback(
    (date: Date) => {
      move(date);
      const targetKey = dateKey(date);
      const targetTasks = days.get(targetKey) ?? [];
      if (targetKey < today) {
        if (targetTasks.length > 0) openOverlay('day');
        else requestCloseOverlay();
      } else {
        openOverlay('day');
      }
    },
    [days, move, openOverlay, requestCloseOverlay, today],
  );

  const handleOpenHeaderAction = useCallback(() => {
    if (isPast) {
      if (tasks.length > 0) openOverlay('day');
      return;
    }
    openOverlay(tasks.length > 0 ? 'day' : 'compose');
  }, [isPast, openOverlay, tasks.length]);

  const handleAddHeaderAction = useCallback(() => {
    if (isPast) return;
    openOverlay('compose');
  }, [isPast, openOverlay]);

  const handleSelectMonthYear = useCallback(
    (month: number, year: number) => {
      move(setMonthYear(selected, month, year));
      requestClosePicker();
    },
    [move, requestClosePicker, selected],
  );

  const modeAnimatedStyle = useAnimatedStyle(() => {
    const p = modeProgress.get();
    if (reduced) {
      return { opacity: p };
    }
    return {
      opacity: p,
      transform: [{ translateY: (1 - p) * 10 }],
    };
  });

  const overlayTopOffset = insets.top + deckTop;
  const isSheetFrosted = overlayVisible || pickerVisible;

  return (
    <Animated.View
      needsOffscreenAlphaCompositing
      pointerEvents={closingMode ? 'none' : 'auto'}
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: colors.bgCanvas,
          paddingTop: insets.top,
          paddingBottom: insets.bottom + 6,
          overflow: 'hidden',
        },
        modeAnimatedStyle,
      ]}
    >
      <SeasonalAtmosphere season={season} isDark={isDark} colors={colors} active={!isSheetFrosted && !closingMode} />
      <View style={[styles.content, height < 730 && styles.compact]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to todo list"
          style={styles.back}
          onPress={requestCloseMode}
        >
          <ArrowLeft strokeWidth={1.75} color={colors.accent} size={20} />
          <Text style={[styles.backText, { color: colors.textPrimary }]}>Todo list</Text>
        </Pressable>
        <CalendarHeaderCard
          date={selected}
          today={today === key}
          past={isPast}
          hasTasks={tasks.length > 0}
          count={pinnedCount(days, selected, today === key ? 'day' : 'month')}
          onToday={() => move(new Date())}
          onOpen={handleOpenHeaderAction}
          onAdd={handleAddHeaderAction}
          onPrevMonth={() => move(shiftMonth(selected, -1))}
          onNextMonth={() => move(shiftMonth(selected, 1))}
        />
        <View
          style={styles.deckHost}
          onLayout={(event) => {
            const nextTop = event.nativeEvent.layout.y;
            if (nextTop > 0) setDeckTop(nextTop);
          }}
        >
          <TearOffMonthSheet
            selected={selected}
            slot={viewState.slot}
            transitionDir={viewState.transitionDir}
            transitionSeq={viewState.transitionSeq}
            frosted={isSheetFrosted}
            nowMs={clockMs}
            today={today}
            days={days}
            onMove={move}
            onSelect={handleSelectDay}
            onOpenPicker={openPicker}
          />
        </View>
      </View>

      {mountedPicker !== null ? (
        <CalendarMonthYearPicker
          visible={pickerVisible}
          topOffset={overlayTopOffset}
          mode={mountedPicker}
          selected={selected}
          now={now}
          onChangeMode={setMountedPicker}
          onSelectMonthYear={handleSelectMonthYear}
          onRequestClose={requestClosePicker}
          onClosed={handlePickerClosed}
        />
      ) : null}

      {mountedOverlay !== null ? (
        <DayStickyNoteOverlay
          visible={overlayVisible}
          topOffset={overlayTopOffset}
          date={selected}
          past={isPast}
          todos={tasks}
          autoCompose={mountedOverlay === 'compose'}
          onRequestClose={requestCloseOverlay}
          onClosed={handleOverlayClosed}
        />
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, width: '100%', alignSelf: 'center', maxWidth: 560, paddingHorizontal: 18 },
  compact: { paddingHorizontal: 10 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 48, alignSelf: 'flex-start' },
  backText: { fontFamily: fontFamily.sansMedium, fontSize: 16 },
  deckHost: { flex: 1 },
});
