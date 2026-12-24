package com.dailytodo.app

import com.dailytodo.app.widget.WidgetDateFormatter
import java.time.Instant
import java.util.Calendar
import java.util.TimeZone
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class DailyTodoTimeParsingTest {
  @Test
  fun `epoch millis serialize to the same Jakarta due time seen in the app`() {
    val now = Instant.parse("2026-12-03T00:29:00Z").toEpochMilli()
    val due = Instant.parse("2026-12-03T06:55:00Z").toEpochMilli()
    val format = TodoBridgeTime(now, TimeZone.getTimeZone("Asia/Jakarta"))
    assertEquals("2026-12-03T13:55:00+07:00", format.iso(due))
    assertEquals("Hari ini, 13:55 WIB", format.local(due))
    assertFalse(format.overdue(due, completed = false))
  }

  @Test
  fun `widget deadline helpers reject past timestamps and pick upcoming default times`() {
    val evening = Calendar.getInstance().apply {
      set(2026, Calendar.DECEMBER, 24, 18, 37, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
    val expectedEvening = Calendar.getInstance().apply {
      set(2026, Calendar.DECEMBER, 24, 19, 0, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis

    assertTrue(WidgetDateFormatter.isPastDeadline(evening, evening))
    assertTrue(WidgetDateFormatter.isPastDeadline(evening - 1_000L, evening))
    assertFalse(WidgetDateFormatter.isPastDeadline(evening + 1_000L, evening))
    assertFalse(WidgetDateFormatter.isPastDeadline(null, evening))
    assertEquals(expectedEvening, WidgetDateFormatter.createDefaultCustomDeadline(evening))

    val lateNight = Calendar.getInstance().apply {
      set(2026, Calendar.DECEMBER, 24, 23, 35, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
    val expectedLateNight = Calendar.getInstance().apply {
      set(2026, Calendar.DECEMBER, 24, 23, 59, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
    assertEquals(expectedLateNight, WidgetDateFormatter.createDefaultCustomDeadline(lateNight))

    val finalMinute = Calendar.getInstance().apply {
      set(2026, Calendar.DECEMBER, 24, 23, 59, 30)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
    val expectedNextMorning = Calendar.getInstance().apply {
      set(2026, Calendar.DECEMBER, 25, 9, 0, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
    assertEquals(expectedNextMorning, WidgetDateFormatter.createDefaultCustomDeadline(finalMinute))
  }
}
