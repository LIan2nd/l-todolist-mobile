import { Check, GripVertical, Trash2 } from 'lucide-react-native';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  Easing,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { fontFamily, radii, touchTargetMin, type ThemeColors } from '../theme/tokens.ts';
import type { SeasonId, TodoItem } from '../types/todo.ts';
import { formatTodoDate, isTodoOverdue } from '../utils/dateFormat.ts';
import { SeasonalBurst } from './seasonal/SeasonalEnvironment.tsx';

interface TodoRowProps {
  todo: TodoItem;
  colors: ThemeColors;
  season?: SeasonId | null;
  isDark?: boolean;
  isActive?: boolean;
  isCompleted?: boolean;
  enableDelete?: boolean;
  drag?: () => void;
  onToggle(id: string): void;
  onEdit(todo: TodoItem): void;
  onDelete?(id: string): void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const ROW_LAYOUT = LinearTransition.duration(200).reduceMotion(ReduceMotion.System);

export const TodoRow = memo(function TodoRow({
  todo,
  colors,
  season = null,
  isDark = false,
  isActive = false,
  isCompleted = false,
  enableDelete = true,
  drag,
  onToggle,
  onEdit,
  onDelete,
}: TodoRowProps) {
  const reduceMotion = useReducedMotion();
  const [isCompleting, setIsCompleting] = useState(false);
  const [burstSeq, setBurstSeq] = useState(0);
  const completionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const entrance = useSharedValue(reduceMotion ? 1 : 0);
  const checkboxScale = useSharedValue(1);
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    entrance.set(withTiming(1, { duration: reduceMotion ? 0 : 220, easing: EASE_OUT }));
  }, [entrance, reduceMotion]);

  useEffect(() => () => {
    if (completionTimer.current !== null) clearTimeout(completionTimer.current);
  }, []);

  const entranceStyle = useAnimatedStyle(() => ({
    opacity: entrance.get(),
    transform: [{ translateY: (1 - entrance.get()) * -8 }, { scale: isActive ? 1.02 : 1 }],
  }));

  const checkboxStyle = useAnimatedStyle(() => ({ transform: [{ scale: checkboxScale.get() }] }));

  const toggle = useCallback(() => {
    checkboxScale.set(reduceMotion
      ? 1
      : withSequence(withTiming(0.85, { duration: 70 }), withSpring(1, { duration: 170, dampingRatio: 0.8 })));
    if (!todo.isCompleted) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (season && !reduceMotion) setBurstSeq((value) => value + 1);
    }
    if (todo.isCompleted || reduceMotion) {
      onToggle(todo.id);
      return;
    }
    setIsCompleting(true);
    completionTimer.current = setTimeout(() => onToggle(todo.id), season ? 240 : 180);
  }, [checkboxScale, onToggle, reduceMotion, season, todo.id, todo.isCompleted]);

  const startDrag = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    drag?.();
  }, [drag]);

  const remove = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDelete?.(todo.id);
  }, [onDelete, todo.id]);

  const rightAction = useCallback(() => (
    <View style={styles.deleteAction}>
      <Trash2 color="#FFFFFF" size={18} strokeWidth={1.75} />
    </View>
  ), [styles.deleteAction]);

  const row = (
    <Animated.View
      layout={ROW_LAYOUT}
      style={[styles.row, isActive && styles.dragging, isCompleted && styles.completedRow, entranceStyle]}
    >
      {isCompleted ? <View style={styles.handleTarget} /> : (
        <Pressable
          accessibilityLabel="Reorder task"
          onLongPress={startDrag}
          delayLongPress={120}
          disabled={drag === undefined}
          hitSlop={4}
          style={styles.handleTarget}
        >
          <GripVertical color={colors.textMuted} size={15} strokeWidth={1.75} opacity={0.45} />
        </Pressable>
      )}
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: todo.isCompleted }} onPress={toggle} style={styles.checkTarget}>
        <SeasonalBurst season={season} isDark={isDark} trigger={burstSeq} radius={22} />
        <Animated.View style={checkboxStyle}>
          <View style={[styles.checkbox, todo.isCompleted && styles.checkboxDone]}>
            {todo.isCompleted ? <Check color="#FFFFFF" size={13} strokeWidth={2.2} /> : null}
          </View>
        </Animated.View>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => onEdit(todo)} style={styles.titleTarget}>
        <Text
          numberOfLines={3}
          style={[styles.title, (isCompleted || isCompleting) && styles.completedTitle]}
        >
          {todo.title}
        </Text>
      </Pressable>
      {todo.urgency !== 'normal' ? (
        <View style={[styles.urgencyDot, { backgroundColor: todo.urgency === 'urgent' ? colors.urgencyUrgent : colors.urgencyHigh }]} />
      ) : null}
      {todo.dueAt !== null ? (
        <Text style={[styles.deadline, isTodoOverdue(todo.dueAt, todo.isCompleted) && styles.overdue]}>
          {formatTodoDate(todo.dueAt)}
        </Text>
      ) : null}
    </Animated.View>
  );

  if (!enableDelete) return row;

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={48}
      overshootRight={false}
      renderRightActions={rightAction}
      onSwipeableWillOpen={() => Keyboard.dismiss()}
      onSwipeableOpen={remove}
    >
      {row}
    </ReanimatedSwipeable>
  );
});

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    row: {
      alignItems: 'center',
      borderBottomColor: colors.borderHairline,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      minHeight: 60,
      paddingVertical: 15,
    },
    dragging: {
      backgroundColor: colors.bgSurface,
      borderBottomWidth: 0,
      borderRadius: radii.md,
      elevation: 6,
      shadowColor: '#000000',
      shadowOpacity: 0.12,
      shadowRadius: 12,
    },
    completedRow: { opacity: 0.55 },
    handleTarget: { width: touchTargetMin, height: touchTargetMin, alignItems: 'center', justifyContent: 'center' },
    checkTarget: { width: touchTargetMin, height: touchTargetMin, alignItems: 'center', justifyContent: 'center' },
    checkbox: {
      alignItems: 'center',
      borderColor: colors.inputBorderIdle,
      borderRadius: 10,
      borderWidth: 1.5,
      height: 20,
      justifyContent: 'center',
      width: 20,
    },
    checkboxDone: { backgroundColor: colors.checkboxDone, borderColor: colors.checkboxDone },
    titleTarget: { flex: 1, justifyContent: 'center', minHeight: 44 },
    title: {
      color: colors.textPrimary,
      fontFamily: fontFamily.sansRegular,
      fontSize: 16,
      letterSpacing: -0.1,
      lineHeight: 23,
    },
    completedTitle: { color: colors.textMuted, textDecorationLine: 'line-through' },
    urgencyDot: { borderRadius: 3.5, height: 7, marginLeft: 8, width: 7 },
    deadline: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 12,
      letterSpacing: 0.1,
      lineHeight: 16,
      marginLeft: 8,
      maxWidth: 92,
      textAlign: 'right',
    },
    overdue: { color: colors.urgencyUrgent },
    deleteAction: {
      alignItems: 'flex-end',
      backgroundColor: colors.urgencyUrgent,
      justifyContent: 'center',
      paddingRight: 24,
      width: 76,
    },
  });
}
