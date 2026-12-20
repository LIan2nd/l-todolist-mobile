import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { BellRing, Check, ShieldAlert } from 'lucide-react-native';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppState,
  BackHandler,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import { fontFamily, radii, spacing, type ThemeColors } from '../theme/tokens.ts';
import type {
  ReminderPermissionKind,
  ReminderPermissionStatus,
  ReminderSettings,
} from '../types/widget.ts';
import { nativeReminderBridge } from '../widget/nativeWidgetBridge.ts';

export interface ReminderSheetHandle {
  present(): void;
  dismiss(): void;
}

interface ReminderSheetProps {
  colors: ThemeColors;
  onPermissionStatusChange?(status: ReminderPermissionStatus): void;
}

const OFFSET_CHOICES: readonly { minutes: number; label: string }[] = [
  { minutes: 1440, label: '1d' },
  { minutes: 180, label: '3h' },
  { minutes: 60, label: '1h' },
  { minutes: 10, label: '10m' },
  { minutes: 0, label: 'Due' },
];

export const ReminderSheet = forwardRef<ReminderSheetHandle, ReminderSheetProps>(function ReminderSheet(
  { colors, onPermissionStatusChange },
  forwardedRef,
) {
  const modalRef = useRef<BottomSheetModal>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<ReminderSettings>({
    enabled: true,
    offsetsMinutes: [1440, 180, 60, 10, 0],
    urgentPopupEnabled: true,
  });
  const [perms, setPerms] = useState<ReminderPermissionStatus>({
    notificationsGranted: true,
    exactAlarmGranted: true,
    fullScreenIntentGranted: true,
    apiLevel: 34,
  });

  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const refreshState = useCallback(async () => {
    const [loadedSettings, loadedPerms] = await Promise.all([
      nativeReminderBridge.getSettings(),
      nativeReminderBridge.getPermissionStatus(),
    ]);
    setSettings(loadedSettings);
    setPerms(loadedPerms);
    onPermissionStatusChange?.(loadedPerms);
  }, [onPermissionStatusChange]);

  useEffect(() => {
    if (!isOpen) return undefined;
    void refreshState();
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      modalRef.current?.dismiss();
      return true;
    });
    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshState();
    });
    return () => {
      backSub.remove();
      appSub.remove();
    };
  }, [isOpen, refreshState]);

  useImperativeHandle(forwardedRef, () => ({
    present: () => {
      void refreshState();
      modalRef.current?.present();
    },
    dismiss: () => modalRef.current?.dismiss(),
  }), [refreshState]);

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

  const persist = useCallback((next: ReminderSettings) => {
    setSettings(next);
    void Haptics.selectionAsync();
    void nativeReminderBridge.saveSettings(next).then((saved) => setSettings(saved));
  }, []);

  const toggleMaster = useCallback(() => {
    persist({ ...settings, enabled: !settings.enabled });
  }, [persist, settings]);

  const toggleUrgentPopup = useCallback(() => {
    persist({ ...settings, urgentPopupEnabled: !settings.urgentPopupEnabled });
  }, [persist, settings]);

  const toggleOffset = useCallback((minutes: number) => {
    const exists = settings.offsetsMinutes.includes(minutes);
    const nextOffsets = exists
      ? settings.offsetsMinutes.filter((m) => m !== minutes)
      : [...settings.offsetsMinutes, minutes].sort((a, b) => b - a);
    if (nextOffsets.length === 0) return;
    persist({ ...settings, offsetsMinutes: nextOffsets });
  }, [persist, settings]);

  const handlePermissionTap = useCallback(async (kind: ReminderPermissionKind) => {
    if (
      kind === 'notifications' &&
      Platform.OS === 'android' &&
      Number(Platform.Version) >= 33
    ) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        await refreshState();
        return;
      }
    }
    await nativeReminderBridge.openPermissionSettings(kind);
  }, [refreshState]);

  const handleTestUrgentPopup = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    void nativeReminderBridge.triggerTestUrgentAlert();
  }, []);

  const showExactAlarmRow = perms.apiLevel >= 31 && !perms.exactAlarmGranted;
  const showFullScreenRow = perms.apiLevel >= 34 && !perms.fullScreenIntentGranted;

  return (
    <BottomSheetModal
      ref={modalRef}
      index={0}
      enableDynamicSizing
      enablePanDownToClose
      topInset={insets.top}
      backdropComponent={renderBackdrop}
      backgroundStyle={styles.background}
      handleIndicatorStyle={styles.handle}
      onChange={(index) => setIsOpen(index >= 0)}
    >
      <BottomSheetView style={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}>
        <Text style={styles.title}>Reminders</Text>
        <Text style={styles.subtitle}>
          Automatic alerts for tasks with deadlines so nothing slips past.
        </Text>

        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: settings.enabled }}
          onPress={toggleMaster}
          style={[styles.toggleRow, settings.enabled && styles.toggleRowActive]}
        >
          <View style={styles.toggleTextCol}>
            <Text style={styles.rowTitle}>Deadline reminders</Text>
            <Text style={styles.rowDesc}>Schedule background alarms automatically</Text>
          </View>
          <View style={[styles.pillBadge, settings.enabled && styles.pillBadgeActive]}>
            <Text style={[styles.pillBadgeText, settings.enabled && styles.pillBadgeTextActive]}>
              {settings.enabled ? 'On' : 'Off'}
            </Text>
          </View>
        </Pressable>

        {settings.enabled ? (
          <>
            <Text style={styles.sectionLabel}>Alert milestones</Text>
            <View style={styles.chipRow}>
              {OFFSET_CHOICES.map((choice) => {
                const selected = settings.offsetsMinutes.includes(choice.minutes);
                return (
                  <Pressable
                    key={choice.minutes}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    onPress={() => toggleOffset(choice.minutes)}
                    style={[styles.chip, selected && styles.chipSelected]}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {choice.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: settings.urgentPopupEnabled }}
              onPress={toggleUrgentPopup}
              style={[styles.toggleRow, settings.urgentPopupEnabled && styles.toggleRowActive]}
            >
              <View style={styles.toggleTextCol}>
                <Text style={styles.rowTitle}>Urgent full-screen popup</Text>
                <Text style={styles.rowDesc}>
                  Alarm-style popup on lockscreen at 10m &amp; due time
                </Text>
              </View>
              <View style={[styles.pillBadge, settings.urgentPopupEnabled && styles.pillBadgeActive]}>
                <Text
                  style={[
                    styles.pillBadgeText,
                    settings.urgentPopupEnabled && styles.pillBadgeTextActive,
                  ]}
                >
                  {settings.urgentPopupEnabled ? 'On' : 'Off'}
                </Text>
              </View>
            </Pressable>

            {(!perms.notificationsGranted || showExactAlarmRow || showFullScreenRow) ? (
              <View style={styles.permissionBox}>
                <View style={styles.permissionHeader}>
                  <ShieldAlert color={colors.urgencyHigh} size={15} strokeWidth={2} />
                  <Text style={styles.permissionTitle}>Permissions needed for reliable alerts</Text>
                </View>

                {!perms.notificationsGranted ? (
                  <Pressable
                    onPress={() => void handlePermissionTap('notifications')}
                    style={styles.permButton}
                  >
                    <Text style={styles.permButtonText}>Allow notifications</Text>
                  </Pressable>
                ) : null}

                {showExactAlarmRow ? (
                  <Pressable
                    onPress={() => void handlePermissionTap('exact_alarm')}
                    style={styles.permButton}
                  >
                    <Text style={styles.permButtonText}>Allow exact alarms &amp; reminders</Text>
                  </Pressable>
                ) : null}

                {showFullScreenRow ? (
                  <Pressable
                    onPress={() => void handlePermissionTap('full_screen')}
                    style={styles.permButton}
                  >
                    <Text style={styles.permButtonText}>Allow full-screen urgent popup</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <View style={styles.readyRow}>
                <Check color={colors.checkboxDone} size={14} strokeWidth={2.2} />
                <Text style={styles.readyText}>All alert permissions ready</Text>
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={handleTestUrgentPopup}
              style={({ pressed }) => [styles.testButton, pressed && styles.testButtonPressed]}
            >
              <BellRing color={colors.textPrimary} size={16} strokeWidth={1.9} />
              <Text style={styles.testButtonText}>Test urgent popup</Text>
            </Pressable>
          </>
        ) : null}
      </BottomSheetView>
    </BottomSheetModal>
  );
});

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    background: { backgroundColor: colors.bgSurface, borderRadius: radii.sheet },
    handle: { backgroundColor: colors.borderHairline, width: 36 },
    content: { paddingBottom: spacing.xl, paddingHorizontal: spacing.xl },
    title: {
      color: colors.textPrimary,
      fontFamily: fontFamily.editorialMedium,
      fontSize: 19,
      lineHeight: 26,
    },
    subtitle: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansRegular,
      fontSize: 13,
      lineHeight: 19,
      marginBottom: spacing.lg,
      marginTop: 4,
    },
    sectionLabel: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 12,
      lineHeight: 18,
      marginBottom: spacing.sm,
      marginTop: spacing.md,
    },
    toggleRow: {
      alignItems: 'center',
      backgroundColor: colors.bgSubtle,
      borderRadius: radii.md,
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
    },
    toggleRowActive: {
      backgroundColor: colors.accentSoft,
    },
    toggleTextCol: { flex: 1, paddingRight: spacing.md },
    rowTitle: {
      color: colors.textPrimary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 14,
      lineHeight: 20,
    },
    rowDesc: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansRegular,
      fontSize: 12,
      lineHeight: 17,
      marginTop: 2,
    },
    pillBadge: {
      backgroundColor: colors.bgSurface,
      borderRadius: radii.pill,
      paddingHorizontal: 12,
      paddingVertical: 5,
    },
    pillBadgeActive: {
      backgroundColor: colors.accent,
    },
    pillBadgeText: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 12,
    },
    pillBadgeTextActive: {
      color: colors.bgSurface,
    },
    chipRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginBottom: spacing.xs,
    },
    chip: {
      alignItems: 'center',
      backgroundColor: colors.bgSubtle,
      borderRadius: radii.md,
      flex: 1,
      minHeight: 40,
      justifyContent: 'center',
    },
    chipSelected: {
      backgroundColor: colors.accentSoft,
      borderColor: colors.accent,
      borderWidth: 1,
    },
    chipText: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 13,
    },
    chipTextSelected: {
      color: colors.textPrimary,
    },
    permissionBox: {
      backgroundColor: colors.bgSubtle,
      borderRadius: radii.md,
      gap: spacing.sm,
      marginTop: spacing.md,
      padding: spacing.md,
    },
    permissionHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 6,
    },
    permissionTitle: {
      color: colors.textPrimary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 12,
    },
    permButton: {
      backgroundColor: colors.bgSurface,
      borderRadius: radii.md,
      minHeight: 40,
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
    },
    permButtonText: {
      color: colors.accent,
      fontFamily: fontFamily.sansMedium,
      fontSize: 13,
    },
    readyRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 6,
      marginTop: spacing.md,
    },
    readyText: {
      color: colors.textSecondary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 12,
    },
    testButton: {
      alignItems: 'center',
      backgroundColor: colors.bgSubtle,
      borderRadius: radii.md,
      flexDirection: 'row',
      gap: spacing.sm,
      justifyContent: 'center',
      marginTop: spacing.md,
      minHeight: 46,
    },
    testButtonPressed: {
      opacity: 0.78,
    },
    testButtonText: {
      color: colors.textPrimary,
      fontFamily: fontFamily.sansMedium,
      fontSize: 14,
    },
  });
}
