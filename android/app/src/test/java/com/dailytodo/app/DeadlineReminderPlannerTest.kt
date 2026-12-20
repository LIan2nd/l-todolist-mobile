package com.dailytodo.app

import com.dailytodo.app.reminder.DeadlineReminderPlanner
import com.dailytodo.app.reminder.ReminderSettings
import com.dailytodo.app.reminder.ReminderTier
import com.dailytodo.app.widget.WidgetTodoItem
import com.dailytodo.app.widget.WidgetUrgency
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class DeadlineReminderPlannerTest {
  private val now = 1_700_000_000_000L

  @Test
  fun `schedules all five escalating milestones with accurate tiers`() {
    val dueAt = now + 48 * 60 * 60_000L // 2 days out
    val todo = WidgetTodoItem("t1", "Submit report", WidgetUrgency.HIGH, dueAt, 1024.0)
    val planned = DeadlineReminderPlanner.planReminders(listOf(todo), ReminderSettings(), now)

    assertEquals(listOf(1440, 180, 60, 10, 0), planned.map { it.offsetMinutes })
    assertEquals(
      listOf(
        ReminderTier.GENTLE,
        ReminderTier.HEADS_UP,
        ReminderTier.HEADS_UP,
        ReminderTier.URGENT_POPUP,
        ReminderTier.URGENT_POPUP,
      ),
      planned.map { it.tier },
    )
  }

  @Test
  fun `skips past milestones when deadline is close and respects fired keys`() {
    val due45 = now + 45 * 60_000L
    val todo45 = WidgetTodoItem("t45", "Soon task", WidgetUrgency.URGENT, due45, 1024.0)
    val planned45 = DeadlineReminderPlanner.planReminders(listOf(todo45), ReminderSettings(), now)
    assertEquals(listOf(10, 0), planned45.map { it.offsetMinutes })

    val due15 = now + 15 * 60_000L
    val todo15 = WidgetTodoItem("t15", "Imminent task", WidgetUrgency.URGENT, due15, 2048.0)
    val planned15 = DeadlineReminderPlanner.planReminders(listOf(todo15), ReminderSettings(), now)
    assertEquals(listOf(10, 0), planned15.map { it.offsetMinutes })

    assertEquals(now + 5 * 60_000L, planned15.first().triggerAtMs)

    val fired = setOf(DeadlineReminderPlanner.reminderKey("t45", due45, 10))
    val afterFired = DeadlineReminderPlanner.planReminders(listOf(todo45), ReminderSettings(), now, firedKeys = fired)
    assertEquals(listOf(0), afterFired.map { it.offsetMinutes })
  }

  @Test
  fun `respects disabled toggle, urgentPopupEnabled false, and maxTriggers cap`() {
    val dueAt = now + 48 * 60 * 60_000L
    val todos = (1..15).map { idx ->
      WidgetTodoItem("t$idx", "Task $idx", WidgetUrgency.NORMAL, dueAt + idx * 1_000L, idx * 1024.0)
    }

    assertTrue(
      DeadlineReminderPlanner.planReminders(todos, ReminderSettings(enabled = false), now).isEmpty(),
    )

    val noPopup = DeadlineReminderPlanner.planReminders(
      listOf(todos.first()),
      ReminderSettings(enabled = true, urgentPopupEnabled = false),
      now,
    )
    assertFalse(noPopup.any { it.tier == ReminderTier.URGENT_POPUP })

    val capped = DeadlineReminderPlanner.planReminders(todos, ReminderSettings(), now, maxTriggers = 40)
    assertEquals(40, capped.size)
  }

  @Test
  fun `migrates only selected legacy reminders without duplicates`() {
    val settings = DeadlineReminderPlanner.parseSettings("""{"offsetsMinutes":[60,30,10]}""")
    assertEquals(listOf(60, 10), settings.offsetsMinutes)
    assertEquals(listOf(10), DeadlineReminderPlanner.parseSettings("""{"offsetsMinutes":[30]}""").offsetsMinutes)
    assertEquals(listOf(0), DeadlineReminderPlanner.parseSettings("""{"offsetsMinutes":[0]}""").offsetsMinutes)
    assertEquals(ReminderTier.HEADS_UP, DeadlineReminderPlanner.tierForOffset(30, true))
  }

  @Test
  fun `serializeSettings and parseSettings roundtrip cleanly and survive corrupt JSON`() {
    val custom = ReminderSettings(
      enabled = false,
      offsetsMinutes = listOf(10, 1440, 0, 999, 10),
      urgentPopupEnabled = false,
    )
    val encoded = DeadlineReminderPlanner.serializeSettings(custom)
    val decoded = DeadlineReminderPlanner.parseSettings(encoded)
    assertEquals(false, decoded.enabled)
    assertEquals(listOf(1440, 10, 0), decoded.offsetsMinutes)
    assertEquals(false, decoded.urgentPopupEnabled)

    val fallback = DeadlineReminderPlanner.parseSettings("{corrupt")
    assertEquals(ReminderSettings(), fallback)
    assertEquals(ReminderSettings(), DeadlineReminderPlanner.parseSettings(null))
  }
}
