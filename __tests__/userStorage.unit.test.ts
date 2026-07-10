import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveUser, getUser, incrementLoginCount, deleteUser } from '../src/storage/userStorage';
import asyncStorageAdapter from '../src/storage/adapters/asyncStorageAdapter';

const mockUser = {
  username: 'johndoe',
  name: 'John Doe',
  email: 'john@example.com',
  password: 'secret123',
  loginCount: 0,
  country: 'Australia',
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('userStorage', () => {
  describe('saveUser / getUser', () => {
    it('saves and retrieves a user', async () => {
      await saveUser(mockUser, asyncStorageAdapter);
      const result = await getUser('johndoe', asyncStorageAdapter);
      expect(result).toEqual(mockUser);
    });

    it('returns null for unknown username', async () => {
      const result = await getUser('nobody', asyncStorageAdapter);
      expect(result).toBeNull();
    });

    it('is case-insensitive for username key', async () => {
      await saveUser({ ...mockUser, username: 'JohnDoe' }, asyncStorageAdapter);
      const result = await getUser('johndoe', asyncStorageAdapter);
      expect(result).not.toBeNull();
    });

    it('overwrites existing user on re-save', async () => {
      await saveUser(mockUser, asyncStorageAdapter);
      await saveUser({ ...mockUser, name: 'Jane Doe' }, asyncStorageAdapter);
      const result = await getUser('johndoe', asyncStorageAdapter);
      expect(result?.name).toBe('Jane Doe');
    });
  });

  describe('incrementLoginCount', () => {
    it('increments loginCount by 1', async () => {
      await saveUser(mockUser, asyncStorageAdapter);
      const updated = await incrementLoginCount('johndoe', asyncStorageAdapter);
      expect(updated?.loginCount).toBe(1);
    });

    it('persists the incremented count', async () => {
      await saveUser(mockUser, asyncStorageAdapter);
      await incrementLoginCount('johndoe', asyncStorageAdapter);
      await incrementLoginCount('johndoe', asyncStorageAdapter);
      const result = await getUser('johndoe', asyncStorageAdapter);
      expect(result?.loginCount).toBe(2);
    });

    it('returns null for unknown username', async () => {
      const result = await incrementLoginCount('nobody', asyncStorageAdapter);
      expect(result).toBeNull();
    });
  });

  describe('deleteUser', () => {
    it('removes the user from storage', async () => {
      await saveUser(mockUser, asyncStorageAdapter);
      await deleteUser('johndoe', asyncStorageAdapter);
      const result = await getUser('johndoe', asyncStorageAdapter);
      expect(result).toBeNull();
    });
  });

  describe('country field', () => {
    it('saves and retrieves the country field', async () => {
      await saveUser({ ...mockUser, country: 'Canada' }, asyncStorageAdapter);
      const result = await getUser('johndoe', asyncStorageAdapter);
      expect(result?.country).toBe('Canada');
    });

    it('returns empty string for country on legacy records that have no country field', async () => {
      // Simulate a record written before the country field was introduced
      // by storing raw JSON without the "country" key.
      const legacyRecord = {
        username: 'legacyuser',
        name: 'Legacy User',
        email: 'legacy@example.com',
        password: 'pass123',
        loginCount: 5,
        // NOTE: no "country" key
      };
      await AsyncStorage.setItem('user_legacyuser', JSON.stringify(legacyRecord));

      const result = await getUser('legacyuser', asyncStorageAdapter);
      expect(result).not.toBeNull();
      expect(result?.country).toBe('');
    });

    it('preserves an existing country value when incrementing login count', async () => {
      await saveUser({ ...mockUser, country: 'Zimbabwe' }, asyncStorageAdapter);
      const updated = await incrementLoginCount('johndoe', asyncStorageAdapter);
      expect(updated?.country).toBe('Zimbabwe');
    });
  });
});
