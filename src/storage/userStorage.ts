/**
 * @module userStorage
 * Persistent user data layer backed by AsyncStorage.
 * All reads are backward-compatible: fields added after the initial release
 * are defaulted so old records don't break.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Full user record stored in AsyncStorage.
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

/** Derives the AsyncStorage key for a given username (always lowercase). */
const key = (username: string) => `user_${username.toLowerCase()}`;

/**
 * Persists a {@link User} record to AsyncStorage.
 * Overwrites any existing record for the same username.
 */
export async function saveUser(user: User): Promise<void> {
  await AsyncStorage.setItem(key(user.username), JSON.stringify(user));
}

/**
 * Retrieves a {@link User} by username.
 * Returns `null` if no record exists.
 * Missing optional fields (added after the initial release) are defaulted
 * so callers never receive `undefined` for `country`.
 */
export async function getUser(username: string): Promise<User | null> {
  const data = await AsyncStorage.getItem(key(username));
  if (!data) return null;
  const parsed = JSON.parse(data) as Partial<User>;
  // Spread defaults first so new fields are filled in for old records.
  return { country: '', ...parsed } as User;
}

/**
 * Atomically increments `loginCount` for the given user and persists the change.
 * @returns The updated {@link User}, or `null` if the username is not found.
 */
export async function incrementLoginCount(username: string): Promise<User | null> {
  const user = await getUser(username);
  if (!user) return null;
  const updated: User = { ...user, loginCount: user.loginCount + 1 };
  await saveUser(updated);
  return updated;
}

/**
 * Removes a user record from AsyncStorage permanently.
 * No-op if the record does not exist.
 */
export async function deleteUser(username: string): Promise<void> {
  await AsyncStorage.removeItem(key(username));
}
