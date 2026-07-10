/**
 * @module StorageContext
 * React Context that provides the active StorageAdapter to the entire app.
 *
 * The StorageProvider:
 *   1. Reads the user's saved storage preference from AsyncStorage (always)
 *   2. Initializes the corresponding adapter
 *   3. Exposes { adapter, storageType, setStorageType } via useStorage()
 *
 * AsyncStorage is always used for the storage PREFERENCE itself,
 * because it must be available before any other adapter is initialized.
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StorageAdapter, StorageType } from './StorageAdapter';

const STORAGE_PREF_KEY = 'storage_backend_preference';

export interface StorageContextValue {
  /** The active storage adapter — all data operations go through this. */
  adapter: StorageAdapter;
  /** Which backend is currently active. */
  storageType: StorageType;
  /** Whether the adapter has been initialized (false while loading preference). */
  ready: boolean;
  /** Switches to a different storage backend and persists the choice. */
  setStorageType: (type: StorageType) => Promise<void>;
}

// Lazy-load adapters so only the selected one is instantiated
function loadAdapter(type: StorageType): StorageAdapter {
  switch (type) {
    case 'async-storage':
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('./adapters/asyncStorageAdapter').default;
    case 'mmkv':
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('./adapters/mmkvAdapter').default;
    case 'google-drive':
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('./adapters/googleDriveAdapter').default;
    case 'local-database':
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('./adapters/localDatabaseAdapter').default;
    default:
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('./adapters/asyncStorageAdapter').default;
  }
}

/** Fallback adapter used before the saved preference is loaded. */
import asyncStorageAdapter from './adapters/asyncStorageAdapter';

const StorageContext = createContext<StorageContextValue>({
  adapter: asyncStorageAdapter,
  storageType: 'async-storage',
  ready: false,
  setStorageType: async () => {},
});

export function StorageProvider({ children }: { children: React.ReactNode }) {
  const [storageType, setStorageTypeState] = useState<StorageType>('async-storage');
  const [adapter, setAdapter] = useState<StorageAdapter>(asyncStorageAdapter);
  const [ready, setReady] = useState(false);

  // On mount: load the saved preference from AsyncStorage (always available)
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_PREF_KEY).then(saved => {
      if (saved && isValidStorageType(saved)) {
        setStorageTypeState(saved);
        setAdapter(loadAdapter(saved));
      }
      setReady(true);
    });
  }, []);

  const setStorageType = useCallback(async (type: StorageType) => {
    await AsyncStorage.setItem(STORAGE_PREF_KEY, type);
    setStorageTypeState(type);
    setAdapter(loadAdapter(type));
  }, []);

  return (
    <StorageContext.Provider value={{ adapter, storageType, ready, setStorageType }}>
      {children}
    </StorageContext.Provider>
  );
}

export function useStorage(): StorageContextValue {
  return useContext(StorageContext);
}

function isValidStorageType(value: string): value is StorageType {
  return ['async-storage', 'mmkv', 'google-drive', 'local-database'].includes(value);
}
