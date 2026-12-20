const { withAndroidManifest, withMainApplication } = require('expo/config-plugins');

const PERM_NAME = 'com.dailytodo.app.permission.LARVIS_BRIDGE_READ';
const AUTHORITIES = 'com.dailytodo.app.larvis.bridge;com.dailytodo.app.larvisbridge';

module.exports = function withLarvisBridge(config) {
  const withManifest = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    manifest.permission = manifest.permission || [];
    if (!manifest.permission.some((p) => p.$?.['android:name'] === PERM_NAME)) {
      manifest.permission.push({
        $: {
          'android:name': PERM_NAME,
          'android:protectionLevel': 'normal',
        },
      });
    }

    const app = manifest.application?.[0];
    if (app) {
      app.provider = app.provider || [];
      if (!app.provider.some((p) => p.$?.['android:name'] === '.LarvisBridgeProvider')) {
        app.provider.push({
          $: {
            'android:name': '.LarvisBridgeProvider',
            'android:authorities': AUTHORITIES,
            'android:exported': 'true',
            'android:readPermission': PERM_NAME,
          },
        });
      }
    }
    ensureUndoProvider(mod.modResults);
    return mod;
  });
  return withMainApplication(withManifest, (mod) => {
    mod.modResults.contents = patchUndoApplication(mod.modResults.contents);
    return mod;
  });
};

function ensureUndoProvider(manifest) {
  const app = manifest.manifest.application?.[0];
  if (!app) return manifest;
  app.provider = app.provider || [];
  let provider = app.provider.find(p => p.$?.['android:name'] === '.TodoUndoProvider');
  if (!provider) { provider = { $: {} }; app.provider.push(provider); }
  Object.assign(provider.$, {
    'android:name': '.TodoUndoProvider',
    'android:authorities': 'com.dailytodo.app.larvis.undo',
    'android:exported': 'false',
    'android:process': ':larvis_undo',
  });
  return manifest;
}

function patchUndoApplication(source) {
  const guard = 'if (UndoProcess.isIsolatedWriter(this)) return';
  let result = source;
  for (const call of ['super.onCreate()', 'super.onConfigurationChanged(newConfig)']) {
    if (!result.includes(call + '\n    ' + guard)) {
      result = result.replace(call, call + '\n    ' + guard);
    }
  }
  return result;
}

module.exports.ensureUndoProvider = ensureUndoProvider;
module.exports.patchUndoApplication = patchUndoApplication;
