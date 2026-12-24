package com.dailytodo.app.widget

import org.json.JSONArray
import org.json.JSONObject

enum class WidgetUrgency(val wire: String) {
  NORMAL("normal"),
  HIGH("high"),
  URGENT("urgent");

  companion object {
    fun fromWire(value: String?): WidgetUrgency {
      return when (value) {
        "high" -> HIGH
        "urgent" -> URGENT
        else -> NORMAL
      }
    }
  }
}

enum class WidgetThemePreference(val wire: String) {
  PEACH_SYSTEM("peach-system"),
  PEACH_LIGHT("peach-light"),
  PEACH_DARK("peach-dark"),
  MINT_SYSTEM("mint-system"),
  MINT_LIGHT("mint-light"),
  MINT_DARK("mint-dark");

  companion object {
    fun fromWire(value: String?): WidgetThemePreference {
      return when (value) {
        "dark", "night" -> PEACH_DARK
        "light" -> PEACH_LIGHT
        "system", "peach", "peach-system" -> PEACH_SYSTEM
        "mint", "mint-system" -> MINT_SYSTEM
        "peach-light" -> PEACH_LIGHT
        "peach-dark" -> PEACH_DARK
        "mint-light" -> MINT_LIGHT
        "mint-dark" -> MINT_DARK
        else -> PEACH_SYSTEM
      }
    }
  }
}

data class WidgetTodoItem(
  val id: String,
  val title: String,
  val urgency: WidgetUrgency,
  val dueAt: Long?,
  val orderKey: Double,
  val noteColor: String? = null,
)

data class WidgetSnapshot(
  val version: Int = 1,
  val theme: WidgetThemePreference = WidgetThemePreference.PEACH_SYSTEM,
  val activeTodos: List<WidgetTodoItem> = emptyList(),
  val totalActiveCount: Int = 0,
  val completedTodayCount: Int = 0,
  val updatedAt: Long = 0L,
)

sealed interface PendingWidgetAction {
  val actionId: String
  val type: String
  val todoId: String

  data class Complete(
    override val actionId: String,
    override val todoId: String,
    val completedAt: Long,
  ) : PendingWidgetAction {
    override val type: String = "complete"
  }

  data class Create(
    override val actionId: String,
    override val todoId: String,
    val title: String,
    val urgency: WidgetUrgency = WidgetUrgency.NORMAL,
    val dueAt: Long? = null,
    val createdAt: Long,
    val noteColor: String? = null,
  ) : PendingWidgetAction {
    override val type: String = "create"
  }

  data class Update(
    override val actionId: String,
    override val todoId: String,
    val title: String,
    val urgency: WidgetUrgency = WidgetUrgency.NORMAL,
    val dueAt: Long? = null,
    val updatedAt: Long,
    val noteColor: String? = null,
  ) : PendingWidgetAction {
    override val type: String = "update"
  }

  data class Delete(
    override val actionId: String,
    override val todoId: String,
    val deletedAt: Long,
  ) : PendingWidgetAction {
    override val type: String = "delete"
  }
}

object WidgetJsonCodec {
  fun parseSnapshot(rawJson: String?): WidgetSnapshot? {
    if (rawJson.isNullOrBlank()) return null
    return runCatching {
      val root = JSONObject(rawJson)
      val themeWire = root.optString("theme", "")
      val theme = WidgetThemePreference.fromWire(themeWire.ifEmpty { null })
      val array = root.optJSONArray("activeTodos") ?: JSONArray()
      val items = buildList {
        for (index in 0 until array.length()) {
          val obj = array.optJSONObject(index) ?: continue
          val id = obj.optString("id", "").trim()
          val title = obj.optString("title", "").trim()
          if (id.isEmpty() || title.isEmpty()) continue
          val urgency = WidgetUrgency.fromWire(obj.optString("urgency", "normal"))
          val dueAt = if (obj.isNull("dueAt")) null else obj.optLong("dueAt")
          val orderKey = obj.optDouble("orderKey", index * 1024.0)
          add(WidgetTodoItem(id = id, title = title, urgency = urgency, dueAt = dueAt, orderKey = orderKey,
            noteColor = obj.optString("noteColor").takeIf { it.isNotEmpty() }))
        }
      }
      val totalActiveCount = root.optInt("totalActiveCount", items.size).coerceAtLeast(items.size)
      val updatedAt = root.optLong("updatedAt", 0L)
      WidgetSnapshot(
        version = root.optInt("version", 1),
        theme = theme,
        activeTodos = items,
        totalActiveCount = totalActiveCount,
        completedTodayCount = root.optInt("completedTodayCount", 0),
        updatedAt = updatedAt,
      )
    }.getOrNull()
  }

  fun serializeSnapshot(snapshot: WidgetSnapshot): String {
    val root = JSONObject()
    root.put("version", snapshot.version)
    root.put("theme", snapshot.theme.wire)
    val items = JSONArray()
    for (todo in snapshot.activeTodos) {
      val obj = JSONObject()
      obj.put("id", todo.id)
      obj.put("title", todo.title)
      obj.put("urgency", todo.urgency.wire)
      if (todo.dueAt != null) {
        obj.put("dueAt", todo.dueAt)
      } else {
        obj.put("dueAt", JSONObject.NULL)
      }
      obj.put("noteColor", todo.noteColor)
      obj.put("orderKey", todo.orderKey)
      items.put(obj)
    }
    root.put("activeTodos", items)
    root.put("totalActiveCount", snapshot.totalActiveCount)
    root.put("completedTodayCount", snapshot.completedTodayCount)
    root.put("updatedAt", snapshot.updatedAt)
    return root.toString()
  }

  fun parsePendingActions(rawJson: String?): List<PendingWidgetAction> {
    if (rawJson.isNullOrBlank()) return emptyList()
    return runCatching {
      val array = JSONArray(rawJson)
      val seen = HashSet<String>()
      buildList {
        for (index in 0 until array.length()) {
          val obj = array.optJSONObject(index) ?: continue
          val actionId = obj.optString("actionId", "").trim()
          val type = obj.optString("type", "").trim()
          val todoId = obj.optString("todoId", "").trim()
          if (actionId.isEmpty() || todoId.isEmpty() || !seen.add(actionId)) continue

          when (type) {
            "complete" -> {
              val completedAt = obj.optLong("completedAt", 0L)
              if (completedAt <= 0L) continue
              add(
                PendingWidgetAction.Complete(
                  actionId = actionId,
                  todoId = todoId,
                  completedAt = completedAt,
                )
              )
            }
            "create" -> {
              val title = obj.optString("title", "").trim()
              val createdAt = obj.optLong("createdAt", 0L)
              if (title.isEmpty() || createdAt <= 0L) continue
              val urgency = WidgetUrgency.fromWire(obj.optString("urgency", "normal"))
              val dueAt = if (obj.isNull("dueAt")) null else (obj.opt("dueAt") as? Number)?.toLong()
              val noteColor = if (obj.isNull("noteColor")) null else obj.optString("noteColor").takeIf { it.isNotEmpty() }
              add(
                PendingWidgetAction.Create(
                  actionId = actionId,
                  todoId = todoId,
                  title = title,
                  urgency = urgency,
                  dueAt = dueAt,
                  createdAt = createdAt,
                  noteColor = noteColor,
                )
              )
            }
            "update" -> {
              val title = obj.optString("title", "").trim()
              val updatedAt = obj.optLong("updatedAt", 0L)
              if (title.isEmpty() || updatedAt <= 0L) continue
              val urgency = WidgetUrgency.fromWire(obj.optString("urgency", "normal"))
              val dueAt = if (obj.isNull("dueAt")) null else (obj.opt("dueAt") as? Number)?.toLong()
              val noteColor = if (obj.isNull("noteColor")) null else obj.optString("noteColor").takeIf { it.isNotEmpty() }
              add(
                PendingWidgetAction.Update(
                  actionId = actionId,
                  todoId = todoId,
                  title = title,
                  urgency = urgency,
                  dueAt = dueAt,
                  updatedAt = updatedAt,
                  noteColor = noteColor,
                )
              )
            }
            "delete" -> {
              val deletedAt = obj.optLong("deletedAt", 0L)
              if (deletedAt <= 0L) continue
              add(
                PendingWidgetAction.Delete(
                  actionId = actionId,
                  todoId = todoId,
                  deletedAt = deletedAt,
                )
              )
            }
          }
        }
      }
    }.getOrDefault(emptyList())
  }

  fun serializePendingActions(actions: List<PendingWidgetAction>): String {
    val array = JSONArray()
    for (action in actions) {
      val obj = JSONObject()
      obj.put("actionId", action.actionId)
      obj.put("type", action.type)
      obj.put("todoId", action.todoId)
      when (action) {
        is PendingWidgetAction.Complete -> {
          obj.put("completedAt", action.completedAt)
        }
        is PendingWidgetAction.Create -> {
          obj.put("title", action.title)
          obj.put("urgency", action.urgency.wire)
          if (action.dueAt != null) {
            obj.put("dueAt", action.dueAt)
          } else {
            obj.put("dueAt", JSONObject.NULL)
          }
          if (action.noteColor != null) {
            obj.put("noteColor", action.noteColor)
          } else {
            obj.put("noteColor", JSONObject.NULL)
          }
          obj.put("createdAt", action.createdAt)
        }
        is PendingWidgetAction.Update -> {
          obj.put("title", action.title)
          obj.put("urgency", action.urgency.wire)
          if (action.dueAt != null) {
            obj.put("dueAt", action.dueAt)
          } else {
            obj.put("dueAt", JSONObject.NULL)
          }
          if (action.noteColor != null) {
            obj.put("noteColor", action.noteColor)
          } else {
            obj.put("noteColor", JSONObject.NULL)
          }
          obj.put("updatedAt", action.updatedAt)
        }
        is PendingWidgetAction.Delete -> {
          obj.put("deletedAt", action.deletedAt)
        }
      }
      array.put(obj)
    }
    return array.toString()
  }
}
