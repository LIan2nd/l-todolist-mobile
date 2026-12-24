package com.dailytodo.app.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context

object DailyTodoWidgetUpdater {
  fun updateWidgets(context: Context, appWidgetIds: IntArray) {
    if (appWidgetIds.isEmpty()) return
    val appContext = context.applicationContext
    val manager = AppWidgetManager.getInstance(appContext)
    for (appWidgetId in appWidgetIds) {
      val views = DailyTodoRemoteViewsBuilder.build(appContext, manager, appWidgetId)
      manager.updateAppWidget(appWidgetId, views)
    }
  }

  fun updateAllWidgets(context: Context) {
    val appContext = context.applicationContext
    val manager = AppWidgetManager.getInstance(appContext)
    val component = ComponentName(appContext, DailyTodoWidgetProvider::class.java)
    val appWidgetIds = manager.getAppWidgetIds(component)
    updateWidgets(appContext, appWidgetIds)
    runCatching { TearOffCalendarWidgetProvider.refresh(appContext) }
      .onFailure { android.util.Log.e("TearOffCalendar", "Calendar update failed", it) }
    runCatching { com.dailytodo.app.reminder.DeadlineReminderScheduler.syncAll(appContext) }
  }
}
