package com.dailytodo.app

import java.util.UUID

data class UndoTodoRow(
  val id: String, val title: String, val urgency: String, val dueAt: Long?,
  val isCompleted: Boolean, val completedAt: Long?, val orderKey: Double,
  val createdAt: Long, val updatedAt: Long,
  val noteColor: String? = null,
)

data class TodoUndoToken(
  val id: String, val before: UndoTodoRow?, val after: UndoTodoRow,
  val state: String, val expiresAt: Long,
)

interface TodoUndoStore {
  fun <T> transaction(block: () -> T): T
  fun hasPendingWidgetActions(): Boolean
  fun activeTodos(): List<UndoTodoRow>
  fun findTodo(id: String): UndoTodoRow?
  fun saveTodo(row: UndoTodoRow)
  fun deleteTodo(id: String)
  fun findToken(token: String): TodoUndoToken?
  fun saveToken(token: TodoUndoToken)
}

/** Each reservation binds an exact before/after image to one transactionally persisted operation. */
class ReversibleTodoEngine(
  private val store: TodoUndoStore,
  private val clock: () -> Long = System::currentTimeMillis,
  private val newId: () -> String = { UUID.randomUUID().toString() },
) {
  fun prepareAdd(title: String, urgency: String, dueAt: Long?): String = store.transaction {
    val now = clock()
    require(title.isNotBlank() && title.length <= 500)
    require(urgency in setOf("normal", "high", "urgent"))
    require(dueAt == null || dueAt > now) { "Deadline must be in the future." }
    requireSettledQueue()
    val row = UndoTodoRow(newId(),title.trim(),urgency,dueAt,false,null,
      (store.activeTodos().minOfOrNull { it.orderKey } ?: 1024.0) - 1024.0,now,now)
    reserve(null,row,now)
  }

  fun prepareComplete(id: String?, title: String?): String = store.transaction {
    requireSettledQueue()
    val matches = if (!id.isNullOrBlank()) listOfNotNull(store.findTodo(id.trim()))
      else store.activeTodos().filter { !title.isNullOrBlank() && it.title.equals(title.trim(),ignoreCase=true) }
    check(matches.size == 1 && !matches.single().isCompleted) { "Target must be one active task." }
    val before = matches.single()
    val now = clock()
    reserve(before,before.copy(isCompleted=true,completedAt=now,updatedAt=maxOf(before.updatedAt,now)),now)
  }

  fun execute(id: String): UndoTodoRow = store.transaction {
    val token = token(id)
    check(token.state != "undone") { "Operation was undone." }
    if (token.state == "executed") return@transaction token.after
    requireSettledQueue()
    check(store.findTodo(token.after.id) == token.before) { "Task changed before execution." }
    store.saveTodo(token.after)
    store.saveToken(token.copy(state="executed",expiresAt=clock()+15_000))
    token.after
  }

  fun undo(id: String) = store.transaction {
    val token = token(id)
    if (token.state == "undone") return@transaction
    if (token.state == "executed") {
      requireSettledQueue()
      check(store.findTodo(token.after.id) == token.after) { "Task changed after execution." }
      if (token.before == null) store.deleteTodo(token.after.id) else store.saveTodo(token.before)
    }
    store.saveToken(token.copy(state="undone"))
  }

  private fun reserve(before: UndoTodoRow?, after: UndoTodoRow, now: Long): String {
    val id = newId()
    check(store.findToken(id) == null) { "Duplicate operation." }
    store.saveToken(TodoUndoToken(id,before,after,"prepared",now+30_000))
    return id
  }

  private fun token(id: String): TodoUndoToken {
    val token = checkNotNull(store.findToken(id)) { "Unknown operation." }
    check(clock() < token.expiresAt) { "Operation expired." }
    return token
  }

  private fun requireSettledQueue() {
    check(!store.hasPendingWidgetActions()) { "Pending widget actions require normal confirmation." }
  }
}
