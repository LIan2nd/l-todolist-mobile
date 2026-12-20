package com.dailytodo.app

import android.app.ActivityManager
import android.app.Application
import android.content.Context
import android.os.Build
import android.os.Process

object UndoProcess {
  fun isIsolatedWriter(context: Context): Boolean {
    val name = if (Build.VERSION.SDK_INT >= 28) Application.getProcessName()
      else context.getSystemService(ActivityManager::class.java)?.runningAppProcesses
        ?.firstOrNull { it.pid == Process.myPid() }?.processName
    return name == context.packageName + ":larvis_undo"
  }
}
