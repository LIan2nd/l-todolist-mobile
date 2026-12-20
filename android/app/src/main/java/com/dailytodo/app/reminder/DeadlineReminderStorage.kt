package com.dailytodo.app.reminder

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray

object DeadlineReminderStorage {
  private const val PREFS_NAME = "daily_todo_reminder_store"
  private const val KEY_SETTINGS_JSON = "settings_json"
  private const val KEY_SCHEDULED_KEYS_JSON = "scheduled_keys_json"
  private const val KEY_FIRED_KEYS_JSON = "fired_keys_json"
  private const val MAX_FIRED_KEYS = 200

  private val lock = Any()

  private fun prefs(context: Context): SharedPreferences =
    context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  fun readSettings(context: Context): ReminderSettings {
    synchronized(lock) {
      return DeadlineReminderPlanner.parseSettings(prefs(context).getString(KEY_SETTINGS_JSON, null))
    }
  }

  fun saveSettings(context: Context, settings: ReminderSettings): ReminderSettings {
    val normalizedJson = DeadlineReminderPlanner.serializeSettings(settings)
    val parsed = DeadlineReminderPlanner.parseSettings(normalizedJson)
    synchronized(lock) {
      prefs(context)
        .edit()
        .putString(KEY_SETTINGS_JSON, normalizedJson)
        .commit()
    }
    return parsed
  }

  fun readScheduledKeys(context: Context): List<String> {
    synchronized(lock) {
      return parseStringList(prefs(context).getString(KEY_SCHEDULED_KEYS_JSON, null))
    }
  }

  fun saveScheduledKeys(context: Context, keys: List<String>) {
    val array = JSONArray()
    keys.distinct().forEach { array.put(it) }
    synchronized(lock) {
      prefs(context)
        .edit()
        .putString(KEY_SCHEDULED_KEYS_JSON, array.toString())
        .commit()
    }
  }

  fun readFiredKeys(context: Context): Set<String> {
    synchronized(lock) {
      return parseStringList(prefs(context).getString(KEY_FIRED_KEYS_JSON, null)).toSet()
    }
  }

  fun markKeyFired(context: Context, key: String) {
    val clean = key.trim()
    if (clean.isEmpty()) return
    synchronized(lock) {
      val current = parseStringList(prefs(context).getString(KEY_FIRED_KEYS_JSON, null))
        .filterNot { it == clean }
        .toMutableList()
      current.add(clean)
      val trimmed = if (current.size > MAX_FIRED_KEYS) {
        current.takeLast(MAX_FIRED_KEYS)
      } else {
        current
      }
      val array = JSONArray()
      trimmed.forEach { array.put(it) }
      prefs(context)
        .edit()
        .putString(KEY_FIRED_KEYS_JSON, array.toString())
        .commit()
    }
  }

  private fun parseStringList(raw: String?): List<String> {
    if (raw.isNullOrBlank()) return emptyList()
    return runCatching {
      val arr = JSONArray(raw)
      buildList {
        for (i in 0 until arr.length()) {
          val v = arr.optString(i).trim()
          if (v.isNotEmpty()) add(v)
        }
      }
    }.getOrDefault(emptyList())
  }
}
