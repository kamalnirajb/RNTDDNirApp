# Testing Setup Guide — React Native (No Expo)

> How to add a professional TDD testing stack to an existing React Native app from zero.  
> Covers Jest · React Native Testing Library · MSW · TypeScript · native module mocks.

---

## Table of Contents

1. [Why This Stack](#1-why-this-stack)
2. [Testing Trophy for React Native](#2-testing-trophy-for-react-native)
3. [Prerequisites](#3-prerequisites)
4. [Step 1 — Install Packages](#4-step-1--install-packages)
5. [Step 2 — Configure Jest](#5-step-2--configure-jest)
6. [Step 3 — Fix ESM / CJS Conflicts](#6-step-3--fix-esm--cjs-conflicts)
7. [Step 4 — Global Test Setup Files](#7-step-4--global-test-setup-files)
8. [Step 5 — Mock Native Modules](#8-step-5--mock-native-modules)
9. [Step 6 — Write Your First Tests](#9-step-6--write-your-first-tests)
10. [Step 7 — Add npm Scripts](#10-step-7--add-npm-scripts)
11. [Step 8 — CI Integration](#11-step-8--ci-integration)
12. [Common Errors & Fixes](#12-common-errors--fixes)
13. [Quick Reference](#13-quick-reference)

---

## 1. Why This Stack

```mermaid
flowchart LR
    A[Jest\nTest runner\nAssertions\nMocking] --> D[Your Tests]
    B[React Native\nTesting Library\nRender + interact\nwith components] --> D
    C[MSW v2\nMock Service Worker\nIntercepts fetch\nat network layer] --> D
    D --> E([Fast · Reliable\nNo device needed\nClose to real behavior])

    style A fill:#C21325,color:#fff
    style B fill:#E33D6F,color:#fff
    style C fill:#FF6A33,color:#fff
    style E fill:#27AE60,color:#fff
```

| Tool | Role | Why not the alternative? |
|---|---|---|
| **Jest** | Test runner, assertions, mocking | Built into `@react-native/jest-preset` — zero extra config |
| **React Native Testing Library (RNTL)** | Render + interact with components | Tests user behaviour, not implementation details. Replaces `react-test-renderer` raw API |
| **MSW v2** | Intercept HTTP at the network layer | No module mocking of `fetch` — tests run against real fetch logic |
| **`@testing-library/jest-native`** | Extra matchers (`toBeVisible`, `toHaveText`, etc.) | Makes assertions readable |

---

## 2. Testing Trophy for React Native

This project uses a **Testing Trophy** model instead of a traditional pyramid. The trophy emphasizes that **component and integration tests provide the highest confidence**, while unit tests form a solid foundation. Mock tests verify contracts between layers.

For the full breakdown of each level, see [Test_Levels_Training_Guide.md](Test_Levels_Training_Guide.md).

```mermaid
flowchart TD
    E2E["🔭 Level 5 — End-to-End Tests\nFull app on device/emulator\nDetox · slowest · fewest\n~5% of test budget"]
    INT["🔗 Level 2 — Integration Tests\nMultiple modules together\nMSW + real code\n~20% of test budget"]
    COMP["🖥 Level 3 — Component Tests\nScreens with RNTL\nUser interactions\n~40% of test budget"]
    MOCK["🎭 Level 4 — Mock Tests\nContract verification\nMock behaviour checks\n~10% of test budget"]
    UNIT["⚡ Level 1 — Unit Tests\nPure functions · utilities\nStorage helpers · formatters\n~25% of test budget"]

    UNIT --> COMP --> INT --> E2E
    MOCK -.->|supports| INT
    MOCK -.->|supports| COMP

    style UNIT fill:#059669,color:#fff
    style COMP fill:#4F46E5,color:#fff
    style INT fill:#0891B2,color:#fff
    style MOCK fill:#7C3AED,color:#fff
    style E2E fill:#DC2626,color:#fff
```

| Level | What it tests | Tools | Speed | Typical Count |
|---|---|---|---|---|
| **Level 1 — Unit** | Single function in isolation | Jest | ~1ms | Many |
| **Level 2 — Integration** | Multiple modules working together (API + network) | Jest + MSW | ~50ms | Some |
| **Level 3 — Component** | UI screens from user's perspective | Jest + RNTL | ~100ms | Many |
| **Level 4 — Mock** | Contract between layers, mock behaviour | Jest | ~5ms | Targeted |
| **Level 5 — E2E** | Full app on real device/emulator | Detox / Maestro | ~30s | Fewest |

---

## 3. Prerequisites

- React Native project created with `react-native init` (bare, no Expo)
- Node.js 18+ (22+ recommended)
- TypeScript already configured (strongly recommended)
- Existing `babel.config.js` (comes with every RN project)

Check your RN version — it affects which package versions to install:

```sh
npx react-native --version
node --version
```

---

## 4. Step 1 — Install Packages

Install everything as dev dependencies — none of these ship in your production app.

```sh
npm install --save-dev \
  jest \
  @types/jest \
  @react-native/jest-preset \
  react-test-renderer \
  @types/react-test-renderer \
  @testing-library/react-native \
  @testing-library/jest-native \
  msw \
  detox
```

### Version reference (React Native 0.73 – 0.86)

| Package | Recommended version | Notes |
|---|---|---|
| `jest` | `^29.6` | v29 is required by `@react-native/jest-preset` |
| `@react-native/jest-preset` | match your RN version | e.g. `0.86.0` for RN 0.86 |
| `react-test-renderer` | match your `react` version | e.g. `19.2.3` for React 19 |
| `@testing-library/react-native` | `^13.x` | RNTL v13 for React 19 |
| `@testing-library/jest-native` | `^5.4` | Custom matchers |
| `msw` | `^2.x` | v2 has the Node adapter needed for Jest |
| `detox` | `^20.x` | E2E testing on real devices/emulators |

> **Important:** `react-test-renderer` must be the **exact same version** as `react` in your `dependencies`. Mismatches cause cryptic hook errors.

---

## 5. Step 2 — Configure Jest

Create `jest.config.js` in the project root (next to `package.json`):

```js
// jest.config.js
module.exports = {
  // The @react-native/jest-preset configures:
  //   - Babel transform via babel-jest
  //   - React Native module mocks (Animated, Platform, etc.)
  //   - testEnvironment: 'node'
  preset: '@react-native/jest-preset',

  // Files that run after the test framework is installed.
  // Order matters: jest-native matchers must load before any test file.
  // jest.setup.language.ts mocks useLanguage + useStorage globally.
  setupFilesAfterEnv: [
    '@testing-library/jest-native/extend-expect',
    '<rootDir>/jest.setup.language.ts',
  ],

  // Tell Babel to transform ESM packages that Jest can't handle natively.
  // Extend this list whenever you add a package that ships ESM-only.
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|' +
    'react-native-gesture-handler|react-native-reanimated|' +
    'react-native-safe-area-context|react-native-screens|' +
    '@react-native-async-storage|react-native-image-picker|' +
    'react-native-mmkv|msw|rettime|@open-draft|@mswjs|until-async)/)',
  ],

  // Transform .mjs files too (rettime and @open-draft/deferred-promise
  // ship exclusively as .mjs and would otherwise be skipped by babel-jest).
  transform: {
    '^.+\\.(js|ts|tsx|mjs)$': 'babel-jest',
  },

  // Ignore e2e folder (Detox tests run separately)
  testPathIgnorePatterns: ['/node_modules/', '/e2e/'],

  // Custom resolver to strip "react-native" export condition from MSW
  resolver: '<rootDir>/jest.resolver.js',

  // Map native modules that can't run in Node to manual mocks
  moduleNameMapper: {
    'react-native-gesture-handler':
      '<rootDir>/__mocks__/react-native-gesture-handler.js',
    'react-native-config':
      '<rootDir>/__mocks__/react-native-config.js',
    'react-native-mmkv':
      '<rootDir>/__mocks__/react-native-mmkv.js',
    'react-native-sqlite-storage':
      '<rootDir>/__mocks__/react-native-sqlite-storage.js',
    '@react-native-google-signin/google-signin':
      '<rootDir>/__mocks__/@react-native-google-signin/google-signin.js',
    // msw/node has "react-native": null in its subpath exports, which prevents
    // resolution under the RN Haste environment. Map it directly to the CJS build.
    '^msw/node$':
      '<rootDir>/node_modules/msw/lib/node/index.js',
  },
};
```

---

## 6. Step 3 — Fix ESM / CJS Conflicts

React Native's Jest environment uses CommonJS. Some packages (MSW, and its dependencies) ship as ES Modules. This causes `SyntaxError: Cannot use import statement outside a module`.

**Two-part fix:**

### Part A — Custom resolver (`jest.resolver.js`)

Create `jest.resolver.js` in the project root:

```js
// jest.resolver.js
'use strict';

/**
 * Strips the "react-native" export condition from MSW's package.json
 * so Jest uses the CJS build instead of the ESM one.
 */
module.exports = (modulePath, options) => {
  const originalPackageFilter = options.packageFilter;

  return options.defaultResolver(modulePath, {
    ...options,
    packageFilter: pkg => {
      const filteredPkg = originalPackageFilter
        ? originalPackageFilter(pkg)
        : pkg;

      if (filteredPkg.name === 'msw' && filteredPkg.exports) {
        const patchedExports = {};
        for (const [key, value] of Object.entries(filteredPkg.exports)) {
          if (value && typeof value === 'object' && 'react-native' in value) {
            const { 'react-native': _rn, ...rest } = value;
            patchedExports[key] = rest;
          } else {
            patchedExports[key] = value;
          }
        }
        return { ...filteredPkg, exports: patchedExports };
      }

      return filteredPkg;
    },
  });
};
```

Then reference it in `jest.config.js`:

```js
module.exports = {
  // ... existing config
  resolver: '<rootDir>/jest.resolver.js',
  moduleNameMapper: {
    // Direct msw/node to its CJS build (RN preset intercepts the subpath otherwise)
    '^msw/node$': '<rootDir>/node_modules/msw/lib/node/index.js',
  },
};
```

### Part B — Include MSW in `transformIgnorePatterns`

Already included in the `transformIgnorePatterns` list in Step 2. Confirm `msw`, `rettime`, `@open-draft`, `@mswjs`, and `until-async` are all listed.

---

## 7. Step 4 — Global Test Setup Files

These files run before every test in every suite. This project uses two setup files.

### `jest.setup.language.ts` — Mock Language + Storage Contexts

This is the **primary setup file** loaded via `setupFilesAfterEnv`. It mocks `useLanguage` and `useStorage` so all screen tests get English by default and a working storage adapter without needing Provider wrappers.

```ts
// jest.setup.language.ts
/**
 * Global Jest setup — mock useLanguage and useStorage so all screen tests
 * get English by default and a working storage adapter without needing
 * LanguageProvider or StorageProvider wrappers.
 */
jest.mock('./src/context/LanguageContext', () => {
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
  const AsyncStorage =
    require('@react-native-async-storage/async-storage').default;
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
```

> **Why this matters:** Without this setup, every component test would need to wrap its render in `<LanguageProvider>` and `<StorageProvider>`. This file eliminates that boilerplate.

### `jest.setup.msw.ts` — Shared MSW server (optional global approach)

Use this if you want a single MSW server shared across all suites. Alternatively, create a local server per test file (shown in Step 6).

```ts
// jest.setup.msw.ts
import { setupServer } from 'msw/node';

export const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));
afterEach(() => server.resetHandlers());   // reset per-test handlers
afterAll(() => server.close());
```

To use globally, add to `jest.config.js`:

```js
setupFilesAfterEnv: [
  '@testing-library/jest-native/extend-expect',
  '<rootDir>/jest.setup.language.ts',
  '<rootDir>/jest.setup.msw.ts',
],
```

---

## 8. Step 5 — Mock Native Modules

Native modules (camera, storage, biometrics, etc.) have no JavaScript implementation — they call into Objective-C / Java. Jest runs in Node, so they throw `NativeModule ... is null`. You must mock them.

### Directory structure

```
__mocks__/
├── @react-native-async-storage/
│   └── async-storage.js      ← auto-discovered by Jest
├── @react-native-google-signin/
│   └── google-signin.js      ← Google Sign-In + Google Drive mock
├── react-native-gesture-handler.js
├── react-native-image-picker.js
├── react-native-config.js
├── react-native-mmkv.js      ← MMKV key-value storage mock
└── react-native-sqlite-storage.js  ← SQLite database mock
```

The `__mocks__/` folder goes at the **project root** (same level as `package.json`).

---

### Mock: AsyncStorage

```js
// __mocks__/@react-native-async-storage/async-storage.js
const store = {};

const AsyncStorage = {
  setItem: jest.fn((key, value) => {
    store[key] = value;
    return Promise.resolve();
  }),
  getItem: jest.fn(key => Promise.resolve(store[key] ?? null)),
  removeItem: jest.fn(key => {
    delete store[key];
    return Promise.resolve();
  }),
  clear: jest.fn(() => {
    Object.keys(store).forEach(k => delete store[k]);
    return Promise.resolve();
  }),
  getAllKeys: jest.fn(() => Promise.resolve(Object.keys(store))),
  multiGet: jest.fn(keys =>
    Promise.resolve(keys.map(k => [k, store[k] ?? null])),
  ),
  multiSet: jest.fn(pairs => {
    pairs.forEach(([k, v]) => { store[k] = v; });
    return Promise.resolve();
  }),
  multiRemove: jest.fn(keys => {
    keys.forEach(k => delete store[k]);
    return Promise.resolve();
  }),
};

export default AsyncStorage;
```

> **Key design:** uses a real in-memory `store` object, so `setItem` + `getItem` actually work together in tests. Call `AsyncStorage.clear()` in `beforeEach` to isolate each test.

---

### Mock: react-native-gesture-handler

```js
// __mocks__/react-native-gesture-handler.js
export const GestureHandlerRootView = ({ children }) => children;
export const Swipeable = 'Swipeable';
export const DrawerLayout = 'DrawerLayout';
export const State = {};
export const PanGestureHandler = 'PanGestureHandler';
export const TapGestureHandler = 'TapGestureHandler';
export const FlingGestureHandler = 'FlingGestureHandler';
export const ForceTouchGestureHandler = 'ForceTouchGestureHandler';
export const LongPressGestureHandler = 'LongPressGestureHandler';
export const NativeViewGestureHandler = 'NativeViewGestureHandler';
export const PinchGestureHandler = 'PinchGestureHandler';
export const RotationGestureHandler = 'RotationGestureHandler';
export const ScrollView = 'ScrollView';
export const Slider = 'Slider';
export const Switch = 'Switch';
export const TextInput = 'TextInput';
export const ToolbarAndroid = 'ToolbarAndroid';
export const ViewPagerAndroid = 'ViewPagerAndroid';
export const DrawerLayoutAndroid = 'DrawerLayoutAndroid';
export const WebView = 'WebView';
export const NativeModules = {};
export const RawButton = 'RawButton';
export const BaseButton = 'BaseButton';
export const RectButton = 'RectButton';
export const BorderlessButton = 'BorderlessButton';
export const FlatList = 'FlatList';
export const gestureHandlerRootHOC = fn => fn;
export const Directions = {};
export const Gesture = { Tap: () => ({ onStart: () => ({}) }), Pan: () => ({}) };
export const GestureDetector = ({ children }) => children;
```

---

### Mock: react-native-image-picker

```js
// __mocks__/react-native-image-picker.js
export const launchCamera = jest.fn();
export const launchImageLibrary = jest.fn();
```

---

### Mock: react-native-config

```js
// __mocks__/react-native-config.js
export default {
  COUNTRIES_API_URL: 'https://restcountries.com/v3.1/all?fields=name,cca2',
  ANNOUNCEMENT_API_URL: 'https://api.example.com/v1/announcement',
};
```

---

### Mock: react-native-mmkv

In-memory mock for the MMKV key-value storage library:

```js
// __mocks__/react-native-mmkv.js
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
```

---

### Mock: react-native-sqlite-storage

In-memory mock for SQLite operations — simulates key-value store behaviour via SQL:

```js
// __mocks__/react-native-sqlite-storage.js
let store = {};

const mockTx = {
  executeSql: jest.fn((sql, params, success) => {
    const result = { rows: { length: 0, item: (i) => ({}) } };

    if (sql.includes('INSERT OR REPLACE')) {
      const key = params[0];
      const value = params[1];
      store[key] = value;
      success?.(mockTx, result);
    } else if (sql.includes('SELECT') && sql.includes('WHERE key = ?')) {
      const key = params[0];
      if (key in store) {
        result.rows = {
          length: 1,
          item: () => ({ value: store[key] }),
        };
      }
      success?.(mockTx, result);
    } else if (sql.includes('SELECT key FROM kv_store')) {
      const keys = Object.keys(store);
      result.rows = {
        length: keys.length,
        item: (i) => ({ key: keys[i] }),
      };
      success?.(mockTx, result);
    } else if (sql.includes('SELECT key, value FROM')) {
      const pairs = Object.entries(store);
      result.rows = {
        length: pairs.length,
        item: (i) => ({ key: pairs[i][0], value: pairs[i][1] }),
      };
      success?.(mockTx, result);
    } else if (sql.includes('DELETE')) {
      if (sql.includes('WHERE key IN')) {
        params.forEach(k => { delete store[k]; });
      } else if (sql.includes('WHERE key = ?')) {
        delete store[params[0]];
      } else {
        store = {};
      }
      success?.(mockTx, result);
    } else if (sql.includes('CREATE TABLE')) {
      success?.(mockTx, result);
    }
  }),
};

const db = {
  transaction: jest.fn((callback) => callback(mockTx)),
};

module.exports = {
  default: {
    openDatabase: jest.fn(() => db),
    clearStore: jest.fn(() => { store = {}; }),
  },
  openDatabase: jest.fn(() => db),
};
```

---

### Mock: @react-native-google-signin/google-signin

In-memory mock for Google Sign-In and Google Drive APIs:

```js
// __mocks__/@react-native-google-signin/google-signin.js
const GoogleSignin = {
  signIn: jest.fn().mockResolvedValue({
    user: { id: 'mock-user-id', name: 'Mock User', email: 'mock@test.com' },
  }),
  signOut: jest.fn().mockResolvedValue(undefined),
  isSignedIn: jest.fn().mockResolvedValue(false),
  getTokens: jest.fn().mockResolvedValue({
    accessToken: 'mock-access-token',
    idToken: 'mock-id-token',
  }),
  hasPlayServices: jest.fn().mockResolvedValue(true),
  configure: jest.fn(),
  addScopes: jest.fn().mockReturnThis(),
  signInSilently: jest.fn().mockResolvedValue({
    user: { id: 'mock-user-id' },
  }),
};

const GoogleDrive = {
  accessToken: null,
  files: {
    list: jest.fn().mockResolvedValue({ files: [] }),
    get: jest.fn().mockResolvedValue(''),
    create: jest.fn().mockResolvedValue({ id: 'mock-file-id' }),
    update: jest.fn().mockResolvedValue({ id: 'mock-file-id' }),
  },
};

module.exports = { GoogleSignin, GoogleDrive };
```

---

### Mock: react-navigation (in-test, not file-based)

Navigation mocks are usually done per-test-file because each screen gets different navigation props:

```ts
// Inside a screen test file
jest.mock('@react-navigation/native-stack');   // neutralises native bits

const mockNavigate = jest.fn();
const mockReset = jest.fn();
const mockGoBack = jest.fn();
const navigation: any = { navigate: mockNavigate, reset: mockReset, goBack: mockGoBack };
const route: any = { params: { username: 'testuser' } };
```

### Mock: useFocusEffect (when testing screens that use it)

```ts
// Inside test files for screens that call useFocusEffect
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useFocusEffect: (cb: () => (() => void) | void) => {
      React.useEffect(() => cb(), []); // eslint-disable-line react-hooks/exhaustive-deps
    },
  };
});
```

> This makes `useFocusEffect` behave like `useEffect(cb, [])` — fires once on mount, which is the correct behaviour in unit tests that have no Navigator.

---

## 9. Step 6 — Write Your First Tests

### Folder structure

```
__tests__/
├── userStorage.unit.test.ts          ← Level 1: unit tests
├── countriesApi.integration.test.ts  ← Level 2: integration tests (MSW)
├── LoginScreen.component.test.tsx    ← Level 3: component tests (RNTL)
├── asyncStorage.mock.test.ts         ← Level 4: mock tests
└── e2e/                              ← Level 5: E2E tests (Detox)
```

---

### Level 1: Unit Test (pure function)

```ts
// __tests__/userStorage.unit.test.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveUser, getUser } from '../src/storage/userStorage';

const mockUser = {
  username: 'johndoe',
  name: 'John Doe',
  email: 'john@example.com',
};

// Clear storage before each test — tests must be independent
beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('userStorage', () => {
  it('saves and retrieves a user', async () => {
    // ARRANGE
    await saveUser(mockUser);

    // ACT
    const result = await getUser('johndoe');

    // ASSERT
    expect(result).toEqual(mockUser);
  });

  it('returns null for an unknown username', async () => {
    const result = await getUser('nobody');
    expect(result).toBeNull();
  });
});
```

---

### Level 2: Integration Test (MSW)

```ts
// __tests__/announcementApi.integration.test.ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { fetchAnnouncement } from '../src/api/announcementApi';

const API_URL = 'https://api.example.com/v1/announcement';

// Create a local MSW server for this test file
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());   // remove per-test handlers
afterAll(() => server.close());

describe('fetchAnnouncement', () => {
  it('returns the announcement when showAlert is true', async () => {
    // ARRANGE — register a mock HTTP handler
    server.use(
      http.get(API_URL, () =>
        HttpResponse.json({ showAlert: true, message: 'System maintenance at 10 PM' }),
      ),
    );

    // ACT
    const result = await fetchAnnouncement();

    // ASSERT
    expect(result.showAlert).toBe(true);
    expect(result.message).toBe('System maintenance at 10 PM');
  });

  it('throws when the server returns 500', async () => {
    server.use(
      http.get(API_URL, () => new HttpResponse(null, { status: 500 })),
    );

    await expect(fetchAnnouncement()).rejects.toThrow('500');
  });
});
```

---

### Level 3: Component Test (RNTL)

```tsx
// __tests__/LoginScreen.component.test.tsx
import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from '../src/screens/LoginScreen';
import { saveUser } from '../src/storage/userStorage';

// Mock the native stack — not needed for logic, crashes without it
jest.mock('@react-navigation/native-stack');

// Navigation and route props — screens receive these from the Navigator
const mockNavigate = jest.fn();
const mockReset = jest.fn();
const navigation: any = { navigate: mockNavigate, reset: mockReset };
const route: any = { params: undefined };

// Factory — call this inside each test so the component is fresh
const renderScreen = () => render(<LoginScreen navigation={navigation} route={route} />);

const mockUser = {
  username: 'testuser',
  name: 'Test User',
  email: 'test@example.com',
  password: 'pass123',
  loginCount: 0,
  country: 'Australia',
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('LoginScreen', () => {
  it('renders username and password inputs', () => {
    renderScreen();
    expect(screen.getByPlaceholderText('Enter your username')).toBeTruthy();
    expect(screen.getByPlaceholderText('Enter your password')).toBeTruthy();
  });

  it('shows an error when fields are empty and Sign In is tapped', async () => {
    renderScreen();
    fireEvent.press(screen.getByText('Sign In'));
    await waitFor(() => {
      expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
    });
  });

  it('navigates to Home on successful login', async () => {
    // Arrange — user exists in storage
    await saveUser(mockUser);
    renderScreen();

    // Act — fill in correct credentials
    fireEvent.changeText(screen.getByPlaceholderText('Enter your username'), 'testuser');
    fireEvent.changeText(screen.getByPlaceholderText('Enter your password'), 'pass123');
    fireEvent.press(screen.getByText('Sign In'));

    // Assert — navigation.reset called with Home
    await waitFor(() => {
      expect(mockReset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'Home', params: { username: 'testuser' } }],
      });
    });
  });
});
```

---

### Finding elements — selector cheat sheet

```ts
// By placeholder text (inputs)
screen.getByPlaceholderText('Enter email')

// By button/label text
screen.getByText('Sign In')

// By testID (most reliable — add testID prop to your components)
screen.getByTestId('submit-btn')

// By displayed value (current input value)
screen.getByDisplayValue('john@example.com')

// Query variants — return null instead of throwing if not found
screen.queryByTestId('error-message')     // → null if absent
screen.queryByText('Error')               // → null if absent

// Async variants — waits up to timeout for element to appear
await screen.findByTestId('home-screen')
```

### Firing events

```ts
// Tap / press
fireEvent.press(screen.getByText('Submit'))
fireEvent.press(screen.getByTestId('skip-btn'))

// Type into a TextInput
fireEvent.changeText(screen.getByPlaceholderText('Username'), 'john')

// Scroll
fireEvent.scroll(screen.getByTestId('list'), {
  nativeEvent: { contentOffset: { y: 300 } },
})
```

### Waiting for async state

```ts
// Wait for an element to appear (default timeout: 1000 ms)
await waitFor(() => {
  expect(screen.getByText('Welcome!')).toBeTruthy();
});

// Wait for an element to disappear
await waitFor(() => {
  expect(screen.queryByTestId('loading-indicator')).toBeNull();
});
```

---

## 10. Step 7 — Add npm Scripts

Update `package.json`:

```json
{
  "scripts": {
    "test": "NODE_OPTIONS='--no-warnings' jest",
    "test:watch": "NODE_OPTIONS='--no-warnings' jest --watch",
    "test:coverage": "NODE_OPTIONS='--no-warnings' jest --coverage",
    "test:ci": "NODE_OPTIONS='--no-warnings' jest --ci --forceExit --runInBand",
    "test:file": "jest --testPathPattern",
    "test:unit": "NODE_OPTIONS='--no-warnings' jest --testPathPattern='\\.unit\\.test\\.'",
    "test:integration": "NODE_OPTIONS='--no-warnings' jest --testPathPattern='\\.integration\\.test\\.'",
    "test:component": "NODE_OPTIONS='--no-warnings' jest --testPathPattern='\\.component\\.test\\.'",
    "test:mock": "NODE_OPTIONS='--no-warnings' jest --passWithNoTests --testPathPattern='\\.mock\\.test\\.'",
    "test:e2e": "detox test --configuration ios.debug",
    "e2e:build": "detox build --configuration ios.debug",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit"
  }
}
```

| Script | When to use |
|---|---|
| `npm test` | Local development — runs all tests once |
| `npm run test:watch` | While writing tests — re-runs on save |
| `npm run test:coverage` | Before PRs — shows coverage report |
| `npm run test:ci` | In CI pipelines — no interactive prompts |
| `npm run test:unit` | Run only Level 1 unit tests (`*.unit.test.*`) |
| `npm run test:integration` | Run only Level 2 integration tests (`*.integration.test.*`) |
| `npm run test:component` | Run only Level 3 component tests (`*.component.test.*`) |
| `npm run test:mock` | Run only Level 4 mock tests (`*.mock.test.*`) |
| `npm run test:e2e` | Run Level 5 E2E tests on iOS simulator (Detox) |
| `npm run typecheck` | Check TypeScript without building |

---

## 11. Step 8 — CI Integration

### GitHub Actions example

Create `.github/workflows/test.yml`:

```yaml
name: Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest   # No macOS needed — Jest runs in Node

    steps:
      - uses: actions/checkout@v4

      - name: Set up Node
        uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Type check
        run: npx tsc --noEmit

      - name: Lint
        run: npm run lint

      - name: Run tests
        run: npm run test:ci

      - name: Upload coverage
        uses: codecov/codecov-action@v4
        if: always()
        with:
          token: ${{ secrets.CODECOV_TOKEN }}
```

> Tests run on `ubuntu-latest` — no Mac runner needed. Only Xcode builds need macOS.

### Bitrise example

```yaml
# bitrise.yml (add this step before the build step)
- script@1:
    title: Run Jest tests
    inputs:
    - content: |-
        #!/usr/bin/env bash
        npm ci
        npm run test:ci
```

---

## 12. Common Errors & Fixes

### `SyntaxError: Cannot use import statement outside a module`

**Cause:** A package ships ESM only and is not in `transformIgnorePatterns`.

**Fix:** Add the package name to the allow-list in `jest.config.js`:

```js
transformIgnorePatterns: [
  'node_modules/(?!(react-native|@react-native|YOUR_PACKAGE_NAME)/)',
],
```

---

### `NativeModule X is null`

**Cause:** A native module (camera, biometrics, etc.) has no JS fallback.

**Fix:** Create a manual mock in `__mocks__/`:

```js
// __mocks__/react-native-camera.js
export const RNCamera = {
  takePictureAsync: jest.fn(() => Promise.resolve({ uri: 'mock://photo.jpg' })),
};
```

Or mock inline per-test:

```ts
jest.mock('react-native-camera', () => ({
  RNCamera: { takePictureAsync: jest.fn() },
}));
```

---

### `Invariant Violation: ... is not a Navigator`

**Cause:** Rendering a screen that calls `useNavigation()` without a `NavigationContainer`.

**Fix:** Mock the navigation hook or pass a `navigation` prop directly:

```ts
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }),
}));
```

---

### `act()` warning: state update not wrapped in act

**Cause:** A state update (from async logic) runs after the test assertion — common in tests that check the initial loading state.

**Fix:** Wait for all pending updates to settle at the end of the test:

```ts
it('shows loading indicator', async () => {
  renderScreen();
  expect(screen.getByTestId('loading')).toBeTruthy();
  // Let async state updates complete before the test tears down
  await waitFor(() => expect(screen.queryByTestId('loading')).toBeNull());
});
```

---

### `Found multiple elements with text: "X"`

**Cause:** Text "X" appears in multiple nodes (e.g., hero card + info row both show the user's name).

**Fix:** Use `getAllByText` or pick a unique selector:

```ts
// Option 1 — get all and check the first
screen.getAllByText('John')[0]

// Option 2 — pick a unique string
screen.getByText('john@example.com')   // email is unique

// Option 3 — add testID to your component and use that
screen.getByTestId('hero-name')
```

---

### `react-test-renderer` version mismatch

**Cause:** `react-test-renderer@18.x` installed but `react@19.x` in dependencies (or vice versa).

**Fix:** Pin them to the same version:

```sh
npm install --save-dev react-test-renderer@19.2.3   # match your react version exactly
```

---

### `Cannot find module 'msw/node'`

**Cause:** `moduleNameMapper` missing for `msw/node`.

**Fix:** Add to `jest.config.js`:

```js
moduleNameMapper: {
  '^msw/node$': '<rootDir>/node_modules/msw/lib/node/index.js',
},
```

---

## 13. Quick Reference

### Complete file checklist

```
project-root/
├── jest.config.js                          ← Jest configuration
├── jest.resolver.js                        ← ESM/CJS resolver fix for MSW
├── jest.setup.language.ts                  ← Global: mocks useLanguage + useStorage
├── jest.setup.msw.ts                       ← Optional: shared MSW server
├── __mocks__/
│   ├── @react-native-async-storage/
│   │   └── async-storage.js               ← In-memory AsyncStorage mock
│   ├── @react-native-google-signin/
│   │   └── google-signin.js               ← Google Sign-In + Drive mock
│   ├── react-native-config.js              ← Environment config mock
│   ├── react-native-gesture-handler.js
│   ├── react-native-image-picker.js
│   ├── react-native-mmkv.js               ← MMKV storage mock
│   └── react-native-sqlite-storage.js     ← SQLite mock
├── __tests__/
│   ├── userStorage.unit.test.ts            ← Level 1: unit
│   ├── countriesApi.integration.test.ts    ← Level 2: integration (MSW)
│   ├── LoginScreen.component.test.tsx      ← Level 3: component (RNTL)
│   ├── asyncStorage.mock.test.ts           ← Level 4: mock
│   └── ...                                 ← more tests
└── e2e/                                    ← Level 5: E2E (Detox)
```

### Full install command

```sh
npm install --save-dev \
  jest \
  @types/jest \
  @react-native/jest-preset \
  react-test-renderer \
  @types/react-test-renderer \
  @testing-library/react-native \
  @testing-library/jest-native \
  msw \
  detox
```

### Run tests by level

```sh
npm run test:unit            # Level 1: unit tests only
npm run test:integration     # Level 2: integration tests only
npm run test:component       # Level 3: component tests only
npm run test:mock            # Level 4: mock tests only
npm run test:e2e             # Level 5: E2E tests (Detox)
npm test                     # all Levels 1–4
```

### Test anatomy

```ts
import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import MyScreen from '../src/screens/MyScreen';

// ── MSW server ───────────────────────────────────────────────────────────────
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// ── Navigation mocks ─────────────────────────────────────────────────────────
jest.mock('@react-navigation/native-stack');
const navigation: any = { navigate: jest.fn(), reset: jest.fn() };
const route: any = { params: {} };

// ── Fixtures ─────────────────────────────────────────────────────────────────
const renderScreen = () => render(<MyScreen navigation={navigation} route={route} />);

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

// ── Tests ────────────────────────────────────────────────────────────────────
describe('MyScreen', () => {
  it('does something', async () => {
    // ARRANGE
    server.use(http.get('https://api.example.com/data', () => HttpResponse.json({ ok: true })));

    // ACT
    renderScreen();
    fireEvent.press(screen.getByText('Submit'));

    // ASSERT
    await waitFor(() => {
      expect(screen.getByText('Success')).toBeTruthy();
    });
  });
});
```

### Run commands

```sh
npm test                          # all tests (Levels 1–4)
npm run test:unit                 # Level 1 only
npm run test:integration          # Level 2 only
npm run test:component            # Level 3 only
npm run test:mock                 # Level 4 only
npm run test:e2e                  # Level 5 only
npx jest --watch                  # watch mode
npx jest MyScreen                 # single file (fuzzy match)
npx jest -t "shows error"         # tests matching a name
npx jest --coverage               # with coverage
npx jest --clearCache             # fix mysterious cache errors
npx jest --no-coverage --verbose  # verbose output, no coverage
```
