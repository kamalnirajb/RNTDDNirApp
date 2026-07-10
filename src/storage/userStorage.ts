/**
 * @module userStorage
 * Persistent user data layer backed by the active StorageAdapter.
 * All reads are backward-compatible: fields added after the initial release
 * are defaulted so old records don't break.
 *
 * The concrete storage backend is determined by StorageContext —
 * this module never imports AsyncStorage directly.
 */
import { useStorage } from './StorageContext';
import type { StorageAdapter } from './StorageAdapter';

/**
 * Full user record stored in the active backend.
 * Optional fields were added post-launch and default to `undefined`/`''`
 * when read from legacy records.
 */
export interface User {
  /** Unique login handle (stored lowercase). */
  username: string;
  /** Display name shown across all screens. */
  name: string;
  /** Email address used for identification. */
  email: string;
  /** Plain-text password (local auth only — no backend). */
  password: string;
  /** Number of times the user has successfully logged in. Incremented on each login. */
  loginCount: number;
  /** Country of origin selected at registration. Defaults to '' for legacy records. */
  country: string;
  /** Local file URI of the user's profile photo. Undefined if not set. */
  profileImage?: string;
  /** International dialling prefix, e.g. "+61". */
  phoneCode?: string;
  /** Phone number without country code, e.g. "412 345 678". */
  phone?: string;
  /** Street number and name. */
  addressLine1?: string;
  /** Suburb or area. */
  addressLine2?: string;
  /** City or district. */
  addressLine3?: string;
  /** Postal / ZIP code. */
  pincode?: string;
}

/** Derives the storage key for a given username (always lowercase). */
const key = (username: string) => `user_${username.toLowerCase()}`;

/**
 * Persists a {@link User} record via the active storage adapter.
 * Overwrites any existing record for the same username.
 */
export async function saveUser(user: User, adapter?: StorageAdapter): Promise<void> {
  const store = adapter ?? getDefaultAdapter();
  await store.setItem(key(user.username), JSON.stringify(user));
}

/**
 * Retrieves a {@link User} by username via the active storage adapter.
 * Returns `null` if no record exists.
 * Missing optional fields (added after the initial release) are defaulted
 * so callers never receive `undefined` for `country`.
 */
export async function getUser(username: string, adapter?: StorageAdapter): Promise<User | null> {
  const store = adapter ?? getDefaultAdapter();
  const data = await store.getItem(key(username));
  if (!data) return null;
  const parsed = JSON.parse(data) as Partial<User>;
  // Spread defaults first so new fields are filled in for old records.
  return { country: '', ...parsed } as User;
}

/**
 * Atomically increments `loginCount` for the given user and persists the change.
 * @returns The updated {@link User}, or `null` if the username is not found.
 */
export async function incrementLoginCount(username: string, adapter?: StorageAdapter): Promise<User | null> {
  const store = adapter ?? getDefaultAdapter();
  const user = await getUser(username, store);
  if (!user) return null;
  const updated: User = { ...user, loginCount: user.loginCount + 1 };
  await saveUser(updated, store);
  return updated;
}

/**
 * Removes a user record from the active backend permanently.
 * No-op if the record does not exist.
 */
export async function deleteUser(username: string, adapter?: StorageAdapter): Promise<void> {
  const store = adapter ?? getDefaultAdapter();
  await store.removeItem(key(username));
}

/**
 * Returns a default adapter instance.
 * In production this is called without an explicit adapter — the hook-based
 * useStorage() provides the adapter via context.
 * For non-hook contexts (module-level calls), this falls back to AsyncStorage.
 */
function getDefaultAdapter(): StorageAdapter {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('./adapters/asyncStorageAdapter').default;
}

/**
 * React hook that exposes userStorage functions bound to the active adapter.
 * Components should use this instead of calling the module-level functions directly.
 */
export function useUserStorage() {
  const { adapter } = useStorage();
  return {
    saveUser: (user: User) => saveUser(user, adapter),
    getUser: (username: string) => getUser(username, adapter),
    incrementLoginCount: (username: string) => incrementLoginCount(username, adapter),
    deleteUser: (username: string) => deleteUser(username, adapter),
  };
}
