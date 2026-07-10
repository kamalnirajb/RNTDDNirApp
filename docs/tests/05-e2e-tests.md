# Chapter 5: End-to-End (E2E) Tests with Detox

## Learning Objectives

- Understand what E2E tests are and why they are the most confidence-giving test level
- Set up Detox in a React Native project with iOS and Android configurations
- Write E2E tests using `element(by.id(...))` and `element(by.text(...))` matchers
- Structure E2E tests as user flows (register → login → view profile → settings)
- Use `device.launchApp`, `device.reloadReactNative`, and configuration files

## Prerequisites

- A React Native app built and running on a simulator/emulator
- Basic understanding of the Detox grey-box testing framework
- The project's navigation structure and `testID` attributes on key screens
- Familiarity with Jest `describe`/`it` blocks (E2E tests use the same syntax)

---

## 1. What Are End-to-End Tests?

### Definition

End-to-end (E2E) tests run the **entire application** on a real device or simulator, interacting with the UI just like a human user. They validate that every layer — UI components, navigation, state management, API calls, storage, and third-party SDKs — works together correctly.

In this project, E2E tests are in the `e2e/` directory and use Detox:

```
e2e/
├── login.e2e.test.ts       ← Login flow (with storage selection first)
├── register.e2e.test.ts    ← Registration flow (with storage selection first)
├── home.e2e.test.ts        ← Home screen after login
├── profile.e2e.test.ts     ← Profile screen editing
├── settings.e2e.test.ts    ← Settings screen
└── jest.config.js          ← Detox-specific Jest config
```

### When to Use E2E Tests

- **Critical user journeys** — login, registration, checkout, core feature flows
- **Cross-cutting concerns** — navigation deep linking, push notification responses
- **Integration verification** — confirming that all mocked test levels combined work correctly in reality
- **Regression prevention** — run on every CI build before release

### The Testing Trophy Context

```
         ┌─────────────┐
         │  E2E (few)  │  ← YOU ARE HERE: full app on device
         ├─────────────┤
         │ Integration │  ← API + storage tested together
         ├─────────────┤
         │  Component  │  ← Screen-level behavior tests
         ├─────────────┤
         │   Unit      │  ← Pure logic tests
         └─────────────┘
```

E2E tests are at the **top** of the trophy. They give the highest confidence but are the slowest and most expensive to maintain. The Testing Trophy philosophy says: write a **small number** of high-value E2E tests for critical paths, and rely on component/integration tests for detailed coverage.

### What Makes a Good E2E Test

1. **Follows a real user journey** — not a unit test in disguise. A good E2E test does: register a user → login → see the home screen → navigate to profile → change a setting → logout.
2. **Is deterministic** — each test creates its own data (unique usernames) and does not depend on pre-existing server state.
3. **Uses accessibility identifiers** — `testID` attributes on key elements make tests resilient to layout changes.
4. **Is resilient to timing** — uses `await expect(...).toBeVisible()` rather than fixed `waitFor(5000)` timeouts.
5. **Covers the happy path** — prioritize the flow that 90% of users follow over every error state.

---

## 2. Real-World Example

### 2.1 Configuration Overview

#### `.detoxrc.json` — The Detox Configuration File

The project's Detox config at `.detoxrc.json` defines two target devices:

```json
{
  "devices": {
    "iosSim": {
      "type": "ios.simulator",
      "device": { "type": "iPhone 17 Pro" }
    },
    "androidEmu": {
      "type": "android.emulator",
      "device": { "avdName": "Pixel_6_API_34" }
    }
  },
  "apps": {
    "iosApp": {
      "type": "ios.app",
      "binaryPath": "ios/build/Build/Products/Debug-iphonesimulator/RNTDDNirApp.app",
      "build": "FORCE_BUNDLING=1 xcodebuild -workspace ios/RNTDDNirApp.xcworkspace -scheme RNTDDNirApp -configuration Debug -sdk iphonesimulator -derivedDataPath ios/build"
    },
    "androidApp": {
      "type": "android.apk",
      "binaryPath": "android/app/build/outputs/apk/debug/app-debug.apk",
      "build": "cd android && ./gradlew assembleDebug assembleAndroidTest -DtestBuildType=debug && cd .."
    }
  },
  "configurations": {
    "ios.debug": { "device": "iosSim", "app": "iosApp" },
    "android.debug": { "device": "androidEmu", "app": "androidApp" }
  },
  "testRunner": {
    "$0": "jest",
    "args": { "config": "e2e/jest.config.js", "maxWorkers": 1 }
  },
  "behavior": {
    "cleanup": { "validate": true }
  },
  "session": {
    "server": "ws://localhost:8099",
    "sessionId": "RNTDDNirApp-e2e",
    "autoStart": true
  }
}
```

Key points:
- **Two device types** — `iosSim` (iPhone 17 Pro) and `androidEmu` (Pixel 6 API 34)
- **Two app builds** — each with a `build` command that compiles the binary
- **Configurations** — `ios.debug` and `android.debug` wire a device to an app
- **`maxWorkers: 1`** — E2E tests must run serially; parallel execution on a single device would collide
- **`behavior.cleanup.validate`** — Detox validates that test cleanup (like dismissing keyboards) completes properly
- **Session** — Detox uses a WebSocket connection (`ws://localhost:8099`) to communicate with the app

#### `e2e/jest.config.js` — The Jest Config for E2E

```js
module.exports = {
  rootDir: '..',
  testMatch: ['<rootDir>/e2e/**/*.e2e.test.ts'],
  testEnvironment: 'detox/runners/jest/testEnvironment',
  testRunner: 'jest-circus/runner',
  testTimeout: 120000,    // 2 minutes per test
  reporters: ['detox/runners/jest/reporter'],
  globalSetup: 'detox/runners/jest/globalSetup',
  globalTeardown: 'detox/runners/jest/globalTeardown',
  transform: { '^.+\\.tsx?$': 'babel-jest' },
  verbose: true,
};
```

Comparison with the unit test Jest config:
- **`testTimeout: 120000`** — E2E tests need 2+ minutes (vs 5000ms for unit tests)
- **Custom environment** — `detox/runners/jest/testEnvironment` replaces jsdom/node
- **Custom reporters** — Detox reporter formats output for CI

### 2.2 Source Code Under Test (testID References)

E2E tests find UI elements by their `testID` props. Let's trace the key ones from the production code:

**StorageSelectionScreen.tsx** (`src/screens/StorageSelectionScreen.tsx`):
- `testID="storage-selection-screen"` — ScrollView, line 94
- `testID="storage-option-async-storage"` — AsyncStorage option card
- `testID="storage-option-mmkv"` — MMKV option card
- `testID="storage-option-google-drive"` — Google Drive option card
- `testID="storage-option-local-database"` — Local Database option card
- `testID="continue-button"` — Continue button, line 148
- `testID="selected-check"` — checkmark on selected option, line 138
- `testID="current-badge"` — "Current" badge for pre-selected backend, line 125

**LoginScreen.tsx** (`src/screens/LoginScreen.tsx`):
- `testID="login-screen"` — ScrollView wrapper, line 53
- `testID="username-input"` — username TextInput, line 67
- `testID="password-input"` — password TextInput, line 79
- `testID="sign-in-button"` — Sign In TouchableOpacity, line 91
- `testID="register-link"` — Register navigation link, line 103

**RegisterScreen.tsx** (`src/screens/RegisterScreen.tsx`):
- `testID="register-screen"` — ScrollView wrapper, line 105
- `testID="register-name-input"` — full name input, line 120
- `testID="register-username-input"` — username input, line 130
- `testID="register-email-input"` — email input, line 142
- `testID="register-password-input"` — password input, line 154
- `testID="register-confirm-input"` — confirm password, line 165
- `testID="register-button"` — create account button, line 217

**HomeScreen.tsx** (`src/screens/HomeScreen.tsx`):
- `testID="home-screen"` — ScrollView, line 105
- `testID="home-loading"` — ActivityIndicator, line 68
- `testID="announcement-message"` — announcement modal text, line 89
- `testID="skip-btn"` — announcement dismiss button, line 93

**AppNavigator (Home header)** (`src/navigation/AppNavigator.tsx`):
- `testID="profile-icon-btn"` — profile navigation button in header, line 100
- `testID="settings-icon-btn"` — settings navigation button in header, line 110
- `testID="security-hub-btn"` — security training hub button, line 94

**ProfileScreen.tsx** (`src/screens/ProfileScreen.tsx`):
- `testID="profile-screen"` — ScrollView, line 130
- `testID="loading-indicator"` — loading state, line 121
- `testID="profile-image-btn"` — profile photo button, line 134
- `testID="phone-code-picker"` — country code button, line 154
- `testID="phone-input"` — phone number input, line 163
- `testID="address-line1"` — address line 1, line 178
- `testID="address-line2"` — address line 2, line 188
- `testID="address-line3"` — address line 3, line 198
- `testID="pincode-input"` — pincode input, line 212
- `testID="save-profile-btn"` — save button, line 224
- `testID="code-search-input"` — country code search, line 251

These `testID` values form the **contract** between the production code and the E2E tests. If a developer renames a `testID`, the corresponding E2E test will fail immediately — which is exactly what you want.

Note the distinction between the two profile-related testIDs:
- `profile-icon-btn` is in `AppNavigator.tsx` (the header icon that navigates to the Profile screen)
- `profile-image-btn` is in `ProfileScreen.tsx` (the photo picker button on the Profile screen itself)

### 2.3 The E2E Test Files

Every test file now includes the **storage selection step** first, because `StorageSelectionScreen` is the initial screen of the app.

#### `login.e2e.test.ts` — The Login Flow

```tsx
/// <reference types="detox" />

describe('Login flow', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.launchApp({ newInstance: true });
  });
```

**Setup:**
- `device.launchApp({ newInstance: true })` — launches a fresh app instance (clears all state)
- `beforeEach` also uses `launchApp({ newInstance: true })` instead of `reloadReactNative` to ensure a completely clean native state between tests

```tsx
  it('should show the storage selection screen on launch', async () => {
    await expect(element(by.id('storage-selection-screen'))).toBeVisible();
  });

  it('should navigate to Login after selecting a storage backend', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await expect(element(by.id('login-screen'))).toBeVisible();
  });
```

**Test 1 & 2:** The app now starts on the `StorageSelectionScreen`. The first test verifies the storage selection screen appears. The second test selects AsyncStorage, taps Continue, and verifies navigation to the Login screen.

```tsx
  it('should show the login screen after storage selection', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await expect(element(by.id('sign-in-button'))).toBeVisible();
  });
```

**Test 3:** After storage selection, the Sign In button is visible on the login screen.

```tsx
  it('should show validation error when fields are empty', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.text('Please fill in all fields.'))).toBeVisible();
  });
```

**Test 4:** Taps Sign In without entering data and verifies the validation error appears.

```tsx
  it('should show error for invalid credentials', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('username-input')).replaceText('nonexistent');
    await element(by.id('password-input')).replaceText('wrong');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.text('Invalid username or password.'))).toBeVisible();
  });
```

**Test 5:** Types a non-existent username and wrong password. Because there is no real backend, the `getUser` function returns null (AsyncStorage is empty on fresh launch), triggering the "Invalid username or password" error.

```tsx
  it('should navigate to Register screen', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('register-link')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
  });

  it('should navigate back to Login from Register', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('register-link')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
    await element(by.id('register-screen')).scrollTo('bottom');
    await element(by.id('sign-in-link')).tap();
    await expect(element(by.id('login-screen'))).toBeVisible();
  });
});
```

**Tests 6 & 7:** Multi-step navigation tests with storage selection as the starting step.

#### `register.e2e.test.ts` — The Registration Flow

```tsx
describe('Register flow', () => {
  it('should navigate to Register from Login after storage selection', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('register-link')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
  });

  it('should show validation error with empty fields', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('register-link')).tap();
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Please fill in all fields.'))).toBeVisible();
  });

  it('should show error for invalid email', async () => {
    await element(by.id('storage-option-async-storage')).tap();
    await element(by.id('continue-button')).tap();
    await element(by.id('register-link')).tap();
    await element(by.id('register-email-input')).replaceText('not-an-email');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Please enter a valid email address.'))).toBeVisible();
  });
  // ... password too short, passwords do not match tests follow the same pattern
});
```

Each test in the registration flow:
1. Selects a storage backend first: `element(by.id('storage-option-async-storage')).tap()` and `element(by.id('continue-button')).tap()`
2. Navigates from Login to Register: `element(by.id('register-link')).tap()`
3. Fills in form fields using `replaceText`
4. Taps the register button
5. Asserts on the error message

#### `home.e2e.test.ts` — The Full Journey (Register → Login → Home)

This is the most important E2E test because it covers the **critical user journey**:

```tsx
it('should navigate to Home after successful login', async () => {
  // ── Select storage ──
  await element(by.id('storage-option-async-storage')).tap();
  await element(by.id('continue-button')).tap();

  // ── Register a new user ──
  await element(by.id('register-link')).tap();
  await element(by.id('register-name-input')).replaceText('Test User');
  await element(by.id('register-username-input')).replaceText('e2euser');
  await element(by.id('register-email-input')).replaceText('e2e@example.com');
  await element(by.id('register-password-input')).replaceText('pass123');
  await element(by.id('register-confirm-input')).replaceText('pass123');
  await waitFor(element(by.id('country-search-input'))).toBeVisible().withTimeout(10000);
  await element(by.id('country-search-input')).replaceText('India');
  await waitFor(element(by.id('country-option-IN'))).toBeVisible().withTimeout(5000);
  await element(by.id('country-option-IN')).tap();
  await element(by.id('register-screen')).scrollTo('bottom');
  await element(by.id('register-button')).tap();

  // ── Verify registration success ──
  await expect(element(by.text('Account created! Please sign in.'))).toBeVisible();

  // ── Navigate back to Login and sign in ──
  await element(by.id('sign-in-link')).tap();
  await element(by.id('username-input')).replaceText('e2euser');
  await element(by.id('password-input')).replaceText('pass123');
  await element(by.id('sign-in-button')).tap();

  // ── Verify Home screen appears ──
  await expect(element(by.id('home-screen'))).toBeVisible();
});
```

**Why this is a great E2E test:**
- It creates its own data (`e2euser`) — no shared state with other tests
- It starts from the storage selection screen, just like a real user
- It tests the **complete round-trip**: storage selection → registration → persistence → login → navigation → home
- It verifies the success message AND the target screen — two confidence points

#### `profile.e2e.test.ts` — Profile Editing

```tsx
it('should save profile changes', async () => {
  // Select storage
  await element(by.id('storage-option-async-storage')).tap();
  await element(by.id('continue-button')).tap();

  // Register + Login (same pattern as home test)
  // ...

  // Navigate to Profile via header icon
  await element(by.id('profile-icon-btn')).tap();    // in AppNavigator
  await expect(element(by.id('profile-screen'))).toBeVisible();

  // Fill in profile fields
  await element(by.id('phone-input')).replaceText('499999999');
  await element(by.id('pincode-input')).replaceText('3000');

  // Save
  await element(by.id('save-profile-btn')).tap();
  await expect(element(by.text('Saved'))).toBeVisible();
});
```

This test exercises the entire profile edit flow. It verifies:
1. Storage selection works first
2. Navigation works (home → profile via `profile-icon-btn` from the header)
3. Input fields render and accept text (the Profile screen itself uses `profile-image-btn` for photo, `phone-input`, `pincode-input`, etc.)
4. The save button triggers persistence
5. The success alert appears

### 2.4 Running the E2E Tests

```bash
# Step 1: Build the app binary
npm run e2e:build

# Step 2: Run the E2E tests
npm run test:e2e

# Android equivalent
npm run e2e:android:build
npm run e2e:android
```

From `package.json`:

```json
"test:e2e": "detox test --configuration ios.debug",
"e2e:build": "detox build --configuration ios.debug",
"e2e:android:build": "detox build --configuration android.debug",
"e2e:android": "detox test --configuration android.debug"
```

The two-step process is important:
1. **`detox build`** — compiles the native app binary with the configuration from `.detoxrc.json`
2. **`detox test`** — launches the app on the simulator and runs the test suite

---

## 3. Best Practices

### 3.1 Use Unique Usernames Per Test

```tsx
// ✅ GOOD: each test creates its own user
it('test 1', async () => {
  // register 'e2euser'
});
it('test 2', async () => {
  // register 'e2euser2'
});

// ❌ BAD: both tests use the same username
it('test 1', async () => {
  // register 'testuser'
});
it('test 2', async () => {
  // register 'testuser' → conflict!
});
```

Since `device.launchApp({ newInstance: true })` clears the app state but runs all tests in the same process, unique usernames prevent registration conflicts. The `home.e2e.test.ts` file uses `e2euser`, `e2euser2`; the `profile.e2e.test.ts` file uses distinct usernames per test.

### 3.2 Prefer `by.id` Over `by.text`

```tsx
// ✅ GOOD: resilient to text changes
await expect(element(by.id('sign-in-button'))).toBeVisible();

// ⚠️ OK for dynamic content: use by.text when there's no testID
await expect(element(by.text('Account created! Please sign in.'))).toBeVisible();

// ❌ BAD: fragile — breaks if text casing changes
await element(by.text('Sign In')).tap();  // Text → "SIGN IN" → breaks
```

`testID` values are part of your API contract. They don't change with localization, design system updates, or A/B tests. Text-based selectors are more brittle.

### 3.3 Launch Fresh Instance for Each Suite

```tsx
// ✅ GOOD: clean state
beforeAll(async () => {
  await device.launchApp({ newInstance: true });
});
```

This ensures no data persists between test suites. Without it, a registered user from a previous test suite would still exist in AsyncStorage.

### 3.4 Keep Tests Independent

Each test in an E2E suite should work in isolation. The `register.e2e.test.ts` tests navigate from Login every time (they don't assume they're already on the Register screen). This allows running individual tests for debugging:

```bash
# Run a single E2E test
npx detox test --configuration ios.debug -n "Register flow should show error for invalid email"
```

### 3.5 Use `device.launchApp` Between Tests

```tsx
beforeEach(async () => {
  await device.launchApp({ newInstance: true });
});
```

The project uses `device.launchApp({ newInstance: true })` in `beforeEach` (rather than `device.reloadReactNative()`) to guarantee a completely clean native state — including AsyncStorage — between every test.

---

## 4. Common Pitfalls

### 4.1 Test Flakiness from Timing Issues

E2E tests run on real devices with real animations, network calls, and async storage operations. Without proper waiting, tests fail intermittently:

```tsx
// ❌ BAD: no wait — may run before navigation completes
await element(by.id('register-link')).tap();
await expect(element(by.id('register-screen'))).toBeVisible();

// ✅ GOOD: Detox's expect().toBeVisible() has built-in waiting
await element(by.id('register-link')).tap();
await expect(element(by.id('register-screen'))).toBeVisible();  // waits up to testTimeout
```

Detox's `expect().toBeVisible()` automatically polls until the element is visible (or the test times out). You generally don't need explicit `waitFor` in Detox tests.

### 4.2 Not Building Before Testing

```bash
# ❌ WRONG ORDER: tests will fail because binary is stale or missing
npm run test:e2e

# ✅ CORRECT ORDER: build first, then test
npm run e2e:build && npm run test:e2e
```

The `detox build` command compiles a fresh binary. If you change native code (Swift, Kotlin, podfile changes), you must rebuild. If you only change JS (most test changes), `device.launchApp({ newInstance: true })` picks up the new bundle — no rebuild needed.

### 4.3 Running Tests on Wrong Simulator

If `.detoxrc.json` specifies `iPhone 17 Pro` but you have `iPhone 16 Pro` installed, Detox will attempt to create the specified device. If it can't, tests fail. Check available simulators:

```bash
# List available simulators
xcrun simctl list devices

# Verify your detox config matches
```

### 4.4 Missing testID on New Screens

When adding a new screen, developers often forget to add `testID` attributes. Without them, E2E tests can't find elements. The E2E test suite acts as a **living audit** of your `testID` coverage — if a test can't find an element, the screen either doesn't have the testID or the testID was changed.

### 4.5 Overusing E2E for Non-Critical Paths

```tsx
// ❌ BAD: testing a rare error state in E2E — slow and expensive
it('shows error when API returns 503', async () => { ... });

// ✅ GOOD: test this in an integration or component test (faster)
// HomeScreen.component.test.tsx:165 — MSW handles 503
```

E2E tests are the slowest in your suite. Reserve them for **critical user journeys** (register → login → core feature). Defer error states, edge cases, and alternate paths to component/integration tests.

---

## 5. Exercises

### Exercise 1: Add a "Logout" E2E Test

The `SettingsScreen` has a logout button. Write an E2E test that:
1. Selects a storage backend
2. Registers a new user and logs in
3. Navigates to the Settings screen
4. Taps "Log Out"
5. Verifies the user is redirected back to the Login screen

**Hint:** Look at `settings.e2e.test.ts` for the pattern. The logout button text is "Log Out" (from `t.settings.logoutButton`).

### Exercise 2: Write an E2E Test for Language Switching

The `SettingsScreen` shows language options with testIDs like `language-option-en`, `language-option-hi`, `language-option-ar`. Write a test that:
1. Selects a storage backend
2. Registers and logs in
3. Navigates to Settings
4. Taps a non-English language option
5. Verifies the UI text changes to the selected language

**Hint:** The checkmark is identified by `by.text('✓')`. After selecting a new language, verify the checkmark moved and the screen title changed.

### Exercise 3: Write a Full End-to-End Smoke Test

Create a new file `e2e/smoke.e2e.test.ts` that tests the entire app flow in one test:
1. Launch app → see storage selection screen
2. Select AsyncStorage → see login screen
3. Navigate to Register → fill form → submit
4. See success message → navigate back to Login
5. Sign in with the new user → see Home screen
6. Navigate to Profile → fill in address → save
7. Navigate to Settings → verify user info appears

**Hint:** This test combines patterns from `home.e2e.test.ts`, `profile.e2e.test.ts`, and `settings.e2e.test.ts`. Use unique usernames for each test.

---

## 6. Key Takeaways

- **E2E tests** give the highest confidence by running the full app on a real device
- This project uses **Detox** with configurations for both iOS and Android (`.detoxrc.json`)
- Tests use `testID` attributes (`by.id(...)`) as the primary element selector — this creates a contract between production code and tests
- The `e2e/` directory contains 5 test files covering: login, register, home, profile, settings
- **Every test starts with storage selection** on the `StorageSelectionScreen` — the app's initial screen
- Each test creates its own data (unique usernames) and runs independently
- `device.launchApp({ newInstance: true })` in `beforeAll`/`beforeEach` ensures clean state between tests
- Two profile-related testIDs exist: `profile-icon-btn` (AppNavigator header, navigates to Profile) and `profile-image-btn` (ProfileScreen, picks profile photo)
- E2E tests are slow (120s timeout in `jest.config.js`) — reserve them for critical user journeys only
- Build first (`detox build`), then test (`detox test`) — two-step process

---

## Quiz Questions

**Q1:** What is the purpose of `testID` attributes in the production code (e.g., `testID="login-screen"` in `LoginScreen.tsx:53`)?

**A1:** They provide stable, unique identifiers that Detox E2E tests use to find and interact with UI elements via `element(by.id('login-screen'))`. They are resilient to text changes, localization, and layout refactoring.

**Q2:** Why does `e2e/jest.config.js` set `maxWorkers: 1` (configured in `.detoxrc.json` line 38)?

**A2:** E2E tests interact with a single device/simulator. Running multiple tests in parallel on the same device would cause race conditions (two tests tapping different buttons simultaneously). `maxWorkers: 1` forces serial execution.

**Q3:** What is the difference between `device.launchApp({ newInstance: true })` and `device.reloadReactNative()`?

**A3:** `launchApp({ newInstance: true })` kills any existing app instance and starts fresh, clearing native state (including AsyncStorage). `reloadReactNative()` only reloads the JavaScript bundle — it's faster but preserves native state.

**Q4:** Why does every E2E test now start with storage selection (`element(by.id('storage-option-async-storage')).tap()` followed by `element(by.id('continue-button')).tap()`)?

**A4:** The app's initial screen is now `StorageSelectionScreen`, where the user chooses a backend before entering the app. Every E2E test must navigate through this screen to reach the Login screen. This reflects the real user flow.

**Q5:** The component test `LoginScreen.component.test.tsx` asserts on `mockReset` being called. The E2E test `login.e2e.test.ts` asserts on `element(by.id('home-screen'))` being visible. Why the difference?

**A5:** The component test isolates one screen and cannot verify actual navigation (no Navigator rendered), so it checks the navigation callback was invoked. The E2E test runs the full app with a real Navigator, so it can (and should) verify the actual resulting screen appeared. This is the key difference: component tests check **intent** (callback called), E2E tests check **outcome** (screen visible).
