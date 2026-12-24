import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pluginModule = require('../plugins/withDailyTodoWidget.cjs');

test('ensureWidgetReceiver idempotently registers DailyTodoWidgetProvider and provider metadata', () => {
  const manifest = {
    manifest: {
      application: [
        {
          $: { 'android:name': '.MainApplication' },
          receiver: [],
        },
      ],
    },
  };

  pluginModule.ensureWidgetReceiver(manifest);
  pluginModule.ensureWidgetReceiver(manifest);

  const receivers = manifest.manifest.application[0].receiver;
  assert.equal(receivers.length, 1);
  assert.equal(receivers[0].$['android:name'], '.widget.DailyTodoWidgetProvider');
  assert.equal(receivers[0].$['android:exported'], 'true');
  assert.equal(receivers[0]['meta-data'][0].$['android:name'], 'android.appwidget.provider');
  assert.equal(receivers[0]['meta-data'][0].$['android:resource'], '@xml/daily_todo_widget_info');

  pluginModule.ensureWidgetReceiver(manifest, true);
  pluginModule.ensureWidgetReceiver(manifest, true);
  assert.equal(receivers.length, 2);
  assert.equal(receivers[1].$['android:name'], '.widget.TearOffCalendarWidgetProvider');
  assert.equal(receivers[1]['meta-data'][0].$['android:resource'], '@xml/tear_off_calendar_widget_info');

  pluginModule.ensureQuickCaptureActivity(manifest);
  pluginModule.ensureQuickCaptureActivity(manifest);
  pluginModule.ensureCalendarDayPopupActivity(manifest);
  pluginModule.ensureCalendarDayPopupActivity(manifest);

  const activities = manifest.manifest.application[0].activity;
  assert.equal(activities.length, 2);
  assert.equal(activities[0].$['android:name'], '.widget.WidgetQuickCaptureActivity');
  assert.equal(activities[0].$['android:exported'], 'false');
  assert.equal(activities[0].$['android:taskAffinity'], '');
  assert.equal(activities[0].$['android:excludeFromRecents'], 'true');
  assert.equal(activities[1].$['android:name'], '.widget.CalendarDayPopupActivity');
  assert.equal(activities[1].$['android:exported'], 'false');
  assert.equal(activities[1].$['android:taskAffinity'], '');
  assert.equal(activities[1].$['android:excludeFromRecents'], 'true');
  assert.equal(activities[1].$['android:noHistory'], 'true');
  assert.equal(activities[1].$['android:theme'], '@style/Theme.App.WidgetQuickCapture');
});

test('patchMainApplication and patchMainActivity remain idempotent when run twice', () => {
  const baseApp = `package com.dailytodo.app
import android.content.res.Configuration
import expo.modules.ApplicationLifecycleDispatcher
class MainApplication : Application(), ReactApplication {
  override val reactHost: ReactHost by lazy {
    ExpoReactHostFactory.getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        }
    )
  }
  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    ApplicationLifecycleDispatcher.onConfigurationChanged(this, newConfig)
  }
}`;

  const patchedAppOnce = pluginModule.patchMainApplication(baseApp);
  const patchedAppTwice = pluginModule.patchMainApplication(patchedAppOnce);
  assert.equal(patchedAppOnce, patchedAppTwice);
  assert.equal(patchedAppOnce.match(/add\(DailyTodoWidgetPackage\(\)\)/g)?.length, 1);
  assert.equal(patchedAppOnce.match(/DailyTodoWidgetUpdater\.updateAllWidgets\(this\)/g)?.length, 1);

  const baseActivity = `package com.dailytodo.app
import android.os.Bundle
import com.facebook.react.ReactActivity
class MainActivity : ReactActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    setTheme(R.style.AppTheme);
    super.onCreate(null)
  }
}`;

  const patchedActivityOnce = pluginModule.patchMainActivity(baseActivity);
  const patchedActivityTwice = pluginModule.patchMainActivity(patchedActivityOnce);
  assert.equal(patchedActivityOnce, patchedActivityTwice);
  assert.equal(patchedActivityOnce.match(/DailyTodoWidgetNotifier\.handleLaunchIntent\(intent\)/g)?.length, 2);
  assert.match(patchedActivityOnce, /override fun onNewIntent\(intent: Intent\)/);
});
