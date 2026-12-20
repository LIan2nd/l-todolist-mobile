package com.dailytodo.app.reminder

import com.dailytodo.app.widget.WidgetTodoItem
import com.dailytodo.app.widget.WidgetUrgency
import org.json.JSONArray
import org.json.JSONObject

enum class ReminderTier {
  GENTLE,
  HEADS_UP,
  URGENT_POPUP,
}

data class ReminderSettings(
  val enabled: Boolean = true,
  val offsetsMinutes: List<Int> = DeadlineReminderPlanner.DEFAULT_OFFSETS_MINUTES,
  val urgentPopupEnabled: Boolean = true,
)

data class PlannedReminder(
  val key: String,
  val requestCode: Int,
  val todoId: String,
  val title: String,
  val urgency: WidgetUrgency,
  val dueAt: Long,
  val offsetMinutes: Int,
  val triggerAtMs: Long,
  val tier: ReminderTier,
)

object DeadlineReminderPlanner {
  const val URGENT_OFFSET_MINUTES = 10
  private const val LEGACY_URGENT_OFFSET_MINUTES = 30
  val DEFAULT_OFFSETS_MINUTES = listOf(1440, 180, 60, URGENT_OFFSET_MINUTES, 0)
  val SUPPORTED_OFFSETS_MINUTES = DEFAULT_OFFSETS_MINUTES
  const val GRACE_WINDOW_MS: Long = 60_000L
  private const val TRIGGER_PAST_TOLERANCE_MS: Long = 30_000L

  fun reminderKey(todoId: String, dueAt: Long, offsetMinutes: Int): String =
    "$todoId|$dueAt|$offsetMinutes"

  fun requestCodeForKey(key: String): Int =
    100_000 + (key.hashCode() and 0x0FFF_FFFF)

  fun tierForOffset(offsetMinutes: Int, urgentPopupEnabled: Boolean): ReminderTier {
    val base = when {
      offsetMinutes >= 1440 -> ReminderTier.GENTLE
      offsetMinutes == URGENT_OFFSET_MINUTES || offsetMinutes == 0 -> ReminderTier.URGENT_POPUP
      else -> ReminderTier.HEADS_UP
    }
    return if (base == ReminderTier.URGENT_POPUP && !urgentPopupEnabled) {
      ReminderTier.HEADS_UP
    } else {
      base
    }
  }

  fun planReminders(
    activeTodos: List<WidgetTodoItem>,
    settings: ReminderSettings,
    nowMs: Long,
    firedKeys: Set<String> = emptySet(),
    maxTriggers: Int = 40,
  ): List<PlannedReminder> {
    if (!settings.enabled || maxTriggers <= 0) return emptyList()

    val normalizedOffsets = settings.offsetsMinutes
      .filter { it in SUPPORTED_OFFSETS_MINUTES }
      .distinct()
      .sortedDescending()
    if (normalizedOffsets.isEmpty()) return emptyList()

    val planned = mutableListOf<PlannedReminder>()
    for (todo in activeTodos) {
      val dueAt = todo.dueAt ?: continue
      if (dueAt <= nowMs - GRACE_WINDOW_MS) continue
      val cleanTitle = todo.title.trim()
      if (cleanTitle.isEmpty()) continue

      for (offset in normalizedOffsets) {
        val rawTrigger = dueAt - offset * 60_000L
        if (rawTrigger <= nowMs - TRIGGER_PAST_TOLERANCE_MS) continue
        val effectiveTrigger = maxOf(rawTrigger, nowMs + 1_000L)
        val key = reminderKey(todo.id, dueAt, offset)
        if (key in firedKeys) continue

        planned += PlannedReminder(
          key = key,
          requestCode = requestCodeForKey(key),
          todoId = todo.id,
          title = cleanTitle,
          urgency = todo.urgency,
          dueAt = dueAt,
          offsetMinutes = offset,
          triggerAtMs = effectiveTrigger,
          tier = tierForOffset(offset, settings.urgentPopupEnabled),
        )
      }
    }

    return planned
      .sortedWith(compareBy<PlannedReminder> { it.triggerAtMs }.thenBy { it.offsetMinutes })
      .take(maxTriggers)
  }

  fun formatOffsetHeadline(offsetMinutes: Int): String = when (offsetMinutes) {
    1440 -> "1 hari lagi tenggat"
    180 -> "3 jam lagi tenggat"
    60 -> "1 jam lagi tenggat"
    0 -> "Tenggat sekarang!"
    else -> "$offsetMinutes menit lagi tenggat!"
  }

  fun serializeSettings(settings: ReminderSettings): String {
    val cleanOffsets = settings.offsetsMinutes
      .filter { it in SUPPORTED_OFFSETS_MINUTES }
      .distinct()
      .sortedDescending()
    val array = JSONArray()
    cleanOffsets.forEach { array.put(it) }
    return JSONObject()
      .put("enabled", settings.enabled)
      .put("offsetsMinutes", array)
      .put("urgentPopupEnabled", settings.urgentPopupEnabled)
      .toString()
  }

  fun parseSettings(raw: String?): ReminderSettings {
    if (raw.isNullOrBlank()) return ReminderSettings()
    return runCatching {
      val obj = JSONObject(raw)
      val enabled = if (obj.has("enabled")) obj.optBoolean("enabled", true) else true
      val urgentPopupEnabled = if (obj.has("urgentPopupEnabled")) {
        obj.optBoolean("urgentPopupEnabled", true)
      } else {
        true
      }
      val offsets = if (obj.has("offsetsMinutes")) {
        val arr = obj.optJSONArray("offsetsMinutes")
        val list = mutableListOf<Int>()
        if (arr != null) {
          for (i in 0 until arr.length()) {
            val offset = arr.optInt(i, -1)
            when (offset) {
              LEGACY_URGENT_OFFSET_MINUTES -> list += URGENT_OFFSET_MINUTES
              in SUPPORTED_OFFSETS_MINUTES -> list += offset
            }
          }
        }
        list.distinct().sortedDescending()
      } else {
        DEFAULT_OFFSETS_MINUTES
      }
      ReminderSettings(
        enabled = enabled,
        offsetsMinutes = offsets,
        urgentPopupEnabled = urgentPopupEnabled,
      )
    }.getOrDefault(ReminderSettings())
  }
}
