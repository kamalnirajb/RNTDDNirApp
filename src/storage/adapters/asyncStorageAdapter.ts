/**
 * @module asyncStorageAdapter
 * StorageAdapter implementation backed by @react-native-async-storage/async-storage.
 * This is the default adapter — a thin passthrough to AsyncStorage.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StorageAdapter } from '../StorageAdapter';

const asyncStorageAdapter: StorageAdapter = {
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  getItem: (key) => AsyncStorage.getItem(key),
  removeItem: (key) => AsyncStorage.removeItem(key),
  clear: () => AsyncStorage.clear(),
  getAllKeys: () => AsyncStorage.getAllKeys(),
  multiGet: (keys) => AsyncStorage.multiGet(keys),
  multiSet: (pairs) => AsyncStorage.multiSet(pairs),
  multiRemove: (keys) => AsyncStorage.multiRemove(keys),
};

export default asyncStorageAdapter;
