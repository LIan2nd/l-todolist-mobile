package com.dailytodo.app.widget

import android.content.Intent
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.util.concurrent.atomic.AtomicBoolean

object DailyTodoWidgetNotifier {
  const val ACTION_CAPTURE_TODO = "com.dailytodo.app.ACTION_CAPTURE_TODO"
  private const val EVENT_PENDING_ACTIONS = "DailyTodoWidgetPendingActions"
  private const val EVENT_CAPTURE_REQUESTED = "DailyTodoWidgetCaptureRequested"

  private val pendingCapture = AtomicBoolean(false)

  @Volatile
  private var reactContext: ReactApplicationContext? = null

  fun attachContext(context: ReactApplicationContext) {
    reactContext = context
  }

  fun detachContext(context: ReactApplicationContext) {
    if (reactContext === context) {
      reactContext = null
    }
  }

  fun handleLaunchIntent(intent: Intent?) {
    if (intent?.action != ACTION_CAPTURE_TODO) return
    pendingCapture.set(true)
    emit(EVENT_CAPTURE_REQUESTED)
  }

  fun consumeCaptureRequest(): Boolean {
    return pendingCapture.getAndSet(false)
  }

  fun notifyPendingActionsChanged() {
    emit(EVENT_PENDING_ACTIONS)
  }

  private fun emit(eventName: String) {
    val context = reactContext ?: return
    if (!context.hasActiveReactInstance()) return
    runCatching {
      context
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit(eventName, null)
    }
  }
}
