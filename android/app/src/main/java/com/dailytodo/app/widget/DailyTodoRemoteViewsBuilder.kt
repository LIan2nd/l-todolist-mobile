package com.dailytodo.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import com.dailytodo.app.MainActivity
import com.dailytodo.app.R

object DailyTodoRemoteViewsBuilder {
  private const val DEFAULT_VISIBLE_ROWS = 4
  private const val MIN_VISIBLE_ROWS = 1
  private const val MAX_VISIBLE_ROWS = 6

  fun build(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetId: Int,
  ): RemoteViews {
    val nowMs = System.currentTimeMillis()
    val snapshot = WidgetStorage.readOrBootstrapSnapshot(context)
    val palette = WidgetThemePalette.forPreference(snapshot.theme)
    val views = RemoteViews(context.packageName, R.layout.widget_daily_todo)

    views.setInt(R.id.widget_root, "setBackgroundResource", palette.rootBackground)
    views.setImageViewResource(R.id.widget_input_border, palette.inputBorderIdle)

    views.setTextViewText(R.id.widget_date, WidgetDateFormatter.formatHeaderDate(nowMs))
    views.setTextViewText(R.id.widget_input_placeholder, WidgetEditorialCopy.placeholder(java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY)))
    WidgetThemePalette.applyTextColor(views, context, R.id.widget_date, palette.textPrimary)
    WidgetThemePalette.applyTextColor(views, context, R.id.widget_input_placeholder, palette.textMuted)

    val openAppIntent = createOpenAppPendingIntent(context)
    val quickCaptureIntent = createQuickCapturePendingIntent(context)
    views.setOnClickPendingIntent(R.id.widget_root, openAppIntent)
    views.setOnClickPendingIntent(R.id.widget_date, openAppIntent)
    views.setOnClickPendingIntent(R.id.widget_input_row, quickCaptureIntent)
    views.setOnClickPendingIntent(R.id.widget_empty_state, openAppIntent)
    views.setOnClickPendingIntent(R.id.widget_more_text, openAppIntent)
    views.setOnClickPendingIntent(R.id.widget_empty_bottom_spacer, openAppIntent)

    views.removeAllViews(R.id.widget_list_container)

    if (snapshot.activeTodos.isEmpty()) {
      val completedTodayCount = if (WidgetDateFormatter.startOfToday(nowMs) == WidgetDateFormatter.startOfToday(snapshot.updatedAt)) snapshot.completedTodayCount else 0
      val copy = WidgetEditorialCopy.empty(java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY), completedTodayCount)
      views.setTextViewText(R.id.widget_empty_headline, copy.first)
      views.setTextViewText(R.id.widget_empty_subline, copy.second)
      WidgetThemePalette.applyTextColor(views, context, R.id.widget_empty_headline, palette.textPrimary)
      WidgetThemePalette.applyTextColor(views, context, R.id.widget_empty_subline, palette.textSecondary)
      views.setViewVisibility(R.id.widget_empty_state, View.VISIBLE)
      views.setViewVisibility(R.id.widget_more_text, View.GONE)
      views.setViewVisibility(R.id.widget_empty_bottom_spacer, View.GONE)
      return views
    }
    views.setViewVisibility(R.id.widget_empty_state, View.GONE)
    views.setViewVisibility(R.id.widget_empty_bottom_spacer, View.VISIBLE)

    val options = appWidgetManager.getAppWidgetOptions(appWidgetId)
    val maxRows = resolveVisibleRowLimit(options, snapshot.totalActiveCount)
    val visibleTodos = snapshot.activeTodos.take(maxRows)

    visibleTodos.forEachIndexed { index, todo ->
      val isLastVisible = index == visibleTodos.lastIndex
      val rowViews = buildTodoRow(
        context = context,
        todo = todo,
        palette = palette,
        showDivider = !isLastVisible,
        nowMs = nowMs,
      )
      views.addView(R.id.widget_list_container, rowViews)
    }

    val remaining = (snapshot.totalActiveCount - visibleTodos.size).coerceAtLeast(0)
    if (remaining > 0) {
      views.setViewVisibility(R.id.widget_more_text, View.VISIBLE)
      views.setTextViewText(R.id.widget_more_text, context.getString(R.string.widget_more_count, remaining))
      WidgetThemePalette.applyTextColor(views, context, R.id.widget_more_text, palette.textSecondary)
    } else {
      views.setViewVisibility(R.id.widget_more_text, View.GONE)
    }

    return views
  }

  private fun buildTodoRow(
    context: Context,
    todo: WidgetTodoItem,
    palette: WidgetThemeResources,
    showDivider: Boolean,
    nowMs: Long,
  ): RemoteViews {
    val row = RemoteViews(context.packageName, R.layout.widget_todo_row)
    row.setImageViewResource(R.id.widget_row_checkbox, palette.checkbox)
    row.setTextViewText(R.id.widget_row_title, todo.title)
    WidgetThemePalette.applyTextColor(row, context, R.id.widget_row_title, palette.textPrimary)

    when (todo.urgency) {
      WidgetUrgency.URGENT -> {
        row.setViewVisibility(R.id.widget_row_urgency_dot, View.VISIBLE)
        row.setImageViewResource(R.id.widget_row_urgency_dot, palette.urgencyUrgentDot)
      }
      WidgetUrgency.HIGH -> {
        row.setViewVisibility(R.id.widget_row_urgency_dot, View.VISIBLE)
        row.setImageViewResource(R.id.widget_row_urgency_dot, palette.urgencyHighDot)
      }
      WidgetUrgency.NORMAL -> {
        row.setViewVisibility(R.id.widget_row_urgency_dot, View.GONE)
      }
    }

    if (todo.dueAt != null) {
      row.setViewVisibility(R.id.widget_row_deadline, View.VISIBLE)
      row.setTextViewText(R.id.widget_row_deadline, WidgetDateFormatter.formatDeadline(todo.dueAt, nowMs))
      val deadlineColor = if (WidgetDateFormatter.isOverdue(todo.dueAt, nowMs)) {
        palette.urgencyUrgentColor
      } else {
        palette.textSecondary
      }
      WidgetThemePalette.applyTextColor(row, context, R.id.widget_row_deadline, deadlineColor)
    } else {
      row.setViewVisibility(R.id.widget_row_deadline, View.GONE)
    }

    if (showDivider) {
      row.setViewVisibility(R.id.widget_row_divider, View.VISIBLE)
      row.setImageViewResource(R.id.widget_row_divider, palette.divider)
    } else {
      row.setViewVisibility(R.id.widget_row_divider, View.GONE)
    }

    row.setOnClickPendingIntent(
      R.id.widget_row_check_target,
      createCompleteTodoPendingIntent(context, todo.id),
    )
    row.setOnClickPendingIntent(
      R.id.widget_row_body,
      createQuickEditPendingIntent(context, todo.id),
    )

    return row
  }

  private fun resolveVisibleRowLimit(options: Bundle, totalActiveCount: Int): Int {
    val minHeightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0)
    if (minHeightDp <= 0) return DEFAULT_VISIBLE_ROWS

    val rawCapacity = ((minHeightDp - 80) / 38).coerceIn(MIN_VISIBLE_ROWS, MAX_VISIBLE_ROWS)
    val needsOverflowFooter = totalActiveCount > rawCapacity
    if (needsOverflowFooter && rawCapacity > MIN_VISIBLE_ROWS && minHeightDp < rawCapacity * 38 + 102) {
      return rawCapacity - 1
    }
    return rawCapacity
  }

  private fun createCompleteTodoPendingIntent(context: Context, todoId: String): PendingIntent {
    val intent = Intent(context, DailyTodoWidgetProvider::class.java).apply {
      action = DailyTodoWidgetProvider.ACTION_COMPLETE_TODO
      data = Uri.parse("dailytodo://widget/complete/${Uri.encode(todoId)}")
      putExtra(DailyTodoWidgetProvider.EXTRA_TODO_ID, todoId)
    }
    return PendingIntent.getBroadcast(
      context,
      todoId.hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun createQuickCapturePendingIntent(context: Context): PendingIntent {
    val intent = Intent(context, WidgetQuickCaptureActivity::class.java).apply {
      component = ComponentName(context, WidgetQuickCaptureActivity::class.java)
      action = WidgetQuickPopupRequest.ACTION_QUICK_CREATE
      data = Uri.parse("dailytodo://widget/quick-popup/create")
      putExtra(WidgetQuickPopupRequest.EXTRA_MODE, WidgetQuickPopupRequest.MODE_CREATE)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
    }
    return PendingIntent.getActivity(
      context,
      REQUEST_QUICK_CAPTURE,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun createQuickEditPendingIntent(context: Context, todoId: String): PendingIntent {
    val intent = Intent(context, WidgetQuickCaptureActivity::class.java).apply {
      component = ComponentName(context, WidgetQuickCaptureActivity::class.java)
      action = WidgetQuickPopupRequest.ACTION_QUICK_EDIT
      data = Uri.parse("dailytodo://widget/quick-popup/edit/${Uri.encode(todoId)}")
      putExtra(WidgetQuickPopupRequest.EXTRA_MODE, WidgetQuickPopupRequest.MODE_EDIT)
      putExtra(WidgetQuickPopupRequest.EXTRA_TODO_ID, todoId)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
    }
    return PendingIntent.getActivity(
      context,
      ("edit:$todoId").hashCode(),
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun createOpenAppPendingIntent(context: Context): PendingIntent {
    val intent = Intent(context, MainActivity::class.java).apply {
      component = ComponentName(context, MainActivity::class.java)
      action = Intent.ACTION_MAIN
      addCategory(Intent.CATEGORY_LAUNCHER)
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
    }
    return PendingIntent.getActivity(
      context,
      REQUEST_OPEN_APP,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private const val REQUEST_OPEN_APP = 1001
  private const val REQUEST_QUICK_CAPTURE = 1003
}
