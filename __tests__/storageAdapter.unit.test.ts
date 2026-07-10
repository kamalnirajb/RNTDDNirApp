/**
 * Tests for the storage adapter abstraction.
 * Verifies that each adapter conforms to the StorageAdapter interface
 * and produces identical results for the same operations.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import asyncStorageAdapter from '../src/storage/adapters/asyncStorageAdapter';
import mmkvAdapter from '../src/storage/adapters/mmkvAdapter';
import localDatabaseAdapter from '../src/storage/adapters/localDatabaseAdapter';
import type { StorageAdapter } from '../src/storage/StorageAdapter';

// Google Drive adapter requires sign-in — tested separately
// import googleDriveAdapter from '../src/storage/adapters/googleDriveAdapter';

const ADAPTERS: [string, StorageAdapter][] = [
  ['AsyncStorage', asyncStorageAdapter],
  ['MMKV', mmkvAdapter],
  ['Local Database', localDatabaseAdapter],
];

beforeEach(async () => {
  await AsyncStorage.clear();
  // Clear MMKV mock store
  const { MMKV } = require('react-native-mmkv');
  const mmkvInstance = new MMKV();
  mmkvInstance.clearAll();
  // Clear SQLite mock store
  const sqliteMock = require('react-native-sqlite-storage');
  sqliteMock.default?.clearStore?.();
  sqliteMock.clearStore?.();
});

describe.each(ADAPTERS)('%s adapter', (_name, adapter) => {
  describe('setItem / getItem', () => {
    it('stores and retrieves a string value', async () => {
      await adapter.setItem('key1', 'value1');
      const result = await adapter.getItem('key1');
      expect(result).toBe('value1');
    });

    it('returns null for missing keys', async () => {
      const result = await adapter.getItem('nonexistent');
      expect(result).toBeNull();
    });

    it('overwrites existing value on re-set', async () => {
      await adapter.setItem('key1', 'first');
      await adapter.setItem('key1', 'second');
      const result = await adapter.getItem('key1');
      expect(result).toBe('second');
    });
  });

  describe('removeItem', () => {
    it('removes a key', async () => {
      await adapter.setItem('key1', 'value1');
      await adapter.removeItem('key1');
      const result = await adapter.getItem('key1');
      expect(result).toBeNull();
    });

    it('is a no-op for missing keys', async () => {
      await adapter.removeItem('nonexistent');
      expect(await adapter.getItem('nonexistent')).toBeNull();
    });
  });

  describe('clear', () => {
    it('removes all keys', async () => {
      await adapter.setItem('a', '1');
      await adapter.setItem('b', '2');
      await adapter.clear();
      expect(await adapter.getItem('a')).toBeNull();
      expect(await adapter.getItem('b')).toBeNull();
    });
  });

  describe('getAllKeys', () => {
    it('returns all stored keys', async () => {
      await adapter.setItem('x', '10');
      await adapter.setItem('y', '20');
      const keys = await adapter.getAllKeys();
      expect(keys.sort()).toEqual(['x', 'y']);
    });

    it('returns empty array when store is empty', async () => {
      const keys = await adapter.getAllKeys();
      expect(keys).toEqual([]);
    });
  });

  describe('multiGet', () => {
    it('returns key-value pairs', async () => {
      await adapter.setItem('a', '1');
      await adapter.setItem('b', '2');
      const pairs = await adapter.multiGet(['a', 'b']);
      expect(pairs).toEqual([['a', '1'], ['b', '2']]);
    });

    it('returns null for missing keys in batch', async () => {
      await adapter.setItem('a', '1');
      const pairs = await adapter.multiGet(['a', 'missing']);
      expect(pairs).toEqual([['a', '1'], ['missing', null]]);
    });
  });

  describe('multiSet', () => {
    it('stores multiple key-value pairs', async () => {
      await adapter.multiSet([['a', '1'], ['b', '2']]);
      expect(await adapter.getItem('a')).toBe('1');
      expect(await adapter.getItem('b')).toBe('2');
    });
  });

  describe('multiRemove', () => {
    it('deletes multiple keys', async () => {
      await adapter.multiSet([['a', '1'], ['b', '2'], ['c', '3']]);
      await adapter.multiRemove(['a', 'c']);
      expect(await adapter.getItem('a')).toBeNull();
      expect(await adapter.getItem('b')).toBe('2');
      expect(await adapter.getItem('c')).toBeNull();
    });
  });

  describe('JSON serialization', () => {
    it('stores and retrieves JSON objects', async () => {
      const obj = { username: 'johndoe', name: 'John', loginCount: 5 };
      await adapter.setItem('user_johndoe', JSON.stringify(obj));
      const raw = await adapter.getItem('user_johndoe');
      expect(JSON.parse(raw!)).toEqual(obj);
    });
  });
});
