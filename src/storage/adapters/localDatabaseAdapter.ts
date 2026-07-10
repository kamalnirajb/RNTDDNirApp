/**
 * @module localDatabaseAdapter
 * StorageAdapter implementation backed by a local SQLite database.
 *
 * Data is stored in a single "kv_store" table with (key TEXT PRIMARY KEY, value TEXT).
 *
 * Install: npm install react-native-sqlite-storage
 * See docs/GOOGLE_DRIVE_INTEGRATION.md for notes on this adapter.
 */
import type { StorageAdapter } from '../StorageAdapter';

let db: any = null;

function getDB(): any {
  if (!db) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const SQLite = require('react-native-sqlite-storage');
    db = SQLite.openDatabase({ name: 'rntddnirapp.db', location: 'default' });
  }
  return db;
}

function execSQL(sql: string, params: any[] = []): Promise<any[]> {
  return new Promise((resolve, reject) => {
    getDB().transaction((tx: any) => {
      tx.executeSql(sql, params, (_: any, result: any) => {
        const rows: any[] = [];
        for (let i = 0; i < result.rows.length; i++) {
          rows.push(result.rows.item(i));
        }
        resolve(rows);
      }, (_: any, error: any) => {
        reject(error);
        return true;
      });
    });
  });
}

/** Ensures the kv_store table exists. */
async function ensureTable() {
  await execSQL(
    'CREATE TABLE IF NOT EXISTS kv_store (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
  );
}

const localDatabaseAdapter: StorageAdapter = {
  setItem: async (key, value) => {
    await ensureTable();
    await execSQL(
      'INSERT OR REPLACE INTO kv_store (key, value) VALUES (?, ?)',
      [key, value],
    );
  },

  getItem: async (key) => {
    await ensureTable();
    const rows = await execSQL(
      'SELECT value FROM kv_store WHERE key = ?',
      [key],
    );
    return rows.length > 0 ? rows[0].value : null;
  },

  removeItem: async (key) => {
    await ensureTable();
    await execSQL('DELETE FROM kv_store WHERE key = ?', [key]);
  },

  clear: async () => {
    await ensureTable();
    await execSQL('DELETE FROM kv_store');
  },

  getAllKeys: async () => {
    await ensureTable();
    const rows = await execSQL('SELECT key FROM kv_store');
    return rows.map(r => r.key);
  },

  multiGet: async (keys) => {
    await ensureTable();
    if (keys.length === 0) return [];
    const placeholders = keys.map(() => '?').join(',');
    const rows = await execSQL(
      `SELECT key, value FROM kv_store WHERE key IN (${placeholders})`,
      keys,
    );
    const map = new Map(rows.map(r => [r.key, r.value]));
    return keys.map(k => [k, map.get(k) ?? null]);
  },

  multiSet: async (pairs) => {
    await ensureTable();
    for (const [k, v] of pairs) {
      await execSQL(
        'INSERT OR REPLACE INTO kv_store (key, value) VALUES (?, ?)',
        [k, v],
      );
    }
  },

  multiRemove: async (keys) => {
    await ensureTable();
    if (keys.length === 0) return;
    const placeholders = keys.map(() => '?').join(',');
    await execSQL(
      `DELETE FROM kv_store WHERE key IN (${placeholders})`,
      keys,
    );
  },
};

export default localDatabaseAdapter;
