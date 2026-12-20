package com.dailytodo.app.reminder

import android.app.AlarmManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationManagerCompat
import com.dailytodo.app.widget.DailyTodoWidgetNotifier
import com.dailytodo.app.widget.DailyTodoWidgetUpdater
import com.dailytodo.app.widget.WidgetStorage
import com.dailytodo.app.widget.WidgetUrgency

class DeadlineReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    val appContext = context.applicationContext

    when (action) {
      DeadlineReminderScheduler.ACTION_FIRE_REMINDER -> {
        val todoId = intent.getStringExtra(DeadlineReminderScheduler.EXTRA_TODO_ID)?.trim().orEmpty()
        if (todoId.isEmpty()) return

        val isTest = todoId == DeadlineReminderScheduler.TEST_TODO_ID
        val isSnooze = intent.getBooleanExtra(DeadlineReminderScheduler.EXTRA_IS_SNOOZE, false)
        val liveTodo = if (isTest) {
          null
        } else {
          WidgetStorage.readOrBootstrapSnapshot(appContext).activeTodos.firstOrNull { it.id == todoId }
        }
        // If the task was already completed or deleted, drop silently without bothering the user
        if (!isTest && liveTodo == null) return

        val key = intent.getStringExtra(DeadlineReminderScheduler.EXTRA_REMINDER_KEY).orEmpty()
        if (!isTest && !isSnooze && key.isNotEmpty()) {
          DeadlineReminderStorage.markKeyFired(appContext, key)
        }

        val title = liveTodo?.title ?: intent.getStringExtra(DeadlineReminderScheduler.EXTRA_TITLE).orEmpty()
        val urgency = liveTodo?.urgency ?: WidgetUrgency.fromWire(
          intent.getStringExtra(DeadlineReminderScheduler.EXTRA_URGENCY),
        )
        val dueAt = liveTodo?.dueAt ?: intent.getLongExtra(DeadlineReminderScheduler.EXTRA_DUE_AT, 0L)
        val offsetMinutes = intent.getIntExtra(DeadlineReminderScheduler.EXTRA_OFFSET_MINUTES, 0)
        val tier = runCatching {
          ReminderTier.valueOf(intent.getStringExtra(DeadlineReminderScheduler.EXTRA_TIER).orEmpty())
        }.getOrDefault(ReminderTier.HEADS_UP)

        DeadlineReminderScheduler.postReminderNotification(
          context = appContext,
          todoId = todoId,
          title = title,
          urgency = urgency,
          dueAt = dueAt,
          offsetMinutes = offsetMinutes,
          tier = tier,
          isSnooze = isSnooze,
        )
      }

      DeadlineReminderScheduler.ACTION_COMPLETE_TODO -> {
        val todoId = intent.getStringExtra(DeadlineReminderScheduler.EXTRA_TODO_ID)?.trim().orEmpty()
        if (todoId.isEmpty()) return
        runCatching {
          NotificationManagerCompat.from(appContext)
            .cancel(DeadlineReminderScheduler.notificationIdForTodo(todoId))
        }
        if (todoId != DeadlineReminderScheduler.TEST_TODO_ID &&
          WidgetStorage.completeTodoFromWidget(appContext, todoId)
        ) {
          DailyTodoWidgetUpdater.updateAllWidgets(appContext)
          DailyTodoWidgetNotifier.notifyPendingActionsChanged()
        }
      }

      DeadlineReminderScheduler.ACTION_SNOOZE_REMINDER -> {
        val todoId = intent.getStringExtra(DeadlineReminderScheduler.EXTRA_TODO_ID)?.trim().orEmpty()
        if (todoId.isEmpty()) return
        val title = intent.getStringExtra(DeadlineReminderScheduler.EXTRA_TITLE).orEmpty()
        val urgency = WidgetUrgency.fromWire(intent.getStringExtra(DeadlineReminderScheduler.EXTRA_URGENCY))
        val dueAt = intent.getLongExtra(DeadlineReminderScheduler.EXTRA_DUE_AT, System.currentTimeMillis())
        runCatching {
          NotificationManagerCompat.from(appContext)
            .cancel(DeadlineReminderScheduler.notificationIdForTodo(todoId))
        }
        if (todoId != DeadlineReminderScheduler.TEST_TODO_ID) {
          DeadlineReminderScheduler.scheduleSnooze(appContext, todoId, title, urgency, dueAt)
        }
      }

      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_LOCKED_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED,
      Intent.ACTION_TIME_CHANGED,
      Intent.ACTION_TIMEZONE_CHANGED,
      AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED -> {
        DeadlineReminderScheduler.syncAll(appContext)
      }
    }
  }
}
