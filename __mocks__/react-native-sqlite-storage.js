// In-memory mock for react-native-sqlite-storage

let store = {};

const mockTx = {
  executeSql: jest.fn((sql, params, success) => {
    const result = { rows: { length: 0, item: (i) => ({}) } };

    if (sql.includes('INSERT OR REPLACE')) {
      const key = params[0];
      const value = params[1];
      store[key] = value;
      success?.(mockTx, result);
    } else if (sql.includes('SELECT') && sql.includes('WHERE key = ?')) {
      const key = params[0];
      if (key in store) {
        result.rows = {
          length: 1,
          item: () => ({ value: store[key] }),
        };
      }
      success?.(mockTx, result);
    } else if (sql.includes('SELECT key FROM kv_store')) {
      const keys = Object.keys(store);
      result.rows = {
        length: keys.length,
        item: (i) => ({ key: keys[i] }),
      };
      success?.(mockTx, result);
    } else if (sql.includes('SELECT key, value FROM')) {
      const pairs = Object.entries(store);
      result.rows = {
        length: pairs.length,
        item: (i) => ({ key: pairs[i][0], value: pairs[i][1] }),
      };
      success?.(mockTx, result);
    } else if (sql.includes('DELETE')) {
      if (sql.includes('WHERE key IN')) {
        params.forEach(k => { delete store[k]; });
      } else if (sql.includes('WHERE key = ?')) {
        delete store[params[0]];
      } else {
        store = {};
      }
      success?.(mockTx, result);
    } else if (sql.includes('CREATE TABLE')) {
      success?.(mockTx, result);
    }
  }),
};

const db = {
  transaction: jest.fn((callback) => callback(mockTx)),
};

module.exports = {
  default: {
    openDatabase: jest.fn(() => db),
    clearStore: jest.fn(() => { store = {}; }),
  },
  openDatabase: jest.fn(() => db),
};
