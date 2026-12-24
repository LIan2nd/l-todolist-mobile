package com.dailytodo.app

import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.Test
import com.dailytodo.app.widget.PendingWidgetAction

class ReversibleTodoEngineTest {
  private class Store : TodoUndoStore {
    val rows = linkedMapOf<String, UndoTodoRow>()
    val tokens = linkedMapOf<String, TodoUndoToken>()
    var pending = false
    override fun <T> transaction(block: () -> T): T {
      val oldRows = rows.toMap(); val oldTokens = tokens.toMap()
      return try { block() } catch (error: Exception) {
        rows.clear(); rows.putAll(oldRows); tokens.clear(); tokens.putAll(oldTokens); throw error
      }
    }
    override fun hasPendingWidgetActions() = pending
    override fun activeTodos() = rows.values.filter { !it.isCompleted }
    override fun findTodo(id: String) = rows[id]
    override fun saveTodo(row: UndoTodoRow) { rows[row.id] = row }
    override fun deleteTodo(id: String) { rows.remove(id) }
    override fun findToken(token: String) = tokens[token]
    override fun saveToken(token: TodoUndoToken) { tokens[token.id] = token }
  }
  private fun row(id: String = "original") = UndoTodoRow(id,"Original","urgent",9999,false,null,4096.0,100,200)

  @Test fun widgetWritesPreserveNoteAndIdentity() {
    val store = Store()
    val create = PendingWidgetAction.Create("a", "id", "New", createdAt = 10)
    store.applyWidgetAction(create)
    store.saveTodo(store.rows.getValue("id").copy(noteColor = "pink"))
    store.applyWidgetAction(create)
    store.applyWidgetAction(PendingWidgetAction.Update("b", "id", "Edited", dueAt = 200, updatedAt = 20))
    store.applyWidgetAction(PendingWidgetAction.Complete("c", "id", 30))
    val row = store.rows.values.single()
    assertEquals("pink", row.noteColor)
    assertEquals("Edited", row.title)
    assertEquals(200L, row.dueAt)
    assertTrue(row.isCompleted)
    store.applyWidgetAction(PendingWidgetAction.Delete("d", "id", 40))
    assertTrue(store.rows.isEmpty())
  }

  @Test fun `add undo deletes only created task and retries are idempotent`() {
    val store = Store().apply { rows["original"] = row() }
    var id = 0
    val engine = ReversibleTodoEngine(store, { 1000L }, { "id-${++id}" })
    val token = engine.prepareAdd("New","normal",null)
    assertEquals(1,store.rows.size)
    val created = engine.execute(token)
    assertEquals(created,engine.execute(token))
    assertEquals(2,store.rows.size)
    engine.undo(token); engine.undo(token)
    assertEquals(listOf(row()),store.rows.values.toList())
    assertThrows(IllegalStateException::class.java) { engine.execute(token) }
  }

  @Test fun `complete undo restores exact metadata and unrelated tasks`() {
    val store = Store().apply { rows["original"] = row(); rows["other"] = row("other") }
    val engine = ReversibleTodoEngine(store, {1000L}, {"operation"})
    val token = engine.prepareComplete("original",null)
    assertTrue(engine.execute(token).isCompleted)
    engine.undo(token)
    assertEquals(row(),store.rows["original"]); assertEquals(row("other"),store.rows["other"])
  }

  @Test fun `undo refuses to delete a created task edited afterward`() {
    val store = Store(); var id=0
    val engine = ReversibleTodoEngine(store,{1000L},{"id-${++id}"})
    val token=engine.prepareAdd("New","normal",null)
    val created=engine.execute(token)
    store.rows[created.id]=created.copy(title="User edit",updatedAt=2000)
    assertThrows(IllegalStateException::class.java) { engine.undo(token) }
    assertEquals("User edit",store.rows[created.id]?.title)
  }

  @Test fun `execute revalidates snapshot and undo of unexecuted reservation is harmless`() {
    val store=Store().apply { rows["original"]=row() }
    val engine=ReversibleTodoEngine(store,{1000L},{"operation"})
    val token=engine.prepareComplete("original",null)
    store.rows["original"]=row().copy(title="Changed")
    assertThrows(IllegalStateException::class.java) { engine.execute(token) }
    engine.undo(token)
    assertEquals("Changed",store.rows["original"]?.title)
    assertFalse(store.rows["original"]!!.isCompleted)
  }

  @Test fun `ambiguous title and pending widget queue refuse preparation`() {
    val store=Store().apply { rows["original"]=row(); rows["other"]=row("other") }
    val engine=ReversibleTodoEngine(store,{1000L},{"operation"})
    assertThrows(IllegalStateException::class.java) { engine.prepareComplete(null,"Original") }
    store.pending=true
    assertThrows(IllegalStateException::class.java) { engine.prepareComplete("original",null) }
    assertTrue(store.tokens.isEmpty())
  }

  @Test fun `undo expiry after process restart preserves committed task`() {
    val store=Store(); var now=1000L; var id=0
    val engine=ReversibleTodoEngine(store,{now},{"id-${++id}"})
    val token=engine.prepareAdd("New","normal",null)
    val created=engine.execute(token); now=20_000
    val restarted=ReversibleTodoEngine(store,{now},{"unused"})
    assertThrows(IllegalStateException::class.java) { restarted.undo(token) }
    assertEquals(created,store.rows[created.id])
  }

  @Test fun `pending widget changes prevent undo from overriding user intent`() {
    val store=Store().apply { rows["original"]=row() }
    val engine=ReversibleTodoEngine(store,{1000L},{"operation"})
    val token=engine.prepareComplete("original",null)
    engine.execute(token); store.pending=true
    assertThrows(IllegalStateException::class.java) { engine.undo(token) }
    assertTrue(store.rows["original"]!!.isCompleted)
  }

  @Test fun `prepareAdd rejects deadlines at or before current clock`() {
    val store = Store()
    val engine = ReversibleTodoEngine(store, { 1_700_000_000_000L }, { "op-1" })
    assertThrows(IllegalArgumentException::class.java) {
      engine.prepareAdd("Past task", "normal", 1_700_000_000_000L)
    }
    assertThrows(IllegalArgumentException::class.java) {
      engine.prepareAdd("Earlier task", "high", 1_699_999_999_000L)
    }
    assertTrue(store.tokens.isEmpty())
    val token = engine.prepareAdd("Future task", "normal", 1_700_000_060_000L)
    assertEquals(1_700_000_060_000L, engine.execute(token).dueAt)
  }
}
