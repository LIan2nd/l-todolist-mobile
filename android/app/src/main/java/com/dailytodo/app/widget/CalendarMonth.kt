package com.dailytodo.app.widget

import java.util.Calendar
import java.util.Locale
import java.util.TimeZone

data class CalendarCell(val date: String, val pins: List<WidgetTodoItem>)

data class CalendarMonth(val year: Int, val month: Int) {
  init { require(month in 1..12) }

  val key get() = "%04d-%02d".format(Locale.US, year, month)

  fun shift(delta: Int): CalendarMonth {
    val index = year * 12 + month - 1 + delta
    return CalendarMonth(index / 12, index % 12 + 1)
  }

  fun cells(todos: List<WidgetTodoItem>, zone: TimeZone = TimeZone.getDefault()): List<CalendarCell> {
    val day = Calendar.getInstance(zone, Locale.US)
    val pins = todos.filter { it.dueAt != null }.groupBy {
      day.timeInMillis = checkNotNull(it.dueAt)
      day.dateKey()
    }
    day.clear()
    day.set(year, month - 1, 1, 12, 0)
    day.add(Calendar.DATE, Calendar.SUNDAY - day.get(Calendar.DAY_OF_WEEK))
    return List(42) {
      val date = day.dateKey()
      day.add(Calendar.DATE, 1)
      CalendarCell(date, pins[date].orEmpty())
    }
  }

  companion object {
    fun parse(key: String) = CalendarMonth(key.take(4).toInt(), key.substring(5, 7).toInt())
  }
}

internal fun Calendar.dateKey() = "%04d-%02d-%02d".format(
  Locale.US, get(Calendar.YEAR), get(Calendar.MONTH) + 1, get(Calendar.DATE),
)
