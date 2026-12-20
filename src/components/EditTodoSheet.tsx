import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { CalendarDays } from 'lucide-react-native';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BackHandler, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fontFamily, radii, spacing, type ThemeColors } from '../theme/tokens.ts';
import type { TodoItem, UpdateTodoInput, UrgencyLevel } from '../types/todo.ts';
import { formatTodoDate } from '../utils/dateFormat.ts';
import { runAfterKeyboardDismiss } from '../utils/keyboard.ts';
import { getNextUrgency } from '../utils/todoForm.ts';
import { DeadlineSheet } from './DeadlineSheet.tsx';

export interface EditTodoSheetHandle {
  present(todo: TodoItem): void;
  dismiss(): void;
}

interface EditTodoSheetProps {
  colors: ThemeColors;
  onSave(id: string, input: UpdateTodoInput): void;
}

export const EditTodoSheet = forwardRef<EditTodoSheetHandle, EditTodoSheetProps>(function EditTodoSheet(
  { colors, onSave },
  forwardedRef,
) {
  const modalRef = useRef<BottomSheetModal>(null);
  const deadlineRef = useRef<BottomSheetModal>(null);
  const [todo, setTodo] = useState<TodoItem | null>(null);
  const [title, setTitle] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('normal');
  const [dueAt, setDueAt] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);

  useImperativeHandle(forwardedRef, () => ({
    present: (selectedTodo) => {
      setTodo(selectedTodo);
      setTitle(selectedTodo.title);
      setUrgency(selectedTodo.urgency);
      setDueAt(selectedTodo.dueAt);
      modalRef.current?.present();
    },
    dismiss: () => modalRef.current?.dismiss(),
  }), []);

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

  const save = useCallback(() => {
    if (todo === null || title.trim().length === 0) return;
    onSave(todo.id, { title, urgency, dueAt });
    Keyboard.dismiss();
    modalRef.current?.dismiss();
  }, [dueAt, onSave, title, todo, urgency]);

  return (
    <>
      <BottomSheetModal
        ref={modalRef}
        index={0}
        enableDynamicSizing
        enablePanDownToClose
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustPan"
        enableBlurKeyboardOnGesture
        topInset={insets.top}
        backdropComponent={renderBackdrop}
        backgroundStyle={styles.background}
        handleIndicatorStyle={styles.handle}
        onChange={(index) => setIsOpen(index >= 0)}
        onDismiss={() => {
          Keyboard.dismiss();
          setTodo(null);
        }}
      >
        <BottomSheetView style={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}>
          <Text style={styles.sheetTitle}>Edit task</Text>
          <BottomSheetTextInput
            accessibilityLabel="Task title"
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={save}
            returnKeyType="done"
            selectionColor={colors.textPrimary}
            style={styles.input}
          />
          <View style={styles.controls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Urgency: ${urgency}`}
              onPress={() => setUrgency((current) => getNextUrgency(current))}
              style={styles.control}
            >
              <View style={[styles.dot, { backgroundColor: getUrgencyColor(urgency, colors) }]} />
              <Text style={styles.controlLabel}>{capitalize(urgency)}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit deadline"
              onPress={() => runAfterKeyboardDismiss(() => deadlineRef.current?.present())}
              style={[styles.control, dueAt !== null && styles.selectedDeadline]}
            >
              <CalendarDays color={colors.textSecondary} size={14} strokeWidth={1.75} />
              <Text style={styles.controlLabel}>{dueAt === null ? 'Unscheduled' : formatTodoDate(dueAt)}</Text>
            </Pressable>
          </View>
          <Pressable accessibilityRole="button" onPress={save} style={styles.saveButton}>
            <Text style={styles.saveLabel}>Save</Text>
          </Pressable>
        </BottomSheetView>
      </BottomSheetModal>
      <DeadlineSheet ref={deadlineRef} colors={colors} value={dueAt} onChange={setDueAt} />
    </>
  );
});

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
    background: { backgroundColor: colors.bgSurface, borderRadius: radii.sheet },
    handle: { backgroundColor: colors.borderHairline, width: 36 },
    content: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl },
    sheetTitle: {
      color: colors.textPrimary,
      fontFamily: fontFamily.editorialMedium,
      fontSize: 19,
      lineHeight: 26,
      letterSpacing: -0.2,
      marginBottom: spacing.lg,
    },
    input: {
      backgroundColor: 'transparent',
      borderBottomColor: colors.inputBorderFocus,
      borderBottomWidth: 1.5,
      color: colors.textPrimary,
      fontFamily: fontFamily.sansRegular,
      fontSize: 17,
      lineHeight: 24,
      paddingHorizontal: 0,
      paddingVertical: spacing.md,
    },
    controls: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, height: 48, marginTop: 10 },
    control: { alignItems: 'center', flexDirection: 'row', gap: spacing.xs, minHeight: 44, paddingHorizontal: spacing.sm },
    selectedDeadline: { backgroundColor: colors.bgSubtle, borderRadius: radii.pill },
    dot: { borderRadius: 4, height: 8, width: 8 },
    controlLabel: { color: colors.textSecondary, fontFamily: fontFamily.sansMedium, fontSize: 13 },
    saveButton: {
      alignItems: 'center',
      alignSelf: 'flex-end',
      backgroundColor: colors.textPrimary,
      borderRadius: radii.pill,
      justifyContent: 'center',
      marginTop: spacing.xl,
      minHeight: 44,
      paddingHorizontal: spacing.xl,
    },
    saveLabel: { color: colors.bgCanvas, fontFamily: fontFamily.sansSemiBold, fontSize: 14 },
  });
}
