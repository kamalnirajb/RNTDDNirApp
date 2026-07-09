import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveUser, getUser, incrementLoginCount, deleteUser } from '../src/storage/userStorage';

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
      await saveUser(mockUser);
      const result = await getUser('johndoe');
      expect(result).toEqual(mockUser);
    });

    it('returns null for unknown username', async () => {
      const result = await getUser('nobody');
      expect(result).toBeNull();
    });

    it('is case-insensitive for username key', async () => {
      await saveUser({ ...mockUser, username: 'JohnDoe' });
      const result = await getUser('johndoe');
      expect(result).not.toBeNull();
    });

    it('overwrites existing user on re-save', async () => {
      await saveUser(mockUser);
      await saveUser({ ...mockUser, name: 'Jane Doe' });
      const result = await getUser('johndoe');
      expect(result?.name).toBe('Jane Doe');
    });
  });

  describe('incrementLoginCount', () => {
    it('increments loginCount by 1', async () => {
      await saveUser(mockUser);
      const updated = await incrementLoginCount('johndoe');
      expect(updated?.loginCount).toBe(1);
    });

    it('persists the incremented count', async () => {
      await saveUser(mockUser);
      await incrementLoginCount('johndoe');
      await incrementLoginCount('johndoe');
      const result = await getUser('johndoe');
      expect(result?.loginCount).toBe(2);
    });

    it('returns null for unknown username', async () => {
      const result = await incrementLoginCount('nobody');
      expect(result).toBeNull();
    });
  });

  describe('deleteUser', () => {
    it('removes the user from storage', async () => {
      await saveUser(mockUser);
      await deleteUser('johndoe');
      const result = await getUser('johndoe');
      expect(result).toBeNull();
    });
  });

  describe('country field', () => {
    it('saves and retrieves the country field', async () => {
      await saveUser({ ...mockUser, country: 'Canada' });
      const result = await getUser('johndoe');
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

      const result = await getUser('legacyuser');
      expect(result).not.toBeNull();
      expect(result?.country).toBe('');
    });

    it('preserves an existing country value when incrementing login count', async () => {
      await saveUser({ ...mockUser, country: 'Zimbabwe' });
      const updated = await incrementLoginCount('johndoe');
      expect(updated?.country).toBe('Zimbabwe');
    });
  });
});
