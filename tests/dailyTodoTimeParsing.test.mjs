import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import { migrateDatabase } from '../src/db/schema.ts';
process.env.TZ = 'Asia/Jakarta';
const { formatTodoDate, isTodoOverdue } = await import('../src/utils/dateFormat.ts');

test('a read-only connection sees a committed Jakarta deadline in WAL while the writer stays open', () => {
  const folder = mkdtempSync(join(tmpdir(), 'daily-todo-wal-'));
  const file = join(folder, 'daily_todo.db');
  const writer = new DatabaseSync(file);
  try {
    migrateDatabase({
      execSync: (sql) => writer.exec(sql),
      getFirstSync: (sql) => writer.prepare(sql).get(),
      withTransactionSync: (task) => {
        writer.exec('BEGIN');
        try {
          task();
          writer.exec('COMMIT');
        } catch (error) {
          writer.exec('ROLLBACK');
          throw error;
        }
      },
    });
    writer.exec('PRAGMA wal_autocheckpoint = 0');
    const original = Date.parse('2026-12-03T07:15:00+07:00');
    const target = Date.parse('2026-12-03T13:55:00+07:00');
    const now = Date.parse('2026-12-03T07:29:00+07:00');
    writer.prepare("INSERT INTO todos (id,title,urgency,due_at,is_completed,order_key,created_at,updated_at) VALUES ('task','Sharing session','normal',?,0,1,?,?)")
      .run(original, now, now);
    writer.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    writer.prepare("UPDATE todos SET due_at = ? WHERE id = 'task'").run(target);

    const reader = new DatabaseSync(file, { readOnly: true });
    try {
      const { due_at: due } = reader.prepare("SELECT due_at FROM todos WHERE id = 'task'").get();
      assert.equal(due, target);
      assert.equal(isTodoOverdue(due, false, now), false);
      assert.equal(formatTodoDate(due, now), "Today, 13:55");
    } finally {
      reader.close();
    }
  } finally {
    writer.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
