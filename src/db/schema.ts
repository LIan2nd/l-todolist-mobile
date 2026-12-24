export type SqlValue = string | number | null;

export interface DatabaseConnection {
  execSync(source: string): void;
  runSync(source: string, ...params: SqlValue[]): unknown;
  getFirstSync<T>(source: string, ...params: SqlValue[]): T | null;
  getAllSync<T>(source: string, ...params: SqlValue[]): T[];
  withTransactionSync(task: () => void): void;
}

const SCHEMA_VERSION = 2;

const CREATE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS todos (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    urgency TEXT NOT NULL DEFAULT 'normal' CHECK (urgency IN ('normal', 'high', 'urgent')),
    due_at INTEGER,
    is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
    completed_at INTEGER,
    order_key REAL NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_todos_active_order
    ON todos (is_completed, order_key ASC);
  CREATE INDEX IF NOT EXISTS idx_todos_completed_at
    ON todos (is_completed, completed_at DESC);
  CREATE TABLE IF NOT EXISTS app_prefs (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
`;

export function migrateDatabase(database: DatabaseConnection): void {
  database.execSync('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON;');
  const version = database.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;

  database.withTransactionSync(() => {
    if (version === 0) database.execSync(CREATE_SCHEMA);
    database.execSync('ALTER TABLE todos ADD COLUMN note_color TEXT DEFAULT NULL');
    database.execSync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
