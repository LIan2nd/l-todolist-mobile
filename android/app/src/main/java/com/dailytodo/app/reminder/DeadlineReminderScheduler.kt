package com.dailytodo.app.reminder

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.dailytodo.app.MainActivity
import com.dailytodo.app.R
import com.dailytodo.app.widget.WidgetStorage
import com.dailytodo.app.widget.WidgetUrgency
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object DeadlineReminderScheduler {
  const val CHANNEL_GENTLE = "daily_todo_reminders_gentle"
  const val CHANNEL_HEADS_UP = "daily_todo_reminders_heads_up"
  const val CHANNEL_URGENT = "daily_todo_reminders_urgent"

  const val ACTION_FIRE_REMINDER = "com.dailytodo.app.ACTION_FIRE_DEADLINE_REMINDER"
  const val ACTION_COMPLETE_TODO = "com.dailytodo.app.ACTION_REMINDER_COMPLETE_TODO"
  const val ACTION_SNOOZE_REMINDER = "com.dailytodo.app.ACTION_REMINDER_SNOOZE"

  const val EXTRA_REMINDER_KEY = "reminder_key"
  const val EXTRA_TODO_ID = "todo_id"
  const val EXTRA_TITLE = "todo_title"
  const val EXTRA_URGENCY = "todo_urgency"
  const val EXTRA_DUE_AT = "todo_due_at"
  const val EXTRA_OFFSET_MINUTES = "offset_minutes"
  const val EXTRA_TIER = "reminder_tier"
  const val EXTRA_IS_SNOOZE = "is_snooze"

  const val TEST_TODO_ID = "__test__"
  private const val SNOOZE_MINUTES = 15
  private const val NOTIF_ID_BASE = 41_000

  fun notificationIdForTodo(todoId: String): Int =
    NOTIF_ID_BASE + (todoId.hashCode() and 0x0FFF)

  fun canScheduleExactAlarms(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
    val am = context.getSystemService(AlarmManager::class.java) ?: return false
    return runCatching { am.canScheduleExactAlarms() }.getOrDefault(false)
  }

  fun canUseFullScreenIntent(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return true
    val nm = context.getSystemService(NotificationManager::class.java) ?: return false
    return runCatching { nm.canUseFullScreenIntent() }.getOrDefault(false)
  }

  fun hasPostNotificationsPermission(context: Context): Boolean {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.POST_NOTIFICATIONS,
      ) == PackageManager.PERMISSION_GRANTED
    } else {
      runCatching { NotificationManagerCompat.from(context).areNotificationsEnabled() }.getOrDefault(true)
    }
  }

  fun ensureNotificationChannels(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val nm = context.getSystemService(NotificationManager::class.java) ?: return

    val gentle = NotificationChannel(
      CHANNEL_GENTLE,
      "Pengingat Tenggat (1 Hari Sebelumnya)",
      NotificationManager.IMPORTANCE_DEFAULT,
    ).apply {
      description = "Pengingat awal agar sempat menyiapkan tugas."
    }

    val headsUp = NotificationChannel(
      CHANNEL_HEADS_UP,
      "Pengingat Mendekati Tenggat (3 Jam / 1 Jam)",
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      description = "Notifikasi prioritas saat tenggat tinggal beberapa jam."
      enableVibration(true)
      vibrationPattern = longArrayOf(0L, 250L, 150L, 250L)
    }

    val alarmSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
    val alarmAudioAttrs = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

    val urgent = NotificationChannel(
      CHANNEL_URGENT,
      "Peringatan Mendesak (10 Menit & Tenggat)",
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      description = "Popup darurat & alarm saat tenggat tinggal 10 menit atau tepat waktu."
      enableVibration(true)
      vibrationPattern = longArrayOf(0L, 350L, 200L, 350L, 200L, 500L)
      setSound(alarmSound, alarmAudioAttrs)
      lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
    }

    nm.createNotificationChannel(gentle)
    nm.createNotificationChannel(headsUp)
    nm.createNotificationChannel(urgent)
  }

  fun syncAll(context: Context) {
    val appContext = context.applicationContext
    ensureNotificationChannels(appContext)
    val alarmManager = appContext.getSystemService(AlarmManager::class.java) ?: return

    // Cancel previously scheduled alarms first so deleted/completed/edited tasks never fire stale triggers
    val previousKeys = DeadlineReminderStorage.readScheduledKeys(appContext)
    for (key in previousKeys) {
      val rc = DeadlineReminderPlanner.requestCodeForKey(key)
      val cancelIntent = Intent(appContext, DeadlineReminderReceiver::class.java).apply {
        action = ACTION_FIRE_REMINDER
      }
      val pi = PendingIntent.getBroadcast(
        appContext,
        rc,
        cancelIntent,
        PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE,
      )
      if (pi != null) {
        runCatching { alarmManager.cancel(pi) }
        runCatching { pi.cancel() }
      }
    }

    val settings = DeadlineReminderStorage.readSettings(appContext)
    if (!settings.enabled) {
      DeadlineReminderStorage.saveScheduledKeys(appContext, emptyList())
      return
    }

    val snapshot = WidgetStorage.readOrBootstrapSnapshot(appContext)
    val firedKeys = DeadlineReminderStorage.readFiredKeys(appContext)
    val nowMs = System.currentTimeMillis()
    val planned = DeadlineReminderPlanner.planReminders(
      activeTodos = snapshot.activeTodos,
      settings = settings,
      nowMs = nowMs,
      firedKeys = firedKeys,
    )

    val canExact = canScheduleExactAlarms(appContext)
    val scheduledKeys = mutableListOf<String>()

    for (item in planned) {
      val pi = buildFirePendingIntent(
        context = appContext,
        requestCode = item.requestCode,
        key = item.key,
        todoId = item.todoId,
        title = item.title,
        urgency = item.urgency,
        dueAt = item.dueAt,
        offsetMinutes = item.offsetMinutes,
        tier = item.tier,
        isSnooze = false,
      )
      scheduleAlarm(appContext, alarmManager, item.triggerAtMs, item.tier, canExact, pi)
      scheduledKeys += item.key
    }

    DeadlineReminderStorage.saveScheduledKeys(appContext, scheduledKeys)
  }

  fun scheduleSnooze(
    context: Context,
    todoId: String,
    title: String,
    urgency: WidgetUrgency,
    dueAt: Long,
    snoozeMinutes: Int = SNOOZE_MINUTES,
  ) {
    val appContext = context.applicationContext
    ensureNotificationChannels(appContext)
    val alarmManager = appContext.getSystemService(AlarmManager::class.java) ?: return
    val triggerAtMs = System.currentTimeMillis() + snoozeMinutes * 60_000L
    val snoozeKey = "snooze|$todoId|$triggerAtMs"
    val requestCode = 900_000 + (todoId.hashCode() and 0x0FFF_FFFF)
    val pi = buildFirePendingIntent(
      context = appContext,
      requestCode = requestCode,
      key = snoozeKey,
      todoId = todoId,
      title = title,
      urgency = urgency,
      dueAt = dueAt,
      offsetMinutes = 0,
      tier = ReminderTier.URGENT_POPUP,
      isSnooze = true,
    )
    scheduleAlarm(
      context = appContext,
      alarmManager = alarmManager,
      triggerAtMs = triggerAtMs,
      tier = ReminderTier.URGENT_POPUP,
      canExact = canScheduleExactAlarms(appContext),
      pi = pi,
    )
  }

  fun cancelForTodo(context: Context, todoId: String) {
    val appContext = context.applicationContext
    runCatching {
      NotificationManagerCompat.from(appContext).cancel(notificationIdForTodo(todoId))
    }
    syncAll(appContext)
  }

  fun triggerTestUrgentAlert(context: Context) {
    val appContext = context.applicationContext
    val offset = DeadlineReminderPlanner.URGENT_OFFSET_MINUTES
    val sampleDueAt = System.currentTimeMillis() + offset * 60_000L
    val popupIntent = buildAlertActivityIntent(
      context = appContext,
      todoId = TEST_TODO_ID,
      title = "Simulasi Pengingat Tenggat ($offset menit lagi)",
      urgency = WidgetUrgency.URGENT,
      dueAt = sampleDueAt,
      offsetMinutes = offset,
    ).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    runCatching { appContext.startActivity(popupIntent) }
  }

  fun postReminderNotification(
    context: Context,
    todoId: String,
    title: String,
    urgency: WidgetUrgency,
    dueAt: Long,
    offsetMinutes: Int,
    tier: ReminderTier,
    isSnooze: Boolean,
  ) {
    if (!hasPostNotificationsPermission(context)) return
    ensureNotificationChannels(context)

    val settings = DeadlineReminderStorage.readSettings(context)
    val channelId = when (tier) {
      ReminderTier.GENTLE -> CHANNEL_GENTLE
      ReminderTier.HEADS_UP -> CHANNEL_HEADS_UP
      ReminderTier.URGENT_POPUP -> CHANNEL_URGENT
    }
    val headline = if (isSnooze) {
      "Pengingat tunda 15 menit!"
    } else {
      DeadlineReminderPlanner.formatOffsetHeadline(offsetMinutes)
    }
    val dueLabel = formatDueTimeLabel(dueAt)
    val contentText = "$title · Tenggat $dueLabel"

    val openAppIntent = Intent(context, MainActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    val contentPi = PendingIntent.getActivity(
      context,
      notificationIdForTodo(todoId),
      openAppIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    val completeIntent = Intent(context, DeadlineReminderReceiver::class.java).apply {
      action = ACTION_COMPLETE_TODO
      putExtra(EXTRA_TODO_ID, todoId)
    }
    val completePi = PendingIntent.getBroadcast(
      context,
      notificationIdForTodo(todoId) + 10_000,
      completeIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    val snoozeIntent = Intent(context, DeadlineReminderReceiver::class.java).apply {
      action = ACTION_SNOOZE_REMINDER
      putExtra(EXTRA_TODO_ID, todoId)
      putExtra(EXTRA_TITLE, title)
      putExtra(EXTRA_URGENCY, urgency.wire)
      putExtra(EXTRA_DUE_AT, dueAt)
    }
    val snoozePi = PendingIntent.getBroadcast(
      context,
      notificationIdForTodo(todoId) + 20_000,
      snoozeIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    val builder = NotificationCompat.Builder(context, channelId)
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentTitle(headline)
      .setContentText(contentText)
      .setStyle(NotificationCompat.BigTextStyle().bigText(contentText))
      .setContentIntent(contentPi)
      .setAutoCancel(true)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .addAction(0, "Selesai", completePi)
      .addAction(0, "Tunda 15 mnt", snoozePi)

    when (tier) {
      ReminderTier.GENTLE -> builder.setPriority(NotificationCompat.PRIORITY_DEFAULT)
      ReminderTier.HEADS_UP -> builder.setPriority(NotificationCompat.PRIORITY_HIGH)
      ReminderTier.URGENT_POPUP -> {
        builder
          .setCategory(NotificationCompat.CATEGORY_ALARM)
          .setPriority(NotificationCompat.PRIORITY_MAX)
        if (settings.urgentPopupEnabled) {
          val alertIntent = buildAlertActivityIntent(context, todoId, title, urgency, dueAt, offsetMinutes)
          val fullScreenPi = PendingIntent.getActivity(
            context,
            notificationIdForTodo(todoId) + 30_000,
            alertIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
          )
          builder.setFullScreenIntent(fullScreenPi, true)
        }
      }
    }

    runCatching {
      NotificationManagerCompat.from(context).notify(notificationIdForTodo(todoId), builder.build())
    }
  }

  fun buildAlertActivityIntent(
    context: Context,
    todoId: String,
    title: String,
    urgency: WidgetUrgency,
    dueAt: Long,
    offsetMinutes: Int,
  ): Intent = Intent(context, DeadlineAlertActivity::class.java).apply {
    putExtra(EXTRA_TODO_ID, todoId)
    putExtra(EXTRA_TITLE, title)
    putExtra(EXTRA_URGENCY, urgency.wire)
    putExtra(EXTRA_DUE_AT, dueAt)
    putExtra(EXTRA_OFFSET_MINUTES, offsetMinutes)
  }

  fun formatDueTimeLabel(dueAtMs: Long): String {
    val fmt = SimpleDateFormat("EEE, d MMM HH:mm", Locale("id", "ID"))
    return fmt.format(Date(dueAtMs))
  }

  private fun buildFirePendingIntent(
    context: Context,
    requestCode: Int,
    key: String,
    todoId: String,
    title: String,
    urgency: WidgetUrgency,
    dueAt: Long,
    offsetMinutes: Int,
    tier: ReminderTier,
    isSnooze: Boolean,
  ): PendingIntent {
    val intent = Intent(context, DeadlineReminderReceiver::class.java).apply {
      action = ACTION_FIRE_REMINDER
      putExtra(EXTRA_REMINDER_KEY, key)
      putExtra(EXTRA_TODO_ID, todoId)
      putExtra(EXTRA_TITLE, title)
      putExtra(EXTRA_URGENCY, urgency.wire)
      putExtra(EXTRA_DUE_AT, dueAt)
      putExtra(EXTRA_OFFSET_MINUTES, offsetMinutes)
      putExtra(EXTRA_TIER, tier.name)
      putExtra(EXTRA_IS_SNOOZE, isSnooze)
    }
    return PendingIntent.getBroadcast(
      context,
      requestCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun scheduleAlarm(
    context: Context,
    alarmManager: AlarmManager,
    triggerAtMs: Long,
    tier: ReminderTier,
    canExact: Boolean,
    pi: PendingIntent,
  ) {
    runCatching {
      if (canExact && tier == ReminderTier.URGENT_POPUP) {
        val showIntent = PendingIntent.getActivity(
          context,
          0,
          Intent(context, MainActivity::class.java),
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        alarmManager.setAlarmClock(AlarmManager.AlarmClockInfo(triggerAtMs, showIntent), pi)
      } else if (canExact) {
        alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
      } else {
        alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
      }
    }
  }
}
