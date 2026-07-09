import AsyncStorage from '@react-native-async-storage/async-storage';

const storage = AsyncStorage as unknown as {
  setItem: (key: string, value: string) => Promise<void>;
  getItem: (key: string) => Promise<string | null>;
  removeItem: (key: string) => Promise<void>;
  clear: () => Promise<void>;
  getAllKeys: () => Promise<string[]>;
  multiGet: (keys: string[]) => Promise<[string, string | null][]>;
  multiSet: (pairs: [string, string][]) => Promise<void>;
  multiRemove: (keys: string[]) => Promise<void>;
};

describe('AsyncStorage mock contract', () => {
  beforeEach(async () => {
    await storage.clear();
  });

  it('setItem stores a string value', async () => {
    await storage.setItem('key1', 'value1');
    const result = await storage.getItem('key1');
    expect(result).toBe('value1');
  });

  it('getItem returns null for missing keys', async () => {
    const result = await storage.getItem('nonexistent');
    expect(result).toBeNull();
  });

  it('removeItem deletes a key', async () => {
    await storage.setItem('key1', 'value1');
    await storage.removeItem('key1');
    const result = await storage.getItem('key1');
    expect(result).toBeNull();
  });

  it('clear removes all keys', async () => {
    await storage.setItem('key1', 'value1');
    await storage.setItem('key2', 'value2');
    await storage.clear();
    expect(await storage.getItem('key1')).toBeNull();
    expect(await storage.getItem('key2')).toBeNull();
  });

  it('getAllKeys returns all stored keys', async () => {
    await storage.setItem('a', '1');
    await storage.setItem('b', '2');
    const keys = await storage.getAllKeys();
    expect(keys.sort()).toEqual(['a', 'b']);
  });

  it('multiGet returns key-value pairs', async () => {
    await storage.setItem('x', '10');
    await storage.setItem('y', '20');
    const pairs = await storage.multiGet(['x', 'y']);
    expect(pairs).toEqual([['x', '10'], ['y', '20']]);
  });

  it('multiSet stores multiple key-value pairs', async () => {
    await storage.multiSet([['a', '1'], ['b', '2']]);
    expect(await storage.getItem('a')).toBe('1');
    expect(await storage.getItem('b')).toBe('2');
  });

  it('multiRemove deletes multiple keys', async () => {
    await storage.multiSet([['a', '1'], ['b', '2'], ['c', '3']]);
    await storage.multiRemove(['a', 'c']);
    expect(await storage.getItem('a')).toBeNull();
    expect(await storage.getItem('b')).toBe('2');
    expect(await storage.getItem('c')).toBeNull();
  });
});
