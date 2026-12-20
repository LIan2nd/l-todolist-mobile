package com.dailytodo.app.widget

object WidgetEditorialCopy {
  private val placeholders = arrayOf(
    arrayOf("Start with a glass of water...", "Clear the morning inbox...", "Review today's key priorities...", "Tidy the desk before work...", "Brew a fresh cup of tea..."),
    arrayOf("Send that overdue reply...", "Wrap up the morning draft...", "Take a short break for lunch...", "Check in on afternoon plans...", "Pick up a midday coffee..."),
    arrayOf("Close out lingering tasks...", "Fit in an evening workout...", "Run a quick household errand...", "Step outside for a late walk...", "Tie up loose ends before dusk..."),
    arrayOf("Pack essentials for tomorrow...", "Lay out tomorrow's outfit...", "Jot down a note for morning...", "Wind down away from screens...", "Set the alarm and turn in..."),
  )
  private val headlines = arrayOf("All matters settled.", "Splendidly accomplished.", "Everything is in order.", "Well attended to.")
  private fun slot(hour: Int) = when (hour) { in 5..10 -> 0; in 11..14 -> 1; in 15..18 -> 2; else -> 3 }
  internal fun allPlaceholders(): List<String> = placeholders.flatMap { it.toList() }
  fun placeholder(hour: Int): String = placeholders[slot(hour)].random()
  fun empty(hour: Int, completedTodayCount: Int): Pair<String, String> {
    if (completedTodayCount > 0) {
      val headline = headlines[java.util.Calendar.getInstance().get(java.util.Calendar.DAY_OF_MONTH) % headlines.size]
      val subline = if (completedTodayCount == 1) "1 matter concluded today.\nDo rest at ease."
        else "$completedTodayCount matters concluded today.\nPerhaps take your repose."
      return headline to subline
    }
    return when (slot(hour)) {
      0 -> "A serene morning." to "Begin whenever it pleases you."
      1 -> "An unhurried hour." to "No matters demand your attention."
      2 -> "A composed afternoon." to "The slate remains yours."
      else -> "All is quiet tonight." to "Rest at ease until the morrow."
    }
  }
}
