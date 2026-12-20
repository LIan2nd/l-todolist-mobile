package com.dailytodo.app.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.os.Bundle

class DailyTodoWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray,
  ) {
    DailyTodoWidgetUpdater.updateWidgets(context, appWidgetIds)
  }

  override fun onAppWidgetOptionsChanged(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetId: Int,
    newOptions: Bundle,
  ) {
    DailyTodoWidgetUpdater.updateWidgets(context, intArrayOf(appWidgetId))
  }

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    when (intent.action) {
      ACTION_COMPLETE_TODO -> {
        val todoId = intent.getStringExtra(EXTRA_TODO_ID)?.trim()
        if (!todoId.isNullOrEmpty() && WidgetStorage.completeTodoFromWidget(context, todoId)) {
          DailyTodoWidgetUpdater.updateAllWidgets(context)
          DailyTodoWidgetNotifier.notifyPendingActionsChanged()
        }
      }
      ACTION_REFRESH_WIDGET,
      Intent.ACTION_MY_PACKAGE_REPLACED,
      Intent.ACTION_TIME_CHANGED,
      Intent.ACTION_TIMEZONE_CHANGED,
      Intent.ACTION_DATE_CHANGED -> {
        DailyTodoWidgetUpdater.updateAllWidgets(context)
      }
    }
  }

  companion object {
    const val ACTION_COMPLETE_TODO = "com.dailytodo.app.ACTION_WIDGET_COMPLETE_TODO"
    const val ACTION_REFRESH_WIDGET = "com.dailytodo.app.ACTION_WIDGET_REFRESH"
    const val EXTRA_TODO_ID = "todo_id"
  }
}
