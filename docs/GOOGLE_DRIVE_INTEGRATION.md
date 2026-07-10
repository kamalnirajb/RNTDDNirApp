# Google Drive Integration Guide

This document explains how to set up Google Drive as an encrypted cloud storage backend for the RNTDDNirApp.

---

## Overview

When the user selects **Google Drive (Encrypted)** as their storage backend:

1. The app authenticates the user via Google Sign-In
2. All user data is serialized as JSON
3. The JSON is encrypted with **AES-256** using `crypto-js`
4. The encrypted payload is stored as a single file (`rntddnirapp_data.enc`) in the user's Google Drive
5. On subsequent launches, the encrypted file is downloaded and decrypted into an in-memory cache

**Security model:**
- Data is encrypted client-side before upload — Google never sees plaintext
- The encryption key is derived from the user's account and stored locally (never sent to Drive)
- Offline changes are cached in memory and synced when connectivity returns

---

## Prerequisites

- **Google Cloud Console** account with billing enabled
- **Firebase** project (recommended for easier OAuth setup)
- Physical device or emulator with Google Play Services

---

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **Select a Project** → **New Project**
3. Name it (e.g. `RNTDDNirApp`) and click **Create**
4. Note the **Project ID** (e.g. `rntddnirapp-12345`)

---

## Step 2: Enable Google Drive API

1. In the Cloud Console, go to **APIs & Services** → **Library**
2. Search for **Google Drive API**
3. Click **Enable**

---

## Step 3: Configure OAuth Consent Screen

1. Go to **APIs & Services** → **OAuth consent screen**
2. Select **External** user type (unless you're in a Google Workspace org)
3. Fill in:
   - App name: `RNTDDNirApp`
   - User support email: your email
   - Developer contact: your email
4. Click **Save and Continue**
5. On **Scopes** page, add these scopes:
   - `https://www.googleapis.com/auth/drive.file`
   - `https://www.googleapis.com/auth/drive.appdata`
6. Click **Save and Continue**
7. On **Test users** page, add the Google accounts that will test the app
8. Click **Save and Continue**

---

## Step 4: Create OAuth 2.0 Credentials

### For Android:

1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth client ID**
3. Application type: **Android**
4. Package name: your app's package (e.g. `com.rntddnirapp`)
5. SHA-1 certificate fingerprint:
   ```sh
   # Debug keystore
   keytool -list -v -alias androiddebugkey -keystore ~/.android/debug.keystore -storepass android
   
   # Release keystore
   keytool -list -v -alias your-alias -keystore /path/to/your-release.keystore
   ```
6. Click **Create**
7. Note the **Client ID** (e.g. `123456789-abcdefg.apps.googleusercontent.com`)

### For iOS:

1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth client ID**
3. Application type: **iOS**
4. Bundle ID: your app's bundle ID (e.g. `com.rntddnirapp`)
5. Click **Create**

---

## Step 5: Install Dependencies

```sh
npm install @react-native-google-signin/google-signin
npm install react-native-google-drive-api-wrapper
npm install crypto-js
```

### iOS Setup

```sh
cd ios && bundle exec pod install && cd ..
```

### Android Setup

Add the `Client ID` to `android/app/src/main/res/values/strings.xml`:

```xml
<resources>
    <string name="server_client_id">YOUR_CLIENT_ID.apps.googleusercontent.com</string>
</resources>
```

---

## Step 6: Configure the App

### React Native Config (`.env`)

The Google Drive adapter reads credentials from `react-native-config`, same as the rest of the app.

Create or update `.env` in the project root:

```env
GOOGLE_DRIVE_CLIENT_ID=YOUR_CLIENT_ID.apps.googleusercontent.com
GOOGLE_DRIVE_SCOPES=https://www.googleapis.com/auth/drive.file
```

### Update `react-native-config` mock for tests

Edit `__mocks__/react-native-config.js`:

```js
module.exports = {
  COUNTRIES_API_URL: 'https://restcountries.com/v3.1/all?fields=name,cca2',
  ANNOUNCEMENT_API_URL: 'https://api.example.com/v1/announcement',
  GOOGLE_DRIVE_CLIENT_ID: 'mock-client-id.apps.googleusercontent.com',
  GOOGLE_DRIVE_SCOPES: 'https://www.googleapis.com/auth/drive.file',
};
```

---

## Step 7: Google Sign-In Configuration

In your app's entry point (e.g. `App.tsx` or a dedicated auth module):

```ts
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import Config from 'react-native-config';

GoogleSignin.configure({
  webClientId: Config.GOOGLE_DRIVE_CLIENT_ID,
  offlineAccess: true,
  scopes: [Config.GOOGLE_DRIVE_SCOPES],
});
```

---

## Step 8: Sign In Flow

```ts
import { GoogleSignin } from '@react-native-google-signin/google-signin';

async function signInToGoogle() {
  try {
    await GoogleSignin.hasPlayServices();
    const userInfo = await GoogleSignin.signIn();
    const tokens = await GoogleSignin.getTokens();
    return tokens.accessToken;
  } catch (error) {
    console.error('Google Sign-In failed:', error);
    throw error;
  }
}
```

---

## Step 9: Drive API Usage

The `react-native-google-drive-api-wrapper` library wraps the Google Drive REST API:

```ts
import GoogleDrive from 'react-native-google-drive-api-wrapper';

// Set the access token after sign-in
GoogleDrive.accessToken = accessToken;

// List files
const files = await GoogleDrive.files.list({
  q: "name = 'rntddnirapp_data.enc' and trashed = false",
  fields: 'files(id)',
});

// Download file content
if (files.files.length > 0) {
  const content = await GoogleDrive.files.get({
    fileId: files.files[0].id,
    alt: 'media',
  });
}

// Upload / update file
if (files.files.length > 0) {
  await GoogleDrive.files.update({
    fileId: files.files[0].id,
    body: encryptedData,
    mimeType: 'application/json',
  });
} else {
  await GoogleDrive.files.create({
    name: 'rntddnirapp_data.enc',
    mimeType: 'application/json',
    body: encryptedData,
  });
}
```

---

## Step 10: Encryption

Data is encrypted before upload using AES-256:

```ts
import CryptoJS from 'crypto-js';

// Encrypt
const plaintext = JSON.stringify(data);
const encrypted = CryptoJS.AES.encrypt(plaintext, encryptionKey).toString();

// Decrypt
const bytes = CryptoJS.AES.decrypt(encrypted, encryptionKey);
const decrypted = bytes.toString(CryptoJS.enc.Utf8);
const data = JSON.parse(decrypted);
```

---

## Step 11: App Permissions

### Android (`android/app/src/main/AndroidManifest.xml`)

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
```

### iOS (`ios/RNTDDNirApp/Info.plist`)

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleTypeRole</key>
    <string>Editor</string>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>com.googleusercontent.apps.YOUR_CLIENT_ID</string>
    </array>
  </dict>
</array>
```

---

## Testing

### Unit Tests

Storage adapter conformance is tested in `__tests__/storageAdapter.unit.test.ts`. It verifies that every adapter (`asyncStorageAdapter`, `mmkvAdapter`, `localDatabaseAdapter`) correctly implements all 8 `StorageAdapter` methods. The Google Drive adapter is excluded from the shared test suite because it requires authentication — it must be tested separately.

### Mocks

The Google Drive adapter's dependencies are mocked via:

- `__mocks__/@react-native-google-signin/google-signin.js` — mocks `GoogleSignin` and provides a fake `GoogleDrive.files` API
- `__mocks__/react-native-config.js` — provides mock client ID

The mock exports `{ GoogleSignin, GoogleDrive }` and can be required directly:

```ts
const { GoogleSignin, GoogleDrive } = require('@react-native-google-signin/google-signin');

GoogleSignin.signIn.mockResolvedValue({ user: { id: 'test-user' } });
GoogleSignin.getTokens.mockResolvedValue({ accessToken: 'mock-token' });

GoogleDrive.files.list.mockResolvedValue({ files: [] });
GoogleDrive.files.create.mockResolvedValue({ id: 'mock-file-id' });
```

### E2E Tests

For Detox tests, the Google Sign-In flow can be mocked or bypassed by choosing a local storage backend via the StorageSelectionScreen instead. The first-run picker lets you choose the backend at runtime.

---

## Troubleshooting

### `DEVELOPER_ERROR` on Android

- Ensure the SHA-1 fingerprint in Google Cloud Console matches your keystore
- Ensure `server_client_id` in `strings.xml` matches the Web Client ID (not Android Client ID)

### `SIGN_IN_REQUIRED` on iOS

- Ensure the `CFBundleURLSchemes` entry in `Info.plist` contains the reversed client ID
- Ensure the iOS Client ID is created in Google Cloud Console

### Offline Mode

The Google Drive adapter caches all data in memory. When offline:
- Reads return cached values (may be stale if another device updated)
- Writes succeed locally and sync when connectivity returns
- If the user kills the app while offline, unsynced changes are lost

### File Size Limits

Google Drive API has a default upload limit of **5 MB** per file. The app's data file is typically well under this limit. If you need larger files, use the [resumable upload API](https://developers.google.com/drive/api/guides/manage-uploads#resumable-upload).

---

## Architecture

The app uses a pluggable storage architecture with a common `StorageAdapter` interface:

```
App.tsx
  │
  └── <StorageProvider>                     ← wraps entire app (defined in StorageContext.tsx)
         │
         ├── StorageContext.tsx             ← React Context providing the active adapter
         │     └── useStorage() hook        → { adapter, storageType, ready, setStorageType }
         │
         ├── userStorage.ts                 ← useUserStorage() hook bound to active adapter
         │
         ├── StorageSelectionScreen.tsx     ← first-run picker
         │
         └── Adapters:
               ├── asyncStorageAdapter      (default)
               ├── mmkvAdapter              (fast, encrypted)
               ├── googleDriveAdapter       (cloud, AES-256)
               └── localDatabaseAdapter     (SQLite)

StorageAdapter interface (8 methods):
  setItem(key, value)       persist a string
  getItem(key)              retrieve a string (or null)
  removeItem(key)           delete a single key
  clear()                   remove all keys
  getAllKeys()              list all stored keys
  multiGet(keys)            batch-read multiple keys
  multiSet(pairs)           batch-write multiple pairs
  multiRemove(keys)         batch-delete multiple keys
```

All storage operations in the app go through the `StorageAdapter` interface. The concrete backend is determined by the user's choice on the `StorageSelectionScreen` and persisted via AsyncStorage (the only storage always available before the adapter is initialized).
