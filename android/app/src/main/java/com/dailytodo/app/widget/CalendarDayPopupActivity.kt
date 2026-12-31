package com.dailytodo.app.widget

import android.app.TimePickerDialog
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.text.Editable
import android.text.InputType
import android.text.TextWatcher
import android.util.AttributeSet
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.animation.DecelerateInterpolator
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.res.ResourcesCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.widget.ImageViewCompat
import com.dailytodo.app.R
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

/** ScrollView that wraps content up to [maxHeightPx] and scrolls smoothly once exceeded. */
class MaxHeightScrollView @JvmOverloads constructor(
  context: Context,
  attrs: AttributeSet? = null,
) : ScrollView(context, attrs) {
  var maxHeightPx: Int = 0
    set(value) {
      if (field != value) {
        field = value
        requestLayout()
      }
    }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val cappedSpec = if (maxHeightPx > 0) {
      val mode = MeasureSpec.getMode(heightMeasureSpec)
      val size = MeasureSpec.getSize(heightMeasureSpec)
      val target = if (mode == MeasureSpec.UNSPECIFIED) maxHeightPx else minOf(size, maxHeightPx)
      MeasureSpec.makeMeasureSpec(target, MeasureSpec.AT_MOST)
    } else {
      heightMeasureSpec
    }
    super.onMeasure(widthMeasureSpec, cappedSpec)
  }
}

/**
 * Translucent calendar day popup launched directly from the Home Screen calendar widget.
 * Mirrors the in-app DayStickyNoteOverlay card, sticky-note editor, swatch bar, and past-deadline rules.
 */
class CalendarDayPopupActivity : AppCompatActivity() {
  private lateinit var palette: WidgetThemeResources
  private lateinit var backdrop: View
  private lateinit var viewport: View
  private lateinit var group: View
  private lateinit var datePill: TextView
  private lateinit var stageCard: LinearLayout
  private lateinit var dayNumber: TextView
  private lateinit var dayView: LinearLayout
  private lateinit var dropzone: LinearLayout
  private lateinit var dropzonePin: ImageView
  private lateinit var dropzoneText: TextView
  private lateinit var dropzoneSubtext: TextView
  private lateinit var pastBox: LinearLayout
  private lateinit var pastText: TextView
  private lateinit var pastSubtext: TextView
  private lateinit var notesScroll: MaxHeightScrollView
  private lateinit var notesContainer: LinearLayout
  private lateinit var editorView: LinearLayout
  private lateinit var stickyEditor: LinearLayout
  private lateinit var editorInput: EditText
  private lateinit var editorPin: View
  private lateinit var timeChip: LinearLayout
  private lateinit var timeIcon: ImageView
  private lateinit var timeLabel: TextView
  private lateinit var urgencyChip: LinearLayout
  private lateinit var urgencyDot: View
  private lateinit var urgencyLabel: TextView
  private lateinit var timeError: TextView
  private lateinit var dayBar: LinearLayout
  private lateinit var closeButton: TextView
  private lateinit var pinButton: LinearLayout
  private lateinit var pinButtonIcon: ImageView
  private lateinit var pinButtonText: TextView
  private lateinit var editorBar: LinearLayout
  private lateinit var swatchRow: LinearLayout
  private lateinit var barDivider: View
  private lateinit var deleteButton: ImageView
  private lateinit var cancelButton: ImageView
  private lateinit var saveButton: LinearLayout
  private lateinit var saveIcon: ImageView
  private lateinit var saveText: TextView

  private var focusDate: String = ""
  private var autoCompose: Boolean = false
  private var isPastDay: Boolean = false
  private var isComposing: Boolean = false
  private var editingTodoId: String? = null
  private var selectedColor: String = "yellow"
  private var selectedUrgency: WidgetUrgency = WidgetUrgency.NORMAL
  private var selectedDueAt: Long = 0L
  private var originalDueAt: Long? = null
  private var confirmingRemove: Boolean = false
  private var closing: Boolean = false

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    WindowCompat.setDecorFitsSystemWindows(window, false)
    setContentView(R.layout.activity_calendar_day_popup)

    val todayKey = Calendar.getInstance(Locale.US).dateKey()
    focusDate = (savedInstanceState?.getString(STATE_FOCUS_DATE)
      ?: intent?.getStringExtra(EXTRA_FOCUS_DATE))
      ?.takeIf { DATE_REGEX.matches(it) }
      ?: todayKey
    autoCompose = savedInstanceState?.getBoolean(STATE_AUTO_COMPOSE, false)
      ?: intent?.getBooleanExtra(EXTRA_AUTO_COMPOSE, false)
      ?: false
    isPastDay = focusDate < todayKey

    val snapshot = WidgetStorage.calendarSnapshot(this)
    palette = WidgetThemePalette.forPreference(snapshot.theme)

    bindViews()
    applyTheme()
    buildSwatches()

    if (savedInstanceState != null) {
      isComposing = savedInstanceState.getBoolean(STATE_IS_COMPOSING, false)
      editingTodoId = savedInstanceState.getString(STATE_EDITING_TODO_ID)
      selectedColor = savedInstanceState.getString(STATE_COLOR) ?: "yellow"
      selectedUrgency = WidgetUrgency.fromWire(savedInstanceState.getString(STATE_URGENCY))
      selectedDueAt = savedInstanceState.getLong(STATE_DUE_AT, defaultDueAtForFocusDate())
      originalDueAt = if (savedInstanceState.containsKey(STATE_ORIGINAL_DUE_AT)) {
        savedInstanceState.getLong(STATE_ORIGINAL_DUE_AT)
      } else {
        null
      }
      confirmingRemove = savedInstanceState.getBoolean(STATE_CONFIRM_REMOVE, false)
    } else if (autoCompose && !isPastDay) {
      openNewEditor()
    }

    onBackPressedDispatcher.addCallback(
      this,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          if (isComposing || editingTodoId != null) {
            handleEditorCancel()
          } else {
            dismissWithAnimation()
          }
        }
      },
    )

    ViewCompat.setOnApplyWindowInsetsListener(viewport) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.ime() or WindowInsetsCompat.Type.systemBars())
      val padH = dp(18)
      val padV = dp(18)
      view.setPadding(bars.left + padH, bars.top + padV, bars.right + padH, bars.bottom + padV)
      updateScrollBounds()
      insets
    }
    viewport.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ ->
      updateScrollBounds()
    }

    backdrop.setOnClickListener { dismissWithAnimation() }
    viewport.setOnClickListener { dismissWithAnimation() }
    group.setOnClickListener { /* absorb clicks inside card */ }
    closeButton.setOnClickListener { dismissWithAnimation() }

    dropzone.setOnClickListener {
      if (!isPastDay) {
        openNewEditor()
        renderState()
      }
    }
    pinButton.setOnClickListener {
      if (!isPastDay) {
        openNewEditor()
        renderState()
      }
    }

    timeChip.setOnClickListener {
      resetRemoveConfirmation()
      openTimePicker()
    }

    urgencyChip.setOnClickListener {
      resetRemoveConfirmation()
      selectedUrgency = when (selectedUrgency) {
        WidgetUrgency.NORMAL -> WidgetUrgency.HIGH
        WidgetUrgency.HIGH -> WidgetUrgency.URGENT
        WidgetUrgency.URGENT -> WidgetUrgency.NORMAL
      }
      renderEditorControls()
    }

    deleteButton.setOnClickListener { handleDelete() }
    cancelButton.setOnClickListener { handleEditorCancel() }
    saveButton.setOnClickListener { handleSave() }

    editorInput.imeOptions = EditorInfo.IME_ACTION_DONE or EditorInfo.IME_FLAG_NO_EXTRACT_UI
    editorInput.setRawInputType(InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES or InputType.TYPE_TEXT_FLAG_MULTI_LINE)
    editorInput.setOnTouchListener { v, event ->
      if (v.canScrollVertically(-1) || v.canScrollVertically(1)) {
        v.parent?.requestDisallowInterceptTouchEvent(
          event.actionMasked != MotionEvent.ACTION_UP && event.actionMasked != MotionEvent.ACTION_CANCEL,
        )
      }
      false
    }
    editorInput.addTextChangedListener(object : TextWatcher {
      override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
      override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit
      override fun afterTextChanged(s: Editable?) {
        resetRemoveConfirmation()
        updateSaveButtonState()
      }
    })
    editorInput.setOnEditorActionListener { _, actionId, event ->
      val submit = actionId == EditorInfo.IME_ACTION_DONE ||
        (event?.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN)
      if (submit) {
        handleSave()
        true
      } else {
        false
      }
    }

    val focusCal = parseFocusCalendar(focusDate)
    datePill.text = SimpleDateFormat("EEEE, MMMM d", Locale.US).format(focusCal.time)
    dayNumber.text = focusCal.get(Calendar.DAY_OF_MONTH).toString()

    updateScrollBounds()

    renderState()
    if (savedInstanceState == null) {
      playOpenAnimation()
    }
  }

  override fun onSaveInstanceState(outState: Bundle) {
    super.onSaveInstanceState(outState)
    outState.putString(STATE_FOCUS_DATE, focusDate)
    outState.putBoolean(STATE_AUTO_COMPOSE, autoCompose)
    outState.putBoolean(STATE_IS_COMPOSING, isComposing)
    editingTodoId?.let { outState.putString(STATE_EDITING_TODO_ID, it) }
    outState.putString(STATE_COLOR, selectedColor)
    outState.putString(STATE_URGENCY, selectedUrgency.wire)
    outState.putLong(STATE_DUE_AT, selectedDueAt)
    originalDueAt?.let { outState.putLong(STATE_ORIGINAL_DUE_AT, it) }
    outState.putBoolean(STATE_CONFIRM_REMOVE, confirmingRemove)
  }

  private fun bindViews() {
    backdrop = findViewById(R.id.calendar_popup_backdrop)
    viewport = findViewById(R.id.calendar_popup_viewport)
    group = findViewById(R.id.calendar_popup_group)
    datePill = findViewById(R.id.calendar_popup_date_pill)
    stageCard = findViewById(R.id.calendar_popup_stage_card)
    dayNumber = findViewById(R.id.calendar_popup_day_number)
    dayView = findViewById(R.id.calendar_popup_day_view)
    dropzone = findViewById(R.id.calendar_popup_dropzone)
    dropzonePin = findViewById(R.id.calendar_popup_dropzone_pin)
    dropzoneText = findViewById(R.id.calendar_popup_dropzone_text)
    dropzoneSubtext = findViewById(R.id.calendar_popup_dropzone_subtext)
    pastBox = findViewById(R.id.calendar_popup_past_box)
    pastText = findViewById(R.id.calendar_popup_past_text)
    pastSubtext = findViewById(R.id.calendar_popup_past_subtext)
    notesScroll = findViewById(R.id.calendar_popup_notes_scroll)
    notesContainer = findViewById(R.id.calendar_popup_notes_container)
    editorView = findViewById(R.id.calendar_popup_editor_view)
    stickyEditor = findViewById(R.id.calendar_popup_sticky_editor)
    editorInput = findViewById(R.id.calendar_popup_editor_input)
    editorPin = findViewById(R.id.calendar_popup_editor_pin)
    timeChip = findViewById(R.id.calendar_popup_time_chip)
    timeIcon = findViewById(R.id.calendar_popup_time_icon)
    timeLabel = findViewById(R.id.calendar_popup_time_label)
    urgencyChip = findViewById(R.id.calendar_popup_urgency_chip)
    urgencyDot = findViewById(R.id.calendar_popup_urgency_dot)
    urgencyLabel = findViewById(R.id.calendar_popup_urgency_label)
    timeError = findViewById(R.id.calendar_popup_time_error)
    dayBar = findViewById(R.id.calendar_popup_day_bar)
    closeButton = findViewById(R.id.calendar_popup_close_btn)
    pinButton = findViewById(R.id.calendar_popup_pin_btn)
    pinButtonIcon = findViewById(R.id.calendar_popup_pin_btn_icon)
    pinButtonText = findViewById(R.id.calendar_popup_pin_btn_text)
    editorBar = findViewById(R.id.calendar_popup_editor_bar)
    swatchRow = findViewById(R.id.calendar_popup_swatch_row)
    barDivider = findViewById(R.id.calendar_popup_bar_divider)
    deleteButton = findViewById(R.id.calendar_popup_delete_btn)
    cancelButton = findViewById(R.id.calendar_popup_cancel_btn)
    saveButton = findViewById(R.id.calendar_popup_save_btn)
    saveIcon = findViewById(R.id.calendar_popup_save_icon)
    saveText = findViewById(R.id.calendar_popup_save_text)
  }

  private fun applyTheme() {
    val bgCanvas = color(palette.bgCanvas)
    val bgSubtle = color(palette.bgSubtle)
    val textPrimary = color(palette.textPrimary)
    val textSecondary = color(palette.textSecondary)
    val hairline = color(palette.hairlineColor)
    val borderIdle = color(palette.inputBorderIdleColor)
    val accent = color(palette.accentColor)
    val urgent = color(palette.urgencyUrgentColor)

    datePill.background = makeRoundedRect(bgCanvas, dp(999).toFloat(), hairline, dp(1))
    datePill.setTextColor(textPrimary)

    stageCard.background = makeRoundedRect(bgCanvas, dp(24).toFloat(), hairline, dp(1))
    dayNumber.setTextColor(textPrimary)

    dropzone.background = makeDashedRect(Color.TRANSPARENT, dp(18).toFloat(), withAlpha(borderIdle, 140), dp(1.5f))
    ImageViewCompat.setImageTintList(dropzonePin, ColorStateList.valueOf(accent))
    dropzoneText.setTextColor(textPrimary)
    dropzoneSubtext.setTextColor(textSecondary)

    pastBox.background = makeRoundedRect(Color.TRANSPARENT, dp(18).toFloat(), hairline, dp(1))
    pastText.setTextColor(textPrimary)
    pastText.alpha = 0.86f
    pastSubtext.setTextColor(color(palette.textMuted))

    editorPin.background = makeOval(Color.parseColor("#C44F48"))

    timeChip.background = makeRoundedRect(bgSubtle, dp(999).toFloat(), Color.TRANSPARENT, 0)
    ImageViewCompat.setImageTintList(timeIcon, ColorStateList.valueOf(textSecondary))
    timeLabel.setTextColor(textPrimary)

    urgencyChip.background = makeRoundedRect(bgSubtle, dp(999).toFloat(), Color.TRANSPARENT, 0)
    urgencyLabel.setTextColor(textPrimary)

    timeError.setTextColor(urgent)

    dayBar.background = makeRoundedRect(bgCanvas, dp(999).toFloat(), hairline, dp(1))
    closeButton.setTextColor(textPrimary)
    pinButton.background = makeRoundedRect(accent, dp(999).toFloat(), Color.TRANSPARENT, 0)
    ImageViewCompat.setImageTintList(pinButtonIcon, ColorStateList.valueOf(bgCanvas))
    pinButtonText.setTextColor(bgCanvas)

    editorBar.background = makeRoundedRect(bgCanvas, dp(999).toFloat(), hairline, dp(1))
    barDivider.setBackgroundColor(hairline)
    ImageViewCompat.setImageTintList(deleteButton, ColorStateList.valueOf(urgent))
    cancelButton.background = makeOvalStroke(Color.TRANSPARENT, hairline, dp(1))
    ImageViewCompat.setImageTintList(cancelButton, ColorStateList.valueOf(textSecondary))
    saveButton.background = makeRoundedRect(accent, dp(999).toFloat(), Color.TRANSPARENT, 0)
    ImageViewCompat.setImageTintList(saveIcon, ColorStateList.valueOf(bgCanvas))
    saveText.setTextColor(bgCanvas)
  }

  private fun buildSwatches() {
    swatchRow.removeAllViews()
    NOTE_COLORS.forEachIndexed { index, name ->
      val ring = FrameLayout(this).apply {
        val size = dp(32)
        layoutParams = LinearLayout.LayoutParams(size, size).apply {
          if (index > 0) marginStart = dp(4)
        }
        contentDescription = name
        isClickable = true
        isFocusable = true
        setOnClickListener {
          resetRemoveConfirmation()
          selectedColor = name
          renderEditorControls()
        }
      }
      val dot = View(this).apply {
        val dotSize = dp(24)
        layoutParams = FrameLayout.LayoutParams(dotSize, dotSize, Gravity.CENTER)
        background = makeOvalStroke(Color.parseColor(noteHex(name)), Color.argb(24, 0, 0, 0), dp(1))
      }
      ring.addView(dot)
      ring.tag = name
      swatchRow.addView(ring)
    }
  }

  private fun tasksForFocusDate(): List<WidgetTodoItem> {
    val snapshot = WidgetStorage.calendarSnapshot(this)
    val day = Calendar.getInstance(Locale.US)
    val nowMs = System.currentTimeMillis()
    return snapshot.activeTodos.filter { item ->
      val due = item.dueAt ?: return@filter false
      day.timeInMillis = due
      day.dateKey() == focusDate
    }.sortedWith(
      // Missed unfinished work first, upcoming next, finished last.
      compareBy<WidgetTodoItem> { it.isCompleted }
        .thenBy { item -> !WidgetDateFormatter.isOverdue(item.dueAt, nowMs) }
        .thenBy { it.orderKey },
    )
  }

  private fun renderState() {
    val inEditor = isComposing || editingTodoId != null
    if (inEditor) {
      dayView.visibility = View.GONE
      dayBar.visibility = View.GONE
      editorView.visibility = View.VISIBLE
      editorBar.visibility = View.VISIBLE
      deleteButton.visibility = if (editingTodoId != null) View.VISIBLE else View.GONE
      renderEditorControls()
      updateSaveButtonState()
      focusEditorAndShowIme()
    } else {
      hideIme()
      editorView.visibility = View.GONE
      editorBar.visibility = View.GONE
      dayView.visibility = View.VISIBLE
      dayBar.visibility = View.VISIBLE
      pinButton.visibility = if (isPastDay) View.GONE else View.VISIBLE
      renderDayTasks(tasksForFocusDate())
    }
  }

  private fun renderDayTasks(tasks: List<WidgetTodoItem>) {
    if (tasks.isEmpty()) {
      notesScroll.visibility = View.GONE
      if (isPastDay) {
        dropzone.visibility = View.GONE
        pastBox.visibility = View.VISIBLE
      } else {
        pastBox.visibility = View.GONE
        dropzone.visibility = View.VISIBLE
      }
      return
    }

    dropzone.visibility = View.GONE
    pastBox.visibility = View.GONE
    notesScroll.visibility = View.VISIBLE
    notesContainer.removeAllViews()

    val ink = Color.parseColor("#392620")
    val doneInk = Color.parseColor("#5C4740")
    val metaColor = Color.parseColor("#76574E")
    val coral = Color.parseColor("#C44F48")
    val sage = Color.parseColor("#4D8B68")
    val bodyFont: Typeface? = ResourcesCompat.getFont(this, R.font.dm_sans_regular)
    val metaFont: Typeface? = ResourcesCompat.getFont(this, R.font.dm_sans_medium)
    val nowMs = System.currentTimeMillis()

    tasks.forEachIndexed { index, todo ->
      val done = todo.isCompleted
      val overdue = !done && WidgetDateFormatter.isOverdue(todo.dueAt, nowMs)

      val wrapper = FrameLayout(this).apply {
        layoutParams = LinearLayout.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.WRAP_CONTENT,
        ).apply {
          if (index > 0) topMargin = dp(10)
        }
        clipChildren = false
        clipToPadding = false
        // Finished notes sit back so unfinished work stays the focus.
        if (done) alpha = 0.76f
      }

      val cardColor = Color.parseColor(noteHex(resolvedColor(todo)))
      val row = LinearLayout(this).apply {
        layoutParams = FrameLayout.LayoutParams(
          ViewGroup.LayoutParams.MATCH_PARENT,
          ViewGroup.LayoutParams.WRAP_CONTENT,
        )
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
        background = if (overdue) {
          makeRoundedRect(cardColor, dp(8).toFloat(), coral, dp(1.25f))
        } else {
          makeRoundedRect(cardColor, dp(8).toFloat(), Color.TRANSPARENT, 0)
        }
      }

      val checkHit = FrameLayout(this).apply {
        layoutParams = LinearLayout.LayoutParams(dp(42), dp(46))
        isClickable = true
        isFocusable = true
        contentDescription = getString(if (done) R.string.calendar_popup_reopen_task else R.string.widget_complete_task)
        setOnClickListener {
          performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
          val changed = if (done) {
            WidgetStorage.uncompleteTodoFromWidget(this@CalendarDayPopupActivity, todo.id)
          } else {
            WidgetStorage.completeTodoFromWidget(this@CalendarDayPopupActivity, todo.id)
          }
          if (changed) {
            DailyTodoWidgetUpdater.updateAllWidgets(this@CalendarDayPopupActivity)
            DailyTodoWidgetNotifier.notifyPendingActionsChanged()
            renderState()
          }
        }
      }
      val circle = View(this).apply {
        layoutParams = FrameLayout.LayoutParams(dp(20), dp(20), Gravity.CENTER)
        background = when {
          done -> makeOval(sage)
          overdue -> makeOvalStroke(Color.TRANSPARENT, coral, dp(1.75f))
          else -> makeOvalStroke(Color.TRANSPARENT, ink, dp(1.5f))
        }
      }
      checkHit.addView(circle)
      if (done) {
        checkHit.addView(
          ImageView(this).apply {
            layoutParams = FrameLayout.LayoutParams(dp(13), dp(13), Gravity.CENTER)
            setImageResource(R.drawable.ic_widget_check)
            contentDescription = null
          },
        )
      }

      val textCol = LinearLayout(this).apply {
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        orientation = LinearLayout.VERTICAL
        setPadding(0, dp(11), dp(12), dp(11))
        // Finished tasks are read-only here; reopen with the checkbox to edit them.
        if (!done) {
          isClickable = true
          isFocusable = true
          setOnClickListener {
            openEditEditor(todo)
            renderState()
          }
        }
      }
      val titleView = TextView(this).apply {
        text = todo.title
        setTextColor(if (done) doneInk else ink)
        textSize = 15.5f
        typeface = bodyFont
        includeFontPadding = false
        setLineSpacing(0f, 1.15f)
        if (done) paintFlags = paintFlags or Paint.STRIKE_THRU_TEXT_FLAG
      }
      val metaView = TextView(this).apply {
        val dueText = todo.dueAt?.let { formatTime(it) } ?: "23:59"
        val urgencyTail = if (todo.urgency == WidgetUrgency.NORMAL) "" else " · ${todo.urgency.wire}"
        text = when {
          done -> "$dueText · all done"
          overdue -> "$dueText · running late$urgencyTail"
          else -> "$dueText · ${todo.urgency.wire}"
        }
        setTextColor(if (overdue) coral else metaColor)
        textSize = 12f
        typeface = metaFont
        includeFontPadding = false
        setPadding(0, dp(3), 0, 0)
      }
      textCol.addView(titleView)
      textCol.addView(metaView)

      row.addView(checkHit)
      row.addView(textCol)
      wrapper.addView(row)

      val miniPin = View(this).apply {
        layoutParams = FrameLayout.LayoutParams(dp(7), dp(7), Gravity.TOP or Gravity.START).apply {
          topMargin = dp(-3)
          marginStart = dp(20)
        }
        background = makeOval(if (done) sage else coral)
      }
      wrapper.addView(miniPin)

      notesContainer.addView(wrapper)
    }

    notesScroll.layoutParams = notesScroll.layoutParams.apply {
      height = ViewGroup.LayoutParams.WRAP_CONTENT
    }
    updateScrollBounds()
  }

  private fun updateScrollBounds() {
    val usableH = (viewport.height - viewport.paddingTop - viewport.paddingBottom)
      .takeIf { it > 0 }
      ?: (resources.displayMetrics.heightPixels * 0.74f).toInt()
    notesScroll.maxHeightPx = (usableH - dp(156)).coerceIn(dp(120), dp(320))
    editorInput.maxLines = if (usableH < dp(380)) 4 else 6
  }

  private fun renderEditorControls() {
    val bgColor = Color.parseColor(noteHex(selectedColor))
    stickyEditor.background = makeRoundedRect(bgColor, dp(6).toFloat(), Color.TRANSPARENT, 0)

    timeLabel.text = formatTime(selectedDueAt)
    val dotColor = when (selectedUrgency) {
      WidgetUrgency.URGENT -> color(palette.urgencyUrgentColor)
      WidgetUrgency.HIGH -> color(palette.urgencyHighColor)
      WidgetUrgency.NORMAL -> color(palette.urgencyNormalColor)
    }
    urgencyDot.background = makeOval(dotColor)
    urgencyLabel.setText(
      when (selectedUrgency) {
        WidgetUrgency.URGENT -> R.string.widget_urgency_urgent
        WidgetUrgency.HIGH -> R.string.widget_urgency_high
        WidgetUrgency.NORMAL -> R.string.widget_urgency_normal
      },
    )

    val textPrimary = color(palette.textPrimary)
    for (i in 0 until swatchRow.childCount) {
      val ring = swatchRow.getChildAt(i)
      val active = ring.tag == selectedColor
      ring.background = if (active) makeOvalStroke(Color.TRANSPARENT, textPrimary, dp(1.75f)) else null
    }

    val urgent = color(palette.urgencyUrgentColor)
    val bgSubtle = color(palette.bgSubtle)
    if (confirmingRemove) {
      deleteButton.background = makeOval(bgSubtle)
      ImageViewCompat.setImageTintList(deleteButton, ColorStateList.valueOf(urgent))
    } else {
      deleteButton.background = null
      ImageViewCompat.setImageTintList(deleteButton, ColorStateList.valueOf(urgent))
    }
  }

  private fun updateSaveButtonState() {
    val hasTitle = editorInput.text?.toString()?.trim()?.isNotEmpty() == true
    val invalidPast = hasInvalidPastDeadline()
    val canSave = hasTitle && !invalidPast
    saveButton.isEnabled = canSave
    saveButton.alpha = if (canSave) 1f else 0.5f
    timeError.visibility = if (invalidPast) View.VISIBLE else View.GONE
  }

  private fun hasInvalidPastDeadline(nowMs: Long = System.currentTimeMillis()): Boolean {
    return if (editingTodoId == null) {
      isPastDay || WidgetDateFormatter.isPastDeadline(selectedDueAt, nowMs)
    } else {
      selectedDueAt != originalDueAt && WidgetDateFormatter.isPastDeadline(selectedDueAt, nowMs)
    }
  }

  private fun openNewEditor() {
    editingTodoId = null
    isComposing = true
    selectedColor = "yellow"
    selectedUrgency = WidgetUrgency.NORMAL
    selectedDueAt = defaultDueAtForFocusDate()
    originalDueAt = null
    confirmingRemove = false
    timeError.visibility = View.GONE
    editorInput.setText("")
  }

  private fun openEditEditor(todo: WidgetTodoItem) {
    editingTodoId = todo.id
    isComposing = false
    selectedColor = resolvedColor(todo)
    selectedUrgency = todo.urgency
    val fallbackDue = defaultDueAtForFocusDate()
    selectedDueAt = todo.dueAt ?: fallbackDue
    originalDueAt = todo.dueAt
    confirmingRemove = false
    timeError.visibility = View.GONE
    editorInput.setText(todo.title)
    editorInput.setSelection(editorInput.text?.length ?: 0)
  }

  private fun handleEditorCancel() {
    hideIme()
    val tasks = tasksForFocusDate()
    if (!autoCompose && tasks.isNotEmpty()) {
      isComposing = false
      editingTodoId = null
      confirmingRemove = false
      timeError.visibility = View.GONE
      renderState()
    } else {
      dismissWithAnimation()
    }
  }

  private fun openTimePicker() {
    val current = Calendar.getInstance().apply { timeInMillis = selectedDueAt }
    val focusCal = parseFocusCalendar(focusDate)
    TimePickerDialog(
      this,
      { _, hourOfDay, minute ->
        val candidate = WidgetDateFormatter.createCustomDeadline(
          focusCal.get(Calendar.YEAR),
          focusCal.get(Calendar.MONTH),
          focusCal.get(Calendar.DAY_OF_MONTH),
          hourOfDay,
          minute,
        )
        if ((editingTodoId == null || candidate != originalDueAt) && WidgetDateFormatter.isPastDeadline(candidate)) {
          timeError.visibility = View.VISIBLE
          Toast.makeText(this, R.string.widget_past_deadline_error, Toast.LENGTH_SHORT).show()
          return@TimePickerDialog
        }
        selectedDueAt = candidate
        timeError.visibility = View.GONE
        renderEditorControls()
        updateSaveButtonState()
      },
      current.get(Calendar.HOUR_OF_DAY),
      current.get(Calendar.MINUTE),
      true,
    ).show()
  }

  private fun handleSave() {
    val title = editorInput.text?.toString()?.trim().orEmpty()
    if (title.isEmpty()) return
    if (hasInvalidPastDeadline()) {
      timeError.visibility = View.VISIBLE
      Toast.makeText(this, R.string.widget_past_deadline_error, Toast.LENGTH_SHORT).show()
      return
    }
    val editId = editingTodoId
    if (editId != null) {
      if (WidgetStorage.updateTodoFromWidget(
          context = this,
          todoId = editId,
          rawTitle = title,
          urgency = selectedUrgency,
          dueAt = selectedDueAt,
          noteColor = selectedColor,
        ) != null
      ) {
        DailyTodoWidgetUpdater.updateAllWidgets(this)
        DailyTodoWidgetNotifier.notifyPendingActionsChanged()
      }
    } else {
      if (WidgetStorage.createTodoFromWidget(
          context = this,
          rawTitle = title,
          urgency = selectedUrgency,
          dueAt = selectedDueAt,
          noteColor = selectedColor,
        ) != null
      ) {
        DailyTodoWidgetUpdater.updateAllWidgets(this)
        DailyTodoWidgetNotifier.notifyPendingActionsChanged()
      }
    }
    dismissWithAnimation()
  }

  private fun handleDelete() {
    val editId = editingTodoId ?: return
    if (!confirmingRemove) {
      confirmingRemove = true
      deleteButton.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
      Toast.makeText(this, R.string.widget_confirm_remove_action, Toast.LENGTH_SHORT).show()
      renderEditorControls()
      return
    }
    deleteButton.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
    if (WidgetStorage.deleteTodoFromWidget(this, editId)) {
      DailyTodoWidgetUpdater.updateAllWidgets(this)
      DailyTodoWidgetNotifier.notifyPendingActionsChanged()
    }
    dismissWithAnimation()
  }

  private fun resetRemoveConfirmation() {
    if (!confirmingRemove) return
    confirmingRemove = false
    renderEditorControls()
  }

  private fun defaultDueAtForFocusDate(): Long {
    val cal = parseFocusCalendar(focusDate)
    return WidgetDateFormatter.createCustomDeadline(
      cal.get(Calendar.YEAR),
      cal.get(Calendar.MONTH),
      cal.get(Calendar.DAY_OF_MONTH),
      23,
      59,
    )
  }

  private fun parseFocusCalendar(key: String): Calendar {
    return Calendar.getInstance(Locale.US).apply {
      clear()
      set(
        key.take(4).toInt(),
        key.substring(5, 7).toInt() - 1,
        key.takeLast(2).toInt(),
        12,
        0,
        0,
      )
    }
  }

  private fun formatTime(timestampMs: Long): String {
    return SimpleDateFormat("HH:mm", Locale.US).format(Calendar.getInstance().apply { timeInMillis = timestampMs }.time)
  }

  private fun resolvedColor(todo: WidgetTodoItem): String {
    return todo.noteColor?.takeIf { it in NOTE_COLORS }
      ?: NOTE_COLORS[(todo.id.lastOrNull()?.code ?: 0) % NOTE_COLORS.size]
  }

  private fun noteHex(name: String): String = when (name) {
    "mint" -> "#CBE9D5"
    "blue" -> "#CFE5F5"
    "pink" -> "#F5D2DA"
    else -> "#F9E8AD"
  }

  private fun focusEditorAndShowIme() {
    editorInput.requestFocus()
    editorInput.setSelection(editorInput.text?.length ?: 0)
    editorInput.post {
      WindowCompat.getInsetsController(window, editorInput).show(WindowInsetsCompat.Type.ime())
      val imm = getSystemService(INPUT_METHOD_SERVICE) as? InputMethodManager
      imm?.showSoftInput(editorInput, InputMethodManager.SHOW_IMPLICIT)
    }
  }

  private fun hideIme() {
    val imm = getSystemService(INPUT_METHOD_SERVICE) as? InputMethodManager
    imm?.hideSoftInputFromWindow(editorInput.windowToken, 0)
  }

  private fun animationsEnabled(): Boolean {
    return runCatching {
      Settings.Global.getFloat(contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0f
    }.getOrDefault(true)
  }

  private fun playOpenAnimation() {
    if (!animationsEnabled()) return
    backdrop.alpha = 0f
    group.alpha = 0f
    group.scaleX = 0.965f
    group.scaleY = 0.965f
    group.translationY = dp(8).toFloat()
    val interp = DecelerateInterpolator(2.2f)
    backdrop.animate().alpha(1f).setDuration(170L).setInterpolator(interp).start()
    group.animate()
      .alpha(1f)
      .scaleX(1f)
      .scaleY(1f)
      .translationY(0f)
      .setDuration(195L)
      .setInterpolator(interp)
      .start()
  }

  private fun dismissWithAnimation() {
    if (closing) return
    closing = true
    hideIme()
    if (!animationsEnabled()) {
      finishWithoutTransition()
      return
    }
    val interp = DecelerateInterpolator(2f)
    backdrop.animate().alpha(0f).setDuration(145L).setInterpolator(interp).start()
    group.animate()
      .alpha(0f)
      .scaleX(0.965f)
      .scaleY(0.965f)
      .translationY(dp(6).toFloat())
      .setDuration(150L)
      .setInterpolator(interp)
      .withEndAction { finishWithoutTransition() }
      .start()
  }

  private fun finishWithoutTransition() {
    finish()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      overrideActivityTransition(OVERRIDE_TRANSITION_CLOSE, 0, 0)
    } else {
      @Suppress("DEPRECATION")
      overridePendingTransition(0, 0)
    }
  }

  private fun color(resId: Int): Int = ContextCompat.getColor(this, resId)

  private fun withAlpha(colorInt: Int, alpha: Int): Int =
    Color.argb(alpha, Color.red(colorInt), Color.green(colorInt), Color.blue(colorInt))

  private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()
  private fun dp(value: Float): Int = (value * resources.displayMetrics.density).toInt()

  private fun makeRoundedRect(fill: Int, radiusPx: Float, stroke: Int, strokePx: Int): GradientDrawable {
    return GradientDrawable().apply {
      shape = GradientDrawable.RECTANGLE
      cornerRadius = radiusPx
      setColor(fill)
      if (strokePx > 0) setStroke(strokePx, stroke)
    }
  }

  private fun makeDashedRect(fill: Int, radiusPx: Float, stroke: Int, strokePx: Int): GradientDrawable {
    return GradientDrawable().apply {
      shape = GradientDrawable.RECTANGLE
      cornerRadius = radiusPx
      setColor(fill)
      setStroke(strokePx, stroke, dp(6).toFloat(), dp(5).toFloat())
    }
  }

  private fun makeOval(fill: Int): GradientDrawable {
    return GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      setColor(fill)
    }
  }

  private fun makeOvalStroke(fill: Int, stroke: Int, strokePx: Int): GradientDrawable {
    return GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      setColor(fill)
      setStroke(strokePx, stroke)
    }
  }

  companion object {
    const val EXTRA_FOCUS_DATE = "focusDate"
    const val EXTRA_AUTO_COMPOSE = "autoCompose"

    private val NOTE_COLORS = listOf("yellow", "mint", "blue", "pink")
    private val DATE_REGEX = Regex("""\d{4}-\d{2}-\d{2}""")

    private const val STATE_FOCUS_DATE = "state_focus_date"
    private const val STATE_AUTO_COMPOSE = "state_auto_compose"
    private const val STATE_IS_COMPOSING = "state_is_composing"
    private const val STATE_EDITING_TODO_ID = "state_editing_todo_id"
    private const val STATE_COLOR = "state_color"
    private const val STATE_URGENCY = "state_urgency"
    private const val STATE_DUE_AT = "state_due_at"
    private const val STATE_ORIGINAL_DUE_AT = "state_original_due_at"
    private const val STATE_CONFIRM_REMOVE = "state_confirm_remove"
  }
}
