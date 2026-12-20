package com.dailytodo.app

import com.dailytodo.app.widget.WidgetQuickPopupRequest
import com.dailytodo.app.widget.WidgetQuickPopupRequestParser
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test

class WidgetQuickPopupRequestTest {
  @Test
  fun `defaults to Create when extras and action are empty`() {
    assertEquals(WidgetQuickPopupRequest.Create, WidgetQuickPopupRequestParser.parse())
  }

  @Test
  fun `explicit create mode ignores stray todoId`() {
    val parsed = WidgetQuickPopupRequestParser.parse(
      action = WidgetQuickPopupRequest.ACTION_QUICK_CREATE,
      modeExtra = "create",
      todoIdExtra = "todo-123",
      dataUriString = "dailytodo://widget/quick-popup/create",
    )
    assertEquals(WidgetQuickPopupRequest.Create, parsed)
  }

  @Test
  fun `explicit edit mode trims valid todoId`() {
    val parsed = WidgetQuickPopupRequestParser.parse(
      action = WidgetQuickPopupRequest.ACTION_QUICK_EDIT,
      modeExtra = "EDIT",
      todoIdExtra = "  todo-abc-123  ",
    )
    assertEquals(WidgetQuickPopupRequest.Edit("todo-abc-123"), parsed)
  }

  @Test
  fun `deep link edit URI resolves URL-encoded todoId when extra is absent`() {
    val parsed = WidgetQuickPopupRequestParser.parse(
      action = WidgetQuickPopupRequest.ACTION_QUICK_EDIT,
      dataUriString = "dailytodo://widget/quick-popup/edit/task%20with%20spaces%2Bplus?ref=widget",
    )
    assertEquals(WidgetQuickPopupRequest.Edit("task with spaces+plus"), parsed)
  }

  @Test
  fun `falls back to Create when edit mode has missing blank slash or control todoId`() {
    assertEquals(
      WidgetQuickPopupRequest.Create,
      WidgetQuickPopupRequestParser.parse(modeExtra = "edit", todoIdExtra = null),
    )
    assertEquals(
      WidgetQuickPopupRequest.Create,
      WidgetQuickPopupRequestParser.parse(modeExtra = "edit", todoIdExtra = "   "),
    )
    assertEquals(
      WidgetQuickPopupRequest.Create,
      WidgetQuickPopupRequestParser.parse(modeExtra = "edit", todoIdExtra = "bad/id"),
    )
    assertEquals(
      WidgetQuickPopupRequest.Create,
      WidgetQuickPopupRequestParser.parse(modeExtra = "edit", todoIdExtra = "bad\nid"),
    )
  }

  @Test
  fun `unknown mode safely falls back to Create`() {
    val parsed = WidgetQuickPopupRequestParser.parse(
      modeExtra = "archive",
      todoIdExtra = "todo-123",
    )
    assertEquals(WidgetQuickPopupRequest.Create, parsed)
  }
}
