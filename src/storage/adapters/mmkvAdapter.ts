/**
 * @module mmkvAdapter
 * StorageAdapter implementation backed by react-native-mmkv.
 *
 * MMKV is a key-value storage framework developed by WeChat.
 * It is significantly faster than AsyncStorage (~30x reads, ~20x writes)
 * and supports encryption out of the box.
 *
 * Install: npm install react-native-mmkv
 */
import type { StorageAdapter } from '../StorageAdapter';

let mmkvInstance: any = null;

function getMMKV() {
  if (!mmkvInstance) {
    // Lazy-load to avoid crashes if the native module is not linked
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { MMKV } = require('react-native-mmkv');
    mmkvInstance = new MMKV({
      id: 'rntddnirapp-storage',
      encryptionKey: undefined, // set via configure() for encrypted mode
    });
  }
  return mmkvInstance;
}

/**
 * Configures the MMKV instance with an encryption key.
 * Call once at app startup before any storage operations.
 */
export function configureMMKV(encryptionKey?: string) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { MMKV } = require('react-native-mmkv');
  mmkvInstance = new MMKV({
    id: 'rntddnirapp-storage',
    encryptionKey,
  });
}

/** Resets the cached MMKV instance (useful in tests). */
export function resetMMKV() {
  mmkvInstance = null;
}

const mmkvAdapter: StorageAdapter = {
  setItem: async (key, value) => {
    getMMKV().set(key, value);
  },

  getItem: async (key) => {
    const mmkv = getMMKV();
    if (!mmkv.contains(key)) return null;
    return mmkv.getString(key) ?? null;
  },

  removeItem: async (key) => {
    getMMKV().delete(key);
  },

  clear: async () => {
    getMMKV().clearAll();
  },

  getAllKeys: async () => {
    return getMMKV().getAllKeys();
  },

  multiGet: async (keys) => {
    const mmkv = getMMKV();
    return keys.map(k => [k, mmkv.contains(k) ? mmkv.getString(k) ?? null : null]);
  },

  multiSet: async (pairs) => {
    const mmkv = getMMKV();
    pairs.forEach(([k, v]) => mmkv.set(k, v));
  },

  multiRemove: async (keys) => {
    const mmkv = getMMKV();
    keys.forEach(k => mmkv.delete(k));
  },
};

export default mmkvAdapter;
