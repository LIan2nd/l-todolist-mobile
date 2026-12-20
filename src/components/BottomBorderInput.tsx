import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { CalendarDays } from 'lucide-react-native';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, TextInput } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import type { CreateTodoInput, UrgencyLevel } from '../types/todo.ts';
import { fontFamily, spacing, type ThemeColors } from '../theme/tokens.ts';
import { formatTodoDate } from '../utils/dateFormat.ts';
import { pickTimeAwarePlaceholder } from '../utils/placeholderPool.ts';
import { runAfterKeyboardDismiss } from '../utils/keyboard.ts';
import { canSubmitTodo, getNextUrgency } from '../utils/todoForm.ts';
import { DeadlineSheet } from './DeadlineSheet.tsx';

export interface BottomBorderInputHandle {
  focus(): void;
}

interface BottomBorderInputProps {
  colors: ThemeColors;
  onSubmit(input: CreateTodoInput): void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export const BottomBorderInput = forwardRef<BottomBorderInputHandle, BottomBorderInputProps>(
  function BottomBorderInput({ colors, onSubmit }, forwardedRef) {
    const [title, setTitle] = useState('');
    const [placeholder, setPlaceholder] = useState(() => pickTimeAwarePlaceholder(new Date()));
    useEffect(() => {
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') setPlaceholder((previous) => pickTimeAwarePlaceholder(new Date(), previous));
      });
      return () => subscription.remove();
    }, []);
    const [urgency, setUrgency] = useState<UrgencyLevel>('normal');
    const [dueAt, setDueAt] = useState<number | null>(null);
    const inputRef = useRef<TextInput>(null);
    const deadlineRef = useRef<BottomSheetModal>(null);
    const focusProgress = useSharedValue(0);
    const reduceMotion = useReducedMotion();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const canSubmit = canSubmitTodo(title);

    useImperativeHandle(forwardedRef, () => ({
      focus: () => inputRef.current?.focus(),
    }), []);

    useEffect(() => {
      focusProgress.set(0);
    }, [colors, focusProgress]);

    const borderStyle = useAnimatedStyle(() => ({
      borderBottomColor: interpolateColor(
        focusProgress.get(),
        [0, 1],
        [colors.inputBorderIdle, colors.inputBorderFocus],
      ),
    }));

    const setFocused = useCallback((isFocused: boolean) => {
      focusProgress.set(withTiming(isFocused ? 1 : 0, {
        duration: reduceMotion ? 0 : 180,
        easing: EASE_OUT,
      }));
    }, [focusProgress, reduceMotion]);

    const submit = useCallback(() => {
      if (!canSubmitTodo(title)) return;
      onSubmit({ title, urgency, dueAt });
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTitle('');
      setPlaceholder((previous) => pickTimeAwarePlaceholder(new Date(), previous));
      setUrgency('normal');
      setDueAt(null);
    }, [dueAt, onSubmit, title, urgency]);

    const cycleUrgency = useCallback(() => {
      setUrgency((current) => getNextUrgency(current));
      void Haptics.selectionAsync();
    }, []);

    return (
      <>
        <Animated.View style={[styles.inputBorder, borderStyle]}>
          <Animated.View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              accessibilityLabel="New task"
              testID="todo-input"
              autoFocus
              multiline
              numberOfLines={2}
              submitBehavior="submit"
              blurOnSubmit={false}
              enterKeyHint="done"
              returnKeyType="done"
              value={title}
              onChangeText={setTitle}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onSubmitEditing={submit}
              placeholder={placeholder}
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.textPrimary}
              style={styles.input}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add task"
              accessibilityState={{ disabled: !canSubmit }}
              disabled={!canSubmit}
              hitSlop={4}
              onPress={submit}
              style={styles.addAction}
            >
              <Text style={[styles.addLabel, !canSubmit && styles.addLabelDisabled]}>Add</Text>
            </Pressable>
          </Animated.View>
        </Animated.View>
        <Animated.View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Urgency: ${urgency}`}
            onPress={cycleUrgency}
            hitSlop={8}
            style={styles.control}
          >
            <Animated.View style={[styles.urgencyDot, { backgroundColor: getUrgencyColor(urgency, colors) }]} />
            <Text style={styles.controlLabel}>{capitalize(urgency)}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Choose deadline"
            onPress={() => {
              runAfterKeyboardDismiss(() => deadlineRef.current?.present());
            }}
            hitSlop={8}
            style={[styles.control, dueAt !== null && styles.selectedDeadline]}
          >
            <CalendarDays color={colors.textSecondary} size={14} strokeWidth={1.75} />
            <Text style={styles.controlLabel}>{dueAt === null ? 'Unscheduled' : formatTodoDate(dueAt)}</Text>
          </Pressable>
        </Animated.View>
        <DeadlineSheet ref={deadlineRef} colors={colors} value={dueAt} onChange={setDueAt} />
      </>
    );
  },
);

function getUrgencyColor(urgency: UrgencyLevel, colors: ThemeColors): string {
  if (urgency === 'urgent') return colors.urgencyUrgent;
  if (urgency === 'high') return colors.urgencyHigh;
  return colors.urgencyNormal;
}

function capitalize(value: string): string {
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    inputBorder: { borderBottomWidth: 1.5 },
    inputRow: { alignItems: 'flex-end', flexDirection: 'row' },
    input: {
      backgroundColor: 'transparent',
      color: colors.textPrimary,
      flex: 1,
      fontFamily: fontFamily.sansRegular,
      fontSize: 17,
      lineHeight: 24,
      letterSpacing: -0.1,
      paddingHorizontal: 0,
      paddingVertical: spacing.md,
      textAlignVertical: 'bottom',
    },
    addAction: {
      alignItems: 'center',
      alignSelf: 'flex-end',
      justifyContent: 'flex-end',
      minHeight: 44,
      minWidth: 44,
      paddingBottom: spacing.md + 2,
      paddingLeft: spacing.md,
    },
    addLabel: {
      color: colors.textPrimary,
      fontFamily: fontFamily.sansSemiBold,
      fontSize: 14,
      lineHeight: 20,
    },
    addLabelDisabled: { color: colors.textMuted },
    controls: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.md,
      height: 32,
      marginTop: 10,
    },
    control: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.xs,
      minHeight: 32,
      paddingHorizontal: spacing.xs,
    },
    selectedDeadline: { backgroundColor: colors.bgSubtle, borderRadius: 999, paddingHorizontal: spacing.sm },
    urgencyDot: { width: 8, height: 8, borderRadius: 4 },
    controlLabel: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 13,
      lineHeight: 18,
    },
  });
}
