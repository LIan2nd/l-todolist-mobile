package com.dailytodo.app.reminder

import android.app.KeyguardManager
import android.content.Intent
import android.media.AudioAttributes
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.WindowManager
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.NotificationManagerCompat
import com.dailytodo.app.R
import com.dailytodo.app.widget.DailyTodoWidgetNotifier
import com.dailytodo.app.widget.DailyTodoWidgetUpdater
import com.dailytodo.app.widget.WidgetStorage
import com.dailytodo.app.widget.WidgetUrgency
import java.util.Locale

class DeadlineAlertActivity : AppCompatActivity() {

  private var ringtone: Ringtone? = null
  private var vibrator: Vibrator? = null
  private val stopHandler = Handler(Looper.getMainLooper())
  private val stopAlertRunnable = Runnable { stopAlertAudioAndVibration() }

  private var todoId: String = ""
  private var todoTitle: String = ""
  private var todoUrgency: WidgetUrgency = WidgetUrgency.NORMAL
  private var todoDueAt: Long = 0L

  override fun onCreate(savedInstanceState: Bundle?) {
    configureLockscreenVisibility()
    super.onCreate(savedInstanceState)
    setContentView(R.layout.activity_deadline_alert)
    bindIntent(intent)
    startAlertAudioAndVibration()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    stopAlertAudioAndVibration()
    bindIntent(intent)
    startAlertAudioAndVibration()
  }

  @Suppress("DEPRECATION")
  private fun configureLockscreenVisibility() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
      runCatching {
        getSystemService(KeyguardManager::class.java)?.requestDismissKeyguard(this, null)
      }
    } else {
      window.addFlags(
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
          WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
          WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
      )
    }
  }

  private fun bindIntent(source: Intent) {
    todoId = source.getStringExtra(DeadlineReminderScheduler.EXTRA_TODO_ID)?.trim().orEmpty()
    todoTitle = source.getStringExtra(DeadlineReminderScheduler.EXTRA_TITLE)?.trim()
      ?.takeIf { it.isNotEmpty() } ?: "Tugas Tenggat"
    todoUrgency = WidgetUrgency.fromWire(
      source.getStringExtra(DeadlineReminderScheduler.EXTRA_URGENCY),
    )
    todoDueAt = source.getLongExtra(DeadlineReminderScheduler.EXTRA_DUE_AT, System.currentTimeMillis())
    val offsetMinutes = source.getIntExtra(DeadlineReminderScheduler.EXTRA_OFFSET_MINUTES, DeadlineReminderPlanner.URGENT_OFFSET_MINUTES)

    val badgeView = findViewById<TextView>(R.id.alertBadgeText)
    val titleView = findViewById<TextView>(R.id.alertTitleText)
    val urgencyView = findViewById<TextView>(R.id.alertUrgencyPill)
    val dueView = findViewById<TextView>(R.id.alertDueText)

    badgeView.text = "⚠ ${DeadlineReminderPlanner.formatOffsetHeadline(offsetMinutes).uppercase(Locale.ROOT)}"
    titleView.text = todoTitle
    urgencyView.text = when (todoUrgency) {
      WidgetUrgency.URGENT -> "Urgent"
      WidgetUrgency.HIGH -> "High"
      WidgetUrgency.NORMAL -> "Normal"
    }
    dueView.text = "Tenggat ${DeadlineReminderScheduler.formatDueTimeLabel(todoDueAt)}"

    findViewById<Button>(R.id.alertDoneButton).setOnClickListener {
      stopAlertAudioAndVibration()
      cancelNotification()
      if (todoId.isNotEmpty() && todoId != DeadlineReminderScheduler.TEST_TODO_ID &&
        WidgetStorage.completeTodoFromWidget(this, todoId)
      ) {
        DailyTodoWidgetUpdater.updateAllWidgets(this)
        DailyTodoWidgetNotifier.notifyPendingActionsChanged()
      }
      finish()
    }

    findViewById<Button>(R.id.alertSnoozeButton).setOnClickListener {
      stopAlertAudioAndVibration()
      cancelNotification()
      if (todoId.isNotEmpty() && todoId != DeadlineReminderScheduler.TEST_TODO_ID) {
        DeadlineReminderScheduler.scheduleSnooze(this, todoId, todoTitle, todoUrgency, todoDueAt)
      }
      finish()
    }

    findViewById<Button>(R.id.alertDismissButton).setOnClickListener {
      stopAlertAudioAndVibration()
      cancelNotification()
      finish()
    }
  }

  private fun cancelNotification() {
    if (todoId.isNotEmpty()) {
      runCatching {
        NotificationManagerCompat.from(this)
          .cancel(DeadlineReminderScheduler.notificationIdForTodo(todoId))
      }
    }
  }

  @Suppress("DEPRECATION")
  private fun startAlertAudioAndVibration() {
    // Scheduled alerts already use the notification channel's alarm and vibration.
    if (todoId != DeadlineReminderScheduler.TEST_TODO_ID && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) return

    stopHandler.removeCallbacks(stopAlertRunnable)
    runCatching {
      val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
        ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
      val r = RingtoneManager.getRingtone(applicationContext, soundUri)
      r?.audioAttributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
      r?.play()
      ringtone = r
    }

    runCatching {
      val vib = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        getSystemService(VibratorManager::class.java)?.defaultVibrator
      } else {
        getSystemService(VIBRATOR_SERVICE) as? Vibrator
      }
      if (vib != null && vib.hasVibrator()) {
        val pattern = longArrayOf(0L, 400L, 250L, 400L, 250L, 550L)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          vib.vibrate(VibrationEffect.createWaveform(pattern, 0))
        } else {
          vib.vibrate(pattern, 0)
        }
        vibrator = vib
      }
    }

    stopHandler.postDelayed(stopAlertRunnable, AUTO_SILENCE_MS)
  }

  private fun stopAlertAudioAndVibration() {
    // Scheduled alerts already use the notification channel's alarm and vibration.
    if (todoId != DeadlineReminderScheduler.TEST_TODO_ID && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) return

    stopHandler.removeCallbacks(stopAlertRunnable)
    runCatching { ringtone?.stop() }
    ringtone = null
    runCatching { vibrator?.cancel() }
    vibrator = null
  }

  override fun onDestroy() {
    stopAlertAudioAndVibration()
    super.onDestroy()
  }

  companion object {
    private const val AUTO_SILENCE_MS = 20_000L
  }
}
