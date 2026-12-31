import { TearOffCalendarMode } from '../components/calendar/TearOffCalendarMode.tsx';
import { parseCalendarRequest, type CalendarRequest } from '../utils/calendarGrid.ts';
import { Bell, CalendarDays, ListChecks, Palette } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Keyboard, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import DraggableFlatList, { type RenderItemParams } from 'react-native-draggable-flatlist';
import ReanimatedDrawerLayout, {
  DrawerKeyboardDismissMode,
  DrawerPosition,
  DrawerType,
  type DrawerLayoutMethods,
} from 'react-native-gesture-handler/ReanimatedDrawerLayout';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomBorderInput, type BottomBorderInputHandle } from '../components/BottomBorderInput.tsx';
import { CompletedDrawer } from '../components/CompletedDrawer.tsx';
import { EditTodoSheet, type EditTodoSheetHandle } from '../components/EditTodoSheet.tsx';
import { ReminderSheet, type ReminderSheetHandle } from '../components/ReminderSheet.tsx';
import { ThemeSheet, type ThemeSheetHandle } from '../components/ThemeSheet.tsx';
import { TodoRow } from '../components/TodoRow.tsx';
import { UndoToast } from '../components/UndoToast.tsx';
import { SeasonalAtmosphere, SeasonalHeaderBadge } from '../components/seasonal/SeasonalEnvironment.tsx';
import { useTodoStore } from '../store/useTodoStore.ts';
import { fontFamily, spacing, touchTargetMin } from '../theme/tokens.ts';
import { useAppTheme } from '../theme/useAppTheme.ts';
import type { TodoItem } from '../types/todo.ts';
import { runAfterKeyboardDismiss } from '../utils/keyboard.ts';
import { getEmptyStateCopy } from '../utils/emptyStateCopy.ts';
import { countCompletedToday } from '../utils/groupCompletedByDate.ts';
import { consumeCalendarRequest, nativeReminderBridge, nativeWidgetBridge } from '../widget/nativeWidgetBridge.ts';

const DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

export function RootScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const drawerRef = useRef<DrawerLayoutMethods>(null);
  const inputRef = useRef<BottomBorderInputHandle>(null);
  const editSheetRef = useRef<EditTodoSheetHandle>(null);
  const reminderSheetRef = useRef<ReminderSheetHandle>(null);
  const themeSheetRef = useRef<ThemeSheetHandle>(null);
  const [launchReady, setLaunchReady] = useState(!nativeWidgetBridge.isSupported);
  const [calendar, setCalendar] = useState<CalendarRequest | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [remindersReady, setRemindersReady] = useState(true);
  const { preference, colors, season, isAutoSeason, isDark } = useAppTheme();
  const activeTodos = useTodoStore((state) => state.activeTodos);
  const completedTodos = useTodoStore((state) => state.completedTodos);
  const undoTodo = useTodoStore((state) => state.undoTodo);
  const addTodo = useTodoStore((state) => state.addTodo);
  const updateTodo = useTodoStore((state) => state.updateTodo);
  const toggleTodo = useTodoStore((state) => state.toggleTodo);
  const deleteCompletedTodo = useTodoStore((state) => state.deleteCompletedTodo);
  const deleteTodo = useTodoStore((state) => state.deleteTodo);
  const undoDelete = useTodoStore((state) => state.undoDelete);
  const reorderTodo = useTodoStore((state) => state.reorderTodo);
  const setTheme = useTodoStore((state) => state.setTheme);
  const [displayNow, setDisplayNow] = useState(() => new Date());
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const syncReminderPerms = () => {
      void nativeReminderBridge.getPermissionStatus().then((status) => {
        setRemindersReady(status.notificationsGranted && status.exactAlarmGranted);
      });
    };
    syncReminderPerms();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setDisplayNow(new Date());
        syncReminderPerms();
      }
    });
    return () => subscription.remove();
  }, []);
  const emptyCopy = getEmptyStateCopy(displayNow, countCompletedToday(completedTodos, displayNow));
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      drawerRef.current?.closeDrawer();
      return true;
    });
    return () => subscription.remove();
  }, [isDrawerOpen]);

  const openCalendar = useCallback((request: CalendarRequest) => {
    Keyboard.dismiss();
    drawerRef.current?.closeDrawer();
    editSheetRef.current?.dismiss();
    reminderSheetRef.current?.dismiss();
    themeSheetRef.current?.dismiss();
    setCalendar(request);
  }, []);

  const triggerCaptureFocus = useCallback(() => {
    setCalendar(null);
    drawerRef.current?.closeDrawer();
    editSheetRef.current?.dismiss();
    reminderSheetRef.current?.dismiss();
    themeSheetRef.current?.dismiss();
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!nativeWidgetBridge.isSupported) return undefined;

    const checkPendingCapture = () => {
      void consumeCalendarRequest().then((value) => {
        const request = parseCalendarRequest(value);
        if (request) openCalendar(request);
        setLaunchReady(true);
      }, () => setLaunchReady(true));
      void nativeWidgetBridge.consumeCaptureRequest().then((requested) => {
        if (requested) triggerCaptureFocus();
      });
    };

    checkPendingCapture();
    const captureSubscription = nativeWidgetBridge.subscribeCaptureRequests(checkPendingCapture);
    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') checkPendingCapture();
    });

    return () => {
      captureSubscription();
      appStateSubscription.remove();
    };
  }, [openCalendar, triggerCaptureFocus]);

  const openEditor = useCallback((todo: TodoItem) => {
    runAfterKeyboardDismiss(() => {
      editSheetRef.current?.present(todo);
    });
  }, []);

  const handleToggle = useCallback((id: string) => {
    Keyboard.dismiss();
    toggleTodo(id);
  }, [toggleTodo]);

  const handleDelete = useCallback((id: string) => {
    Keyboard.dismiss();
    deleteTodo(id);
  }, [deleteTodo]);

  const handleDragBegin = useCallback(() => {
    Keyboard.dismiss();
  }, []);

  const renderItem = useCallback(({ item, drag, isActive }: RenderItemParams<TodoItem>) => (
    <TodoRow
      todo={item}
      colors={colors}
      season={season}
      isDark={isDark}
      drag={drag}
      isActive={isActive}
      onToggle={handleToggle}
      onEdit={openEditor}
      onDelete={handleDelete}
    />
  ), [colors, handleDelete, handleToggle, isDark, openEditor, season]);

  const handleDragEnd = useCallback(({ from, to }: { from: number; to: number }) => {
    const todo = activeTodos[from];
    if (todo === undefined || from === to) return;
    reorderTodo(todo.id, to);
  }, [activeTodos, reorderTodo]);

  const openDrawer = useCallback(() => {
    runAfterKeyboardDismiss(() => {
      drawerRef.current?.openDrawer();
    });
  }, []);

  const closeDrawer = useCallback(() => drawerRef.current?.closeDrawer(), []);
  const restoreCompleted = useCallback((id: string) => {
    toggleTodo(id);
    setRestored(true);
    setTimeout(() => setRestored(false), 2000);
  }, [toggleTodo]);
  const clearCompleted = useCallback(() => completedTodos.forEach((todo) => deleteCompletedTodo(todo.id)), [completedTodos, deleteCompletedTodo]);

  const openThemeSheet = useCallback(() => {
    runAfterKeyboardDismiss(() => {
      themeSheetRef.current?.present();
    });
  }, []);

  const openReminderSheet = useCallback(() => {
    runAfterKeyboardDismiss(() => {
      reminderSheetRef.current?.present();
    });
  }, []);

  const renderDrawer = useCallback(() => (
    <CompletedDrawer
      todos={completedTodos}
      colors={colors}
      season={season}
      isDark={isDark}
      isOpen={isDrawerOpen}
      onClose={closeDrawer}
      onDelete={deleteTodo}
      onClearAll={clearCompleted}
      onRestore={restoreCompleted}
    />
  ), [clearCompleted, closeDrawer, colors, completedTodos, deleteTodo, isDark, isDrawerOpen, restoreCompleted, season]);

  // Let the initial widget intent choose which input (if any) owns the keyboard.
  if (!launchReady) return null;

  return (
    <>
      <ReanimatedDrawerLayout
        ref={drawerRef}
        drawerPosition={DrawerPosition.LEFT}
        drawerType={DrawerType.FRONT}
        drawerWidth={Math.min(width * 0.88, 390)}
        drawerBackgroundColor={colors.bgSurface}
        overlayColor={colors.backdrop}
        keyboardDismissMode={DrawerKeyboardDismissMode.ON_DRAG}
        edgeWidth={28}
        minSwipeDistance={8}
        renderNavigationView={renderDrawer}
        onDrawerOpen={() => setIsDrawerOpen(true)}
        onDrawerClose={() => setIsDrawerOpen(false)}
      >
        <View style={[styles.screen, { paddingTop: insets.top }]}
          importantForAccessibility={calendar ? 'no-hide-descendants' : 'auto'}>
          <SeasonalAtmosphere season={season} isDark={isDark} colors={colors} active={calendar === null && !isDrawerOpen} />
          <View style={styles.topBar}>
            <View style={styles.dateGroup}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Open accomplished archive, ${completedTodos.length} entries`}
                onPress={openDrawer}
                style={styles.iconButton}
              >
                <ListChecks color={colors.accent} size={20} strokeWidth={1.75} />
              </Pressable>
              <Text numberOfLines={1} adjustsFontSizeToFit style={styles.date}>{DATE_FORMATTER.format(new Date())}</Text>
              <SeasonalHeaderBadge season={season} isAutoSeason={isAutoSeason} colors={colors} />
            </View>
            <View style={styles.topActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open calendar"
                onPress={() => openCalendar({ date: new Date(), overlay: null })}
                style={styles.iconButton}
              >
                <CalendarDays color={colors.textPrimary} size={20} strokeWidth={1.75} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Configure deadline reminders"
                onPress={openReminderSheet}
                style={styles.iconButton}
              >
                <Bell color={colors.textPrimary} size={20} strokeWidth={1.75} />
                {!remindersReady ? <View style={styles.reminderDot} /> : null}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Choose theme, current ${preference}`}
                onPress={openThemeSheet}
                style={styles.iconButton}
              >
                <Palette color={colors.textPrimary} size={20} strokeWidth={1.75} />
              </Pressable>
            </View>
          </View>
          <BottomBorderInput ref={inputRef} active={calendar === null} colors={colors} onSubmit={addTodo} />
          <View style={styles.listSpace} />
          <DraggableFlatList
            data={activeTodos}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            onDragBegin={handleDragBegin}
            onDragEnd={handleDragEnd}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={<View style={styles.emptyState}><View style={styles.emptyAccent} /><Text style={styles.emptyHeadline}>{emptyCopy.headline}</Text><Text style={styles.emptySubline}>{emptyCopy.subline}</Text></View>}
            ListFooterComponent={
              <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.listDismissArea} />
            }
            ListFooterComponentStyle={styles.listFooter}
            contentContainerStyle={styles.listContent}
          />
        </View>
      </ReanimatedDrawerLayout>
      {calendar && <TearOffCalendarMode request={calendar} onClose={() => setCalendar(null)} />}
      <UndoToast visible={undoTodo !== null} colors={colors} onUndo={undoDelete} />
      <EditTodoSheet ref={editSheetRef} colors={colors} onSave={updateTodo} />
      <ReminderSheet
        ref={reminderSheetRef}
        colors={colors}
        onPermissionStatusChange={(status) =>
          setRemindersReady(status.notificationsGranted && status.exactAlarmGranted)
        }
      />
      <ThemeSheet ref={themeSheetRef} colors={colors} value={preference} onChange={setTheme} />
      {restored ? <View style={[styles.restoreToast, { bottom: insets.bottom + 20 }]}><Text style={styles.restoreText}>Returned to your list.</Text></View> : null}
    </>
  );
}

function createStyles(colors: ReturnType<typeof useAppTheme>['colors']) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.bgCanvas, flex: 1, paddingHorizontal: spacing.xl, overflow: 'hidden' },
    topBar: { alignItems: 'center', flexDirection: 'row', height: 48, justifyContent: 'space-between' },
    topActions: { alignItems: 'center', flexDirection: 'row' },
    reminderDot: {
      backgroundColor: colors.urgencyHigh,
      borderRadius: 999,
      height: 7,
      position: 'absolute',
      right: 10,
      top: 10,
      width: 7,
    },
    dateGroup: { flexShrink: 1, alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
    date: {
      flexShrink: 1,
      color: colors.textPrimary,
      fontFamily: fontFamily.editorialMedium,
      fontSize: 22,
      letterSpacing: -0.2,
      lineHeight: 28,
    },
    iconButton: {
      alignItems: 'center',
      height: touchTargetMin,
      justifyContent: 'center',
      width: touchTargetMin,
    },
    listSpace: { height: spacing.xxl },
    emptyState: { alignItems: 'center', flex: 1, justifyContent: 'center', paddingBottom: 80 },
    emptyAccent: { width: 26, height: StyleSheet.hairlineWidth, backgroundColor: colors.borderHairline, marginBottom: 20 },
    emptyHeadline: { color: colors.textPrimary, fontFamily: fontFamily.editorialItalic, fontSize: 21, lineHeight: 30, textAlign: 'center' },
    emptySubline: { color: colors.textSecondary, fontFamily: fontFamily.sansRegular, fontSize: 13, lineHeight: 19, marginTop: 7, textAlign: 'center' },
    listContent: { flexGrow: 1 },
    listFooter: { flex: 1 },
    listDismissArea: { flex: 1, minHeight: spacing.xxl },
    restoreToast: { alignSelf: 'center', backgroundColor: colors.toastBg, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 14, position: 'absolute' },
    restoreText: { color: colors.toastText, fontFamily: fontFamily.sansRegular, fontSize: 14 },
  });
}
