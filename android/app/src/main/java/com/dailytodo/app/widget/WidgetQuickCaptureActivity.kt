package com.dailytodo.app.widget

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.text.Editable
import android.text.InputType
import android.text.TextWatcher
import android.view.HapticFeedbackConstants
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.widget.ImageViewCompat
import com.dailytodo.app.R
import java.util.Calendar

/**
 * Translucent bottom-border quick popup overlay launched directly from the Home Screen widget
 * for both creating new tasks and editing/removing existing tasks without opening MainActivity.
 */
class WidgetQuickCaptureActivity : AppCompatActivity() {
  private lateinit var palette: WidgetThemeResources
  private lateinit var input: EditText
  private lateinit var addButton: TextView
  private lateinit var urgencyButton: LinearLayout
  private lateinit var urgencyDot: View
  private lateinit var urgencyLabel: TextView
  private lateinit var deadlineButton: LinearLayout
  private lateinit var deadlineIcon: ImageView
  private lateinit var deadlineLabel: TextView
  private lateinit var presetsStrip: HorizontalScrollView
  private lateinit var presetToday: TextView
  private lateinit var presetTomorrow: TextView
  private lateinit var presetPick: TextView
  private lateinit var presetClear: TextView
  private lateinit var editActionsRow: LinearLayout
  private lateinit var removeButton: LinearLayout
  private lateinit var removeIcon: ImageView
  private lateinit var removeLabel: TextView
  private lateinit var saveButton: TextView

  private var editingTodoId: String? = null
  private var selectedUrgency: WidgetUrgency = WidgetUrgency.NORMAL
  private var selectedDueAt: Long? = null
  private var originalDueAt: Long? = null
  private var presetsExpanded: Boolean = false
  private var confirmingRemove: Boolean = false
  private var submitted: Boolean = false

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    WindowCompat.setDecorFitsSystemWindows(window, false)
    setContentView(R.layout.activity_widget_quick_capture)

    onBackPressedDispatcher.addCallback(
      this,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          finishWithoutAnimation()
        }
      },
    )

    val request = if (savedInstanceState != null) {
      val savedMode = savedInstanceState.getString(STATE_MODE)
      val savedTodoId = savedInstanceState.getString(STATE_TODO_ID)
      selectedUrgency = WidgetUrgency.fromWire(savedInstanceState.getString(STATE_URGENCY))
      selectedDueAt = if (savedInstanceState.containsKey(STATE_DUE_AT)) {
        savedInstanceState.getLong(STATE_DUE_AT)
      } else {
        null
      }
      originalDueAt = if (savedInstanceState.containsKey(STATE_ORIGINAL_DUE_AT)) {
        savedInstanceState.getLong(STATE_ORIGINAL_DUE_AT)
      } else {
        null
      }
      presetsExpanded = savedInstanceState.getBoolean(STATE_PRESETS_EXPANDED, false)
      confirmingRemove = savedInstanceState.getBoolean(STATE_CONFIRM_REMOVE, false)
      WidgetQuickPopupRequestParser.parse(modeExtra = savedMode, todoIdExtra = savedTodoId)
    } else {
      WidgetQuickPopupRequestParser.parse(
        action = intent?.action,
        modeExtra = intent?.getStringExtra(WidgetQuickPopupRequest.EXTRA_MODE),
        todoIdExtra = intent?.getStringExtra(WidgetQuickPopupRequest.EXTRA_TODO_ID),
        dataUriString = intent?.dataString,
      )
    }

    val snapshot = WidgetStorage.readOrBootstrapSnapshot(this)
    palette = WidgetThemePalette.forPreference(snapshot.theme)

    val backdrop = findViewById<View>(R.id.quick_capture_backdrop)
    val card = findViewById<View>(R.id.quick_capture_card)
    val border = findViewById<ImageView>(R.id.quick_capture_border)
    input = findViewById(R.id.quick_capture_input)
    input.imeOptions = EditorInfo.IME_ACTION_DONE or EditorInfo.IME_FLAG_NO_EXTRACT_UI
    input.setRawInputType(InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES)
    addButton = findViewById(R.id.quick_capture_add_btn)
    urgencyButton = findViewById(R.id.quick_capture_urgency_btn)
    urgencyDot = findViewById(R.id.quick_capture_urgency_dot)
    urgencyLabel = findViewById(R.id.quick_capture_urgency_label)
    deadlineButton = findViewById(R.id.quick_capture_deadline_btn)
    deadlineIcon = findViewById(R.id.quick_capture_deadline_icon)
    deadlineLabel = findViewById(R.id.quick_capture_deadline_label)
    presetsStrip = findViewById(R.id.quick_capture_deadline_presets)
    presetToday = findViewById(R.id.quick_capture_preset_today)
    presetTomorrow = findViewById(R.id.quick_capture_preset_tomorrow)
    presetPick = findViewById(R.id.quick_capture_preset_pick)
    presetClear = findViewById(R.id.quick_capture_preset_clear)
    editActionsRow = findViewById(R.id.quick_capture_edit_actions)
    removeButton = findViewById(R.id.quick_capture_remove_btn)
    removeIcon = findViewById(R.id.quick_capture_remove_icon)
    removeLabel = findViewById(R.id.quick_capture_remove_label)
    saveButton = findViewById(R.id.quick_capture_save_btn)

    when (request) {
      is WidgetQuickPopupRequest.Edit -> {
        val existing = WidgetStorage.readLatestActiveTodo(this, request.todoId)
        if (existing == null) {
          WidgetStorage.refreshSnapshotFromSqliteIfIdle(this)
          DailyTodoWidgetUpdater.updateAllWidgets(this)
          finishWithoutAnimation()
          return
        }
        editingTodoId = existing.id
        if (savedInstanceState == null) {
          selectedUrgency = existing.urgency
          selectedDueAt = existing.dueAt
          originalDueAt = existing.dueAt
          input.setText(existing.title)
        }
        addButton.visibility = View.GONE
        editActionsRow.visibility = View.VISIBLE
      }
      WidgetQuickPopupRequest.Create -> {
        editingTodoId = null
        addButton.visibility = View.VISIBLE
        editActionsRow.visibility = View.GONE
      }
    }

    card.setBackgroundResource(palette.rootBackground)
    border.setImageResource(palette.inputBorderFocus)
    input.setTextColor(ContextCompat.getColor(this, palette.textPrimary))
    input.setHintTextColor(ContextCompat.getColor(this, palette.textMuted))
    input.hint = WidgetEditorialCopy.placeholder(Calendar.getInstance().get(Calendar.HOUR_OF_DAY))

    val bgSubtleColor = ContextCompat.getColor(this, palette.bgSubtle)
    val textPrimaryColor = ContextCompat.getColor(this, palette.textPrimary)
    val urgentColor = ContextCompat.getColor(this, palette.urgencyUrgentColor)
    presetToday.background = makePillDrawable(bgSubtleColor)
    presetTomorrow.background = makePillDrawable(bgSubtleColor)
    presetPick.background = makePillDrawable(bgSubtleColor)
    presetClear.background = makePillDrawable(bgSubtleColor)
    presetToday.setTextColor(textPrimaryColor)
    presetTomorrow.setTextColor(textPrimaryColor)
    presetPick.setTextColor(textPrimaryColor)
    presetClear.setTextColor(urgentColor)

    ViewCompat.setOnApplyWindowInsetsListener(backdrop) { view, insets ->
      val bars = insets.getInsets(WindowInsetsCompat.Type.ime() or WindowInsetsCompat.Type.systemBars())
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      insets
    }

    backdrop.setOnClickListener { finishWithoutAnimation() }

    urgencyButton.setOnClickListener {
      resetRemoveConfirmation()
      selectedUrgency = nextUrgency(selectedUrgency)
      refreshMetadataControls()
    }

    deadlineButton.setOnClickListener {
      resetRemoveConfirmation()
      presetsExpanded = !presetsExpanded
      refreshMetadataControls()
    }

    presetToday.setOnClickListener {
      resetRemoveConfirmation()
      val candidate = WidgetDateFormatter.createEndOfDayDeadline(0)
      if (WidgetDateFormatter.isPastDeadline(candidate)) {
        Toast.makeText(this, R.string.widget_past_deadline_error, Toast.LENGTH_SHORT).show()
        return@setOnClickListener
      }
      selectedDueAt = candidate
      presetsExpanded = false
      refreshMetadataControls()
      refreshSubmitAction()
    }

    presetTomorrow.setOnClickListener {
      resetRemoveConfirmation()
      selectedDueAt = WidgetDateFormatter.createEndOfDayDeadline(1)
      presetsExpanded = false
      refreshMetadataControls()
      refreshSubmitAction()
    }

    presetPick.setOnClickListener {
      resetRemoveConfirmation()
      launchDateTimePicker()
    }

    presetClear.setOnClickListener {
      resetRemoveConfirmation()
      selectedDueAt = null
      presetsExpanded = false
      refreshMetadataControls()
      refreshSubmitAction()
    }

    addButton.setOnClickListener { submitTodo() }
    saveButton.setOnClickListener { submitTodo() }
    removeButton.setOnClickListener { removeTodo() }

    input.addTextChangedListener(object : TextWatcher {
      override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
      override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit
      override fun afterTextChanged(s: Editable?) {
        resetRemoveConfirmation()
        refreshSubmitAction()
      }
    })

    input.setOnEditorActionListener { _, actionId, event ->
      val isSubmitAction =
        actionId == EditorInfo.IME_ACTION_DONE ||
          actionId == EditorInfo.IME_ACTION_GO ||
          actionId == EditorInfo.IME_ACTION_SEND ||
          (event?.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN)
      if (isSubmitAction) {
        submitTodo()
        true
      } else {
        false
      }
    }

    refreshMetadataControls()
    refreshEditActions()
    refreshSubmitAction()
    focusInputAndShowIme()
  }

  override fun onSaveInstanceState(outState: Bundle) {
    super.onSaveInstanceState(outState)
    val editId = editingTodoId
    if (editId != null) {
      outState.putString(STATE_MODE, WidgetQuickPopupRequest.MODE_EDIT)
      outState.putString(STATE_TODO_ID, editId)
    } else {
      outState.putString(STATE_MODE, WidgetQuickPopupRequest.MODE_CREATE)
    }
    outState.putString(STATE_URGENCY, selectedUrgency.wire)
    selectedDueAt?.let { outState.putLong(STATE_DUE_AT, it) }
    originalDueAt?.let { outState.putLong(STATE_ORIGINAL_DUE_AT, it) }
    outState.putBoolean(STATE_PRESETS_EXPANDED, presetsExpanded)
    outState.putBoolean(STATE_CONFIRM_REMOVE, confirmingRemove)
  }

  private fun nextUrgency(current: WidgetUrgency): WidgetUrgency {
    return when (current) {
      WidgetUrgency.NORMAL -> WidgetUrgency.HIGH
      WidgetUrgency.HIGH -> WidgetUrgency.URGENT
      WidgetUrgency.URGENT -> WidgetUrgency.NORMAL
    }
  }

  private fun resetRemoveConfirmation() {
    if (!confirmingRemove) return
    confirmingRemove = false
    refreshEditActions()
  }

  private fun refreshMetadataControls() {
    val bgSubtleColor = ContextCompat.getColor(this, palette.bgSubtle)
    val textPrimaryColor = ContextCompat.getColor(this, palette.textPrimary)
    val textSecondaryColor = ContextCompat.getColor(this, palette.textSecondary)
    val urgentColor = ContextCompat.getColor(this, palette.urgencyUrgentColor)

    val (dotColorRes, labelRes, labelColor) = when (selectedUrgency) {
      WidgetUrgency.NORMAL -> Triple(palette.urgencyNormalColor, R.string.widget_urgency_normal, textSecondaryColor)
      WidgetUrgency.HIGH -> Triple(
        palette.urgencyHighColor,
        R.string.widget_urgency_high,
        ContextCompat.getColor(this, palette.urgencyHighColor),
      )
      WidgetUrgency.URGENT -> Triple(palette.urgencyUrgentColor, R.string.widget_urgency_urgent, urgentColor)
    }

    urgencyDot.background = makeOvalDrawable(ContextCompat.getColor(this, dotColorRes))
    urgencyLabel.setText(labelRes)
    urgencyLabel.setTextColor(labelColor)
    urgencyButton.background = makePillDrawable(
      if (selectedUrgency == WidgetUrgency.NORMAL) Color.TRANSPARENT else bgSubtleColor
    )

    val dueAt = selectedDueAt
    if (dueAt == null) {
      deadlineLabel.setText(R.string.widget_no_deadline)
      deadlineLabel.setTextColor(textSecondaryColor)
      ImageViewCompat.setImageTintList(deadlineIcon, ColorStateList.valueOf(textSecondaryColor))
      deadlineButton.background = makePillDrawable(Color.TRANSPARENT)
      presetClear.visibility = View.GONE
    } else {
      val nowMs = System.currentTimeMillis()
      val overdue = WidgetDateFormatter.isOverdue(dueAt, nowMs)
      val activeColor = if (overdue) urgentColor else textPrimaryColor
      deadlineLabel.text = WidgetDateFormatter.formatDeadline(dueAt, nowMs)
      deadlineLabel.setTextColor(activeColor)
      ImageViewCompat.setImageTintList(deadlineIcon, ColorStateList.valueOf(activeColor))
      deadlineButton.background = makePillDrawable(bgSubtleColor)
      presetClear.visibility = View.VISIBLE
    }

    presetsStrip.visibility = if (presetsExpanded) View.VISIBLE else View.GONE
  }

  private fun refreshEditActions() {
    if (editingTodoId == null) return
    val urgentColor = ContextCompat.getColor(this, palette.urgencyUrgentColor)
    val bgSubtleColor = ContextCompat.getColor(this, palette.bgSubtle)
    ImageViewCompat.setImageTintList(removeIcon, ColorStateList.valueOf(urgentColor))
    removeLabel.setTextColor(urgentColor)
    if (confirmingRemove) {
      removeLabel.setText(R.string.widget_confirm_remove_action)
      removeButton.background = makePillDrawable(bgSubtleColor)
    } else {
      removeLabel.setText(R.string.widget_remove_action)
      removeButton.background = makePillDrawable(Color.TRANSPARENT)
    }
  }

  private fun hasInvalidPastDeadline(nowMs: Long = System.currentTimeMillis()): Boolean {
    return if (editingTodoId == null) {
      WidgetDateFormatter.isPastDeadline(selectedDueAt, nowMs)
    } else {
      selectedDueAt != null &&
        selectedDueAt != originalDueAt &&
        WidgetDateFormatter.isPastDeadline(selectedDueAt, nowMs)
    }
  }

  private fun refreshSubmitAction() {
    val canSubmit = !input.text?.toString()?.trim().isNullOrEmpty() && !hasInvalidPastDeadline()
    addButton.isEnabled = canSubmit
    val addColorRes = if (canSubmit) palette.textPrimary else palette.textMuted
    addButton.setTextColor(ContextCompat.getColor(this, addColorRes))

    saveButton.isEnabled = canSubmit
    if (canSubmit) {
      saveButton.background = makePillDrawable(ContextCompat.getColor(this, palette.textPrimary))
      saveButton.setTextColor(ContextCompat.getColor(this, palette.bgCanvas))
    } else {
      saveButton.background = makePillDrawable(ContextCompat.getColor(this, palette.bgSubtle))
      saveButton.setTextColor(ContextCompat.getColor(this, palette.textMuted))
    }
  }

  private fun launchDateTimePicker() {
    val nowMs = System.currentTimeMillis()
    val todayStart = WidgetDateFormatter.startOfToday(nowMs)
    val initialMs = selectedDueAt?.takeIf { it > nowMs }
      ?: WidgetDateFormatter.createDefaultCustomDeadline(nowMs)
    val dateCal = Calendar.getInstance().apply {
      timeInMillis = initialMs
    }
    val timeCal = Calendar.getInstance().apply {
      timeInMillis = initialMs
    }
    var dateConfirmed = false
    val datePicker = DatePickerDialog(
      this,
      { _, year, month, dayOfMonth ->
        dateConfirmed = true
        val initialHour = timeCal.get(Calendar.HOUR_OF_DAY)
        val initialMinute = timeCal.get(Calendar.MINUTE)
        val timePicker = TimePickerDialog(
          this,
          { _, hourOfDay, minute ->
            val candidate = WidgetDateFormatter.createCustomDeadline(
              year,
              month,
              dayOfMonth,
              hourOfDay,
              minute,
            )
            if (WidgetDateFormatter.isPastDeadline(candidate)) {
              Toast.makeText(this, R.string.widget_past_deadline_error, Toast.LENGTH_SHORT).show()
              focusInputAndShowIme()
              return@TimePickerDialog
            }
            selectedDueAt = candidate
            presetsExpanded = false
            refreshMetadataControls()
            refreshSubmitAction()
            focusInputAndShowIme()
          },
          initialHour,
          initialMinute,
          true,
        )
        timePicker.setOnDismissListener {
          focusInputAndShowIme()
        }
        timePicker.show()
      },
      dateCal.get(Calendar.YEAR),
      dateCal.get(Calendar.MONTH),
      dateCal.get(Calendar.DAY_OF_MONTH),
    )
    datePicker.datePicker.minDate = todayStart
    datePicker.setOnDismissListener {
      if (!dateConfirmed) {
        focusInputAndShowIme()
      }
    }
    datePicker.show()
  }

  private fun focusInputAndShowIme() {
    input.requestFocus()
    input.setSelection(input.text?.length ?: 0)
    input.post {
      WindowCompat.getInsetsController(window, input).show(WindowInsetsCompat.Type.ime())
      val imm = getSystemService(INPUT_METHOD_SERVICE) as? InputMethodManager
      imm?.showSoftInput(input, InputMethodManager.SHOW_IMPLICIT)
    }
  }

  private fun makeOvalDrawable(colorInt: Int): GradientDrawable {
    return GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      setColor(colorInt)
    }
  }

  private fun makePillDrawable(fillColorInt: Int): GradientDrawable {
    return GradientDrawable().apply {
      shape = GradientDrawable.RECTANGLE
      cornerRadius = 999f * resources.displayMetrics.density
      setColor(fillColorInt)
    }
  }

  private fun submitTodo() {
    if (submitted) return
    val title = input.text?.toString()?.trim().orEmpty()
    val editId = editingTodoId

    if (editId != null) {
      if (title.isEmpty()) return
      if (hasInvalidPastDeadline()) {
        presetsExpanded = true
        refreshMetadataControls()
        refreshSubmitAction()
        Toast.makeText(this, R.string.widget_past_deadline_error, Toast.LENGTH_SHORT).show()
        return
      }
      submitted = true
      if (WidgetStorage.updateTodoFromWidget(this, editId, title, selectedUrgency, selectedDueAt) != null) {
        DailyTodoWidgetUpdater.updateAllWidgets(this)
        DailyTodoWidgetNotifier.notifyPendingActionsChanged()
      }
      finishWithoutAnimation()
      return
    }

    if (title.isEmpty()) {
      finishWithoutAnimation()
      return
    }
    if (hasInvalidPastDeadline()) {
      presetsExpanded = true
      refreshMetadataControls()
      refreshSubmitAction()
      Toast.makeText(this, R.string.widget_past_deadline_error, Toast.LENGTH_SHORT).show()
      return
    }
    submitted = true
    if (WidgetStorage.createTodoFromWidget(this, title, selectedUrgency, selectedDueAt) != null) {
      DailyTodoWidgetUpdater.updateAllWidgets(this)
      DailyTodoWidgetNotifier.notifyPendingActionsChanged()
    }
    finishWithoutAnimation()
  }

  private fun removeTodo() {
    val editId = editingTodoId ?: return
    if (!confirmingRemove) {
      confirmingRemove = true
      removeButton.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
      refreshEditActions()
      return
    }
    if (submitted) return
    submitted = true
    removeButton.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS)
    if (WidgetStorage.deleteTodoFromWidget(this, editId)) {
      DailyTodoWidgetUpdater.updateAllWidgets(this)
      DailyTodoWidgetNotifier.notifyPendingActionsChanged()
    }
    finishWithoutAnimation()
  }

  private fun finishWithoutAnimation() {
    val imm = getSystemService(INPUT_METHOD_SERVICE) as? InputMethodManager
    imm?.hideSoftInputFromWindow(input.windowToken, 0)
    finish()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      overrideActivityTransition(OVERRIDE_TRANSITION_CLOSE, 0, 0)
    } else {
      @Suppress("DEPRECATION")
      overridePendingTransition(0, 0)
    }
  }

  private companion object {
    const val STATE_MODE = "state_mode"
    const val STATE_TODO_ID = "state_todo_id"
    const val STATE_URGENCY = "state_urgency"
    const val STATE_DUE_AT = "state_due_at"
    const val STATE_ORIGINAL_DUE_AT = "state_original_due_at"
    const val STATE_PRESETS_EXPANDED = "state_presets_expanded"
    const val STATE_CONFIRM_REMOVE = "state_confirm_remove"
  }
}
