package com.dailytodo.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import com.dailytodo.app.MainActivity
import com.dailytodo.app.R
import java.util.Calendar
import java.util.Locale

private const val NAVIGATE = "com.dailytodo.app.CALENDAR_NAVIGATE"
private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

class TearOffCalendarWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    render(context, manager, ids)
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    render(context, manager, intArrayOf(id))
  }

  override fun onDeleted(context: Context, ids: IntArray) {
    val editor = preferences(context).edit()
    ids.forEach { editor.remove(it.toString()) }
    editor.apply()
  }

  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      NAVIGATE -> {
        val manager = AppWidgetManager.getInstance(context)
        val id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, -1)
        if (id !in manager.getAppWidgetIds(ComponentName(context, javaClass))) return
        val today = CalendarMonth.parse(Calendar.getInstance(Locale.US).dateKey())
        val delta = intent.getIntExtra("delta", 0)
        val target = if (delta == 0) today else displayed(context, id, today).shift(delta)
        preferences(context).edit().putString(id.toString(), target.takeUnless { it == today }?.key).apply()
        render(context, manager, intArrayOf(id))
      }
      Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED, Intent.ACTION_DATE_CHANGED,
      Intent.ACTION_MY_PACKAGE_REPLACED -> refresh(context)
      else -> super.onReceive(context, intent)
    }
  }

  companion object {
    private fun preferences(context: Context) =
      context.getSharedPreferences("tear_off_months", Context.MODE_PRIVATE)

    private fun displayed(context: Context, id: Int, today: CalendarMonth): CalendarMonth =
      preferences(context).getString(id.toString(), null)?.let { CalendarMonth.parse(it) } ?: today

    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val component = ComponentName(context, TearOffCalendarWidgetProvider::class.java)
      render(context, manager, manager.getAppWidgetIds(component))
    }

    @Synchronized
    private fun render(context: Context, manager: AppWidgetManager, ids: IntArray) {
      if (ids.isEmpty()) return
      val snapshot = WidgetStorage.calendarSnapshot(context)
      val today = Calendar.getInstance(Locale.US).dateKey()
      val current = CalendarMonth.parse(today)
      val concrete = snapshot.theme.resolvedConcrete()
      val dark = when {
        concrete.wire.endsWith("-dark") -> true
        concrete.wire.endsWith("-light") -> false
        else -> context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
      }
      val palette = WidgetThemePalette.forPreference(concrete)
      val family = concrete.wire.substringBefore("-")
      val banner = when (family) {
        "mint" -> if (dark) R.drawable.calendar_mint_dark else R.drawable.calendar_mint_light
        "spring" -> if (dark) R.drawable.calendar_spring_dark else R.drawable.calendar_spring_light
        "summer" -> if (dark) R.drawable.calendar_summer_dark else R.drawable.calendar_summer_light
        "autumn" -> if (dark) R.drawable.calendar_autumn_dark else R.drawable.calendar_autumn_light
        "winter" -> if (dark) R.drawable.calendar_winter_dark else R.drawable.calendar_winter_light
        else -> if (dark) R.drawable.calendar_peach_dark else R.drawable.calendar_peach_light
      }
      val flower = when (family) {
        "mint" -> if (dark) R.drawable.calendar_flower_mint_dark else R.drawable.calendar_flower_mint_light
        "spring" -> if (dark) R.drawable.calendar_flower_spring_dark else R.drawable.calendar_flower_spring_light
        "summer" -> if (dark) R.drawable.calendar_flower_summer_dark else R.drawable.calendar_flower_summer_light
        "autumn" -> if (dark) R.drawable.calendar_flower_autumn_dark else R.drawable.calendar_flower_autumn_light
        "winter" -> if (dark) R.drawable.calendar_flower_winter_dark else R.drawable.calendar_flower_winter_light
        else -> if (dark) R.drawable.calendar_flower_peach_dark else R.drawable.calendar_flower_peach_light
      }
      ids.forEach { id ->
        val month = displayed(context, id, current)
        val cells = month.cells(snapshot.activeTodos)
        val views = CalendarViews(context, id).build(today, month, cells, palette, banner, flower)
        manager.updateAppWidget(id, views)
      }
    }
  }
}

private class CalendarViews(private val context: Context, private val id: Int) {
  private fun navigate(delta: Int): PendingIntent {
    val intent = Intent(context, TearOffCalendarWidgetProvider::class.java)
      .setAction(NAVIGATE)
      .setData(Uri.parse("daily-todo://navigate/$id/$delta"))
      .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
      .putExtra("delta", delta)
    return PendingIntent.getBroadcast(context, id, intent, FLAGS)
  }

  private fun open(date: String, compose: Boolean = false, monthOnly: Boolean = false): PendingIntent {
    val intent = Intent(context, MainActivity::class.java)
      .setAction("com.dailytodo.app.OPEN_CALENDAR.$id.$date.$compose.$monthOnly")
      .putExtra("openMode", "calendar")
      .putExtra("focusDate", date)
      .putExtra("autoCompose", compose)
      .putExtra("monthOnly", monthOnly)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    return PendingIntent.getActivity(context, id, intent, FLAGS)
  }

  private fun describe(cell: CalendarCell, nowMs: Long): String {
    val active = cell.pins.filter { !it.isCompleted }
    val overdue = active.count { item -> item.dueAt?.let { nowMs > it } == true }
    val done = cell.pins.size - active.size
    return buildString {
      append(cell.date).append(", ").append(active.size).append(" pinned")
      if (overdue > 0) append(", ").append(overdue).append(" overdue")
      if (done > 0) append(", ").append(done).append(" done")
    }
  }

  private fun popup(date: String, compose: Boolean = false): PendingIntent {
    val intent = Intent(context, CalendarDayPopupActivity::class.java)
      .setAction("com.dailytodo.app.CALENDAR_POPUP.$id.$date.$compose")
      .setData(Uri.parse("daily-todo://calendar-popup/$id/$date/$compose"))
      .putExtra(CalendarDayPopupActivity.EXTRA_FOCUS_DATE, date)
      .putExtra(CalendarDayPopupActivity.EXTRA_AUTO_COMPOSE, compose)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    return PendingIntent.getActivity(context, id, intent, FLAGS)
  }

  fun build(today: String, month: CalendarMonth, cells: List<CalendarCell>,
    palette: WidgetThemeResources, banner: Int, flower: Int): RemoteViews {
    val current = today.startsWith(month.key)
    val focus = if (current) today else month.key + "-01"
    val day = Calendar.getInstance(Locale.US).apply {
      set(month.year, month.month - 1, focus.takeLast(2).toInt())
    }
    val count = cells.filter { it.date.startsWith(month.key) }.sumOf { cell -> cell.pins.count { !it.isCompleted } }
    val views = RemoteViews(context.packageName, R.layout.tear_off_calendar)
    with(views) {
      // One UI can retain the previous root background while reapplying updated text colors.
      setImageViewResource(R.id.calendar_paper, palette.rootBackground)
      setInt(R.id.calendar_banner, "setBackgroundResource", banner)
      setInt(R.id.calendar_spine, "setBackgroundColor", context.getColor(palette.bgSubtle))
      setTextColor(R.id.calendar_spine, context.getColor(palette.bgCanvas))
      setTextColor(R.id.calendar_perforation, context.getColor(palette.accentColor))
      val labels = intArrayOf(R.id.calendar_month, R.id.calendar_number, R.id.calendar_summary,
        R.id.calendar_today, R.id.calendar_previous, R.id.calendar_next, R.id.calendar_add)
      labels.forEach { setTextColor(it, context.getColor(palette.textPrimary)) }
      val weekdays = intArrayOf(R.id.weekday_sun, R.id.weekday_mon, R.id.weekday_tue, R.id.weekday_wed,
        R.id.weekday_thu, R.id.weekday_fri, R.id.weekday_sat)
      weekdays.forEach { setTextColor(it, context.getColor(palette.textSecondary)) }
      setViewVisibility(R.id.calendar_flower, if (current) View.VISIBLE else View.GONE)
      setImageViewResource(R.id.calendar_flower, flower)
      setTextViewText(R.id.calendar_month, "%tb %tY".format(Locale.US, day, day).uppercase(Locale.US))
      setTextViewText(R.id.calendar_number, focus.takeLast(2))
      val status = if (count == 0) "Clear" else "$count open"
      setTextViewText(R.id.calendar_summary, "%ta".format(Locale.US, day) + "\n$status")
      setViewVisibility(R.id.calendar_today, if (current) View.GONE else View.VISIBLE)
      setOnClickPendingIntent(R.id.calendar_root, open(focus, monthOnly = true))
      setOnClickPendingIntent(R.id.calendar_previous, navigate(-1))
      setOnClickPendingIntent(R.id.calendar_next, navigate(1))
      setOnClickPendingIntent(R.id.calendar_today, navigate(0))
      setOnClickPendingIntent(R.id.calendar_add, popup(today, compose = true))
    }
    val painter = CalendarCellPainter(context, palette)
    val nowMs = System.currentTimeMillis()
    val rows = intArrayOf(R.id.week1, R.id.week2, R.id.week3, R.id.week4, R.id.week5, R.id.week6)
    rows.forEach { views.removeAllViews(it) }
    cells.forEachIndexed { index, cell ->
      val view = RemoteViews(context.packageName, R.layout.calendar_cell)
      val bitmap = painter.draw(cell, cell.date == today, cell.date.startsWith(month.key), nowMs)
      view.setImageViewBitmap(R.id.calendar_cell, bitmap)
      view.setContentDescription(R.id.calendar_cell, describe(cell, nowMs))
      view.setOnClickPendingIntent(
        R.id.calendar_cell,
        popup(cell.date, compose = false),
      )
      views.addView(rows[index / 7], view)
    }
    return views
  }
}
