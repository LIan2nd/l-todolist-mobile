import { AppState } from 'react-native';

import { createDatabaseClient } from '../db/client.ts';
import { SqliteTodoRepository } from '../db/todoRepository.ts';
import { initializeTodoStore } from '../store/useTodoStore.ts';
import { nativeWidgetBridge } from '../widget/nativeWidgetBridge.ts';
import { createWidgetSyncController } from '../widget/widgetSyncController.ts';

const database = createDatabaseClient();
const repository = new SqliteTodoRepository(database);

export const todoStore = initializeTodoStore(repository);
todoStore.getState().hydrate();

export const widgetSyncController = createWidgetSyncController({
  repository,
  store: todoStore,
  bridge: nativeWidgetBridge,
});

if (nativeWidgetBridge.isSupported) {
  void widgetSyncController.start();
  AppState.addEventListener('change', (nextState) => {
    if (nextState === 'active') void widgetSyncController.reconcileFromWidget();
  });
}
