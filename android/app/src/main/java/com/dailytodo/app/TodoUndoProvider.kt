package com.dailytodo.app

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteException
import android.net.Uri
import android.os.Binder
import android.os.Bundle
import android.os.Process
import com.dailytodo.app.widget.WidgetJsonCodec
import org.json.JSONObject

/** Private IPC endpoint: keeps the Android SQLite writer out of Expo's SQLite process. */
class TodoUndoProvider : ContentProvider() {
  override fun onCreate(): Boolean {
    check(UndoProcess.isIsolatedWriter(checkNotNull(context)))
    return true
  }
  override fun getType(uri: Uri): String? = null
  override fun query(uri: Uri, projection: Array<out String>?, selection: String?,
    selectionArgs: Array<out String>?, sortOrder: String?): Cursor? = null
  override fun insert(uri: Uri, values: ContentValues?): Uri? = error("Use token operations.")
  override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int = error("Use token operations.")
  override fun update(uri: Uri, values: ContentValues?, selection: String?,
    selectionArgs: Array<out String>?): Int = error("Use token operations.")

  override fun call(method: String, arg: String?, extras: Bundle?): Bundle {
    check(Binder.getCallingUid() == Process.myUid()) { "Internal caller required." }
    require(method in setOf("apply_widget_action","prepare_reversible_task","execute_reversible_task","undo_reversible_task"))
    val body = JSONObject(extras?.getString("payload_json") ?: "{}")
    val result = operate(checkNotNull(context),method,body,System.currentTimeMillis())
    return Bundle().apply { putString("result_json",result.toString()) }
  }

  private fun operate(ctx: Context, method: String, body: JSONObject, nowMs: Long): JSONObject {
    return try {
      val file = java.io.File(ctx.filesDir,"SQLite/daily_todo.db")
      check(file.isFile)
      val noRecovery = android.database.DatabaseErrorHandler {
        throw SQLiteException("Bridge refuses destructive corruption recovery.")
      }
      SQLiteDatabase.openDatabase(file.path,null,
        SQLiteDatabase.OPEN_READONLY or SQLiteDatabase.NO_LOCALIZED_COLLATORS,noRecovery).use { db ->
        db.rawQuery("PRAGMA user_version",null).use { check(it.moveToFirst() && it.getInt(0) in 1..2) }
        db.rawQuery("PRAGMA journal_mode",null).use {
          check(it.moveToFirst() && it.getString(0).equals("wal",ignoreCase=true))
        }
      }
      val response = SQLiteDatabase.openDatabase(file.path,null,
        SQLiteDatabase.OPEN_READWRITE or SQLiteDatabase.NO_LOCALIZED_COLLATORS or SQLiteDatabase.ENABLE_WRITE_AHEAD_LOGGING,
        noRecovery).use { db ->
        // Never initialize or upgrade somebody else's database on a bridge request.
        db.rawQuery("PRAGMA user_version",null).use { check(it.moveToFirst() && it.getInt(0) in 1..2) }
        db.rawQuery("PRAGMA journal_mode",null).use {
          check(it.moveToFirst() && it.getString(0).equals("wal",ignoreCase=true))
        }
        val store = AndroidTodoUndoStore({
          val guard = ctx.contentResolver.call(Uri.parse("content://com.dailytodo.app.larvis.bridge"),
            "has_pending_widget_actions",null,null)
          JSONObject(checkNotNull(guard?.getString("result_json"))).getBoolean("pending")
        },db)
        val engine = ReversibleTodoEngine(store)
        when(method) {
          "apply_widget_action" -> {
            val action = WidgetJsonCodec.parsePendingActions(body.getString("actions")).single()
            store.applyWidgetAction(action)
            JSONObject().put("status", "ok")
          }
          "prepare_reversible_task" -> {
            val args = body.getJSONObject("arguments")
            val token = when(body.getString("method")) {
              "add_task" -> engine.prepareAdd(args.getString("title"),
                args.optString("urgency","normal"),if(args.isNull("due_at_ms")) null else args.getLong("due_at_ms"))
              "complete_task" -> engine.prepareComplete(
                args.optString("todo_id",args.optString("task_id",args.optString("id",""))),
                args.optString("title",args.optString("title_hint","")))
              else -> error("Unsupported method")
            }
            store.transaction { store.pruneExpiredTokens(nowMs) }
            JSONObject().put("status","ok").put("token",token)
          }
          "execute_reversible_task" -> {
            val row = engine.execute(body.getString("token"))
            JSONObject().put("status","ok").put("state","executed").put("todoId",row.id)
          }
          else -> {
            engine.undo(body.getString("token"))
            JSONObject().put("status","ok").put("state","undone")
          }
        }
      }
      if(method == "execute_reversible_task" || method == "undo_reversible_task") {
        runCatching {
          com.dailytodo.app.widget.SqliteBootstrapReader.readSnapshot(ctx)?.let {
            response.put("snapshot",JSONObject(WidgetJsonCodec.serializeSnapshot(it)))
          }
        }
      }
      response
    } catch (_: Exception) {
      JSONObject().put("status","unavailable_or_conflict")
        .put("message","Perubahan aman belum dapat dipastikan. Buka Daily Todo dan coba lagi.")
    }
  }

}
