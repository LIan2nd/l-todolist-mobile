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

enum class WidgetSeason(val wire: String) {
  SPRING("spring"),
  SUMMER("summer"),
  AUTUMN("autumn"),
  WINTER("winter");

  companion object {
    fun forMonth(monthOneBased: Int): WidgetSeason = when (monthOneBased) {
      3, 4, 5 -> SPRING
      6, 7, 8 -> SUMMER
      9, 10, 11 -> AUTUMN
      else -> WINTER
    }

    fun forDate(calendar: java.util.Calendar = java.util.Calendar.getInstance()): WidgetSeason {
      return forMonth(calendar.get(java.util.Calendar.MONTH) + 1)
    }
  }
}

enum class WidgetThemePreference(val wire: String) {
  PEACH_SYSTEM("peach-system"),
  PEACH_LIGHT("peach-light"),
  PEACH_DARK("peach-dark"),
  MINT_SYSTEM("mint-system"),
  MINT_LIGHT("mint-light"),
  MINT_DARK("mint-dark"),
  SEASONAL_SYSTEM("seasonal-system"),
  SEASONAL_LIGHT("seasonal-light"),
  SEASONAL_DARK("seasonal-dark"),
  SPRING_SYSTEM("spring-system"),
  SPRING_LIGHT("spring-light"),
  SPRING_DARK("spring-dark"),
  SUMMER_SYSTEM("summer-system"),
  SUMMER_LIGHT("summer-light"),
  SUMMER_DARK("summer-dark"),
  AUTUMN_SYSTEM("autumn-system"),
  AUTUMN_LIGHT("autumn-light"),
  AUTUMN_DARK("autumn-dark"),
  WINTER_SYSTEM("winter-system"),
  WINTER_LIGHT("winter-light"),
  WINTER_DARK("winter-dark");

  fun resolvedConcrete(calendar: java.util.Calendar = java.util.Calendar.getInstance()): WidgetThemePreference {
    val season = when (this) {
      SEASONAL_SYSTEM, SEASONAL_LIGHT, SEASONAL_DARK -> WidgetSeason.forDate(calendar)
      else -> return this
    }
    return when (this) {
      SEASONAL_LIGHT -> when (season) {
        WidgetSeason.SPRING -> SPRING_LIGHT
        WidgetSeason.SUMMER -> SUMMER_LIGHT
        WidgetSeason.AUTUMN -> AUTUMN_LIGHT
        WidgetSeason.WINTER -> WINTER_LIGHT
      }
      SEASONAL_DARK -> when (season) {
        WidgetSeason.SPRING -> SPRING_DARK
        WidgetSeason.SUMMER -> SUMMER_DARK
        WidgetSeason.AUTUMN -> AUTUMN_DARK
        WidgetSeason.WINTER -> WINTER_DARK
      }
      else -> when (season) {
        WidgetSeason.SPRING -> SPRING_SYSTEM
        WidgetSeason.SUMMER -> SUMMER_SYSTEM
        WidgetSeason.AUTUMN -> AUTUMN_SYSTEM
        WidgetSeason.WINTER -> WINTER_SYSTEM
      }
    }
  }

  fun resolvedSeason(calendar: java.util.Calendar = java.util.Calendar.getInstance()): WidgetSeason? {
    return when (resolvedConcrete(calendar)) {
      SPRING_SYSTEM, SPRING_LIGHT, SPRING_DARK -> WidgetSeason.SPRING
      SUMMER_SYSTEM, SUMMER_LIGHT, SUMMER_DARK -> WidgetSeason.SUMMER
      AUTUMN_SYSTEM, AUTUMN_LIGHT, AUTUMN_DARK -> WidgetSeason.AUTUMN
      WINTER_SYSTEM, WINTER_LIGHT, WINTER_DARK -> WidgetSeason.WINTER
      else -> null
    }
  }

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
        "seasonal-system" -> SEASONAL_SYSTEM
        "seasonal-light" -> SEASONAL_LIGHT
        "seasonal-dark" -> SEASONAL_DARK
        "spring-system" -> SPRING_SYSTEM
        "spring-light" -> SPRING_LIGHT
        "spring-dark" -> SPRING_DARK
        "summer-system" -> SUMMER_SYSTEM
        "summer-light" -> SUMMER_LIGHT
        "summer-dark" -> SUMMER_DARK
        "autumn-system" -> AUTUMN_SYSTEM
        "autumn-light" -> AUTUMN_LIGHT
        "autumn-dark" -> AUTUMN_DARK
        "winter-system" -> WINTER_SYSTEM
        "winter-light" -> WINTER_LIGHT
        "winter-dark" -> WINTER_DARK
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
  val isCompleted: Boolean = false,
  val completedAt: Long? = null,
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

  data class Uncomplete(
    override val actionId: String,
    override val todoId: String,
    val updatedAt: Long,
  ) : PendingWidgetAction {
    override val type: String = "uncomplete"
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
            "uncomplete" -> {
              val updatedAt = obj.optLong("updatedAt", 0L)
              if (updatedAt <= 0L) continue
              add(
                PendingWidgetAction.Uncomplete(
                  actionId = actionId,
                  todoId = todoId,
                  updatedAt = updatedAt,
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
        is PendingWidgetAction.Uncomplete -> {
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
