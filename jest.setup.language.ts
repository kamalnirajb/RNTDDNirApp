/**
 * Global Jest setup — mock useLanguage and useStorage so all screen tests
 * get English by default and a working storage adapter without needing
 * LanguageProvider or StorageProvider wrappers.
 */
jest.mock('./src/context/LanguageContext', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { translations } = require('./src/localization/index');
  return {
    useLanguage: jest.fn(() => ({
      language: 'en',
      t: translations.en,
      isRTL: false,
      setLanguage: jest.fn(),
    })),
    LanguageProvider: ({ children }) => children,
  };
});

jest.mock('./src/storage/StorageContext', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const AsyncStorage = require('@react-native-async-storage/async-storage').default;
  const defaultAdapter = {
    setItem: (k, v) => AsyncStorage.setItem(k, v),
    getItem: (k) => AsyncStorage.getItem(k),
    removeItem: (k) => AsyncStorage.removeItem(k),
    clear: () => AsyncStorage.clear(),
    getAllKeys: () => AsyncStorage.getAllKeys(),
    multiGet: (keys) => AsyncStorage.multiGet(keys),
    multiSet: (pairs) => AsyncStorage.multiSet(pairs),
    multiRemove: (keys) => AsyncStorage.multiRemove(keys),
  };
  return {
    useStorage: jest.fn(() => ({
      adapter: defaultAdapter,
      storageType: 'async-storage',
      ready: true,
      setStorageType: jest.fn(),
    })),
    StorageProvider: ({ children }) => children,
  };
});
