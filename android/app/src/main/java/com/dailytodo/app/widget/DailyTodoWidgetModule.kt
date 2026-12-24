package com.dailytodo.app.widget

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.dailytodo.app.reminder.DeadlineReminderPlanner
import com.dailytodo.app.reminder.DeadlineReminderScheduler
import com.dailytodo.app.reminder.DeadlineReminderStorage
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import org.json.JSONObject

class DailyTodoWidgetModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = NAME

  override fun initialize() {
    super.initialize()
    DailyTodoWidgetNotifier.attachContext(reactApplicationContext)
  }

  override fun invalidate() {
    DailyTodoWidgetNotifier.detachContext(reactApplicationContext)
    super.invalidate()
  }

  @ReactMethod
  fun setSnapshot(snapshotJson: String, promise: Promise) {
    val saved = WidgetStorage.saveAuthoritativeSnapshot(reactApplicationContext, snapshotJson)
    if (saved) {
      DailyTodoWidgetUpdater.updateAllWidgets(reactApplicationContext)
    }
    promise.resolve(null)
  }

  @ReactMethod
  fun getPendingActionsJson(promise: Promise) {
    promise.resolve(WidgetStorage.getPendingActionsJson(reactApplicationContext))
  }

  @ReactMethod
  fun ackPendingActions(actionIds: ReadableArray, promise: Promise) {
    val ids = buildSet {
      for (index in 0 until actionIds.size()) {
        val value = actionIds.getString(index)?.trim()
        if (!value.isNullOrEmpty()) add(value)
      }
    }
    WidgetStorage.ackPendingActions(reactApplicationContext, ids)
    promise.resolve(null)
  }

  @ReactMethod
  fun consumeCalendarRequest(promise: Promise) {
    promise.resolve(DailyTodoWidgetNotifier.consumeCalendarRequest())
  }

  @ReactMethod
  fun consumeCaptureRequest(promise: Promise) {
    promise.resolve(DailyTodoWidgetNotifier.consumeCaptureRequest())
  }

  @ReactMethod
  fun refreshWidgets(promise: Promise) {
    DailyTodoWidgetUpdater.updateAllWidgets(reactApplicationContext)
    promise.resolve(null)
  }

  @ReactMethod
  fun getReminderSettingsJson(promise: Promise) {
    val current = DeadlineReminderStorage.readSettings(reactApplicationContext)
    promise.resolve(DeadlineReminderPlanner.serializeSettings(current))
  }

  @ReactMethod
  fun saveReminderSettingsJson(settingsJson: String, promise: Promise) {
    val parsed = DeadlineReminderPlanner.parseSettings(settingsJson)
    val saved = DeadlineReminderStorage.saveSettings(reactApplicationContext, parsed)
    runCatching { DeadlineReminderScheduler.syncAll(reactApplicationContext) }
    promise.resolve(DeadlineReminderPlanner.serializeSettings(saved))
  }

  @ReactMethod
  fun getReminderPermissionStatusJson(promise: Promise) {
    val ctx = reactApplicationContext
    val payload = JSONObject()
      .put("notificationsGranted", DeadlineReminderScheduler.hasPostNotificationsPermission(ctx))
      .put("exactAlarmGranted", DeadlineReminderScheduler.canScheduleExactAlarms(ctx))
      .put("fullScreenIntentGranted", DeadlineReminderScheduler.canUseFullScreenIntent(ctx))
      .put("apiLevel", Build.VERSION.SDK_INT)
    promise.resolve(payload.toString())
  }

  @ReactMethod
  fun openReminderPermissionSettings(kind: String, promise: Promise) {
    val ctx = reactApplicationContext
    val pkgUri = Uri.parse("package:${ctx.packageName}")
    val intent = when (kind.trim().lowercase()) {
      "notifications" -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
        putExtra(Settings.EXTRA_APP_PACKAGE, ctx.packageName)
      }
      "exact_alarm" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, pkgUri)
      } else {
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkgUri)
      }
      "full_screen" -> if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkgUri)
      } else {
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkgUri)
      }
      else -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkgUri)
    }.apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    try {
      ctx.startActivity(intent)
    } catch (_: ActivityNotFoundException) {
      runCatching {
        ctx.startActivity(
          Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkgUri)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
      }
    }
    promise.resolve(null)
  }

  @ReactMethod
  fun triggerTestUrgentReminder(promise: Promise) {
    DeadlineReminderScheduler.triggerTestUrgentAlert(reactApplicationContext)
    promise.resolve(null)
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Required for React Native NativeEventEmitter compatibility.
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required for React Native NativeEventEmitter compatibility.
  }

  companion object {
    const val NAME = "DailyTodoWidget"
  }
}
