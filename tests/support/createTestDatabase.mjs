import { DatabaseSync } from 'node:sqlite';

export function createTestDatabase() {
  const database = new DatabaseSync(':memory:');

  return {
    execSync(source) {
      database.exec(source);
    },
    runSync(source, ...params) {
      return database.prepare(source).run(...params);
    },
    getFirstSync(source, ...params) {
      return database.prepare(source).get(...params) ?? null;
    },
    getAllSync(source, ...params) {
      return database.prepare(source).all(...params);
    },
    withTransactionSync(task) {
      database.exec('BEGIN');
      try {
        task();
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
    close() {
      database.close();
    },
  };
}
