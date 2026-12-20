import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const plugin = require('../plugins/with-larvis-bridge.cjs');

test('private undo provider survives prebuild without exporting a second write endpoint', () => {
  const manifest = { manifest: { application: [{ provider: [
    { $: { 'android:name': '.ExistingProvider', 'android:authorities': 'existing' } },
  ] }] } };
  plugin.ensureUndoProvider(manifest);
  plugin.ensureUndoProvider(manifest);
  const providers = manifest.manifest.application[0].provider;
  assert.equal(providers.length, 2);
  const undo = providers.find(p => p.$['android:name'] === '.TodoUndoProvider').$;
  assert.equal(undo['android:exported'], 'false');
  assert.equal(undo['android:process'], ':larvis_undo');
  assert.equal(undo['android:authorities'], 'com.dailytodo.app.larvis.undo');
  assert.equal(providers[0].$['android:authorities'], 'existing');
});

test('application prebuild patch isolates writer from React runtime and is idempotent', () => {
  const source = 'override fun onCreate() {\n    super.onCreate()\n    loadReactNative(this)\n  }';
  const once = plugin.patchUndoApplication(source);
  assert.equal(plugin.patchUndoApplication(once), once);
  assert.ok(once.indexOf('UndoProcess.isIsolatedWriter(this)') > once.indexOf('super.onCreate()'));
  assert.ok(once.indexOf('UndoProcess.isIsolatedWriter(this)') < once.indexOf('loadReactNative(this)'));
});
