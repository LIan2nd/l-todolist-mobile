package com.dailytodo.app.widget

import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import kotlin.math.roundToInt

object WidgetDateFormatter {
  private const val MILLIS_PER_DAY = 86_400_000.0

  fun formatHeaderDate(nowMs: Long = System.currentTimeMillis()): String {
    val formatter = SimpleDateFormat("EEE, d MMM", Locale.UK)
    return formatter.format(Date(nowMs))
  }

  fun formatDeadline(dueAtMs: Long, nowMs: Long = System.currentTimeMillis()): String {
    val dayDiff = ((getDayStart(dueAtMs) - getDayStart(nowMs)) / MILLIS_PER_DAY).roundToInt()
    return when (dayDiff) {
      0 -> "Today, ${SimpleDateFormat("HH:mm", Locale.ENGLISH).format(Date(dueAtMs))}"
      1 -> "Tomorrow"
      else -> SimpleDateFormat("d MMM", Locale.UK).format(Date(dueAtMs))
    }
  }

  fun isOverdue(dueAtMs: Long?, nowMs: Long = System.currentTimeMillis()): Boolean {
    return dueAtMs != null && nowMs > dueAtMs
  }

  fun startOfToday(nowMs: Long = System.currentTimeMillis()): Long {
    return getDayStart(nowMs)
  }

  fun createEndOfDayDeadline(daysFromToday: Int, nowMs: Long = System.currentTimeMillis()): Long {
    val calendar = Calendar.getInstance()
    calendar.timeInMillis = nowMs
    calendar.add(Calendar.DAY_OF_YEAR, daysFromToday)
    calendar.set(Calendar.HOUR_OF_DAY, 23)
    calendar.set(Calendar.MINUTE, 59)
    calendar.set(Calendar.SECOND, 0)
    calendar.set(Calendar.MILLISECOND, 0)
    return calendar.timeInMillis
  }

  fun createCustomDeadline(year: Int, month: Int, dayOfMonth: Int, hourOfDay: Int, minute: Int): Long {
    val calendar = Calendar.getInstance()
    calendar.set(Calendar.YEAR, year)
    calendar.set(Calendar.MONTH, month)
    calendar.set(Calendar.DAY_OF_MONTH, dayOfMonth)
    calendar.set(Calendar.HOUR_OF_DAY, hourOfDay)
    calendar.set(Calendar.MINUTE, minute)
    calendar.set(Calendar.SECOND, 0)
    calendar.set(Calendar.MILLISECOND, 0)
    return calendar.timeInMillis
  }

  private fun getDayStart(timestampMs: Long): Long {
    val calendar = Calendar.getInstance()
    calendar.timeInMillis = timestampMs
    calendar.set(Calendar.HOUR_OF_DAY, 0)
    calendar.set(Calendar.MINUTE, 0)
    calendar.set(Calendar.SECOND, 0)
    calendar.set(Calendar.MILLISECOND, 0)
    return calendar.timeInMillis
  }
}
