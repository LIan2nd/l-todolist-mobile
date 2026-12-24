const {
  AndroidConfig,
  withAndroidManifest,
  withMainActivity,
  withMainApplication,
} = require('expo/config-plugins');

const RECEIVER_NAME = '.widget.DailyTodoWidgetProvider';
const QUICK_CAPTURE_ACTIVITY_NAME = '.widget.WidgetQuickCaptureActivity';
const CALENDAR_DAY_POPUP_ACTIVITY_NAME = '.widget.CalendarDayPopupActivity';
const PROVIDER_META_NAME = 'android.appwidget.provider';
const PROVIDER_META_RESOURCE = '@xml/daily_todo_widget_info';

function ensureImport(contents, importStatement) {
  if (contents.includes(importStatement)) return contents;
  const packageMatch = contents.match(/^package\s+[^\r\n]+\r?\n/);
  if (!packageMatch) return `${importStatement}\n${contents}`;
  const insertAt = packageMatch.index + packageMatch[0].length;
  return `${contents.slice(0, insertAt)}${importStatement}\n${contents.slice(insertAt)}`;
}

function ensureWidgetReceiver(androidManifest, calendar = false) {
  const name = calendar ? '.widget.TearOffCalendarWidgetProvider' : RECEIVER_NAME;
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);
  if (!Array.isArray(application.receiver)) {
    application.receiver = [];
  }

  const existing = application.receiver.find(
    (entry) => entry && entry.$ && entry.$['android:name'] === name,
  );
  if (existing) {
    return androidManifest;
  }

  application.receiver.push({
    $: {
      'android:name': name,
      'android:exported': calendar ? 'false' : 'true',
      'android:label': calendar ? '@string/calendar_name' : '@string/widget_name',
    },
    'intent-filter': [
      {
        action: [
          { $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } },
          { $: { 'android:name': 'android.intent.action.MY_PACKAGE_REPLACED' } },
          { $: { 'android:name': 'android.intent.action.TIME_SET' } },
          { $: { 'android:name': 'android.intent.action.TIMEZONE_CHANGED' } },
          { $: { 'android:name': 'android.intent.action.DATE_CHANGED' } },
        ],
      },
    ],
    'meta-data': [
      {
        $: {
          'android:name': PROVIDER_META_NAME,
          'android:resource': calendar ? '@xml/tear_off_calendar_widget_info' : PROVIDER_META_RESOURCE,
        },
      },
    ],
  });

  return androidManifest;
}

function ensureQuickCaptureActivity(androidManifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);
  if (!Array.isArray(application.activity)) {
    application.activity = [];
  }

  const existing = application.activity.find(
    (entry) => entry && entry.$ && entry.$['android:name'] === QUICK_CAPTURE_ACTIVITY_NAME,
  );
  if (existing) {
    return androidManifest;
  }

  application.activity.push({
    $: {
      'android:name': QUICK_CAPTURE_ACTIVITY_NAME,
      'android:exported': 'false',
      'android:taskAffinity': '',
      'android:excludeFromRecents': 'true',
      'android:noHistory': 'true',
      'android:theme': '@style/Theme.App.WidgetQuickCapture',
      'android:windowSoftInputMode': 'stateAlwaysVisible|adjustResize',
    },
  });

  return androidManifest;
}

function ensureCalendarDayPopupActivity(androidManifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(androidManifest);
  if (!Array.isArray(application.activity)) {
    application.activity = [];
  }

  const existing = application.activity.find(
    (entry) => entry && entry.$ && entry.$['android:name'] === CALENDAR_DAY_POPUP_ACTIVITY_NAME,
  );
  if (existing) {
    return androidManifest;
  }

  application.activity.push({
    $: {
      'android:name': CALENDAR_DAY_POPUP_ACTIVITY_NAME,
      'android:exported': 'false',
      'android:taskAffinity': '',
      'android:excludeFromRecents': 'true',
      'android:noHistory': 'true',
      'android:theme': '@style/Theme.App.WidgetQuickCapture',
      'android:windowSoftInputMode': 'stateHidden|adjustResize',
    },
  });

  return androidManifest;
}

function patchMainApplication(contents) {
  let next = ensureImport(contents, 'import com.dailytodo.app.widget.DailyTodoWidgetPackage');
  next = ensureImport(next, 'import com.dailytodo.app.widget.DailyTodoWidgetUpdater');

  if (!next.includes('add(DailyTodoWidgetPackage())')) {
    next = next.replace(
      /(PackageList\(this\)\.packages\.apply\s*\{[\s\S]*?)(\n\s*\})/,
      '$1\n          add(DailyTodoWidgetPackage())$2',
    );
  }

  if (!next.includes('DailyTodoWidgetUpdater.updateAllWidgets(this)')) {
    next = next.replace(
      /(ApplicationLifecycleDispatcher\.onConfigurationChanged\(this,\s*newConfig\))/,
      '$1\n    DailyTodoWidgetUpdater.updateAllWidgets(this)',
    );
  }

  return next;
}

function patchMainActivity(contents) {
  let next = ensureImport(contents, 'import android.content.Intent');
  next = ensureImport(next, 'import com.dailytodo.app.widget.DailyTodoWidgetNotifier');

  if (!/super\.onCreate\([^)]*\)\s*\r?\n\s*DailyTodoWidgetNotifier\.handleLaunchIntent\(intent\)/.test(next)) {
    next = next.replace(
      /(super\.onCreate\([^)]*\))/,
      '$1\n    DailyTodoWidgetNotifier.handleLaunchIntent(intent)',
    );
  }

  if (!/override\s+fun\s+onNewIntent\s*\(/.test(next)) {
    next = next.replace(
      /(override\s+fun\s+onCreate\([\s\S]*?\r?\n\s*\})/,
      `$1

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    DailyTodoWidgetNotifier.handleLaunchIntent(intent)
  }`,
    );
  }

  return next;
}

function withDailyTodoWidget(config) {
  let nextConfig = withAndroidManifest(config, (mod) => {
    mod.modResults = ensureWidgetReceiver(mod.modResults);
    mod.modResults = ensureWidgetReceiver(mod.modResults, true);
    mod.modResults = ensureQuickCaptureActivity(mod.modResults);
    mod.modResults = ensureCalendarDayPopupActivity(mod.modResults);
    return mod;
  });

  nextConfig = withMainApplication(nextConfig, (mod) => {
    mod.modResults.contents = patchMainApplication(mod.modResults.contents);
    return mod;
  });

  nextConfig = withMainActivity(nextConfig, (mod) => {
    mod.modResults.contents = patchMainActivity(mod.modResults.contents);
    return mod;
  });

  return nextConfig;
}

withDailyTodoWidget.ensureWidgetReceiver = ensureWidgetReceiver;
withDailyTodoWidget.ensureQuickCaptureActivity = ensureQuickCaptureActivity;
withDailyTodoWidget.ensureCalendarDayPopupActivity = ensureCalendarDayPopupActivity;
withDailyTodoWidget.patchMainApplication = patchMainApplication;
withDailyTodoWidget.patchMainActivity = patchMainActivity;

module.exports = withDailyTodoWidget;
