package com.dailytodo.app.widget

import android.content.Context
import android.content.SharedPreferences
import java.util.UUID

/**
 * Shared state boundary between the React Native JS runtime and the native AppWidgetProvider.
 * Stores a JSON snapshot for instant cold-start rendering and an idempotent queue of widget actions.
 */
object WidgetStorage {
  private const val PREFS_NAME = "daily_todo_widget_store"
  private const val KEY_SNAPSHOT_JSON = "snapshot_json"
  private const val KEY_PENDING_ACTIONS_JSON = "pending_actions_json"
  private const val ORDER_KEY_INTERVAL = 1024.0

  private val lock = Any()

  private fun prefs(context: Context): SharedPreferences {
    return context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
  }

  fun readOrBootstrapSnapshot(context: Context): WidgetSnapshot {
    synchronized(lock) {
      val sharedPrefs = prefs(context)
      val baseSnapshot = readBaseSnapshotLocked(context, sharedPrefs)
      val pending = WidgetJsonCodec.parsePendingActions(
        sharedPrefs.getString(KEY_PENDING_ACTIONS_JSON, null),
      )
      return applyPendingOverlay(baseSnapshot, pending)
    }
  }

  fun saveAuthoritativeSnapshot(context: Context, snapshotJson: String): Boolean {
    val parsed = WidgetJsonCodec.parseSnapshot(snapshotJson) ?: return false
    synchronized(lock) {
      prefs(context)
        .edit()
        .putString(KEY_SNAPSHOT_JSON, WidgetJsonCodec.serializeSnapshot(parsed))
        .commit()
      return true
    }
  }

  fun createTodoFromWidget(
    context: Context,
    rawTitle: String,
    urgency: WidgetUrgency = WidgetUrgency.NORMAL,
    dueAt: Long? = null,
    createdAt: Long = System.currentTimeMillis(),
    noteColor: String? = null,
  ): WidgetTodoItem? {
    val title = rawTitle.trim()
    if (title.isEmpty()) return null
    if (dueAt != null && dueAt <= createdAt) return null

    synchronized(lock) {
      val sharedPrefs = prefs(context)
      val pending = WidgetJsonCodec
        .parsePendingActions(sharedPrefs.getString(KEY_PENDING_ACTIONS_JSON, null))
        .toMutableList()
      val baseSnapshot = readBaseSnapshotLocked(context, sharedPrefs)
      val currentEffective = applyPendingOverlay(baseSnapshot, pending)

      val topOrderKey = currentEffective.activeTodos.minOfOrNull { it.orderKey }
        ?.minus(ORDER_KEY_INTERVAL)
        ?: 0.0
      val todoId = UUID.randomUUID().toString()
      val createdItem = WidgetTodoItem(
        id = todoId,
        title = title,
        urgency = urgency,
        dueAt = dueAt,
        orderKey = topOrderKey,
        noteColor = noteColor,
      )

      pending.add(
        PendingWidgetAction.Create(
          actionId = UUID.randomUUID().toString(),
          todoId = todoId,
          title = title,
          urgency = urgency,
          dueAt = dueAt,
          createdAt = createdAt,
          noteColor = noteColor,
        )
      )

      val nextSnapshot = currentEffective.copy(
        activeTodos = listOf(createdItem) + currentEffective.activeTodos,
        totalActiveCount = currentEffective.totalActiveCount + 1,
        completedTodayCount = if (WidgetDateFormatter.startOfToday(baseSnapshot.updatedAt) == WidgetDateFormatter.startOfToday(createdAt)) currentEffective.completedTodayCount else 0,
        updatedAt = createdAt,
      )

      persistMutation(context, sharedPrefs, pending, nextSnapshot)

      return createdItem
    }
  }

  fun completeTodoFromWidget(
    context: Context,
    todoId: String,
    completedAt: Long = System.currentTimeMillis(),
  ): Boolean {
    val normalizedId = todoId.trim()
    if (normalizedId.isEmpty()) return false

    synchronized(lock) {
      val sharedPrefs = prefs(context)
      val pending = WidgetJsonCodec
        .parsePendingActions(sharedPrefs.getString(KEY_PENDING_ACTIONS_JSON, null))
        .toMutableList()

      val alreadyQueued = pending.any { it is PendingWidgetAction.Complete && it.todoId == normalizedId }
      if (!alreadyQueued) {
        pending.add(
          PendingWidgetAction.Complete(
            actionId = UUID.randomUUID().toString(),
            todoId = normalizedId,
            completedAt = completedAt,
          )
        )
      }

      val baseSnapshot = readBaseSnapshotLocked(context, sharedPrefs)
      val currentEffective = applyPendingOverlay(baseSnapshot, pending)
      val nextSnapshot = currentEffective.copy(
        completedTodayCount = (if (WidgetDateFormatter.startOfToday(baseSnapshot.updatedAt) == WidgetDateFormatter.startOfToday(completedAt)) currentEffective.completedTodayCount else 0) + if (alreadyQueued) 0 else 1,
        updatedAt = completedAt,
      )

      persistMutation(context, sharedPrefs, pending, nextSnapshot)

      return true
    }
  }

  fun uncompleteTodoFromWidget(
    context: Context,
    todoId: String,
    updatedAt: Long = System.currentTimeMillis(),
  ): Boolean {
    val normalizedId = todoId.trim()
    if (normalizedId.isEmpty()) return false

    synchronized(lock) {
      val sharedPrefs = prefs(context)
      val pending = WidgetJsonCodec
        .parsePendingActions(sharedPrefs.getString(KEY_PENDING_ACTIONS_JSON, null))
        .toMutableList()
      val lookup = lookupFor(context)
      val existing = lookup(normalizedId)
      if (existing == null && pending.none { it is PendingWidgetAction.Complete && it.todoId == normalizedId }) {
        return false
      }

      pending.add(
        PendingWidgetAction.Uncomplete(
          actionId = UUID.randomUUID().toString(),
          todoId = normalizedId,
          updatedAt = updatedAt,
        )
      )

      val baseSnapshot = readBaseSnapshotLocked(context, sharedPrefs)
      val currentEffective = applyPendingOverlay(baseSnapshot, pending, lookup)
      val reopenedToday = existing?.completedAt?.let {
        WidgetDateFormatter.startOfToday(it) == WidgetDateFormatter.startOfToday(updatedAt)
      } == true
      val nextSnapshot = currentEffective.copy(
        completedTodayCount = (currentEffective.completedTodayCount - if (reopenedToday) 1 else 0).coerceAtLeast(0),
        updatedAt = updatedAt,
      )

      persistMutation(context, sharedPrefs, pending, nextSnapshot)
      return true
    }
  }

  private fun lookupFor(context: Context): (String) -> WidgetTodoItem? = { id ->
    (SqliteBootstrapReader.readTodoById(context, id) as? SqliteTodoLookup.Found)?.item
  }

  fun readLatestActiveTodo(context: Context, todoId: String): WidgetTodoItem? {
    val normalizedId = todoId.trim()
    if (normalizedId.isEmpty()) return null
    synchronized(lock) {
      val sharedPrefs = prefs(context)
      val pending = WidgetJsonCodec.parsePendingActions(
        sharedPrefs.getString(KEY_PENDING_ACTIONS_JSON, null),
      )
      return readLatestActiveTodoLocked(context, sharedPrefs, normalizedId, pending)
    }
  }

  fun refreshSnapshotFromSqliteIfIdle(context: Context) {
    synchronized(lock) {
      val sharedPrefs = prefs(context)
      val pending = WidgetJsonCodec.parsePendingActions(
        sharedPrefs.getString(KEY_PENDING_ACTIONS_JSON, null),
      )
      if (pending.isNotEmpty()) return
      val fresh = SqliteBootstrapReader.readSnapshot(context) ?: return
      sharedPrefs
        .edit()
        .putString(KEY_SNAPSHOT_JSON, WidgetJsonCodec.serializeSnapshot(fresh))
        .commit()
    }
  }

  fun updateTodoFromWidget(
    context: Context,
    todoId: String,
    rawTitle: String,
    urgency: WidgetUrgency = WidgetUrgency.NORMAL,
    dueAt: Long? = null,
    updatedAt: Long = System.currentTimeMillis(),
    noteColor: String? = null,
  ): WidgetTodoItem? {
    val normalizedId = todoId.trim()
    val title = rawTitle.trim()
    if (normalizedId.isEmpty() || title.isEmpty()) return null

    synchronized(lock) {
      val sharedPrefs = prefs(context)
      val pending = WidgetJsonCodec
        .parsePendingActions(sharedPrefs.getString(KEY_PENDING_ACTIONS_JSON, null))
        .toMutableList()
      val existing = readLatestActiveTodoLocked(context, sharedPrefs, normalizedId, pending)
        ?: return null
      if (dueAt != null && dueAt != existing.dueAt && dueAt <= updatedAt) return null

      var baseSnapshot = readBaseSnapshotLocked(context, sharedPrefs)
      if (applyPendingOverlay(baseSnapshot, pending).activeTodos.none { it.id == normalizedId }) {
        SqliteBootstrapReader.readSnapshot(context)?.let { baseSnapshot = it }
      }

      val resolvedNoteColor = noteColor ?: existing.noteColor
      pending.add(
        PendingWidgetAction.Update(
          actionId = UUID.randomUUID().toString(),
          todoId = normalizedId,
          title = title,
          urgency = urgency,
          dueAt = dueAt,
          updatedAt = updatedAt,
          noteColor = resolvedNoteColor,
        )
      )

      val updatedEffective = applyPendingOverlay(baseSnapshot, pending)
      val nextSnapshot = updatedEffective.copy(
        completedTodayCount = sameDayCompletedCount(baseSnapshot, updatedEffective, updatedAt),
        updatedAt = updatedAt,
      )

      persistMutation(context, sharedPrefs, pending, nextSnapshot)

      return updatedEffective.activeTodos.find { it.id == normalizedId }
        ?: existing.copy(title = title, urgency = urgency, dueAt = dueAt, noteColor = resolvedNoteColor)
    }
  }

  fun deleteTodoFromWidget(
    context: Context,
    todoId: String,
    deletedAt: Long = System.currentTimeMillis(),
  ): Boolean {
    val normalizedId = todoId.trim()
    if (normalizedId.isEmpty()) return false

    synchronized(lock) {
      val sharedPrefs = prefs(context)
      val pending = WidgetJsonCodec
        .parsePendingActions(sharedPrefs.getString(KEY_PENDING_ACTIONS_JSON, null))
        .toMutableList()

      var baseSnapshot = readBaseSnapshotLocked(context, sharedPrefs)
      if (applyPendingOverlay(baseSnapshot, pending).activeTodos.none { it.id == normalizedId }) {
        SqliteBootstrapReader.readSnapshot(context)?.let { baseSnapshot = it }
      }

      val alreadyQueued = pending.any { it is PendingWidgetAction.Delete && it.todoId == normalizedId }
      if (!alreadyQueued) {
        pending.add(
          PendingWidgetAction.Delete(
            actionId = UUID.randomUUID().toString(),
            todoId = normalizedId,
            deletedAt = deletedAt,
          )
        )
      }

      val updatedEffective = applyPendingOverlay(baseSnapshot, pending)
      val nextSnapshot = updatedEffective.copy(
        completedTodayCount = sameDayCompletedCount(baseSnapshot, updatedEffective, deletedAt),
        updatedAt = deletedAt,
      )

      persistMutation(context, sharedPrefs, pending, nextSnapshot)

      return true
    }
  }

  // Persist first so a killed process or unavailable WAL writer can fall back to JS replay.
  private fun persistMutation(
    context: Context,
    preferences: SharedPreferences,
    pending: List<PendingWidgetAction>,
    snapshot: WidgetSnapshot,
  ) {
    val actions = WidgetJsonCodec.serializePendingActions(pending)
    check(preferences.edit()
      .putString(KEY_PENDING_ACTIONS_JSON, actions)
      .putString(KEY_SNAPSHOT_JSON, WidgetJsonCodec.serializeSnapshot(snapshot))
      .commit())
    if (pending.size != 1) return // JS must replay any existing backlog in order.
    val committed = runCatching {
      val extras = android.os.Bundle().apply {
        putString("payload_json", org.json.JSONObject().put("actions", actions).toString())
      }
      val uri = android.net.Uri.parse("content://com.dailytodo.app.larvis.undo")
      val identity = android.os.Binder.clearCallingIdentity()
      val response = try {
        context.contentResolver.call(uri, "apply_widget_action", null, extras)
      } finally {
        android.os.Binder.restoreCallingIdentity(identity)
      }
      org.json.JSONObject(response?.getString("result_json") ?: "{}").optString("status") == "ok"
    }.getOrDefault(false)
    if (committed) preferences.edit().remove(KEY_PENDING_ACTIONS_JSON).commit()
  }

  fun calendarSnapshot(context: Context): WidgetSnapshot = synchronized(lock) {
    val base = SqliteBootstrapReader.readCalendarSnapshot(context) ?: return readOrBootstrapSnapshot(context)
    val pending = WidgetJsonCodec.parsePendingActions(prefs(context).getString(KEY_PENDING_ACTIONS_JSON, null))
    applyCalendarPendingOverlay(base, pending, lookupFor(context))
  }

  /**
   * Calendar view of the queue: completed scheduled tasks stay visible (marked done),
   * and every day lists unfinished tasks ahead of finished ones.
   */
  internal fun applyCalendarPendingOverlay(
    snapshot: WidgetSnapshot,
    pending: List<PendingWidgetAction>,
    lookupTodo: (String) -> WidgetTodoItem? = { null },
  ): WidgetSnapshot {
    val items = snapshot.activeTodos.toMutableList()
    var minOrder = items.minOfOrNull { it.orderKey } ?: 0.0

    for (action in pending) {
      when (action) {
        is PendingWidgetAction.Create -> {
          if (action.dueAt != null && items.none { it.id == action.todoId }) {
            minOrder -= ORDER_KEY_INTERVAL
            items.add(
              WidgetTodoItem(
                id = action.todoId,
                title = action.title,
                urgency = action.urgency,
                dueAt = action.dueAt,
                orderKey = minOrder,
                noteColor = action.noteColor,
              )
            )
          }
        }
        is PendingWidgetAction.Update -> {
          val index = items.indexOfFirst { it.id == action.todoId }
          if (index >= 0) {
            if (action.dueAt == null) {
              items.removeAt(index)
            } else {
              items[index] = items[index].copy(
                title = action.title,
                urgency = action.urgency,
                dueAt = action.dueAt,
                noteColor = action.noteColor ?: items[index].noteColor,
              )
            }
          }
        }
        is PendingWidgetAction.Complete -> {
          val index = items.indexOfFirst { it.id == action.todoId }
          if (index >= 0) {
            items[index] = items[index].copy(isCompleted = true, completedAt = action.completedAt)
          }
        }
        is PendingWidgetAction.Uncomplete -> {
          val index = items.indexOfFirst { it.id == action.todoId }
          if (index >= 0) {
            items[index] = items[index].copy(isCompleted = false, completedAt = null)
          } else {
            lookupTodo(action.todoId)?.takeIf { it.dueAt != null }?.let {
              items.add(it.copy(isCompleted = false, completedAt = null))
            }
          }
        }
        is PendingWidgetAction.Delete -> {
          items.removeAll { it.id == action.todoId }
        }
      }
    }

    val sorted = items.sortedWith(compareBy<WidgetTodoItem> { it.isCompleted }.thenBy { it.orderKey })
    return snapshot.copy(
      activeTodos = sorted,
      totalActiveCount = sorted.count { !it.isCompleted },
    )
  }

  /** Reversible writes fail closed when even one queued action (or corrupt queue) is present. */
  // The writer calls back while holding a DB transaction. Avoid acquiring the IPC caller's lock.
  fun hasUnsettledActions(context: Context): Boolean {
    val raw = prefs(context).getString(KEY_PENDING_ACTIONS_JSON,null)
    return if (raw.isNullOrBlank()) false
    else runCatching { org.json.JSONArray(raw).length() > 0 }.getOrDefault(true)
  }

  fun getPendingActionsJson(context: Context): String {
    synchronized(lock) {
      val raw = prefs(context).getString(KEY_PENDING_ACTIONS_JSON, null)
      val actions = WidgetJsonCodec.parsePendingActions(raw)
      return WidgetJsonCodec.serializePendingActions(actions)
    }
  }

  fun ackPendingActions(context: Context, actionIds: Set<String>) {
    if (actionIds.isEmpty()) return
    synchronized(lock) {
      val sharedPrefs = prefs(context)
      val remaining = WidgetJsonCodec
        .parsePendingActions(sharedPrefs.getString(KEY_PENDING_ACTIONS_JSON, null))
        .filterNot { it.actionId in actionIds }

      sharedPrefs
        .edit()
        .putString(KEY_PENDING_ACTIONS_JSON, WidgetJsonCodec.serializePendingActions(remaining))
        .commit()
    }
  }

  private fun readLatestActiveTodoLocked(
    context: Context,
    sharedPrefs: SharedPreferences,
    normalizedId: String,
    pending: List<PendingWidgetAction>,
  ): WidgetTodoItem? {
    val baseItem = when (val lookup = SqliteBootstrapReader.readActiveTodoById(context, normalizedId)) {
      is SqliteTodoLookup.Found -> lookup.item
      SqliteTodoLookup.NotFound -> null
      SqliteTodoLookup.Unavailable ->
        readBaseSnapshotLocked(context, sharedPrefs).activeTodos.find { it.id == normalizedId }
    }
    return resolveActiveTodoWithPending(baseItem, normalizedId, pending)
  }

  private fun sameDayCompletedCount(
    baseSnapshot: WidgetSnapshot,
    currentEffective: WidgetSnapshot,
    nowMs: Long,
  ): Int {
    return if (WidgetDateFormatter.startOfToday(baseSnapshot.updatedAt) == WidgetDateFormatter.startOfToday(nowMs)) {
      currentEffective.completedTodayCount
    } else {
      0
    }
  }

  private fun readBaseSnapshotLocked(context: Context, sharedPrefs: SharedPreferences): WidgetSnapshot {
    val existing = WidgetJsonCodec.parseSnapshot(sharedPrefs.getString(KEY_SNAPSHOT_JSON, null))
    if (existing != null) return existing

    val bootstrapped = SqliteBootstrapReader.readSnapshot(context) ?: WidgetSnapshot()
    sharedPrefs
      .edit()
      .putString(KEY_SNAPSHOT_JSON, WidgetJsonCodec.serializeSnapshot(bootstrapped))
      .commit()
    return bootstrapped
  }

  internal fun resolveActiveTodoWithPending(
    baseItem: WidgetTodoItem?,
    todoId: String,
    pending: List<PendingWidgetAction>,
  ): WidgetTodoItem? {
    var current = baseItem
    for (action in pending) {
      if (action.todoId != todoId) continue
      when (action) {
        is PendingWidgetAction.Create -> {
          if (current == null) {
            current = WidgetTodoItem(
              id = action.todoId,
              title = action.title,
              urgency = action.urgency,
              dueAt = action.dueAt,
              orderKey = 0.0,
              noteColor = action.noteColor,
            )
          }
        }
        is PendingWidgetAction.Update -> {
          current = current?.copy(
            title = action.title,
            urgency = action.urgency,
            dueAt = action.dueAt,
            noteColor = action.noteColor ?: current.noteColor,
          )
        }
        is PendingWidgetAction.Complete,
        is PendingWidgetAction.Delete -> {
          current = null
        }
        is PendingWidgetAction.Uncomplete -> Unit
      }
    }
    return current
  }

  internal fun applyPendingOverlay(
    snapshot: WidgetSnapshot,
    pending: List<PendingWidgetAction>,
    lookupTodo: (String) -> WidgetTodoItem? = { null },
  ): WidgetSnapshot {
    if (pending.isEmpty()) return snapshot

    val items = snapshot.activeTodos.toMutableList()
    var minOrder = items.minOfOrNull { it.orderKey } ?: 0.0
    var addedCount = 0
    var removedCount = 0

    for (action in pending) {
      when (action) {
        is PendingWidgetAction.Create -> {
          if (items.none { it.id == action.todoId }) {
            minOrder -= ORDER_KEY_INTERVAL
            items.add(
              0,
              WidgetTodoItem(
                id = action.todoId,
                title = action.title,
                urgency = action.urgency,
                dueAt = action.dueAt,
                orderKey = minOrder,
                noteColor = action.noteColor,
              )
            )
            addedCount++
          }
        }
        is PendingWidgetAction.Update -> {
          val index = items.indexOfFirst { it.id == action.todoId }
          if (index >= 0) {
            items[index] = items[index].copy(
              title = action.title,
              urgency = action.urgency,
              dueAt = action.dueAt,
              noteColor = action.noteColor ?: items[index].noteColor,
            )
          }
        }
        is PendingWidgetAction.Complete,
        is PendingWidgetAction.Delete -> {
          val index = items.indexOfFirst { it.id == action.todoId }
          if (index >= 0) {
            items.removeAt(index)
            removedCount++
          }
        }
        is PendingWidgetAction.Uncomplete -> {
          if (items.none { it.id == action.todoId }) {
            lookupTodo(action.todoId)?.let { restored ->
              items.add(restored.copy(isCompleted = false, completedAt = null))
              items.sortBy { it.orderKey }
              addedCount++
            }
          }
        }
      }
    }

    val nextTotal = (snapshot.totalActiveCount + addedCount - removedCount)
      .coerceAtLeast(items.size)

    return snapshot.copy(
      activeTodos = items,
      totalActiveCount = nextTotal,
    )
  }
}
