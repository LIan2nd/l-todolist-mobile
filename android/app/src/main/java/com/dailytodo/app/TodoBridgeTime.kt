package com.dailytodo.app

import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone

internal class TodoBridgeTime(private val nowMs: Long, private val zone: TimeZone) {
  private val dayKey = formatter("yyyy-MM-dd", Locale.ROOT)
  private val today = dayKey.format(Date(nowMs))
  private val tomorrow = adjacentDay(1)
  private val yesterday = adjacentDay(-1)
  private val clock = formatter("HH:mm", Locale.ROOT)
  private val date = formatter("EEEE, d MMMM yyyy", Locale.forLanguageTag("id-ID"))
  private val shortZone = formatter("z", Locale.ENGLISH)
  private val isoSeconds = formatter("yyyy-MM-dd'T'HH:mm:ssXXX", Locale.ROOT)
  private val isoMillis = formatter("yyyy-MM-dd'T'HH:mm:ss.SSSXXX", Locale.ROOT)

  fun iso(epochMs: Long): String {
    val format = if (epochMs % 1_000L == 0L) isoSeconds else isoMillis
    val text = format.format(Date(epochMs))
    return if (text.endsWith('Z')) text.dropLast(1) + "+00:00" else text
  }

  fun local(epochMs: Long): String {
    val instant = Date(epochMs)
    val day = when (dayKey.format(instant)) {
      today -> "Hari ini"
      tomorrow -> "Besok"
      yesterday -> "Kemarin"
      else -> date.format(instant)
    }
    val zoneLabel = when (zone.id) {
      "Asia/Jakarta", "Asia/Pontianak" -> "WIB"
      "Asia/Makassar" -> "WITA"
      "Asia/Jayapura" -> "WIT"
      else -> shortZone.format(instant)
    }
    return "$day, ${clock.format(instant)} $zoneLabel"
  }

  fun overdue(epochMs: Long?, completed: Boolean): Boolean =
    !completed && epochMs != null && epochMs < nowMs

  private fun formatter(pattern: String, locale: Locale) =
    SimpleDateFormat(pattern, locale).apply { timeZone = zone }

  private fun adjacentDay(days: Int): String = dayKey.format(Calendar.getInstance(zone).apply {
    timeInMillis = nowMs
    add(Calendar.DAY_OF_YEAR, days)
  }.time)
}
