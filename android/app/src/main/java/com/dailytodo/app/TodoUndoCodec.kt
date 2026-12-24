package com.dailytodo.app

import org.json.JSONObject

/** Lossless local persistence for a reserved operation; invalid records fail closed. */
object TodoUndoCodec {
  fun encode(token: TodoUndoToken): String = JSONObject()
    .put("before",token.before?.json() ?: JSONObject.NULL)
    .put("after",token.after.json()).put("state",token.state).put("expiresAt",token.expiresAt).toString()

  fun decode(id: String, raw: String): TodoUndoToken {
    val json = JSONObject(raw)
    val state = json.getString("state")
    require(state in setOf("prepared","executed","undone"))
    require(json.has("before"))
    return TodoUndoToken(id,if(json.isNull("before")) null else json.getJSONObject("before").todo(),
      json.getJSONObject("after").todo(),state,json.getLong("expiresAt"))
  }

  private fun UndoTodoRow.json() = JSONObject().put("id",id).put("title",title).put("urgency",urgency)
    .put("noteColor", noteColor)
    .put("dueAt",dueAt ?: JSONObject.NULL).put("isCompleted",isCompleted)
    .put("completedAt",completedAt ?: JSONObject.NULL).put("orderKey",orderKey)
    .put("createdAt",createdAt).put("updatedAt",updatedAt)

  private fun JSONObject.todo() = UndoTodoRow(getString("id"),getString("title"),getString("urgency"),
    if(isNull("dueAt")) null else getLong("dueAt"),getBoolean("isCompleted"),
    if(isNull("completedAt")) null else getLong("completedAt"),
    getDouble("orderKey"),getLong("createdAt"),getLong("updatedAt"),
    if (isNull("noteColor")) null else getString("noteColor"))
}
