package com.dailytodo.app

import com.dailytodo.app.widget.PendingWidgetAction

/** Called only by the private WAL writer. Replaying a queued create must retain its UUID. */
internal fun TodoUndoStore.applyWidgetAction(action: PendingWidgetAction) = transaction {
  val current = findTodo(action.todoId)
  when (action) {
    is PendingWidgetAction.Create -> if (current == null) {
      val first = activeTodos().minOfOrNull { it.orderKey }
      saveTodo(UndoTodoRow(
        action.todoId, action.title, action.urgency.wire, action.dueAt, false, null,
        first?.minus(1024.0) ?: 0.0, action.createdAt, action.createdAt, action.noteColor,
      ))
    }
    is PendingWidgetAction.Update -> if (current != null && !current.isCompleted) {
      saveTodo(current.copy(
        title = action.title, urgency = action.urgency.wire, dueAt = action.dueAt,
        updatedAt = maxOf(current.updatedAt, action.updatedAt),
        noteColor = action.noteColor ?: current.noteColor,
      ))
    }
    is PendingWidgetAction.Complete -> if (current != null && !current.isCompleted) {
      saveTodo(current.copy(
        isCompleted = true, completedAt = action.completedAt,
        updatedAt = maxOf(current.updatedAt, action.completedAt),
      ))
    }
    is PendingWidgetAction.Uncomplete -> if (current != null && current.isCompleted) {
      saveTodo(current.copy(
        isCompleted = false, completedAt = null,
        updatedAt = maxOf(current.updatedAt, action.updatedAt),
      ))
    }
    is PendingWidgetAction.Delete -> if (current != null) deleteTodo(current.id)
  }
  Unit
}
