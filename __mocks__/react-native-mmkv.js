// In-memory mock for react-native-mmkv — replaces the native module in Jest

const store = {};

const MMKV = jest.fn().mockImplementation(() => ({
  set: jest.fn((key, value) => { store[key] = value; }),
  get: jest.fn(key => store[key] ?? undefined),
  getString: jest.fn(key => store[key] ?? undefined),
  getNumber: jest.fn(key => Number(store[key]) || 0),
  getBoolean: jest.fn(key => store[key] === 'true'),
  delete: jest.fn(key => { delete store[key]; }),
  contains: jest.fn(key => key in store),
  clearAll: jest.fn(() => { Object.keys(store).forEach(k => delete store[k]); }),
  getAllKeys: jest.fn(() => Object.keys(store)),
}));

module.exports = { MMKV };
