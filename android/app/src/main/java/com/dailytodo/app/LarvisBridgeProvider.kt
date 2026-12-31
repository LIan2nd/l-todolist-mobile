package com.dailytodo.app

import android.database.sqlite.SQLiteException
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.pm.PackageManager
import android.database.Cursor
import android.database.MatrixCursor
import android.database.sqlite.SQLiteDatabase
import android.net.Uri
import android.os.Binder
import android.os.Build
import android.os.Bundle
import android.os.Process
import com.dailytodo.app.widget.DailyTodoWidgetNotifier
import com.dailytodo.app.widget.DailyTodoWidgetUpdater
import com.dailytodo.app.widget.PendingWidgetAction
import com.dailytodo.app.widget.WidgetJsonCodec
import com.dailytodo.app.widget.WidgetStorage
import com.dailytodo.app.widget.WidgetUrgency
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.security.MessageDigest
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone

/**
 * Local on-device Ecosystem Bridge for Larvis (`com.personal.larvis`).
 *
 * Security & Non-Destructive Guarantees:
 * - Strict caller gate: allows ONLY `com.personal.larvis` verified against pinned SHA-256
 *   signing certificates (or same-signature owner builds). All other callers receive SecurityException.
 * - Opens `SQLite/daily_todo.db` strictly with `SQLiteDatabase.OPEN_READONLY | NO_LOCALIZED_COLLATORS`
 *   and overlays queued `WidgetStorage` pending actions so widget & JS state stay 100% consistent.
 * - Reversible tasks delegate to an owner-only isolated writer with exact before/after snapshots.
 * - Optional Tier 2 confirmed mutations (`add_task` / `complete_task`) delegate exclusively to
 *   idempotent `WidgetStorage` + `DailyTodoWidgetUpdater` + `DailyTodoWidgetNotifier` (zero direct
 *   external SQLite write contention).
 */
class LarvisBridgeProvider : ContentProvider() {

  override fun onCreate(): Boolean = true

  override fun getType(uri: Uri): String = "vnd.android.cursor.item/vnd.com.dailytodo.app.larvis.json"

  override fun insert(uri: Uri, values: ContentValues?): Uri? {
    throw SecurityException("Daily Todo Larvis bridge rejects raw insert; use verified call methods.")
  }

  override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int {
    throw SecurityException("Daily Todo Larvis bridge is non-destructive.")
  }

  override fun update(
    uri: Uri,
    values: ContentValues?,
    selection: String?,
    selectionArgs: Array<out String>?,
  ): Int {
    throw SecurityException("Daily Todo Larvis bridge rejects raw update; use verified call methods.")
  }

  override fun query(
    uri: Uri,
    projection: Array<out String>?,
    selection: String?,
    selectionArgs: Array<out String>?,
    sortOrder: String?,
  ): Cursor {
    val ctx = context ?: throw IllegalStateException("Provider context unavailable")
    enforceAuthorizedCaller(ctx)

    val endpoint = uri.pathSegments.firstOrNull()?.lowercase(Locale.ROOT) ?: "summary"
    val nowMs = System.currentTimeMillis()
    val payload = try {
      when (endpoint) {
        "health" -> buildHealthPayload(ctx)
        "summary" -> buildSummaryPayload(ctx, nowMs)
        "tasks" -> buildTasksPayload(ctx, uri, nowMs)
        else -> JSONObject()
          .put("status", "invalid_endpoint")
          .put("message", "Unknown Daily Todo endpoint: $endpoint")
          .put("supportedEndpoints", JSONArray(listOf("health", "summary", "tasks")))
      }
    } catch (_: SQLiteException) {
      JSONObject()
        .put("status", "temporarily_unavailable")
        .put("message", "Database Daily Todo belum bisa dibaca. Coba lagi.")
        .put("retryable", true)
    }

    return MatrixCursor(CURSOR_COLUMNS, 1).apply {
      addRow(arrayOf<Any>("todolist", endpoint, BRIDGE_VERSION, nowMs, payload.toString()))
    }
  }

  override fun call(method: String, arg: String?, extras: Bundle?): Bundle {
    val ctx = context ?: throw IllegalStateException("Provider context unavailable")
    enforceAuthorizedCaller(ctx)

    val rawJson = extras?.getString("payload_json") ?: arg ?: "{}"
    val body = runCatching { JSONObject(rawJson) }.getOrDefault(JSONObject())
    val nowMs = System.currentTimeMillis()

    val responseJson = when (method.trim().lowercase(Locale.ROOT)) {
      "prepare_reversible_task", "execute_reversible_task", "undo_reversible_task" ->
        handleReversibleTask(ctx, method.trim().lowercase(Locale.ROOT), body)
      "has_pending_widget_actions" -> JSONObject().put("status","ok").put("pending",
        WidgetStorage.hasUnsettledActions(ctx))
      "add_task" -> handleAddTask(ctx, body, nowMs)
      "complete_task", "toggle_task" -> handleCompleteTask(ctx, body, nowMs)
      else -> JSONObject()
        .put("status", "invalid_method")
        .put("message", "Unsupported Daily Todo bridge method: $method")
    }

    return Bundle().apply {
      putString("result_json", responseJson.toString())
    }
  }

  private fun handleReversibleTask(ctx: Context, method: String, body: JSONObject): JSONObject {
    return try {
      if(method == "prepare_reversible_task") {
        val args = body.getJSONObject("arguments")
        val dueAt = parseDueAtMillis(args)
        val hasDue = listOf("due_at_ms","dueAt","due_iso","due_date").any {
          !args.isNull(it) && args.optString(it).isNotBlank()
        }
        check(!hasDue || dueAt != null) { "Invalid deadline." }
        if (body.optString("method") == "add_task") {
          check(dueAt == null || dueAt > System.currentTimeMillis()) { "Past deadline." }
        }
        args.put("due_at_ms",dueAt ?: JSONObject.NULL)
      }
      val identity = Binder.clearCallingIdentity()
      val response = try {
        val result = ctx.contentResolver.call(Uri.parse("content://com.dailytodo.app.larvis.undo"),
          method,null,Bundle().apply { putString("payload_json",body.toString()) })
        JSONObject(checkNotNull(result?.getString("result_json")))
      } finally { Binder.restoreCallingIdentity(identity) }
      // Snapshot contents are only for local widget sync; never return them to Larvis/AI.
      val snapshot = response.remove("snapshot") as? JSONObject
      if(method != "prepare_reversible_task" && response.optString("status") == "ok") {
        runCatching {
          snapshot?.let { WidgetStorage.saveAuthoritativeSnapshot(ctx,it.toString()) }
          DailyTodoWidgetUpdater.updateAllWidgets(ctx)
          DailyTodoWidgetNotifier.notifyPendingActionsChanged()
        }
      }
      response
    } catch (_: Exception) {
      JSONObject().put("status","unavailable_or_conflict")
        .put("message","Perubahan aman belum dapat dipastikan. Buka Daily Todo dan coba lagi.")
    }
  }

  private fun handleAddTask(ctx: Context, body: JSONObject, nowMs: Long): JSONObject {
    val title = body.optString("title", "").trim()
    if (title.isEmpty()) {
      return JSONObject()
        .put("status", "invalid_input")
        .put("message", "Judul todo tidak boleh kosong.")
    }
    val urgency = WidgetUrgency.fromWire(body.optString("urgency", "normal").lowercase(Locale.ROOT))
    val hasDue = listOf("due_at_ms", "dueAt", "due_iso", "due_date").any {
      !body.isNull(it) && body.optString(it).isNotBlank()
    }
    val dueAt = parseDueAtMillis(body)
    if (hasDue && dueAt == null) {
      return JSONObject()
        .put("status", "invalid_input")
        .put("message", "Format tenggat waktu tidak valid.")
    }
    if (dueAt != null && dueAt <= nowMs) {
      return JSONObject()
        .put("status", "invalid_input")
        .put("message", "Tenggat waktu tidak boleh di masa lalu.")
    }

    val created = WidgetStorage.createTodoFromWidget(
      context = ctx,
      rawTitle = title,
      urgency = urgency,
      dueAt = dueAt,
      createdAt = nowMs,
    ) ?: return JSONObject()
      .put("status", "error")
      .put("message", "Gagal menambahkan todo baru.")

    DailyTodoWidgetUpdater.updateAllWidgets(ctx)
    DailyTodoWidgetNotifier.notifyPendingActionsChanged()

    val time = TodoBridgeTime(nowMs, TimeZone.getDefault())
    return JSONObject()
      .put("status", "ok")
      .put("message", "Todo \"${created.title}\" berhasil ditambahkan.")
      .put(
        "todo",
        JSONObject()
          .put("id", created.id)
          .put("title", created.title)
          .put("urgency", created.urgency.wire)
          .put("dueAt", created.dueAt ?: JSONObject.NULL)
          .putTime("dueAt", created.dueAt, time)
          .put("isOverdue", time.overdue(created.dueAt, false)),
      )
  }

  private fun handleCompleteTask(ctx: Context, body: JSONObject, nowMs: Long): JSONObject {
    val requestedId = body.optString("todo_id", body.optString("id", "")).trim()
    val requestedTitle = body.optString("title", "").trim()
    val merged = loadMergedTodos(ctx)
    val active = merged.filter { !it.isCompleted }

    val target = when {
      requestedId.isNotEmpty() -> active.find { it.id == requestedId }
      requestedTitle.isNotEmpty() -> active.find { it.title.equals(requestedTitle, ignoreCase = true) }
        ?: active.find { it.title.contains(requestedTitle, ignoreCase = true) }
      else -> null
    } ?: return JSONObject()
      .put("status", "not_found")
      .put("message", "Todo aktif yang dimaksud tidak ditemukan.")

    val ok = WidgetStorage.completeTodoFromWidget(ctx, target.id, nowMs)
    if (!ok) {
      return JSONObject()
        .put("status", "error")
        .put("message", "Gagal menandai todo selesai.")
    }

    DailyTodoWidgetUpdater.updateAllWidgets(ctx)
    DailyTodoWidgetNotifier.notifyPendingActionsChanged()

    return JSONObject()
      .put("status", "ok")
      .put("todoId", target.id)
      .put("title", target.title)
      .put("message", "Todo \"${target.title}\" ditandai selesai.")
  }

  private fun parseDueAtMillis(body: JSONObject): Long? {
    if (!body.isNull("due_at_ms")) {
      val ms = body.optLong("due_at_ms", 0L)
      if (ms > 0L) return ms
    }
    if (!body.isNull("dueAt")) {
      val ms = body.optLong("dueAt", 0L)
      if (ms > 0L) return ms
    }
    val iso = body.optString("due_iso", body.optString("due_date", "")).trim()
    if (iso.isEmpty()) return null

    if (DAY_REGEX.matches(iso)) {
      return runCatching {
        val parts = iso.split("-")
        Calendar.getInstance().apply {
          set(Calendar.YEAR, parts[0].toInt())
          set(Calendar.MONTH, parts[1].toInt() - 1)
          set(Calendar.DAY_OF_MONTH, parts[2].toInt())
          set(Calendar.HOUR_OF_DAY, 23)
          set(Calendar.MINUTE, 59)
          set(Calendar.SECOND, 0)
          set(Calendar.MILLISECOND, 0)
        }.timeInMillis
      }.getOrNull()
    }

    val patterns = listOf(
      "yyyy-MM-dd'T'HH:mm:ssXXX",
      "yyyy-MM-dd'T'HH:mmXXX",
      "yyyy-MM-dd'T'HH:mm:ss",
      "yyyy-MM-dd'T'HH:mm",
    )
    for (pattern in patterns) {
      val parsed = runCatching {
        SimpleDateFormat(pattern, Locale.US).apply {
          timeZone = TimeZone.getDefault()
        }.parse(iso)?.time
      }.getOrNull()
      if (parsed != null && parsed > 0L) return parsed
    }
    return null
  }

  private fun enforceAuthorizedCaller(ctx: Context) {
    val callingUid = Binder.getCallingUid()
    if (callingUid == Process.myUid()) return

    val pm = ctx.packageManager
    val uidPackages = pm.getPackagesForUid(callingUid)?.toSet().orEmpty()
    val declaredCaller = callingPackage
    if (declaredCaller != null && declaredCaller != LARVIS_PACKAGE) {
      throw SecurityException("Unauthorized caller package: $declaredCaller")
    }
    if (!uidPackages.contains(LARVIS_PACKAGE)) {
      throw SecurityException("Unauthorized caller UID: $callingUid")
    }
    if (!isTrustedCallerSignature(ctx, pm, LARVIS_PACKAGE)) {
      throw SecurityException("Untrusted signing certificate for $LARVIS_PACKAGE")
    }
  }

  @Suppress("DEPRECATION")
  private fun isTrustedCallerSignature(ctx: Context, pm: PackageManager, callerPkg: String): Boolean {
    if (pm.checkSignatures(ctx.packageName, callerPkg) == PackageManager.SIGNATURE_MATCH) {
      return true
    }
    val certBytesList: List<ByteArray> = try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        val info = pm.getPackageInfo(callerPkg, PackageManager.GET_SIGNING_CERTIFICATES)
        val signingInfo = info.signingInfo ?: return false
        val signers = if (signingInfo.hasMultipleSigners()) {
          signingInfo.apkContentsSigners
        } else {
          signingInfo.signingCertificateHistory
        }
        signers?.map { it.toByteArray() }.orEmpty()
      } else {
        val info = pm.getPackageInfo(callerPkg, PackageManager.GET_SIGNATURES)
        info.signatures?.map { it.toByteArray() }.orEmpty()
      }
    } catch (_: Exception) {
      emptyList()
    }

    return certBytesList.any { bytes ->
      TRUSTED_CERT_SHA256.contains(sha256Hex(bytes))
    }
  }

  private fun sha256Hex(bytes: ByteArray): String {
    val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
    val sb = StringBuilder(digest.size * 2)
    for (b in digest) {
      sb.append(String.format(Locale.US, "%02x", b))
    }
    return sb.toString()
  }

  private data class MergedTodoRow(
    val id: String,
    val title: String,
    val urgency: String,
    val dueAt: Long?,
    val isCompleted: Boolean,
    val completedAt: Long?,
    val orderKey: Double,
    val createdAt: Long,
    val updatedAt: Long,
  )

  private fun resolveDbFile(ctx: Context): File? {
    val expoFile = File(File(ctx.filesDir, "SQLite"), DB_NAME)
    if (expoFile.exists()) return expoFile
    val androidDb = ctx.getDatabasePath(DB_NAME)
    if (androidDb.exists()) return androidDb
    return null
  }

  private fun buildHealthPayload(ctx: Context): JSONObject {
    val dbFile = resolveDbFile(ctx)
    val hasWidgetPrefs = ctx.applicationContext
      .getSharedPreferences("daily_todo_widget_store", Context.MODE_PRIVATE)
      .contains("snapshot_json")
    return JSONObject()
      .put("status", "ok")
      .put("app", "todolist")
      .put("bridgeVersion", BRIDGE_VERSION)
      .put("reversibleTasksVersion", 1)
      .put("dbReady", dbFile != null || hasWidgetPrefs)
  }

  private fun loadMergedTodos(ctx: Context): List<MergedTodoRow> {
    val byId = LinkedHashMap<String, MergedTodoRow>()
    // Capture the queue first: reconciliation commits SQLite before acknowledging pending actions.
    val pendingActions = WidgetJsonCodec.parsePendingActions(WidgetStorage.getPendingActionsJson(ctx))
    val dbFile = resolveDbFile(ctx)
    if (dbFile != null) {
      SQLiteDatabase.openDatabase(
        dbFile.absolutePath,
        null,
        SQLiteDatabase.OPEN_READONLY or SQLiteDatabase.NO_LOCALIZED_COLLATORS,
      ).use { db ->
        db.rawQuery(
          "SELECT id, title, urgency, due_at, is_completed, completed_at, order_key, created_at, updated_at FROM todos ORDER BY is_completed ASC, order_key ASC, completed_at DESC",
          null,
        ).use { cursor ->
          while (cursor.moveToNext()) {
            val id = cursor.getString(0)?.trim().orEmpty()
            val title = cursor.getString(1)?.trim().orEmpty()
            if (id.isEmpty() || title.isEmpty()) continue
            byId[id] = MergedTodoRow(
              id = id,
              title = title,
              urgency = cursor.getString(2) ?: "normal",
              dueAt = if (cursor.isNull(3)) null else cursor.getLong(3),
              isCompleted = cursor.getInt(4) != 0,
              completedAt = if (cursor.isNull(5)) null else cursor.getLong(5),
              orderKey = cursor.getDouble(6),
              createdAt = cursor.getLong(7),
              updatedAt = cursor.getLong(8),
            )
          }
        }
      }
    }

    // Fallback to WidgetStorage snapshot if SQLite DB hasn't been created yet
    if (dbFile == null) {
      val snap = runCatching { WidgetStorage.readOrBootstrapSnapshot(ctx) }.getOrNull()
      snap?.activeTodos?.forEach { item ->
        byId[item.id] = MergedTodoRow(
          id = item.id,
          title = item.title,
          urgency = item.urgency.wire,
          dueAt = item.dueAt,
          isCompleted = false,
          completedAt = null,
          orderKey = item.orderKey,
          createdAt = snap.updatedAt,
          updatedAt = snap.updatedAt,
        )
      }
    }

    var minOrder = byId.values.filter { !it.isCompleted }.minOfOrNull { it.orderKey } ?: 0.0
    for (action in pendingActions) {
      when (action) {
        is PendingWidgetAction.Create -> {
          if (!byId.containsKey(action.todoId)) {
            minOrder -= 1024.0
            byId[action.todoId] = MergedTodoRow(
              id = action.todoId,
              title = action.title,
              urgency = action.urgency.wire,
              dueAt = action.dueAt,
              isCompleted = false,
              completedAt = null,
              orderKey = minOrder,
              createdAt = action.createdAt,
              updatedAt = action.createdAt,
            )
          }
        }
        is PendingWidgetAction.Complete -> {
          val existing = byId[action.todoId]
          if (existing != null && !existing.isCompleted) {
            byId[action.todoId] = existing.copy(
              isCompleted = true,
              completedAt = action.completedAt,
              updatedAt = maxOf(existing.updatedAt, action.completedAt),
            )
          }
        }
        is PendingWidgetAction.Update -> {
          val existing = byId[action.todoId]
          if (existing != null && !existing.isCompleted) {
            byId[action.todoId] = existing.copy(
              title = action.title,
              urgency = action.urgency.wire,
              dueAt = action.dueAt,
              updatedAt = maxOf(existing.updatedAt, action.updatedAt),
            )
          }
        }
        is PendingWidgetAction.Uncomplete -> {
          val existing = byId[action.todoId]
          if (existing != null && existing.isCompleted) {
            byId[action.todoId] = existing.copy(
              isCompleted = false,
              completedAt = null,
              updatedAt = maxOf(existing.updatedAt, action.updatedAt),
            )
          }
        }
        is PendingWidgetAction.Delete -> {
          byId.remove(action.todoId)
        }
      }
    }

    return byId.values.toList()
  }

  private fun urgencyRank(urgency: String): Int = when (urgency) {
    "urgent" -> 2
    "high" -> 1
    else -> 0
  }

  private fun startAndEndOfToday(nowMs: Long): Pair<Long, Long> {
    val startCal = Calendar.getInstance().apply {
      timeInMillis = nowMs
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }
    val startMs = startCal.timeInMillis
    val endMs = startCal.apply {
      add(Calendar.DAY_OF_YEAR, 1)
      add(Calendar.MILLISECOND, -1)
    }.timeInMillis
    return startMs to endMs
  }

  private fun JSONObject.putTime(key: String, epochMs: Long?, time: TodoBridgeTime): JSONObject =
    put("${key}Iso", epochMs?.let(time::iso) ?: JSONObject.NULL)
      .put("${key}Local", epochMs?.let(time::local) ?: JSONObject.NULL)

  private fun serializeTodoItem(row: MergedTodoRow, time: TodoBridgeTime): JSONObject {
    return JSONObject()
      .put("id", row.id)
      .put("title", row.title)
      .put("urgency", row.urgency)
      .put("dueAt", row.dueAt ?: JSONObject.NULL)
      .putTime("dueAt", row.dueAt, time)
      .put("createdAt", row.createdAt)
      .putTime("createdAt", row.createdAt, time)
      .put("isCompleted", row.isCompleted)
      .put("completedAt", row.completedAt ?: JSONObject.NULL)
      .putTime("completedAt", row.completedAt, time)
      .put("isOverdue", time.overdue(row.dueAt, row.isCompleted))
      .put("orderKey", row.orderKey)
  }

  private fun prioritizeActiveTodos(active: List<MergedTodoRow>, nowMs: Long): List<MergedTodoRow> {
    return active.sortedWith(
      compareByDescending<MergedTodoRow> { it.dueAt != null && it.dueAt < nowMs }
        .thenByDescending { urgencyRank(it.urgency) }
        .thenBy { it.dueAt ?: Long.MAX_VALUE }
        .thenBy { it.orderKey },
    )
  }

  private fun buildSummaryPayload(ctx: Context, nowMs: Long): JSONObject {
    val all = loadMergedTodos(ctx)
    val (startOfTodayMs, endOfTodayMs) = startAndEndOfToday(nowMs)
    val active = all.filter { !it.isCompleted }.sortedBy { it.orderKey }
    val completedToday = all.count {
      it.isCompleted && it.completedAt != null && it.completedAt in startOfTodayMs..endOfTodayMs
    }
    val overdueCount = active.count { it.dueAt != null && it.dueAt < nowMs }
    val dueTodayCount = active.count { it.dueAt != null && it.dueAt in startOfTodayMs..endOfTodayMs }
    val urgentCount = active.count { it.urgency == "urgent" }
    val highCount = active.count { it.urgency == "high" }

    val prioritized = prioritizeActiveTodos(active, nowMs)
    val time = TodoBridgeTime(nowMs, TimeZone.getDefault())
    val topTaskJson: Any = prioritized.firstOrNull()?.let { serializeTodoItem(it, time) } ?: JSONObject.NULL
    val topTasksArr = JSONArray()
    for (item in prioritized.take(5)) {
      topTasksArr.put(serializeTodoItem(item, time))
    }

    return JSONObject()
      .put("status", "ok")
      .put("pendingCount", active.size)
      .put("completedTodayCount", completedToday)
      .put("overdueCount", overdueCount)
      .put("dueTodayCount", dueTodayCount)
      .put("urgentCount", urgentCount)
      .put("highCount", highCount)
      .put("topTask", topTaskJson)
      .put("topTasks", topTasksArr)
  }

  private fun buildTasksPayload(ctx: Context, uri: Uri, nowMs: Long): JSONObject {
    val all = loadMergedTodos(ctx)
    val statusFilter = uri.getQueryParameter("status")?.trim()?.lowercase(Locale.ROOT) ?: "active"
    val taskId = uri.getQueryParameter("taskId")
    val queryKeyword = uri.getQueryParameter("query")?.trim()?.lowercase(Locale.ROOT).orEmpty()
    val limit = (uri.getQueryParameter("limit")?.toIntOrNull() ?: 25).coerceIn(1, 50)

    val filtered = when (statusFilter) {
      "completed" -> all.filter { it.isCompleted }.sortedByDescending { it.completedAt ?: 0L }
      "overdue" -> all.filter { !it.isCompleted && it.dueAt != null && it.dueAt < nowMs }.sortedBy { it.dueAt }
      "all" -> all.sortedWith(compareBy<MergedTodoRow> { it.isCompleted }.thenBy { it.orderKey })
      else -> all.filter { !it.isCompleted }.sortedBy { it.orderKey }
    }.filter { row ->
      (taskId == null || row.id == taskId) &&
        (queryKeyword.isEmpty() || row.title.lowercase(Locale.ROOT).contains(queryKeyword))
    }.take(limit)

    val arr = JSONArray()
    val time = TodoBridgeTime(nowMs, TimeZone.getDefault())
    for (row in filtered) {
      arr.put(serializeTodoItem(row, time))
    }

    return JSONObject()
      .put("status", "ok")
      .put("filter", statusFilter)
      .put("count", filtered.size)
      .put("tasks", arr)
  }

  companion object {
    const val AUTHORITY = "com.dailytodo.app.larvis.bridge"
    const val ALT_AUTHORITY = "com.dailytodo.app.larvisbridge"
    const val READ_PERMISSION = "com.dailytodo.app.permission.LARVIS_BRIDGE_READ"
    private const val BRIDGE_VERSION = 2
    private const val DB_NAME = "daily_todo.db"
    private const val LARVIS_PACKAGE = "com.personal.larvis"
    private val DAY_REGEX = Regex("^\\d{4}-\\d{2}-\\d{2}$")
    private val CURSOR_COLUMNS = arrayOf("app", "endpoint", "bridge_version", "generated_at", "payload_json")

    private val TRUSTED_CERT_SHA256 = setOf(
      "88049a41a0201ceb5544f3850d8d212d80b8c14c7e5c6ea1b264bb286961a09f",
      "fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c",
      "ef77dcbd14255d2c53338cb3218ffa2d3fd0b5e27a4c2422ad74b051cee37f41",
    )
  }
}
