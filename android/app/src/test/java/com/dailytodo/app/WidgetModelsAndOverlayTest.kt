package com.dailytodo.app

import com.dailytodo.app.widget.PendingWidgetAction
import com.dailytodo.app.widget.WidgetEditorialCopy
import com.dailytodo.app.widget.WidgetJsonCodec
import com.dailytodo.app.widget.WidgetSeason
import com.dailytodo.app.widget.WidgetSnapshot
import com.dailytodo.app.widget.WidgetStorage
import com.dailytodo.app.widget.WidgetThemePreference
import com.dailytodo.app.widget.WidgetTodoItem
import com.dailytodo.app.widget.WidgetUrgency
import java.util.Calendar
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Test

class WidgetModelsAndOverlayTest {
  @Test
  fun `WidgetJsonCodec roundtrips create update complete and delete actions while filtering malformed ones`() {
    val valid = listOf(
      PendingWidgetAction.Create("a1", "t1", "Morning tea", WidgetUrgency.NORMAL, null, 1_000L, noteColor = "mint"),
      PendingWidgetAction.Update("a2", "t1", "Evening tea", WidgetUrgency.URGENT, 9_000L, 2_000L, noteColor = "pink"),
      PendingWidgetAction.Complete("a3", "t2", 3_000L),
      PendingWidgetAction.Uncomplete("a5", "t2", 3_500L),
      PendingWidgetAction.Delete("a4", "t1", 4_000L),
    )
    val encoded = WidgetJsonCodec.serializePendingActions(valid)
    assertEquals(valid, WidgetJsonCodec.parsePendingActions(encoded))

    val mixed = """
      [
        {"actionId":"u1","type":"update","todoId":"t1","title":"Valid edit","urgency":"high","dueAt":null,"updatedAt":5000},
        {"actionId":"u1","type":"update","todoId":"t1","title":"Duplicate id","updatedAt":5001},
        {"actionId":"u2","type":"update","todoId":"t1","title":"   ","updatedAt":5002},
        {"actionId":"u3","type":"update","todoId":"t1","title":"Zero time","updatedAt":0},
        {"actionId":"d1","type":"delete","todoId":"t2","deletedAt":6000},
        {"actionId":"d2","type":"delete","todoId":"t3","deletedAt":-1}
      ]
    """.trimIndent()
    assertEquals(
      listOf(
        PendingWidgetAction.Update("u1", "t1", "Valid edit", WidgetUrgency.HIGH, null, 5_000L),
        PendingWidgetAction.Delete("d1", "t2", 6_000L),
      ),
      WidgetJsonCodec.parsePendingActions(mixed),
    )
  }

  @Test
  fun `applyPendingOverlay handles update preserving orderKey delete and chained create-update-delete`() {
    val initial = WidgetSnapshot(
      activeTodos = listOf(
        WidgetTodoItem("t1", "First", WidgetUrgency.NORMAL, null, 1024.0),
        WidgetTodoItem("t2", "Second", WidgetUrgency.HIGH, 50_000L, 2048.0),
      ),
      totalActiveCount = 2,
    )

    val updated = WidgetStorage.applyPendingOverlay(
      initial,
      listOf(
        PendingWidgetAction.Update("u1", "t2", "Second edited", WidgetUrgency.URGENT, null, 10_000L),
        PendingWidgetAction.Update("u2", "missing", "Ignored", WidgetUrgency.NORMAL, null, 10_001L),
      ),
    )
    assertEquals(2, updated.totalActiveCount)
    assertEquals(WidgetTodoItem("t2", "Second edited", WidgetUrgency.URGENT, null, 2048.0), updated.activeTodos[1])

    val chained = WidgetStorage.applyPendingOverlay(
      initial,
      listOf(
        PendingWidgetAction.Create("c1", "t3", "Temp", WidgetUrgency.NORMAL, null, 11_000L),
        PendingWidgetAction.Update("u3", "t3", "Temp edited", WidgetUrgency.HIGH, 60_000L, 12_000L),
        PendingWidgetAction.Update("u4", "t3", "Temp final", WidgetUrgency.URGENT, 70_000L, 13_000L),
        PendingWidgetAction.Delete("d1", "t3", 14_000L),
        PendingWidgetAction.Delete("d2", "t3", 14_001L),
        PendingWidgetAction.Delete("d3", "t1", 15_000L),
      ),
    )
    assertEquals(1, chained.totalActiveCount)
    assertEquals(listOf(initial.activeTodos[1]), chained.activeTodos)
  }

  @Test
  fun `resolveActiveTodoWithPending reconciles live sqlite row and pending queue accurately`() {
    val sqliteRow = WidgetTodoItem("t1", "Fresh from SQLite", WidgetUrgency.HIGH, 100L, 512.0)

    assertEquals(sqliteRow, WidgetStorage.resolveActiveTodoWithPending(sqliteRow, "t1", emptyList()))

    val edited = WidgetStorage.resolveActiveTodoWithPending(
      sqliteRow,
      "t1",
      listOf(PendingWidgetAction.Update("u1", "t1", "Renamed", WidgetUrgency.URGENT, 200L, 2_000L)),
    )
    assertEquals(WidgetTodoItem("t1", "Renamed", WidgetUrgency.URGENT, 200L, 512.0), edited)

    val createdThenUpdated = WidgetStorage.resolveActiveTodoWithPending(
      null,
      "w1",
      listOf(
        PendingWidgetAction.Create("c1", "w1", "Created offline", WidgetUrgency.NORMAL, null, 1_000L),
        PendingWidgetAction.Update("u2", "w1", "Edited offline", WidgetUrgency.HIGH, 300L, 2_000L),
      ),
    )
    assertEquals(WidgetTodoItem("w1", "Edited offline", WidgetUrgency.HIGH, 300L, 0.0), createdThenUpdated)

    assertNull(
      WidgetStorage.resolveActiveTodoWithPending(
        sqliteRow,
        "t1",
        listOf(PendingWidgetAction.Delete("d1", "t1", 3_000L)),
      ),
    )
    assertNull(
      WidgetStorage.resolveActiveTodoWithPending(
        sqliteRow,
        "t1",
        listOf(PendingWidgetAction.Complete("c2", "t1", 3_000L)),
      ),
    )
    assertNull(WidgetStorage.resolveActiveTodoWithPending(null, "missing", emptyList()))
  }

  @Test
  fun `widget placeholder pool has 20 unique suggestions without perhaps`() {
    val all = WidgetEditorialCopy.allPlaceholders()
    assertEquals(20, all.size)
    assertEquals(20, all.toSet().size)
    for (item in all) {
      assertEquals(false, item.contains("perhaps", ignoreCase = true))
    }
  }

  @Test
  fun `applyCalendarPendingOverlay keeps completed tasks visible, sorts unfinished first and supports reopen`() {
    val base = WidgetSnapshot(
      activeTodos = listOf(
        WidgetTodoItem("done", "Finished", WidgetUrgency.NORMAL, 10_000L, 1.0, isCompleted = true, completedAt = 9_000L),
        WidgetTodoItem("open", "Unfinished", WidgetUrgency.HIGH, 20_000L, 2.0),
      ),
    )

    val plain = WidgetStorage.applyCalendarPendingOverlay(base, emptyList())
    assertEquals(listOf("open", "done"), plain.activeTodos.map { it.id })
    assertEquals(1, plain.totalActiveCount)

    val completedInPlace = WidgetStorage.applyCalendarPendingOverlay(
      base,
      listOf(PendingWidgetAction.Complete("c1", "open", 30_000L)),
    )
    assertEquals(2, completedInPlace.activeTodos.size)
    assertEquals(true, completedInPlace.activeTodos.single { it.id == "open" }.isCompleted)
    assertEquals(0, completedInPlace.totalActiveCount)

    val reopened = WidgetStorage.applyCalendarPendingOverlay(
      base,
      listOf(PendingWidgetAction.Uncomplete("u1", "done", 31_000L)),
    )
    val restored = reopened.activeTodos.single { it.id == "done" }
    assertEquals(false, restored.isCompleted)
    assertNull(restored.completedAt)
    assertEquals(2, reopened.totalActiveCount)

    val deleted = WidgetStorage.applyCalendarPendingOverlay(
      base,
      listOf(PendingWidgetAction.Delete("d1", "done", 32_000L)),
    )
    assertEquals(listOf("open"), deleted.activeTodos.map { it.id })
  }

  @Test
  fun `applyPendingOverlay restores a reopened SQLite task into the active list`() {
    val initial = WidgetSnapshot(activeTodos = emptyList(), totalActiveCount = 0)
    val sqliteDone = WidgetTodoItem("t9", "Back again", WidgetUrgency.NORMAL, 50_000L, 512.0, isCompleted = true, completedAt = 1_000L)
    val result = WidgetStorage.applyPendingOverlay(
      initial,
      listOf(PendingWidgetAction.Uncomplete("u1", "t9", 2_000L)),
    ) { id -> sqliteDone.takeIf { it.id == id } }
    assertEquals(1, result.totalActiveCount)
    assertEquals(false, result.activeTodos.single().isCompleted)
  }

  @Test
  fun `WidgetSeason and WidgetThemePreference resolve live and manual seasons accurately`() {
    assertEquals(WidgetSeason.WINTER, WidgetSeason.forMonth(12))
    assertEquals(WidgetSeason.WINTER, WidgetSeason.forMonth(1))
    assertEquals(WidgetSeason.SPRING, WidgetSeason.forMonth(4))
    assertEquals(WidgetSeason.SUMMER, WidgetSeason.forMonth(7))
    assertEquals(WidgetSeason.AUTUMN, WidgetSeason.forMonth(10))

    assertEquals(WidgetThemePreference.SEASONAL_SYSTEM, WidgetThemePreference.fromWire("seasonal-system"))
    assertEquals(WidgetThemePreference.WINTER_DARK, WidgetThemePreference.fromWire("winter-dark"))
    assertEquals(WidgetThemePreference.AUTUMN_LIGHT, WidgetThemePreference.fromWire("autumn-light"))

    val dec = Calendar.getInstance().apply { set(2026, Calendar.DECEMBER, 25) }
    val apr = Calendar.getInstance().apply { set(2026, Calendar.APRIL, 12) }
    assertEquals(WidgetThemePreference.WINTER_SYSTEM, WidgetThemePreference.SEASONAL_SYSTEM.resolvedConcrete(dec))
    assertEquals(WidgetThemePreference.SPRING_DARK, WidgetThemePreference.SEASONAL_DARK.resolvedConcrete(apr))
    assertEquals(WidgetSeason.WINTER, WidgetThemePreference.SEASONAL_SYSTEM.resolvedSeason(dec))
    assertEquals(WidgetSeason.AUTUMN, WidgetThemePreference.AUTUMN_LIGHT.resolvedSeason(dec))
    assertNull(WidgetThemePreference.PEACH_SYSTEM.resolvedSeason(dec))
  }
}
