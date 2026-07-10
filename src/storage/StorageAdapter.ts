/**
 * @module StorageAdapter
 * Unified interface that all storage backends must implement.
 * Each backend (AsyncStorage, MMKV, Google Drive, Local DB) provides
 * an adapter conforming to this contract so the rest of the app
 * is decoupled from the concrete storage mechanism.
 */

export interface StorageAdapter {
  /** Persists a string value under the given key. */
  setItem(key: string, value: string): Promise<void>;

  /** Retrieves the string value for a key, or null if absent. */
  getItem(key: string): Promise<string | null>;

  /** Removes a single key from the store. */
  removeItem(key: string): Promise<void>;

  /** Removes every key — nuclear option. */
  clear(): Promise<void>;

  /** Returns all stored keys. */
  getAllKeys(): Promise<string[]>;

  /** Batch-read multiple keys at once. */
  multiGet(keys: string[]): Promise<[string, string | null][]>;

  /** Batch-write multiple key-value pairs at once. */
  multiSet(pairs: [string, string][]): Promise<void>;

  /** Batch-delete multiple keys at once. */
  multiRemove(keys: string[]): Promise<void>;
}

/** Discriminated union identifying the four supported backends. */
export type StorageType = 'async-storage' | 'mmkv' | 'google-drive' | 'local-database';
