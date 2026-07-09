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
├── login.e2e.test.ts       ← Login flow
├── register.e2e.test.ts    ← Registration flow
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

**LoginScreen.tsx** (`src/screens/LoginScreen.tsx`):
- `testID="login-screen"` — ScrollView wrapper, line 55
- `testID="username-input"` — username TextInput, line 66
- `testID="password-input"` — password TextInput, line 78
- `testID="sign-in-button"` — Sign In TouchableOpacity, line 89
- `testID="register-link"` — Register navigation link, line 101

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

**ProfileScreen.tsx** (`src/screens/ProfileScreen.tsx`):
- `testID="loading-indicator"` — loading state, line 120
- `testID="phone-code-picker"` — country code button, line 153
- `testID="phone-input"` — phone number input, line 162
- `testID="address-line1"` — address line 1, line 177
- `testID="address-line2"` — address line 2, line 187
- `testID="address-line3"` — address line 3, line 197
- `testID="pincode-input"` — pincode input, line 211
- `testID="save-profile-btn"` — save button, line 223
- `testID="code-search-input"` — country code search, line 250
- `testID="profile-image-btn"` — profile photo button, line 133

These `testID` values form the **contract** between the production code and the E2E tests. If a developer renames a `testID`, the corresponding E2E test will fail immediately — which is exactly what you want.

### 2.3 The E2E Test Files

#### `login.e2e.test.ts` — The Login Flow

```tsx
/// <reference types="detox" />

describe('Login flow', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });
```

**Setup:**
- `device.launchApp({ newInstance: true })` — launches a fresh app instance (clears all state)
- `device.reloadReactNative()` — reloads JS bundle between tests (keeps app binary loaded)

```tsx
  it('should show the login screen on launch', async () => {
    await expect(element(by.id('login-screen'))).toBeVisible();
  });

  it('should display Sign In button', async () => {
    await expect(element(by.id('sign-in-button'))).toBeVisible();
  });
```

**Test 1 & 2:** Basic rendering checks — verifies the initial screen is the login screen and the sign-in button exists. These are the E2E equivalent of the first two component tests in `LoginScreen.component.test.tsx`.

```tsx
  it('should show validation error when fields are empty', async () => {
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.text('Please fill in all fields.'))).toBeVisible();
  });
```

**Test 3:** Taps Sign In without entering data and verifies the validation error appears. This proves the error state renders correctly on a real device.

```tsx
  it('should show error for invalid credentials', async () => {
    await element(by.id('username-input')).typeText('nonexistent');
    await element(by.id('password-input')).typeText('wrong');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.text('Invalid username or password.'))).toBeVisible();
  });
```

**Test 4:** Types a non-existent username and wrong password. Because there is no real backend, the `getUser` function returns null (AsyncStorage is empty on fresh launch), triggering the "Invalid username or password" error.

```tsx
  it('should navigate to Register screen', async () => {
    await element(by.id('register-link')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
  });
```

**Test 5:** Taps the Register link and verifies the Register screen appears by checking for its `testID`.

```tsx
  it('should navigate back to Login from Register', async () => {
    await element(by.id('register-link')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
    await element(by.text('Sign In')).tap();
    await expect(element(by.id('login-screen'))).toBeVisible();
  });
```

**Test 6:** A multi-step navigation test: Login → Register → back to Login. This validates that the stack navigator's `goBack()` works correctly.

#### `register.e2e.test.ts` — The Registration Flow

```tsx
describe('Registration flow', () => {
  it('should navigate to Register screen from Login', async () => {
    await element(by.id('register-link')).tap();
    await expect(element(by.id('register-screen'))).toBeVisible();
  });

  it('should show validation error when creating account with empty fields', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Please fill in all fields.'))).toBeVisible();
  });

  it('should show error for invalid email', async () => {
    await element(by.id('register-link')).tap();
    await element(by.id('register-name-input')).typeText('Test User');
    await element(by.id('register-username-input')).typeText('testuser');
    await element(by.id('register-email-input')).typeText('not-an-email');
    await element(by.id('register-password-input')).typeText('pass123');
    await element(by.id('register-confirm-input')).typeText('pass123');
    await element(by.id('register-button')).tap();
    await expect(element(by.text('Please enter a valid email address.'))).toBeVisible();
  });
  // ... password too short, passwords do not match tests follow the same pattern
});
```

Each test in the registration flow:
1. Navigates from Login to Register first: `element(by.id('register-link')).tap()`
2. Fills in form fields using `typeText`
3. Taps the register button
4. Asserts on the error message

This demonstrates the **arrange-act-assert** pattern in E2E:
- **Arrange:** Launch app, navigate to screen
- **Act:** Interact with UI (type, tap)
- **Assert:** Wait for expected element to be visible

#### `home.e2e.test.ts` — The Full Journey (Register → Login → Home)

This is the most important E2E test because it covers the **critical user journey**:

```tsx
it('should navigate to Home after successful login', async () => {
  // ── Register a new user ──
  await element(by.id('register-link')).tap();
  await element(by.id('register-name-input')).typeText('Test User');
  await element(by.id('register-username-input')).typeText('e2euser');
  await element(by.id('register-email-input')).typeText('e2e@example.com');
  await element(by.id('register-password-input')).typeText('pass123');
  await element(by.id('register-confirm-input')).typeText('pass123');
  await element(by.id('register-button')).tap();

  // ── Verify registration success ──
  await expect(element(by.text('Account created! Please sign in.'))).toBeVisible();

  // ── Navigate back to Login and sign in ──
  await element(by.text('Sign In')).tap();
  await element(by.id('username-input')).typeText('e2euser');
  await element(by.id('password-input')).typeText('pass123');
  await element(by.id('sign-in-button')).tap();

  // ── Verify Home screen appears ──
  await expect(element(by.id('home-screen'))).toBeVisible();
});
```

**Why this is a great E2E test:**
- It creates its own data (`e2euser`) — no shared state with other tests
- It tests the **complete round-trip**: registration → persistence → login → navigation → home
- It verifies the success message AND the target screen — two confidence points

#### `profile.e2e.test.ts` — Profile Editing

```tsx
it('should save profile changes', async () => {
  // Login (register → sign in)
  // ... (same pattern as home test)

  // Navigate to Profile
  await element(by.id('profile-icon-btn')).tap();
  await expect(element(by.id('phone-input'))).toBeVisible();

  // Fill in profile fields
  await element(by.id('phone-input')).typeText('412345678');
  await element(by.id('address-line1')).typeText('12 Main Street');
  await element(by.id('address-line2')).typeText('Surry Hills');
  await element(by.id('address-line3')).typeText('Sydney');
  await element(by.id('pincode-input')).typeText('2010');

  // Save
  await element(by.id('save-profile-btn')).tap();
  await expect(element(by.text('Profile updated successfully.'))).toBeVisible();
});
```

This test exercises the entire profile edit flow. It verifies:
1. Navigation works (home → profile via `profile-icon-btn`)
2. Input fields render and accept text
3. The save button triggers persistence
4. The success alert appears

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

Since `device.launchApp({ newInstance: true })` clears the app state but runs all tests in the same process, unique usernames prevent registration conflicts. The `home.e2e.test.ts` file uses `e2euser`, `e2euser2`; the `profile.e2e.test.ts` file uses `profileuser`, `editoruser`.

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
npx detox test --configuration ios.debug -n "Registration flow should show error for invalid email"
```

### 3.5 Use `device.reloadReactNative` Between Tests

```tsx
beforeEach(async () => {
  await device.reloadReactNative();
});
```

This reloads the JavaScript bundle without re-launching the native app. It's faster than `device.launchApp()` and ensures each test starts from a fresh JS state while preserving the native binary in memory.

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

The `detox build` command compiles a fresh binary. If you change native code (Swift, Kotlin, podfile changes), you must rebuild. If you only change JS (most test changes), `device.reloadReactNative()` picks up the new bundle — no rebuild needed.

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
1. Registers a new user and logs in
2. Navigates to the Settings screen
3. Taps "Log Out"
4. Verifies the user is redirected back to the Login screen

**Hint:** Look at `settings.e2e.test.ts` for the pattern. The logout button text is "Log Out" (from `t.settings.logoutButton`).

### Exercise 2: Write an E2E Test for Language Switching

The `SettingsScreen` shows language options with testIDs like `language-option-en`, `language-option-hi`, `language-option-ar`. Write a test that:
1. Registers and logs in
2. Navigates to Settings
3. Taps a non-English language option
4. Verifies the UI text changes to the selected language

**Hint:** The checkmark is identified by `by.text('✓')`. After selecting a new language, verify the checkmark moved and the screen title changed.

### Exercise 3: Write a Full End-to-End Smoke Test

Create a new file `e2e/smoke.e2e.test.ts` that tests the entire app flow in one test:
1. Launch app → see login screen
2. Navigate to Register → fill form → submit
3. See success message → navigate back to Login
4. Sign in with the new user → see Home screen
5. Navigate to Profile → fill in address → save
6. Navigate to Settings → verify user info appears

**Hint:** This test combines patterns from `home.e2e.test.ts`, `profile.e2e.test.ts`, and `settings.e2e.test.ts`. Use unique usernames for each test.

---

## 6. Key Takeaways

- **E2E tests** give the highest confidence by running the full app on a real device
- This project uses **Detox** with configurations for both iOS and Android (`.detoxrc.json`)
- Tests use `testID` attributes (`by.id(...)`) as the primary element selector — this creates a contract between production code and tests
- The `e2e/` directory contains 5 test files covering: login, register, home, profile, settings
- Each test creates its own data (unique usernames) and runs independently
- `device.launchApp({ newInstance: true })` in `beforeAll` and `device.reloadReactNative()` in `beforeEach` ensure clean state
- E2E tests are slow (120s timeout in `jest.config.js`) — reserve them for critical user journeys only
- Build first (`detox build`), then test (`detox test`) — two-step process

---

## Quiz Questions

**Q1:** What is the purpose of `testID` attributes in the production code (e.g., `testID="login-screen"` in `LoginScreen.tsx:55`)?

**A1:** They provide stable, unique identifiers that Detox E2E tests use to find and interact with UI elements via `element(by.id('login-screen'))`. They are resilient to text changes, localization, and layout refactoring.

**Q2:** Why does `e2e/jest.config.js` set `maxWorkers: 1` (configured in `.detoxrc.json` line 38)?

**A2:** E2E tests interact with a single device/simulator. Running multiple tests in parallel on the same device would cause race conditions (two tests tapping different buttons simultaneously). `maxWorkers: 1` forces serial execution.

**Q3:** What is the difference between `device.launchApp({ newInstance: true })` and `device.reloadReactNative()`?

**A3:** `launchApp({ newInstance: true })` kills any existing app instance and starts fresh, clearing native state (including AsyncStorage). `reloadReactNative()` only reloads the JavaScript bundle — it's faster but preserves native state.

**Q4:** In `home.e2e.test.ts`, the test "should navigate to Home after successful login" registers a user and then logs in within the same test. Why not split this into two tests: "register user" and "login with existing user"?

**A4:** E2E tests should be independent and self-contained. If split, the second test would depend on the first test having run (and succeeded). If tests run in random order or individually, the second test would fail because the user doesn't exist. Each E2E test creates its own data.

**Q5:** The component test `LoginScreen.component.test.tsx` asserts on `mockReset` being called. The E2E test `login.e2e.test.ts` asserts on `element(by.id('home-screen'))` being visible. Why the difference?

**A5:** The component test isolates one screen and cannot verify actual navigation (no Navigator rendered), so it checks the navigation callback was invoked. The E2E test runs the full app with a real Navigator, so it can (and should) verify the actual resulting screen appeared. This is the key difference: component tests check **intent** (callback called), E2E tests check **outcome** (screen visible).
