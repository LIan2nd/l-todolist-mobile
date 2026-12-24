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

  fun isPastDeadline(dueAtMs: Long?, nowMs: Long = System.currentTimeMillis()): Boolean {
    return dueAtMs != null && dueAtMs <= nowMs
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

  fun createDefaultCustomDeadline(nowMs: Long = System.currentTimeMillis()): Long {
    val todayEnd = createEndOfDayDeadline(0, nowMs)
    if (todayEnd <= nowMs) {
      return Calendar.getInstance().apply {
        timeInMillis = nowMs
        add(Calendar.DAY_OF_YEAR, 1)
        set(Calendar.HOUR_OF_DAY, 9)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }.timeInMillis
    }

    val nowCal = Calendar.getInstance().apply { timeInMillis = nowMs }
    val buffered = Calendar.getInstance().apply {
      timeInMillis = nowMs + 15 * 60_000L
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
      val minutes = get(Calendar.MINUTE)
      val remainder = minutes % 30
      if (remainder != 0) {
        add(Calendar.MINUTE, 30 - remainder)
      }
    }

    val crossedDay =
      buffered.get(Calendar.YEAR) != nowCal.get(Calendar.YEAR) ||
        buffered.get(Calendar.DAY_OF_YEAR) != nowCal.get(Calendar.DAY_OF_YEAR)

    return if (crossedDay || buffered.timeInMillis > todayEnd) {
      todayEnd
    } else {
      buffered.timeInMillis
    }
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
