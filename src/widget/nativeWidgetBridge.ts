import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

import type {
  ReminderPermissionKind,
  ReminderPermissionStatus,
  ReminderSettings,
  WidgetNativeBridge,
} from '../types/widget.ts';

interface NativeDailyTodoWidgetModule {
  setSnapshot(snapshotJson: string): Promise<void>;
  getPendingActionsJson(): Promise<string>;
  ackPendingActions(actionIds: string[]): Promise<void>;
  consumeCalendarRequest?(): Promise<string | null>;
  consumeCaptureRequest(): Promise<boolean>;
  getReminderSettingsJson?(): Promise<string>;
  saveReminderSettingsJson?(settingsJson: string): Promise<string>;
  getReminderPermissionStatusJson?(): Promise<string>;
  openReminderPermissionSettings?(kind: string): Promise<void>;
  triggerTestUrgentReminder?(): Promise<void>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

const EVENT_PENDING_ACTIONS = 'DailyTodoWidgetPendingActions';
const EVENT_CAPTURE_REQUESTED = 'DailyTodoWidgetCaptureRequested';

const nativeModule: NativeDailyTodoWidgetModule | null =
  Platform.OS === 'android'
    ? ((NativeModules.DailyTodoWidget as NativeDailyTodoWidgetModule | undefined) ?? null)
    : null;

const emitter = nativeModule !== null ? new NativeEventEmitter(nativeModule) : null;

export async function consumeCalendarRequest() {
  const request = await nativeModule?.consumeCalendarRequest?.();
  return request ? JSON.parse(request) as unknown : null;
}

export const nativeWidgetBridge: WidgetNativeBridge = {
  isSupported: nativeModule !== null,

  async setSnapshot(snapshotJson: string): Promise<void> {
    if (nativeModule === null) return;
    await nativeModule.setSnapshot(snapshotJson);
  },

  async getPendingActionsJson(): Promise<string> {
    if (nativeModule === null) return '[]';
    return nativeModule.getPendingActionsJson();
  },

  async ackPendingActions(actionIds: string[]): Promise<void> {
    if (nativeModule === null || actionIds.length === 0) return;
    await nativeModule.ackPendingActions(actionIds);
  },

  async consumeCaptureRequest(): Promise<boolean> {
    if (nativeModule === null) return false;
    return nativeModule.consumeCaptureRequest();
  },

  subscribePendingActions(listener: () => void): () => void {
    if (emitter === null) return () => {};
    const subscription = emitter.addListener(EVENT_PENDING_ACTIONS, listener);
    return () => subscription.remove();
  },

  subscribeCaptureRequests(listener: () => void): () => void {
    if (emitter === null) return () => {};
    const subscription = emitter.addListener(EVENT_CAPTURE_REQUESTED, listener);
    return () => subscription.remove();
  },
};

const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: true,
  offsetsMinutes: [1440, 180, 60, 10, 0],
  urgentPopupEnabled: true,
};

const DEFAULT_PERMISSION_STATUS: ReminderPermissionStatus = {
  notificationsGranted: true,
  exactAlarmGranted: true,
  fullScreenIntentGranted: true,
  apiLevel: 34,
};

export const nativeReminderBridge = {
  isSupported: nativeModule !== null,

  async getSettings(): Promise<ReminderSettings> {
    if (nativeModule?.getReminderSettingsJson == null) return DEFAULT_REMINDER_SETTINGS;
    try {
      const raw = await nativeModule.getReminderSettingsJson();
      const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
      return {
        enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
        offsetsMinutes: Array.isArray(parsed.offsetsMinutes)
          ? parsed.offsetsMinutes.filter((n): n is number => typeof n === 'number')
          : DEFAULT_REMINDER_SETTINGS.offsetsMinutes,
        urgentPopupEnabled:
          typeof parsed.urgentPopupEnabled === 'boolean' ? parsed.urgentPopupEnabled : true,
      };
    } catch {
      return DEFAULT_REMINDER_SETTINGS;
    }
  },

  async saveSettings(settings: ReminderSettings): Promise<ReminderSettings> {
    if (nativeModule?.saveReminderSettingsJson == null) return settings;
    try {
      const raw = await nativeModule.saveReminderSettingsJson(JSON.stringify(settings));
      const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
      return {
        enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : settings.enabled,
        offsetsMinutes: Array.isArray(parsed.offsetsMinutes)
          ? parsed.offsetsMinutes.filter((n): n is number => typeof n === 'number')
          : settings.offsetsMinutes,
        urgentPopupEnabled:
          typeof parsed.urgentPopupEnabled === 'boolean'
            ? parsed.urgentPopupEnabled
            : settings.urgentPopupEnabled,
      };
    } catch {
      return settings;
    }
  },

  async getPermissionStatus(): Promise<ReminderPermissionStatus> {
    if (nativeModule?.getReminderPermissionStatusJson == null) return DEFAULT_PERMISSION_STATUS;
    try {
      const raw = await nativeModule.getReminderPermissionStatusJson();
      const parsed = JSON.parse(raw) as Partial<ReminderPermissionStatus>;
      return {
        notificationsGranted: Boolean(parsed.notificationsGranted),
        exactAlarmGranted: Boolean(parsed.exactAlarmGranted),
        fullScreenIntentGranted: Boolean(parsed.fullScreenIntentGranted),
        apiLevel: typeof parsed.apiLevel === 'number' ? parsed.apiLevel : 34,
      };
    } catch {
      return DEFAULT_PERMISSION_STATUS;
    }
  },

  async openPermissionSettings(kind: ReminderPermissionKind): Promise<void> {
    if (nativeModule?.openReminderPermissionSettings == null) return;
    await nativeModule.openReminderPermissionSettings(kind);
  },

  async triggerTestUrgentAlert(): Promise<void> {
    if (nativeModule?.triggerTestUrgentReminder == null) return;
    await nativeModule.triggerTestUrgentReminder();
  },
};
