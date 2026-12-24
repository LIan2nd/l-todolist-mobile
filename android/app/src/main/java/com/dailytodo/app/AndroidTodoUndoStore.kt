package com.dailytodo.app

import android.content.ContentValues
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import org.json.JSONObject

/** Uses the existing WAL database; never creates a database, changes journal mode or changes its schema. */
class AndroidTodoUndoStore(private val pendingWidgetActions: () -> Boolean, private val db: SQLiteDatabase) : TodoUndoStore {
  override fun <T> transaction(block: () -> T): T {
    db.beginTransactionNonExclusive()
    try {
      val result = block()
      db.setTransactionSuccessful()
      return result
    } finally { db.endTransaction() }
  }

  override fun hasPendingWidgetActions(): Boolean =
    pendingWidgetActions()

  override fun activeTodos(): List<UndoTodoRow> =
    db.rawQuery("SELECT * FROM todos WHERE is_completed=0", null).use { cursor ->
      buildList { while (cursor.moveToNext()) add(cursor.todo()) }
    }

  override fun findTodo(id: String): UndoTodoRow? =
    db.rawQuery("SELECT * FROM todos WHERE id=?", arrayOf(id)).use { if (it.moveToFirst()) it.todo() else null }

  override fun saveTodo(row: UndoTodoRow) {
    val values = ContentValues().apply {
      put("id",row.id); put("title",row.title); put("urgency",row.urgency); put("due_at",row.dueAt)
      if (db.version >= 2) put("note_color", row.noteColor)
      put("is_completed",if(row.isCompleted) 1 else 0); put("completed_at",row.completedAt)
      put("order_key",row.orderKey); put("created_at",row.createdAt); put("updated_at",row.updatedAt)
    }
    if (findTodo(row.id) == null) db.insertOrThrow("todos",null,values)
    else check(db.update("todos",values,"id=?",arrayOf(row.id)) == 1)
  }

  override fun deleteTodo(id: String) {
    check(db.delete("todos","id=?",arrayOf(id)) == 1)
  }

  override fun findToken(token: String): TodoUndoToken? =
    db.rawQuery("SELECT value FROM app_prefs WHERE key=?",arrayOf(tokenKey(token))).use { cursor ->
      if (!cursor.moveToFirst()) null else {
        TodoUndoCodec.decode(token,cursor.getString(0))
      }
    }

  override fun saveToken(token: TodoUndoToken) {
    val encoded = TodoUndoCodec.encode(token)
    db.insertWithOnConflict("app_prefs",null,ContentValues().apply {
      put("key",tokenKey(token.id)); put("value",encoded)
    },SQLiteDatabase.CONFLICT_REPLACE).also { check(it != -1L) }
  }

  /** Only this bridge's expired metadata is removed; no user task or other preference is touched. */
  fun pruneExpiredTokens(now: Long) {
    db.rawQuery("SELECT key,value FROM app_prefs WHERE key GLOB 'larvis.undo.*'",null).use { cursor ->
      val expired = mutableListOf<String>()
      while(cursor.moveToNext()) {
        val deadline = runCatching { JSONObject(cursor.getString(1)).getLong("expiresAt") }.getOrNull()
        if(deadline != null && deadline < now - 86_400_000L) expired += cursor.getString(0)
      }
      expired.forEach { db.delete("app_prefs","key=?",arrayOf(it)) }
    }
  }

  private fun tokenKey(id: String): String {
    require(Regex("[A-Za-z0-9-]{1,80}").matches(id))
    return "larvis.undo.$id"
  }

  private fun Cursor.todo(): UndoTodoRow {
    fun index(name: String) = getColumnIndexOrThrow(name)
    fun nullableLong(name: String) = index(name).let { if(isNull(it)) null else getLong(it) }
    return UndoTodoRow(getString(index("id")),getString(index("title")),getString(index("urgency")),
      nullableLong("due_at"),getInt(index("is_completed")) != 0,nullableLong("completed_at"),
      getDouble(index("order_key")),getLong(index("created_at")),getLong(index("updated_at")),
      getColumnIndex("note_color").takeIf { it >= 0 }?.let { getString(it) })
  }

}
