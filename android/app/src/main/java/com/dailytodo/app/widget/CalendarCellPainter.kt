package com.dailytodo.app.widget

import android.content.Context
import android.graphics.Bitmap
import androidx.core.content.res.ResourcesCompat
import com.dailytodo.app.R
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint

internal class CalendarCellPainter(context: Context, palette: WidgetThemeResources) {
  private val ink = context.getColor(palette.textPrimary)
  private val paper = context.getColor(palette.bgCanvas)
  private val type = ResourcesCompat.getFont(context, R.font.dm_sans_medium)
  private val colors = listOf("yellow", "mint", "blue", "pink")
  private val pastel = listOf("#F9E8AD", "#CBE9D5", "#CFE5F5", "#F5D2DA")
  private val coral = context.getColor(R.color.widget_peach_light_urgency_urgent)

  fun draw(cell: CalendarCell, today: Boolean, inMonth: Boolean): Bitmap {
    val image = Bitmap.createBitmap(112, 88, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(image)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER }
    val note = cell.pins.firstOrNull()
    val x = if (note == null) 56f else 42f
    if (today) {
      paint.color = ink
      canvas.drawCircle(x, 44f, 34f, paint)
    }
    paint.typeface = type
    paint.color = if (today) paper else ink
    if (!inMonth && !today) paint.alpha = 95
    paint.textSize = 40f
    paint.isFakeBoldText = today
    canvas.drawText(cell.date.takeLast(2), x, 58f, paint)
    if (note != null) {
      val index = colors.indexOf(note.noteColor).takeIf { it >= 0 } ?: (note.id.last().code % 4)
      canvas.rotate(-4f, 89f, 58f)
      if (cell.pins.size > 1) {
        paint.color = Color.parseColor(pastel[(index + 1) % 4])
        canvas.drawRect(75f, 33f, 111f, 72f, paint)
      }
      paint.color = Color.parseColor(pastel[index])
      canvas.drawRect(69f, 40f, 107f, 79f, paint)
      paint.color = coral
      canvas.drawCircle(88f, 42f, 6f, paint)
      paint.color = Color.DKGRAY
      if (cell.pins.size > 1) {
        paint.textSize = 19f
        canvas.drawText("+${(cell.pins.size - 1).coerceAtMost(99)}", 88f, 70f, paint)
      } else {
        paint.strokeWidth = 2f
        canvas.drawLine(76f, 57f, 100f, 57f, paint)
        canvas.drawLine(76f, 65f, 93f, 65f, paint)
      }
    }
    return image
  }
}
