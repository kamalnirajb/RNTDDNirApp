/**
 * @module googleDriveAdapter
 * StorageAdapter implementation backed by Google Drive (encrypted).
 *
 * Data is serialized as JSON, encrypted with AES-256 via crypto-js,
 * and stored as a single file in the user's Google Drive.
 *
 * Install:
 *   npm install @react-native-google-signin/google-signin
 *   npm install react-native-google-drive-api-wrapper
 *   npm install crypto-js (already present)
 *
 * See docs/GOOGLE_DRIVE_INTEGRATION.md for full setup instructions.
 */
import type { StorageAdapter } from '../StorageAdapter';

// In-memory cache — after the first full load, reads come from cache
// and writes go to both cache and Drive.
let cache: Record<string, string> = {};
let initialized = false;
let encryptionKey = '';

const FILE_NAME = 'rntddnirapp_data.enc';
const MIME_TYPE = 'application/json';

/**
 * Initializes the adapter by downloading the encrypted data file from Drive.
 * Must be called once after Google Sign-In succeeds, before any get/set calls.
 */
export async function initGoogleDriveAdapter(encryptionKeyInput: string): Promise<void> {
  encryptionKey = encryptionKeyInput;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const CryptoJS = require('crypto-js');

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const googleDrive = require('react-native-google-drive-api-wrapper').default;
    const accessToken = googleDrive.accessToken;
    if (!accessToken) throw new Error('Not signed in to Google Drive');

    const fileList = await googleDrive.files.list({
      q: `name = '${FILE_NAME}' and trashed = false`,
      fields: 'files(id)',
    });

    if (fileList.files && fileList.files.length > 0) {
      const fileId = fileList.files[0].id;
      const base64 = await googleDrive.files.get({ fileId, alt: 'media' });
      const decrypted = CryptoJS.AES.decrypt(base64, encryptionKey).toString(CryptoJS.enc.Utf8);
      cache = JSON.parse(decrypted || '{}');
    } else {
      cache = {};
    }
  } catch {
    // Offline or not signed in — start with empty cache
    cache = {};
  }
  initialized = true;
}

/** Saves the entire cache as an encrypted file to Google Drive. */
async function persistToDrive(): Promise<void> {
  if (!initialized) return;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const CryptoJS = require('crypto-js');

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const googleDrive = require('react-native-google-drive-api-wrapper').default;
    const encrypted = CryptoJS.AES.encrypt(JSON.stringify(cache), encryptionKey).toString();

    // Check if file exists
    const fileList = await googleDrive.files.list({
      q: `name = '${FILE_NAME}' and trashed = false`,
      fields: 'files(id)',
    });

    if (fileList.files && fileList.files.length > 0) {
      await googleDrive.files.update({
        fileId: fileList.files[0].id,
        body: encrypted,
        mimeType: MIME_TYPE,
      });
    } else {
      await googleDrive.files.create({
        name: FILE_NAME,
        mimeType: MIME_TYPE,
        body: encrypted,
      });
    }
  } catch {
    // Offline — data is preserved in cache and will sync when online
  }
}

const googleDriveAdapter: StorageAdapter = {
  setItem: async (key, value) => {
    cache[key] = value;
    await persistToDrive();
  },

  getItem: async (key) => {
    return cache[key] ?? null;
  },

  removeItem: async (key) => {
    delete cache[key];
    await persistToDrive();
  },

  clear: async () => {
    cache = {};
    await persistToDrive();
  },

  getAllKeys: async () => {
    return Object.keys(cache);
  },

  multiGet: async (keys) => {
    return keys.map(k => [k, cache[k] ?? null]);
  },

  multiSet: async (pairs) => {
    pairs.forEach(([k, v]) => { cache[k] = v; });
    await persistToDrive();
  },

  multiRemove: async (keys) => {
    keys.forEach(k => delete cache[k]);
    await persistToDrive();
  },
};

export default googleDriveAdapter;
