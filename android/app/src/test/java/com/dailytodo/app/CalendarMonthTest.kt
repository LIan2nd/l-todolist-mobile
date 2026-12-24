package com.dailytodo.app

import com.dailytodo.app.widget.*
import java.util.TimeZone
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Test

class CalendarMonthTest {
  @Test fun emptyMonthAndRollover() {
    val december = CalendarMonth(2026, 12)
    assertEquals("2027-01", december.shift(1).key)
    assertEquals(december, december.shift(1).shift(-1))
    val cells = december.cells(emptyList())
    assertEquals(42, cells.size)
    assertEquals("2026-11-29", cells.first().date)
    assertEquals("2027-01-09", cells.last().date)
    assertTrue(cells.all { it.pins.isEmpty() })
  }

  @Test fun localDayAndStack() {
    val timestamp = java.time.Instant.parse("2026-12-31T17:01:00Z").toEpochMilli()
    val item = WidgetTodoItem("test", "Task", WidgetUrgency.HIGH, timestamp, 0.0, "mint")
    val todos = listOf(item, item.copy(id = "second"), item.copy(id = "none", dueAt = null))
    val cells = CalendarMonth(2027, 1).cells(todos, TimeZone.getTimeZone("Asia/Jakarta"))
    val pinned = cells.single { it.pins.isNotEmpty() }
    assertEquals("2027-01-01", pinned.date)
    assertEquals(2, pinned.pins.size)
    assertEquals("mint", pinned.pins.first().noteColor)
    val snapshot = WidgetSnapshot(activeTodos = listOf(item), totalActiveCount = 1)
    assertEquals(snapshot, WidgetJsonCodec.parseSnapshot(WidgetJsonCodec.serializeSnapshot(snapshot)))
  }
}
