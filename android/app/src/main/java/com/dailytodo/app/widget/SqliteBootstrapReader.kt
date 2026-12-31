package com.dailytodo.app.widget

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import java.io.File

sealed interface SqliteTodoLookup {
  data class Found(val item: WidgetTodoItem) : SqliteTodoLookup
  data object NotFound : SqliteTodoLookup
  data object Unavailable : SqliteTodoLookup
}

/**
 * Read-only one-time seed & live-lookup reader for existing installs.
 * Never writes to expo-sqlite's DB file.
 */
object SqliteBootstrapReader {
  private const val DB_RELATIVE_PATH = "SQLite/daily_todo.db"

  fun readSnapshot(context: Context): WidgetSnapshot? {
    val dbFile = File(context.filesDir, DB_RELATIVE_PATH)
    if (!dbFile.exists()) return null

    return runCatching {
      SQLiteDatabase.openDatabase(
        dbFile.path,
        null,
        SQLiteDatabase.OPEN_READONLY or SQLiteDatabase.NO_LOCALIZED_COLLATORS,
        android.database.DatabaseErrorHandler { throw android.database.sqlite.SQLiteException("Widget read failed") },
      ).use { db ->
        val theme = readTheme(db)
        val activeTodos = readActiveTodos(db)
        WidgetSnapshot(
          version = 1,
          theme = theme,
          activeTodos = activeTodos,
          totalActiveCount = activeTodos.size,
          completedTodayCount = readCompletedTodayCount(db),
          updatedAt = System.currentTimeMillis(),
        )
      }
    }.getOrNull()
  }

  /** Calendar-only read: every scheduled task, completed or not. Never used by the list widget. */
  fun readCalendarSnapshot(context: Context): WidgetSnapshot? {
    val dbFile = File(context.filesDir, DB_RELATIVE_PATH)
    if (!dbFile.exists()) return null

    return runCatching {
      SQLiteDatabase.openDatabase(
        dbFile.path,
        null,
        SQLiteDatabase.OPEN_READONLY or SQLiteDatabase.NO_LOCALIZED_COLLATORS,
        android.database.DatabaseErrorHandler { throw android.database.sqlite.SQLiteException("Widget read failed") },
      ).use { db ->
        val theme = readTheme(db)
        val color = if (db.version >= 2) "note_color" else "NULL"
        val items = mutableListOf<WidgetTodoItem>()
        db.rawQuery(
          "SELECT id, title, urgency, due_at, order_key, $color, is_completed, completed_at " +
            "FROM todos WHERE due_at IS NOT NULL ORDER BY is_completed ASC, order_key ASC, completed_at DESC",
          null,
        ).use { cursor ->
          while (cursor.moveToNext()) {
            val id = cursor.getString(0)?.trim().orEmpty()
            val title = cursor.getString(1)?.trim().orEmpty()
            if (id.isEmpty() || title.isEmpty()) continue
            items.add(
              WidgetTodoItem(
                id = id,
                title = title,
                urgency = WidgetUrgency.fromWire(cursor.getString(2)),
                dueAt = if (cursor.isNull(3)) null else cursor.getLong(3),
                orderKey = cursor.getDouble(4),
                noteColor = cursor.getString(5),
                isCompleted = cursor.getInt(6) != 0,
                completedAt = if (cursor.isNull(7)) null else cursor.getLong(7),
              )
            )
          }
        }
        WidgetSnapshot(
          version = 1,
          theme = theme,
          activeTodos = items,
          totalActiveCount = items.count { !it.isCompleted },
          completedTodayCount = readCompletedTodayCount(db),
          updatedAt = System.currentTimeMillis(),
        )
      }
    }.getOrNull()
  }

  /** Finds a task by id whether active or completed. */
  fun readTodoById(context: Context, todoId: String): SqliteTodoLookup {
    val normalizedId = todoId.trim()
    if (normalizedId.isEmpty()) return SqliteTodoLookup.NotFound
    val dbFile = File(context.filesDir, DB_RELATIVE_PATH)
    if (!dbFile.isFile) return SqliteTodoLookup.Unavailable

    return runCatching {
      SQLiteDatabase.openDatabase(
        dbFile.path,
        null,
        SQLiteDatabase.OPEN_READONLY or SQLiteDatabase.NO_LOCALIZED_COLLATORS,
        android.database.DatabaseErrorHandler { throw android.database.sqlite.SQLiteException("Widget read failed") },
      ).use { db ->
        val color = if (db.version >= 2) "note_color" else "NULL"
        db.rawQuery(
          "SELECT id, title, urgency, due_at, order_key, $color, is_completed, completed_at FROM todos WHERE id = ? LIMIT 1",
          arrayOf(normalizedId),
        ).use { cursor ->
          if (!cursor.moveToFirst()) return@use SqliteTodoLookup.NotFound
          val id = cursor.getString(0)?.trim().orEmpty()
          val title = cursor.getString(1)?.trim().orEmpty()
          if (id.isEmpty() || title.isEmpty()) return@use SqliteTodoLookup.NotFound
          SqliteTodoLookup.Found(
            WidgetTodoItem(
              id = id,
              title = title,
              urgency = WidgetUrgency.fromWire(cursor.getString(2)),
              dueAt = if (cursor.isNull(3)) null else cursor.getLong(3),
              orderKey = cursor.getDouble(4),
              noteColor = cursor.getString(5),
              isCompleted = cursor.getInt(6) != 0,
              completedAt = if (cursor.isNull(7)) null else cursor.getLong(7),
            )
          )
        }
      }
    }.getOrElse { SqliteTodoLookup.Unavailable }
  }

  fun readActiveTodoById(context: Context, todoId: String): SqliteTodoLookup {
    val normalizedId = todoId.trim()
    if (normalizedId.isEmpty()) return SqliteTodoLookup.NotFound
    val dbFile = File(context.filesDir, DB_RELATIVE_PATH)
    if (!dbFile.isFile) return SqliteTodoLookup.Unavailable

    return runCatching {
      SQLiteDatabase.openDatabase(
        dbFile.path,
        null,
        SQLiteDatabase.OPEN_READONLY or SQLiteDatabase.NO_LOCALIZED_COLLATORS,
        android.database.DatabaseErrorHandler { throw android.database.sqlite.SQLiteException("Widget read failed") },
      ).use { db ->
        db.rawQuery(
          "SELECT id, title, urgency, due_at, order_key FROM todos WHERE id = ? AND is_completed = 0 LIMIT 1",
          arrayOf(normalizedId),
        ).use { cursor ->
          if (!cursor.moveToFirst()) return@use SqliteTodoLookup.NotFound
          val id = cursor.getString(0)?.trim().orEmpty()
          val title = cursor.getString(1)?.trim().orEmpty()
          if (id.isEmpty() || title.isEmpty()) return@use SqliteTodoLookup.NotFound
          val urgency = WidgetUrgency.fromWire(cursor.getString(2))
          val dueAt = if (cursor.isNull(3)) null else cursor.getLong(3)
          val orderKey = cursor.getDouble(4)
          SqliteTodoLookup.Found(
            WidgetTodoItem(
              id = id,
              title = title,
              urgency = urgency,
              dueAt = dueAt,
              orderKey = orderKey,
            )
          )
        }
      }
    }.getOrElse { SqliteTodoLookup.Unavailable }
  }

  private fun readTheme(db: SQLiteDatabase): WidgetThemePreference {
    db.rawQuery("SELECT value FROM app_prefs WHERE key = 'theme' LIMIT 1", null).use { cursor ->
      if (!cursor.moveToFirst()) return WidgetThemePreference.PEACH_SYSTEM
      val raw = cursor.getString(0)
      return WidgetThemePreference.fromWire(raw)
    }
  }

  private fun readCompletedTodayCount(db: SQLiteDatabase): Int {
    val calendar = java.util.Calendar.getInstance().apply {
      set(java.util.Calendar.HOUR_OF_DAY, 0)
      set(java.util.Calendar.MINUTE, 0)
      set(java.util.Calendar.SECOND, 0)
      set(java.util.Calendar.MILLISECOND, 0)
    }
    val start = calendar.timeInMillis
    calendar.add(java.util.Calendar.DAY_OF_MONTH, 1)
    db.rawQuery("SELECT COUNT(*) FROM todos WHERE is_completed = 1 AND completed_at >= ? AND completed_at < ?", arrayOf(start.toString(), calendar.timeInMillis.toString())).use { cursor ->
      return if (cursor.moveToFirst()) cursor.getInt(0) else 0
    }
  }

  private fun readActiveTodos(db: SQLiteDatabase): List<WidgetTodoItem> {
    val color = if (db.version >= 2) "note_color" else "NULL"
    db.rawQuery(
      "SELECT id, title, urgency, due_at, order_key, $color FROM todos WHERE is_completed = 0 ORDER BY order_key ASC",
      null,
    ).use { cursor ->
      val items = mutableListOf<WidgetTodoItem>()
      while (cursor.moveToNext()) {
        val id = cursor.getString(0)?.trim().orEmpty()
        val title = cursor.getString(1)?.trim().orEmpty()
        if (id.isEmpty() || title.isEmpty()) continue
        val urgency = WidgetUrgency.fromWire(cursor.getString(2))
        val dueAt = if (cursor.isNull(3)) null else cursor.getLong(3)
        val orderKey = cursor.getDouble(4)
        items.add(
          WidgetTodoItem(
            id = id,
            title = title,
            urgency = urgency,
            dueAt = dueAt,
            orderKey = orderKey,
            noteColor = cursor.getString(5),
          )
        )
      }
      return items
    }
  }
}
