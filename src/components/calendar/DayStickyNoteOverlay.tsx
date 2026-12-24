import DateTimePicker from '@react-native-community/datetimepicker';
import { Check, Clock, Pin, Trash2, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTodoStore } from '../../store/useTodoStore.ts';
import { fontFamily, notePaper, peachLightColors, radii, typography } from '../../theme/tokens.ts';
import { useAppTheme } from '../../theme/useAppTheme.ts';
import type { TodoItem } from '../../types/todo.ts';
import {
  colorFor,
  dateKey,
  isPastCalendarDay,
  months,
  noteColors,
  twoDigits,
  weekdays,
} from '../../utils/calendarGrid.ts';
import {
  applyTimeToDate,
  createEndOfDayDeadline,
  getNextUrgency,
  isPastDeadline,
} from '../../utils/todoForm.ts';
import { calendarEaseOut } from './calendarMotion.ts';

interface DayProps {
  visible: boolean;
  topOffset: number;
  date: Date;
  past: boolean;
  todos: TodoItem[];
  autoCompose: boolean;
  onRequestClose(): void;
  onClosed(): void;
}

const ink = peachLightColors.textPrimary;

function timeLabel(timestamp: number) {
  const value = new Date(timestamp);
  return `${twoDigits(value.getHours())}:${twoDigits(value.getMinutes())}`;
}

function EditorView({
  date,
  todo,
  onCancel,
  onDone,
}: {
  date: Date;
  todo: TodoItem | null;
  onCancel(): void;
  onDone(): void;
}) {
  const { colors } = useAppTheme();
  const add = useTodoStore((state) => state.addTodo);
  const update = useTodoStore((state) => state.updateTodo);
  const remove = useTodoStore((state) => state.deleteTodo);
  const [title, setTitle] = useState(todo?.title ?? '');
  const [color, setColor] = useState(todo ? colorFor(todo) : ('yellow' as const));
  const [urgency, setUrgency] = useState(todo?.urgency ?? 'normal');
  const [dueAt, setDueAt] = useState(() => {
    if (todo?.dueAt !== undefined && todo.dueAt !== null) return todo.dueAt;
    const endOfDay = createEndOfDayDeadline(0, date.getTime());
    return isPastDeadline(endOfDay)
      ? new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999).getTime()
      : endOfDay;
  });
  const [picker, setPicker] = useState(false);
  const [timeError, setTimeError] = useState<string | null>(null);
  const canSave = title.trim().length > 0 && (todo !== null || !isPastDeadline(dueAt));

  function save() {
    if (!title.trim()) return;
    const currentNow = Date.now();
    if (
      todo === null &&
      (isPastCalendarDay(date, new Date(currentNow)) || isPastDeadline(dueAt, currentNow))
    ) {
      setTimeError('Choose a time still ahead.');
      return;
    }
    if (todo !== null && dueAt !== todo.dueAt && isPastDeadline(dueAt, currentNow)) {
      setTimeError('Choose a time still ahead.');
      return;
    }
    const input = { title: title.trim(), urgency, dueAt, noteColor: color };
    if (todo) update(todo.id, input);
    else add(input);
    onDone();
  }

  return (
    <>
      <View
        style={[
          styles.stageCard,
          { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
        ]}
      >
        <View style={styles.stageRow}>
          <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.dayNumber, { color: colors.textPrimary }]}>
            {date.getDate()}
          </Text>
          <View style={styles.stageMain}>
            <View style={[styles.stickyEditor, { backgroundColor: notePaper[color] }]}>
              <View style={styles.pushpinWrap} pointerEvents="none">
                <View style={styles.pushpinShadow} />
                <View style={styles.pushpinHead}>
                  <View style={styles.pushpinGlint} />
                </View>
              </View>
              <TextInput
                style={styles.editorInput}
                value={title}
                onChangeText={setTitle}
                placeholder="Write a task..."
                placeholderTextColor={peachLightColors.textSecondary}
                accessibilityLabel="Task title"
                autoFocus
                selectionColor={ink}
                multiline
                textAlignVertical="top"
              />
            </View>

            <View style={styles.metaRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Due time ${timeLabel(dueAt)}`}
                style={[styles.metaChip, { backgroundColor: colors.bgSubtle }]}
                onPress={() => setPicker(true)}
              >
                <Clock strokeWidth={1.75} color={colors.textSecondary} size={14} />
                <Text style={[typography.controlLabel, { color: colors.textPrimary }]}>
                  {timeLabel(dueAt)}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Urgency ${urgency}`}
                style={[styles.metaChip, { backgroundColor: colors.bgSubtle }]}
                onPress={() => setUrgency(getNextUrgency(urgency))}
              >
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        urgency === 'urgent'
                          ? colors.urgencyUrgent
                          : urgency === 'high'
                            ? colors.urgencyHigh
                            : colors.urgencyNormal,
                    },
                  ]}
                />
                <Text
                  style={[
                    typography.controlLabel,
                    { color: colors.textPrimary, textTransform: 'capitalize' },
                  ]}
                >
                  {urgency}
                </Text>
              </Pressable>
            </View>

            {timeError !== null ? (
              <Text style={[styles.timeError, { color: colors.urgencyUrgent }]}>{timeError}</Text>
            ) : null}
          </View>
        </View>
      </View>

      <View
        style={[
          styles.floatingBar,
          { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
        ]}
      >
        <View style={styles.swatchRow}>
          {noteColors.map((name) => {
            const active = color === name;
            return (
              <Pressable
                key={name}
                accessibilityRole="radio"
                accessibilityLabel={name}
                accessibilityState={{ checked: active }}
                hitSlop={4}
                onPress={() => setColor(name)}
                style={[
                  styles.swatchRing,
                  active && { borderColor: colors.textPrimary, borderWidth: 1.75 },
                ]}
              >
                <View style={[styles.swatchDot, { backgroundColor: notePaper[name] }]} />
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.barDivider, { backgroundColor: colors.borderHairline }]} />

        {todo !== null ? (
          <Pressable
            onPress={() => {
              remove(todo.id);
              onDone();
            }}
            hitSlop={6}
            style={styles.barIconButton}
            accessibilityRole="button"
            accessibilityLabel="Delete task"
          >
            <Trash2 size={18} strokeWidth={1.75} color={colors.urgencyUrgent} />
          </Pressable>
        ) : null}

        <Pressable
          onPress={onCancel}
          hitSlop={4}
          style={[styles.cancelCircle, { borderColor: colors.borderHairline }]}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
        >
          <X size={16} strokeWidth={1.8} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={!canSave}
          onPress={save}
          style={[
            styles.primaryPill,
            { backgroundColor: colors.accent },
            !canSave && { opacity: 0.5 },
          ]}
        >
          <Check color={colors.bgSurface} strokeWidth={2.2} size={15} />
          <Text style={[styles.primaryPillText, { color: colors.bgSurface }]}>Save</Text>
        </Pressable>
      </View>

      {picker ? (
        <DateTimePicker
          value={new Date(dueAt)}
          mode="time"
          onChange={(event, time) => {
            setPicker(false);
            if (event.type === 'set' && time) {
              const candidate = applyTimeToDate(date.getTime(), time.getTime());
              if ((todo === null || candidate !== todo.dueAt) && isPastDeadline(candidate)) {
                setTimeError('Choose a time still ahead.');
                return;
              }
              setTimeError(null);
              setDueAt(candidate);
            }
          }}
        />
      ) : null}
    </>
  );
}

export function DayStickyNoteOverlay({
  visible,
  topOffset,
  date,
  past,
  todos,
  autoCompose,
  onRequestClose,
  onClosed,
}: DayProps) {
  const { colors } = useAppTheme();
  const reduced = useReducedMotion();
  const toggle = useTodoStore((state) => state.toggleTodo);
  const [editing, setEditing] = useState<TodoItem | 'new' | null>(
    autoCompose && !past ? 'new' : null,
  );
  const progress = useSharedValue(0);
  const latestOnClosedRef = useRef(onClosed);
  latestOnClosedRef.current = onClosed;

  const notifyClosed = useCallback(() => {
    latestOnClosedRef.current();
  }, []);

  const currentDayKey = dateKey(date);
  useEffect(() => {
    if (visible) {
      setEditing(autoCompose && !past ? 'new' : null);
    }
  }, [visible, currentDayKey, autoCompose, past]);

  useEffect(() => {
    if (visible) {
      progress.set(
        withTiming(1, {
          duration: reduced ? 0 : 195,
          easing: calendarEaseOut,
        }),
      );
    } else {
      Keyboard.dismiss();
      if (reduced) {
        progress.set(0);
        notifyClosed();
      } else {
        progress.set(
          withTiming(
            0,
            {
              duration: 160,
              easing: calendarEaseOut,
            },
            (finished) => {
              if (finished) scheduleOnRN(notifyClosed);
            },
          ),
        );
      }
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

  const activeEditing = past && editing === 'new' ? null : editing;

  const create = () => {
    if (!past) setEditing('new');
  };

  function requestClose() {
    Keyboard.dismiss();
    onRequestClose();
  }

  function handleEditorCancel() {
    Keyboard.dismiss();
    if (!autoCompose && todos.length > 0) {
      setEditing(null);
    } else {
      onRequestClose();
    }
  }

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityViewIsModal={visible}
    >
      <KeyboardAvoidingView style={styles.keyboardRoot} behavior="padding">
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={requestClose}
          accessibilityRole="button"
          accessibilityLabel="Dismiss day"
        />
        <View pointerEvents="none" style={{ height: topOffset, flexShrink: 1 }} />
        <View pointerEvents="box-none" style={styles.stageViewport}>
          <Animated.View
            needsOffscreenAlphaCompositing
            style={[styles.overlayGroup, cardAnimatedStyle]}
          >
            <View
              style={[
                styles.datePill,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
              ]}
            >
              <Text numberOfLines={1} style={[styles.datePillText, { color: colors.textPrimary }]}>
                {weekdays[date.getDay()]}, {months[date.getMonth()]} {date.getDate()}
              </Text>
            </View>

            {activeEditing !== null ? (
              <EditorView
                date={date}
                todo={activeEditing === 'new' ? null : activeEditing}
                onCancel={handleEditorCancel}
                onDone={requestClose}
              />
            ) : (
              <>
                <View
                  style={[
                    styles.stageCard,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
                  ]}
                >
                  <View style={styles.stageRow}>
                    <Text
                      adjustsFontSizeToFit
                      numberOfLines={1}
                      style={[styles.dayNumber, { color: colors.textPrimary }]}
                    >
                      {date.getDate()}
                    </Text>
                    <View style={styles.stageMain}>
                      {todos.length === 0 ? (
                        past ? (
                          <View style={[styles.dropzone, { borderColor: colors.borderHairline }]}>
                            <Text style={[typography.controlLabel, { color: colors.textSecondary }]}>
                              This day has passed.
                            </Text>
                          </View>
                        ) : (
                          <Pressable
                            accessibilityRole="button"
                            onPress={create}
                            style={({ pressed }) => [
                              styles.dropzone,
                              { borderColor: colors.inputBorderIdle + '88' },
                              pressed && { backgroundColor: colors.bgSubtle + '66' },
                            ]}
                          >
                            <View style={styles.dropzonePin}>
                              <Pin strokeWidth={1.85} color={colors.accent} size={24} />
                            </View>
                            <Text style={[styles.dropzoneText, { color: colors.textPrimary }]}>
                              Pin a task
                            </Text>
                          </Pressable>
                        )
                      ) : (
                        <ScrollView
                          style={styles.notesScroll}
                          contentContainerStyle={styles.notesContent}
                          showsVerticalScrollIndicator={false}
                        >
                          {todos.map((todo) => (
                            <View
                              key={todo.id}
                              style={[styles.noteCard, { backgroundColor: notePaper[colorFor(todo)] }]}
                            >
                              <View style={styles.listPin} pointerEvents="none" />
                              <Pressable
                                accessibilityRole="checkbox"
                                accessibilityState={{ checked: todo.isCompleted }}
                                accessibilityLabel={todo.title}
                                onPress={() => toggle(todo.id)}
                                style={styles.checkArea}
                              >
                                <View style={styles.checkCircle}>
                                  {todo.isCompleted ? (
                                    <Check size={14} strokeWidth={2.2} color={ink} />
                                  ) : null}
                                </View>
                              </Pressable>
                              <Pressable
                                accessibilityRole="button"
                                onPress={() => setEditing(todo)}
                                style={styles.noteBody}
                              >
                                <Text style={[styles.noteTitle, todo.isCompleted && styles.done]}>
                                  {todo.title}
                                </Text>
                                <Text style={styles.noteMeta}>
                                  {timeLabel(todo.dueAt!)} · {todo.urgency}
                                </Text>
                              </Pressable>
                            </View>
                          ))}
                        </ScrollView>
                      )}
                    </View>
                  </View>
                </View>

                <View
                  style={[
                    styles.floatingBar,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    onPress={requestClose}
                    style={({ pressed }) => [styles.closePill, pressed && { opacity: 0.7 }]}
                  >
                    <Text style={[styles.closePillText, { color: colors.textPrimary }]}>Close</Text>
                  </Pressable>
                  {!past ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={create}
                      style={({ pressed }) => [
                        styles.primaryPill,
                        { backgroundColor: colors.accent },
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <Pin color={colors.bgSurface} strokeWidth={1.9} size={14} />
                      <Text style={[styles.primaryPillText, { color: colors.bgSurface }]}>
                        Pin a task
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </>
            )}
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  keyboardRoot: {
    flex: 1,
  },
  stageViewport: {
    flexGrow: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  overlayGroup: {
    width: '100%',
    maxWidth: 396,
    alignItems: 'center',
    gap: 11,
  },
  datePill: {
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    paddingVertical: 8,
    boxShadow: '0px 4px 14px rgba(0, 0, 0, 0.08)',
  },
  datePillText: {
    fontFamily: fontFamily.sansSemiBold,
    fontSize: 14,
    lineHeight: 19,
  },
  stageCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    boxShadow: '0px 12px 28px rgba(0, 0, 0, 0.10)',
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  dayNumber: {
    minWidth: 56,
    fontSize: 48,
    lineHeight: 54,
    fontFamily: fontFamily.editorialMedium,
    letterSpacing: -1.8,
    includeFontPadding: false,
  },
  stageMain: {
    flex: 1,
  },
  dropzone: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 18,
    minHeight: 150,
    paddingHorizontal: 14,
    gap: 10,
  },
  dropzonePin: {
    transform: [{ rotate: '35deg' }],
  },
  dropzoneText: {
    fontFamily: fontFamily.sansSemiBold,
    fontSize: 16,
    lineHeight: 21,
  },
  notesScroll: {
    maxHeight: 206,
  },
  notesContent: {
    gap: 10,
    paddingTop: 5,
    paddingBottom: 2,
  },
  noteCard: {
    flexDirection: 'row',
    borderRadius: 8,
    boxShadow: '0px 2px 6px rgba(0, 0, 0, 0.08)',
  },
  listPin: {
    position: 'absolute',
    top: -3,
    left: 20,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: peachLightColors.urgencyUrgent,
  },
  checkArea: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 42,
  },
  checkCircle: {
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: ink,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteBody: {
    flex: 1,
    paddingVertical: 11,
    paddingRight: 10,
  },
  noteTitle: {
    color: ink,
    ...typography.taskTitle,
  },
  noteMeta: {
    color: peachLightColors.textSecondary,
    ...typography.deadlineMeta,
    marginTop: 2,
  },
  done: {
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
  stickyEditor: {
    minHeight: 156,
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
    boxShadow: '0px 6px 16px rgba(0, 0, 0, 0.12)',
    transform: [{ rotate: '-1.2deg' }],
  },
  pushpinWrap: {
    position: 'absolute',
    top: -8,
    alignSelf: 'center',
    alignItems: 'center',
  },
  pushpinShadow: {
    position: 'absolute',
    top: 13,
    width: 10,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
  },
  pushpinHead: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: peachLightColors.urgencyUrgent,
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.20)',
  },
  pushpinGlint: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#FFD6D2',
    marginTop: 2.5,
    marginLeft: 3,
  },
  editorInput: {
    flex: 1,
    color: ink,
    fontFamily: fontFamily.sansRegular,
    fontSize: 16,
    lineHeight: 23,
    padding: 0,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    minHeight: 32,
  },
  dot: {
    height: 8,
    width: 8,
    borderRadius: 4,
  },
  timeError: {
    fontFamily: fontFamily.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 6,
  },
  floatingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 7,
    boxShadow: '0px 8px 22px rgba(0, 0, 0, 0.10)',
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  swatchRing: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0, 0, 0, 0.08)',
  },
  barDivider: {
    width: StyleSheet.hairlineWidth,
    height: 20,
    marginHorizontal: 2,
  },
  barIconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closePill: {
    paddingHorizontal: 16,
    minHeight: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closePillText: {
    fontFamily: fontFamily.sansMedium,
    fontSize: 14,
    lineHeight: 19,
  },
  primaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    minHeight: 36,
    borderRadius: radii.pill,
  },
  primaryPillText: {
    fontFamily: fontFamily.sansSemiBold,
    fontSize: 14,
    lineHeight: 19,
  },
});
