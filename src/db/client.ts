import * as SQLite from 'expo-sqlite';

import { migrateDatabase } from './schema.ts';

export function createDatabaseClient(name = 'daily_todo.db'): SQLite.SQLiteDatabase {
  const database = SQLite.openDatabaseSync(name);
  migrateDatabase(database);
  return database;
}
