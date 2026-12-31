package com.dailytodo.app.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import androidx.core.content.res.ResourcesCompat
import com.dailytodo.app.R

/**
 * Draws one calendar day. A day shows one of three sticky-note states:
 * overdue (coral border + "!" badge), upcoming (coral pushpin) or done (sage pin + check, softened).
 * Unfinished work always wins over finished work so a missed task is never hidden by a done one.
 */
internal class CalendarCellPainter(context: Context, palette: WidgetThemeResources) {
  private val ink = context.getColor(palette.textPrimary)
  private val paper = context.getColor(palette.bgCanvas)
  private val type = ResourcesCompat.getFont(context, R.font.dm_sans_medium)
  private val colors = listOf("yellow", "mint", "blue", "pink")
  private val pastel = listOf("#F9E8AD", "#CBE9D5", "#CFE5F5", "#F5D2DA")
  private val coral = context.getColor(R.color.widget_peach_light_urgency_urgent)
  private val sage = Color.parseColor("#4D8B68")
  private val sageInk = Color.parseColor("#2C6B49")
  private val season = palette.season

  fun draw(
    cell: CalendarCell,
    today: Boolean,
    inMonth: Boolean,
    nowMs: Long = System.currentTimeMillis(),
  ): Bitmap {
    val image = Bitmap.createBitmap(112, 88, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(image)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER }

    val active = cell.pins.filter { !it.isCompleted }
    val completed = cell.pins.filter { it.isCompleted }
    val overdue = active.filter { item -> item.dueAt?.let { nowMs > it } == true }
    val lead = overdue.firstOrNull() ?: active.firstOrNull() ?: completed.firstOrNull()
    val x = if (lead == null) 56f else 42f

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
    paint.isFakeBoldText = false
    paint.alpha = 255

    if (lead == null) return image

    val index = colors.indexOf(lead.noteColor).takeIf { it >= 0 } ?: (lead.id.last().code % 4)
    val state = when {
      overdue.isNotEmpty() -> State.OVERDUE
      active.isNotEmpty() -> State.UPCOMING
      else -> State.DONE
    }
    val group = if (state == State.DONE) completed else active
    // Finished notes sit back; days outside the shown month sit back further.
    val fade = if (state == State.DONE) (if (inMonth) 205 else 135) else 255

    canvas.save()
    canvas.rotate(-4f, 89f, 58f)
    val body = RectF(69f, 40f, 107f, 79f)

    if (cell.pins.size > 1) {
      paint.style = Paint.Style.FILL
      paint.color = Color.parseColor(pastel[(index + 1) % 4])
      paint.alpha = fade
      canvas.drawRoundRect(RectF(75f, 33f, 111f, 72f), 5f, 5f, paint)
    }

    paint.style = Paint.Style.FILL
    paint.color = Color.parseColor(pastel[index])
    paint.alpha = fade
    canvas.drawRoundRect(body, 5f, 5f, paint)

    when (state) {
      State.OVERDUE -> drawOverdue(canvas, paint, body, group.size)
      State.UPCOMING -> drawUpcoming(canvas, paint, group.size)
      State.DONE -> drawDone(canvas, paint, body, fade)
    }

    drawPinTopper(
      canvas = canvas,
      paint = paint,
      variant = topperVariant(cell.date),
      fade = if (state == State.DONE) (fade * 0.9f).toInt() else 255,
      avoidRightBadge = state == State.OVERDUE,
    )
    canvas.restore()
    return image
  }

  /** Deterministic FNV-1a variant matching in-app getPinTopperVariant (0 = bare, 1..3 = organic topper). */
  private fun topperVariant(key: String): Int {
    var hash = 2166136261u
    for (i in key.indices) {
      hash = (hash xor key[i].code.toUInt()) * 16777619u
    }
    return when ((hash % 10u).toInt()) {
      0, 1, 2 -> 0
      3, 4, 5 -> 1
      6, 7 -> 2
      else -> 3
    }
  }

  private fun drawPinTopper(
    canvas: Canvas,
    paint: Paint,
    variant: Int,
    fade: Int,
    avoidRightBadge: Boolean,
  ) {
    val activeSeason = season ?: return
    if (variant == 0) return

    paint.style = Paint.Style.FILL
    when (activeSeason) {
      WidgetSeason.WINTER -> {
        val effective = if (avoidRightBadge && variant == 3) 2 else variant
        val frostRim = Color.parseColor("#CEE1F5")
        val snowAlpha = (fade * 0.96f).toInt().coerceIn(0, 255)
        when (effective) {
          1 -> {
            val rightX = if (avoidRightBadge) 94.5f else 104f
            paint.color = frostRim
            paint.alpha = (fade * 0.72f).toInt()
            canvas.drawRoundRect(RectF(71.5f, 38.5f, rightX, 43.2f), 3f, 3f, paint)

            paint.color = Color.WHITE
            paint.alpha = snowAlpha
            canvas.drawRoundRect(RectF(72f, 37.5f, rightX - 0.5f, 42.2f), 3f, 3f, paint)
            canvas.drawCircle(86.5f, 37.6f, 5f, paint)
            canvas.drawCircle(79f, 39.2f, 3.6f, paint)
            if (!avoidRightBadge) {
              canvas.drawCircle(95f, 39.3f, 3.6f, paint)
            }
          }
          2 -> {
            paint.color = frostRim
            paint.alpha = (fade * 0.72f).toInt()
            canvas.drawRoundRect(RectF(69.5f, 38.5f, 90f, 43.2f), 3f, 3f, paint)

            paint.color = Color.WHITE
            paint.alpha = snowAlpha
            canvas.drawRoundRect(RectF(70f, 37.5f, 89.5f, 42.2f), 3f, 3f, paint)
            canvas.drawCircle(77.5f, 38.1f, 4.5f, paint)
            canvas.drawCircle(85f, 39.2f, 3.1f, paint)
          }
          else -> {
            paint.color = frostRim
            paint.alpha = (fade * 0.72f).toInt()
            canvas.drawRoundRect(RectF(84.5f, 38.5f, 106.5f, 43.2f), 3f, 3f, paint)

            paint.color = Color.WHITE
            paint.alpha = snowAlpha
            canvas.drawRoundRect(RectF(85f, 37.5f, 106f, 42.2f), 3f, 3f, paint)
            canvas.drawCircle(96.5f, 38.1f, 4.5f, paint)
            // Delicate frost droplet hanging off the right edge
            paint.color = Color.parseColor("#E8F3FF")
            canvas.drawRoundRect(RectF(101.5f, 41.8f, 104.5f, 47.4f), 1.5f, 1.5f, paint)
          }
        }
      }
      WidgetSeason.SPRING -> {
        val effective = if (avoidRightBadge && variant == 3) 2 else variant
        val petalA = Color.parseColor("#F4A6C0")
        val petalB = Color.parseColor("#FAD0DF")
        paint.alpha = (fade * 0.94f).toInt()
        when (effective) {
          1 -> drawTiltedOval(canvas, paint, 87f, 39.2f, 5.2f, 3f, -22f, petalA)
          2 -> {
            drawTiltedOval(canvas, paint, 76f, 39.8f, 4.8f, 2.8f, -18f, petalA)
            drawTiltedOval(canvas, paint, 83.5f, 41.2f, 3.8f, 2.3f, 24f, petalB)
          }
          else -> drawTiltedOval(canvas, paint, 97.5f, 39.8f, 5f, 2.8f, 20f, petalA)
        }
      }
      WidgetSeason.AUTUMN -> {
        val effective = if (avoidRightBadge && variant == 2) 3 else variant
        val leafRusset = Color.parseColor("#CA622B")
        val leafOchre = Color.parseColor("#DF9E34")
        paint.alpha = (fade * 0.92f).toInt()
        when (effective) {
          1 -> drawTiltedOval(canvas, paint, 86.5f, 39.2f, 5.6f, 3f, 18f, leafRusset)
          2 -> {
            drawTiltedOval(canvas, paint, 96.5f, 39.8f, 5f, 2.8f, -16f, leafOchre)
            drawTiltedOval(canvas, paint, 89.5f, 41.2f, 3.6f, 2.2f, 28f, leafRusset)
          }
          else -> drawTiltedOval(canvas, paint, 76.5f, 39.8f, 5.2f, 2.8f, 22f, leafRusset)
        }
      }
      WidgetSeason.SUMMER -> {
        val orb = Color.parseColor("#D6F3FF")
        val glint = Color.WHITE
        paint.alpha = (fade * 0.95f).toInt()
        when (variant) {
          1 -> {
            val cx = if (avoidRightBadge) 81.5f else 91.5f
            paint.color = orb
            canvas.drawCircle(cx, 39.6f, 3.4f, paint)
            paint.color = glint
            canvas.drawCircle(cx - 1f, 38.6f, 1.2f, paint)
          }
          2 -> {
            paint.color = orb
            canvas.drawCircle(78f, 40f, 2.9f, paint)
            paint.color = glint
            canvas.drawCircle(83.8f, 41.4f, 1.9f, paint)
          }
          else -> {
            paint.color = orb
            canvas.drawCircle(75.5f, 40f, 3.1f, paint)
            paint.color = glint
            canvas.drawCircle(74.6f, 39.1f, 1.1f, paint)
          }
        }
      }
    }
    paint.alpha = 255
  }

  private fun drawTiltedOval(
    canvas: Canvas,
    paint: Paint,
    cx: Float,
    cy: Float,
    rx: Float,
    ry: Float,
    degrees: Float,
    color: Int,
  ) {
    canvas.save()
    canvas.rotate(degrees, cx, cy)
    paint.color = color
    canvas.drawOval(RectF(cx - rx, cy - ry, cx + rx, cy + ry), paint)
    canvas.restore()
  }

  private fun drawOverdue(canvas: Canvas, paint: Paint, body: RectF, count: Int) {
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 2.4f
    paint.color = coral
    paint.alpha = 255
    canvas.drawRoundRect(body, 5f, 5f, paint)

    paint.style = Paint.Style.FILL
    paint.color = coral
    canvas.drawCircle(101f, 42f, 8.5f, paint)
    paint.color = Color.WHITE
    canvas.drawRoundRect(RectF(99.8f, 37.2f, 102.2f, 43.6f), 1.1f, 1.1f, paint)
    canvas.drawCircle(101f, 46.6f, 1.45f, paint)

    drawNoteInterior(canvas, paint, count, Color.parseColor("#7A2E29"), 88f)
  }

  private fun drawUpcoming(canvas: Canvas, paint: Paint, count: Int) {
    paint.style = Paint.Style.FILL
    paint.color = coral
    paint.alpha = 255
    canvas.drawCircle(88f, 42f, 5.5f, paint)
    drawNoteInterior(canvas, paint, count, Color.parseColor("#4A3832"), 88f)
  }

  private fun drawDone(canvas: Canvas, paint: Paint, body: RectF, fade: Int) {
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 1.4f
    paint.color = Color.parseColor("#4D8B68")
    paint.alpha = 102
    canvas.drawRoundRect(body, 5f, 5f, paint)

    paint.style = Paint.Style.FILL
    paint.color = sage
    paint.alpha = fade
    canvas.drawCircle(88f, 42f, 5.5f, paint)

    val tick = Path().apply {
      moveTo(79f, 59.5f)
      lineTo(85.5f, 66.5f)
      lineTo(98.5f, 52.5f)
    }
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 3.6f
    paint.strokeCap = Paint.Cap.ROUND
    paint.strokeJoin = Paint.Join.ROUND
    paint.color = sageInk
    paint.alpha = fade
    canvas.drawPath(tick, paint)
    paint.strokeCap = Paint.Cap.BUTT
    paint.strokeJoin = Paint.Join.MITER
    paint.style = Paint.Style.FILL
    paint.alpha = 255
  }

  /** "+N" when several unfinished tasks share the day, otherwise two quiet note lines. */
  private fun drawNoteInterior(canvas: Canvas, paint: Paint, count: Int, color: Int, centerX: Float) {
    paint.color = color
    paint.alpha = 255
    if (count > 1) {
      paint.style = Paint.Style.FILL
      paint.textSize = 19f
      canvas.drawText("+${(count - 1).coerceAtMost(99)}", centerX, 70f, paint)
    } else {
      paint.style = Paint.Style.STROKE
      paint.strokeWidth = 2f
      canvas.drawLine(76f, 57f, 100f, 57f, paint)
      canvas.drawLine(76f, 65f, 93f, 65f, paint)
      paint.style = Paint.Style.FILL
    }
  }

  private enum class State { OVERDUE, UPCOMING, DONE }
}
