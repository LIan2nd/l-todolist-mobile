package com.dailytodo.app

import com.dailytodo.app.widget.PendingWidgetAction
import com.dailytodo.app.widget.WidgetEditorialCopy
import com.dailytodo.app.widget.WidgetJsonCodec
import com.dailytodo.app.widget.WidgetSnapshot
import com.dailytodo.app.widget.WidgetStorage
import com.dailytodo.app.widget.WidgetTodoItem
import com.dailytodo.app.widget.WidgetUrgency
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
}
