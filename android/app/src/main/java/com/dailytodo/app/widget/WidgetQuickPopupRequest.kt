package com.dailytodo.app.widget

import java.net.URLDecoder
import java.nio.charset.StandardCharsets
import java.util.Locale

sealed interface WidgetQuickPopupRequest {
  data object Create : WidgetQuickPopupRequest
  data class Edit(val todoId: String) : WidgetQuickPopupRequest

  companion object {
    const val ACTION_QUICK_CREATE = "com.dailytodo.app.ACTION_WIDGET_QUICK_CREATE"
    const val ACTION_QUICK_EDIT = "com.dailytodo.app.ACTION_WIDGET_QUICK_EDIT"
    const val EXTRA_MODE = "mode"
    const val EXTRA_TODO_ID = "todoId"
    const val MODE_CREATE = "create"
    const val MODE_EDIT = "edit"
  }
}

object WidgetQuickPopupRequestParser {
  private const val EDIT_URI_PREFIX = "dailytodo://widget/quick-popup/edit/"

  fun parse(
    action: String? = null,
    modeExtra: String? = null,
    todoIdExtra: String? = null,
    dataUriString: String? = null,
  ): WidgetQuickPopupRequest {
    val normalizedMode = modeExtra?.trim()?.lowercase(Locale.ROOT)?.ifEmpty { null }
    val uriEditTodoId = extractEditTodoIdFromUri(dataUriString)

    if (
      normalizedMode == WidgetQuickPopupRequest.MODE_EDIT ||
      (normalizedMode == null && (action == WidgetQuickPopupRequest.ACTION_QUICK_EDIT || uriEditTodoId != null))
    ) {
      val resolvedTodoId = sanitizeTodoId(todoIdExtra) ?: uriEditTodoId
      if (resolvedTodoId != null) {
        return WidgetQuickPopupRequest.Edit(resolvedTodoId)
      }
      return WidgetQuickPopupRequest.Create
    }

    return WidgetQuickPopupRequest.Create
  }

  private fun extractEditTodoIdFromUri(dataUriString: String?): String? {
    val raw = dataUriString?.trim()?.takeIf { it.startsWith(EDIT_URI_PREFIX) } ?: return null
    val withoutPrefix = raw.removePrefix(EDIT_URI_PREFIX)
    val segment = withoutPrefix.substringBefore('?').substringBefore('#')
    if (segment.isEmpty()) return null
    val decoded = runCatching {
      URLDecoder.decode(segment.replace("+", "%2B"), StandardCharsets.UTF_8.name())
    }.getOrNull() ?: return null
    return sanitizeTodoId(decoded)
  }

  private fun sanitizeTodoId(raw: String?): String? {
    val trimmed = raw?.trim() ?: return null
    if (trimmed.isEmpty()) return null
    if (trimmed.contains('/')) return null
    if (trimmed.any { it.isISOControl() }) return null
    return trimmed
  }
}
