package com.dailytodo.app

import java.time.Instant
import java.util.TimeZone
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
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
}
