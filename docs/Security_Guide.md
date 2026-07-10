# React Native Security Guide
## OWASP Mobile Top 10 + SSL Pinning + Interactive Training Screens

> This guide covers the security measures every production React Native app
> must implement, mapped to the OWASP Mobile Application Security Verification
> Standard (MASVS). Each section links to the corresponding training screen
> in the app.

---

## Table of Contents

1. [OWASP Mobile Top 10 Overview](#1-owasp-mobile-top-10-overview)
2. [M1 — Improper Platform Usage](#2-m1--improper-platform-usage)
3. [M3 — Insecure Communication — SSL Pinning](#3-m3--insecure-communication--ssl-pinning)
4. [M4 — Insufficient Authentication — Biometrics](#4-m4--insufficient-authentication--biometrics)
5. [M5 — Insufficient Cryptography — Encryption](#5-m5--insufficient-cryptography--encryption)
6. [M7 — Client Code Quality — Input Sanitization](#6-m7--client-code-quality--input-sanitization)
7. [M8 — Code Tampering — Device Security](#7-m8--code-tampering--device-security)
8. [M2 — Insecure Data Storage — Secure Storage](#8-m2--insecure-data-storage--secure-storage)
9. [Security Checklist](#9-security-checklist)
10. [Training Screens Navigation](#10-training-screens-navigation)

---

## 1. OWASP Mobile Top 10 Overview

```mermaid
flowchart TD
    OWASP[OWASP Mobile Top 10] --> M1[M1 Improper Platform Usage]
    OWASP --> M2[M2 Insecure Data Storage]
    OWASP --> M3[M3 Insecure Communication]
    OWASP --> M4[M4 Insufficient Authentication]
    OWASP --> M5[M5 Insufficient Cryptography]
    OWASP --> M6[M6 Insecure Authorization]
    OWASP --> M7[M7 Client Code Quality]
    OWASP --> M8[M8 Code Tampering]
    OWASP --> M9[M9 Reverse Engineering]
    OWASP --> M10[M10 Extraneous Functionality]

    style OWASP fill:#1E1B4B,color:#fff
    style M2 fill:#DC2626,color:#fff
    style M3 fill:#DC2626,color:#fff
    style M4 fill:#DC2626,color:#fff
    style M5 fill:#D97706,color:#fff
    style M7 fill:#D97706,color:#fff
    style M8 fill:#D97706,color:#fff
```

| Risk | Priority | Training Screen |
|---|---|---|
| M1 — Improper Platform Usage | High | — |
| M2 — Insecure Data Storage | Critical | SecureStorageScreen |
| M3 — Insecure Communication | Critical | SSLPinningScreen |
| M4 — Insufficient Authentication | Critical | BiometricScreen |
| M5 — Insufficient Cryptography | High | EncryptionScreen |
| M6 — Insecure Authorization | High | — |
| M7 — Client Code Quality | High | InputSanitizationScreen |
| M8 — Code Tampering | Medium | DeviceSecurityScreen |
| M9 — Reverse Engineering | Medium | — |
| M10 — Extraneous Functionality | Low | — |

---

## 2. M1 — Improper Platform Usage

Using React Native APIs correctly prevents exposing sensitive data through
platform-specific channels.

### Common violations

```ts
// ❌ Logging sensitive data — visible in adb logcat / Console
console.log('User token:', authToken);
console.log('User:', JSON.stringify(user));

// ❌ Clipboard contains sensitive data
Clipboard.setString(creditCardNumber);

// ❌ Screenshots capture sensitive screens
// (default behaviour on both platforms)
```

### Fixes

```ts
// ✅ Strip logs in production (babel-plugin-transform-remove-console)
// babel.config.js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  env: {
    production: {
      plugins: ['transform-remove-console'],
    },
  },
};

// ✅ Prevent screenshots on sensitive screens (Android)
// In your Activity or via react-native-screen-capture-prevention
import { Platform } from 'react-native';
import { preventScreenCapture, allowScreenCapture } from 'expo-screen-capture';

useEffect(() => {
  preventScreenCapture();
  return () => allowScreenCapture();
}, []);

// ✅ Mask sensitive fields in UI
<TextInput secureTextEntry={true} /> // passwords
<Text>{cardNumber.replace(/.(?=.{4})/g, '*')}</Text> // card masking
```

---

## 3. M3 — Insecure Communication — SSL Pinning

**Training screen:** `SSLPinningScreen`

### The threat

```mermaid
sequenceDiagram
    participant App
    participant Attacker as Attacker (MITM)
    participant Server

    Note over App,Server: Without SSL Pinning
    App->>Attacker: HTTPS request (trusts attacker cert)
    Attacker->>Server: Forwarded request
    Server->>Attacker: Response
    Attacker->>App: Modified response
    Note over Attacker: Reads all data

    Note over App,Server: With SSL Pinning
    App->>Attacker: HTTPS request
    Attacker->>App: Presents their cert
    App->>App: Cert hash != pinned hash
    App->>App: Connection REJECTED
```

### Implementation: react-native-ssl-pinning

```sh
npm install react-native-ssl-pinning
cd ios && pod install
```

```ts
// src/api/secureClient.ts
import { fetch } from 'react-native-ssl-pinning';

export async function secureFetch(url: string, options?: RequestInit) {
  return fetch(url, {
    ...options,
    sslPinning: {
      certs: [
        'sha256/AAAA...your-primary-cert-hash...AAAA=',
        'sha256/BBBB...your-backup-cert-hash...BBBB=',
      ],
    },
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
}
```

### Get the certificate hash

```sh
# Extract SHA-256 public key hash from your server
openssl s_client -connect api.yourserver.com:443 -servername api.yourserver.com \
  < /dev/null 2>/dev/null \
  | openssl x509 -pubkey -noout \
  | openssl pkey -pubin -outform der \
  | openssl dgst -sha256 -binary \
  | openssl enc -base64
```

### iOS: TrustKit (native alternative)

```sh
# Podfile
pod 'TrustKit'
```

```xml
<!-- ios/RNTDDNirApp/Info.plist -->
<key>TSKConfiguration</key>
<dict>
  <key>TSKSwizzleNetworkDelegates</key><true/>
  <key>TSKPinnedDomains</key>
  <dict>
    <key>api.yourserver.com</key>
    <dict>
      <key>TSKEnforcePinning</key><true/>
      <key>TSKIncludeSubdomains</key><true/>
      <key>TSKPublicKeyHashes</key>
      <array>
        <string>AAAA...primary-hash...=</string>
        <string>BBBB...backup-hash...=</string>
      </array>
    </dict>
  </dict>
</dict>
```

### Android: OkHttp CertificatePinner

```kotlin
// android/app/src/main/java/com/rntddnirapp/MainApplication.kt
val pinner = CertificatePinner.Builder()
  .add("api.yourserver.com", "sha256/AAAA...primary-hash...=")
  .add("api.yourserver.com", "sha256/BBBB...backup-hash...=")
  .build()

val client = OkHttpClient.Builder()
  .certificatePinner(pinner)
  .build()
```

### Disable pinning in debug builds

```ts
// src/api/secureClient.ts
import { fetch as pinnedFetch } from 'react-native-ssl-pinning';

export async function secureFetch(url: string, options?: RequestInit) {
  // Skip pinning in dev — Proxyman / Charles need to intercept
  if (__DEV__) {
    return globalThis.fetch(url, options);
  }
  return pinnedFetch(url, {
    ...options,
    sslPinning: { certs: ['sha256/AAAA...'] },
  });
}
```

### Certificate rotation strategy

```mermaid
flowchart LR
    A[Current cert pinned] --> B[3 months before expiry]
    B --> C[Add new cert hash to app\nDeploy app update]
    C --> D[Both hashes pinned\nOld and new]
    D --> E[Old cert expires]
    E --> F[Remove old hash\nDeploy app update]
    F --> G[Only new cert pinned]

    style A fill:#059669,color:#fff
    style D fill:#D97706,color:#fff
    style G fill:#059669,color:#fff
```

---

## 4. M4 — Insufficient Authentication — Biometrics

**Training screen:** `BiometricScreen`

### Installation

```sh
npm install react-native-biometrics
cd ios && pod install
```

### iOS permissions

```xml
<!-- ios/RNTDDNirApp/Info.plist -->
<key>NSFaceIDUsageDescription</key>
<string>Use Face ID to authenticate securely without a password</string>
```

### Android permissions

```xml
<!-- android/app/src/main/AndroidManifest.xml -->
<uses-permission android:name="android.permission.USE_BIOMETRIC" />
<uses-permission android:name="android.permission.USE_FINGERPRINT" />
```

### Pattern 1: Simple prompt (gate access to sensitive data)

```ts
// src/hooks/useBiometricAuth.ts
import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';

const rnBiometrics = new ReactNativeBiometrics();

export async function authenticateWithBiometrics(): Promise<boolean> {
  const { available, biometryType } = await rnBiometrics.isSensorAvailable();

  if (!available) return false;

  const { success } = await rnBiometrics.simplePrompt({
    promptMessage: 'Confirm your identity',
    cancelButtonText: 'Use password instead',
    fallbackPromptMessage: 'Enter device passcode',
  });

  return success;
}
```

### Pattern 2: Cryptographic signing (passwordless login)

```ts
// src/api/biometricAuth.ts
import ReactNativeBiometrics from 'react-native-biometrics';
import * as Keychain from 'react-native-keychain';

const rnBiometrics = new ReactNativeBiometrics();

// Step 1: Registration — generate key pair, send public key to server
export async function registerBiometricKey(userId: string) {
  const { publicKey } = await rnBiometrics.createKeys();
  await api.post('/auth/biometric/register', { userId, publicKey });
}

// Step 2: Login — sign server challenge with private key
export async function loginWithBiometrics(userId: string) {
  const { challenge } = await api.get(`/auth/biometric/challenge/${userId}`);

  const { success, signature } = await rnBiometrics.createSignature({
    promptMessage: 'Sign in with biometrics',
    payload: challenge,
  });

  if (!success || !signature) throw new Error('Biometric cancelled');

  const { token } = await api.post('/auth/biometric/verify', {
    userId,
    challenge,
    signature,
  });

  await Keychain.setGenericPassword('auth_token', token);
  return token;
}
```

---

## 5. M5 — Insufficient Cryptography — Encryption

**Training screen:** `EncryptionScreen`

### Installation

```sh
npm install crypto-js
npm install --save-dev @types/crypto-js
```

### AES-256 encryption for data at rest

```ts
// src/utils/encryption.ts
import CryptoJS from 'crypto-js';
import * as Keychain from 'react-native-keychain';

const SERVICE = 'encryption_key';

// Generate and store a random key on first launch
export async function getOrCreateEncryptionKey(): Promise<string> {
  const existing = await Keychain.getGenericPassword(SERVICE);
  if (existing) return existing.password;

  const newKey = CryptoJS.lib.WordArray.random(256 / 8).toString();
  await Keychain.setGenericPassword(SERVICE, newKey);
  return newKey;
}

export async function encrypt(plaintext: string): Promise<string> {
  const key = await getOrCreateEncryptionKey();
  return CryptoJS.AES.encrypt(plaintext, key).toString();
}

export async function decrypt(ciphertext: string): Promise<string> {
  const key = await getOrCreateEncryptionKey();
  const bytes = CryptoJS.AES.decrypt(ciphertext, key);
  return bytes.toString(CryptoJS.enc.Utf8);
}
```

### Using encrypted AsyncStorage

```ts
// src/storage/secureStorage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { encrypt, decrypt } from '../utils/encryption';

export async function setSecureItem(key: string, value: string): Promise<void> {
  const ciphertext = await encrypt(value);
  await AsyncStorage.setItem(key, ciphertext);
}

export async function getSecureItem(key: string): Promise<string | null> {
  const ciphertext = await AsyncStorage.getItem(key);
  if (!ciphertext) return null;
  return decrypt(ciphertext);
}
```

### What to use for passwords: PBKDF2

```ts
// Never store a password directly — derive a key from it
function hashPassword(password: string, salt: string): string {
  return CryptoJS.PBKDF2(password, salt, {
    keySize: 256 / 32,
    iterations: 10000,        // increase for more resistance to brute force
    hasher: CryptoJS.algo.SHA256,
  }).toString();
}

function verifyPassword(input: string, stored: string, salt: string): boolean {
  return hashPassword(input, salt) === stored;
}
```

---

## 6. M7 — Client Code Quality — Input Sanitization

**Training screen:** `InputSanitizationScreen`

No extra libraries needed — pure TypeScript.

### Core sanitization utilities

```ts
// src/utils/sanitize.ts

export function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, '');
}

export function escapeSql(input: string): string {
  return input.replace(/['";\\]/g, c => `\\${c}`);
}

// Allowlist approach — only permit known-safe characters
export function sanitizeUsername(input: string): string {
  return input.replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 50);
}

export function sanitizeEmail(input: string): string {
  return input.toLowerCase().trim().slice(0, 254);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function sanitizePhone(input: string): string {
  return input.replace(/[^0-9+\-() ]/g, '').slice(0, 20);
}

// General: strip HTML + escape SQL + trim
export function sanitizeInput(raw: string): string {
  return escapeSql(stripHtml(raw)).trim().slice(0, 1000);
}
```

### Form validation pattern

```ts
// src/hooks/useForm.ts
import { useState } from 'react';
import { sanitizeUsername, sanitizeEmail, isValidEmail } from '../utils/sanitize';

interface LoginForm {
  username: string;
  password: string;
}

interface ValidationErrors {
  username?: string;
  password?: string;
}

export function useLoginForm() {
  const [form, setForm] = useState<LoginForm>({ username: '', password: '' });
  const [errors, setErrors] = useState<ValidationErrors>({});

  const validate = (): boolean => {
    const newErrors: ValidationErrors = {};
    const clean = sanitizeUsername(form.username);

    if (!clean) newErrors.username = 'Username is required';
    else if (clean.length < 3) newErrors.username = 'Username must be at least 3 characters';

    if (!form.password) newErrors.password = 'Password is required';
    else if (form.password.length < 8) newErrors.password = 'Password must be at least 8 characters';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  return { form, setForm, errors, validate, sanitizedUsername: sanitizeUsername(form.username) };
}
```

---

## 7. M8 — Code Tampering — Device Security

**Training screen:** `DeviceSecurityScreen`

### Installation

```sh
npm install react-native-device-info react-native-jailmonkey
cd ios && pod install
```

### Startup security gate

```ts
// src/utils/deviceSecurity.ts
import DeviceInfo from 'react-native-device-info';
import JailMonkey from 'react-native-jailmonkey';

export interface SecurityReport {
  isSecure: boolean;
  isJailbroken: boolean;
  isEmulator: boolean;
  isDebugMode: boolean;
  canMockLocation: boolean;
  osVersion: string;
}

export async function checkDeviceSecurity(): Promise<SecurityReport> {
  const [isEmulator] = await Promise.all([
    DeviceInfo.isEmulator(),
  ]);

  const isJailbroken = JailMonkey.isJailBroken();
  const isDebugMode = JailMonkey.isDebuggedMode();
  const canMockLocation = JailMonkey.canMockLocation();

  const isSecure = !isJailbroken && !(isEmulator && !__DEV__);

  return {
    isSecure,
    isJailbroken,
    isEmulator,
    isDebugMode,
    canMockLocation,
    osVersion: DeviceInfo.getSystemVersion(),
  };
}
```

### Using it in App.tsx (startup gate)

```tsx
// App.tsx
import { checkDeviceSecurity } from './src/utils/deviceSecurity';

export default function App() {
  const [securityReport, setSecurityReport] = useState<SecurityReport | null>(null);

  useEffect(() => {
    checkDeviceSecurity().then(setSecurityReport);
  }, []);

  if (!securityReport) return <LoadingScreen />;

  if (securityReport.isJailbroken) {
    return <CompromisedDeviceScreen />;  // hard block
  }

  return <AppNavigator />;
}
```

---

## 8. M2 — Insecure Data Storage — Secure Storage

**Training screen:** `SecureStorageScreen`

### Installation

```sh
npm install react-native-keychain
cd ios && pod install
```

### Storage decision matrix

```mermaid
flowchart TD
    Q{Is the data sensitive?} -->|Yes| K[Keychain / Keystore]
    Q -->|No| A{Does it need to persist\nacross installs?}
    A -->|Yes| AS[AsyncStorage]
    A -->|No| MEM[In-memory / useState]

    K --> EX1[Auth tokens\nPasswords\nPrivate keys\nAPI secrets]
    AS --> EX2[User preferences\nLanguage setting\nCached responses\nApp state]
    MEM --> EX3[Temporary UI state\nForm inputs\nModal visibility]

    style K fill:#059669,color:#fff
    style AS fill:#4F46E5,color:#fff
    style MEM fill:#6B7280,color:#fff
```

### Keychain wrapper

```ts
// src/storage/keychainStorage.ts
import * as Keychain from 'react-native-keychain';

const DEFAULT_SERVICE = 'io.ml.tdd';

export async function saveSecret(key: string, value: string): Promise<void> {
  await Keychain.setGenericPassword(key, value, { service: key });
}

export async function getSecret(key: string): Promise<string | null> {
  const result = await Keychain.getGenericPassword({ service: key });
  return result ? result.password : null;
}

export async function deleteSecret(key: string): Promise<void> {
  await Keychain.resetGenericPassword({ service: key });
}

// Convenience: auth token
export const AuthToken = {
  save: (token: string) => saveSecret(`${DEFAULT_SERVICE}.auth_token`, token),
  get: () => getSecret(`${DEFAULT_SERVICE}.auth_token`),
  delete: () => deleteSecret(`${DEFAULT_SERVICE}.auth_token`),
};
```

---

## 9. Security Checklist

Use this before every production release.

### Authentication & Session

- [ ] Passwords hashed with PBKDF2 / bcrypt + salt (server-side)
- [ ] Auth tokens stored in Keychain (not AsyncStorage)
- [ ] Tokens expire and rotate on re-authentication
- [ ] Biometric fallback to device passcode (not app password)
- [ ] Session invalidated on logout — token deleted from Keychain

### Network

- [ ] All API calls use HTTPS — no HTTP in production
- [ ] Certificate pinning enabled for all API domains
- [ ] Two certificate hashes pinned (primary + backup)
- [ ] Pinning disabled in `__DEV__` builds for proxy debugging
- [ ] Certificate rotation plan documented

### Data Storage

- [ ] Auth tokens / API keys in Keychain — not AsyncStorage
- [ ] Sensitive fields encrypted before AsyncStorage (AES-256)
- [ ] Encryption key in Keychain — never hardcoded
- [ ] No sensitive data in console.log (removed via Babel plugin)
- [ ] No sensitive data in AsyncStorage in plain text

### Input Validation

- [ ] All text inputs sanitized (HTML stripped, length limited)
- [ ] Email validated with regex before sending to server
- [ ] Username allowlist applied (no special chars)
- [ ] Server validates all inputs independently of client

### Device & App Integrity

- [ ] Jailbreak / root detection at app startup
- [ ] Hard block or warning shown on compromised devices
- [ ] Debug mode blocked in production builds
- [ ] Screenshots prevented on sensitive screens (payments, auth)
- [ ] No hardcoded secrets in source code or committed `.env`

### Code Quality

- [ ] `console.log` removed in production (babel plugin)
- [ ] No commented-out debug code or test credentials
- [ ] ProGuard / R8 enabled for Android release builds
- [ ] Bitcode disabled (iOS) — reduces reverse engineering surface

---

## 10. Training Screens Navigation

All training screens are accessible after login via the 🔐 button in the Home screen header.

| Screen | OWASP | Description |
|---|---|---|
| `SecurityMenuScreen` | — | Central hub — lists all security topics |
| `SecureStorageScreen` | M2 — Insecure Data Storage | Keychain vs AsyncStorage |
| `BiometricScreen` | M4 — Insecure Authentication | Face ID and Touch ID |
| `EncryptionScreen` | M5 — Insufficient Cryptography | AES-256 with crypto-js |
| `InputSanitizationScreen` | M7 — Client Code Quality | XSS and injection prevention |
| `SSLPinningScreen` | M3 — Insecure Communication | Certificate pinning MITM demo |
| `DeviceSecurityScreen` | M8 — Code Tampering | Jailbreak and root detection |

```mermaid
flowchart TD
    HOME[Home Screen] -->|tap lock icon| SM[SecurityMenuScreen]
    SM --> SS[SecureStorageScreen\nM2 - Keychain vs AsyncStorage]
    SM --> BIO[BiometricScreen\nM4 - Face ID and Touch ID]
    SM --> INP[InputSanitizationScreen\nM7 - XSS and injection prevention]
    SM --> ENC[EncryptionScreen\nM5 - AES-256 with crypto-js]
    SM --> SSL[SSLPinningScreen\nM3 - Certificate pinning MITM demo]
    SM --> DEV[DeviceSecurityScreen\nM8 - Jailbreak and root detection]

    style HOME fill:#4F46E5,color:#fff
    style SM fill:#1E1B4B,color:#fff
    style SS fill:#059669,color:#fff
    style BIO fill:#059669,color:#fff
    style INP fill:#D97706,color:#fff
    style ENC fill:#D97706,color:#fff
    style SSL fill:#DC2626,color:#fff
    style DEV fill:#DC2626,color:#fff
```

### Adding a new security topic

1. Create `src/screens/security/NewTopicScreen.tsx`
2. Add the route to `RootStackParamList` in `src/navigation/AppNavigator.tsx`
3. Register a `<Stack.Screen>` in the security section of the navigator (look for the `{/* ── Security training screens ── */}` comment block)
4. Add the topic card to `TOPICS` array in `SecurityMenuScreen.tsx`
5. Write tests in `__tests__/security/NewTopicScreen.test.tsx`
