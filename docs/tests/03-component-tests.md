# Chapter 3: Component Tests

## Learning Objectives

- Understand what component tests are and where they fit in the Testing Trophy
- Write component tests using `@testing-library/react-native` to verify UI rendering, user interactions, and navigation
- Mock dependencies like navigation, hooks, and native modules so components can be tested in isolation
- Use `waitFor`, `fireEvent`, and `screen` queries to simulate user behavior and assert on screen state
- Build a comprehensive test suite that covers loading states, empty states, error states, and success flows

## Prerequisites

- React Native fundamentals (components, props, state, hooks)
- Jest basics (describe/it blocks, expectations, matchers)
- Understanding of `@testing-library/react-native` API (`render`, `fireEvent`, `waitFor`, `screen`)
- Familiarity with the project's navigation structure using `@react-navigation/native-stack`

---

## 1. What Are Component Tests?

### Definition

Component tests verify that a single screen (or component) renders correctly and responds to user interactions as expected. They sit one level above unit tests in the Testing Trophy — they test **behavior** rather than implementation details.

In this project, every screen has a corresponding `*.component.test.tsx` file:

```
__tests__/
├── LoginScreen.component.test.tsx
├── RegisterScreen.component.test.tsx
├── HomeScreen.component.test.tsx
├── ProfileScreen.component.test.tsx
├── SettingsScreen.component.test.tsx
├── StorageSelectionScreen.component.test.tsx
└── App.component.test.tsx
```

### When to Use Component Tests

- **Always** for every screen that has user interaction (forms, buttons, navigation)
- **When** you need to verify that a component renders the right output given specific props or state
- **When** you need to simulate user actions (typing, pressing, scrolling)
- **Instead of** snapshot tests, which only catch visual regressions and are brittle

### The Testing Trophy Context

```
        ┌─────────────┐
        │   E2E (few)  │  ← Detox: full user flows on device
        ├─────────────┤
        │  Integration │  ← Tests that span multiple units (API + storage + UI)
        ├─────────────┤
        │  Component   │  ← YOU ARE HERE: screen-level tests
        ├─────────────┤
        │   Unit (many)│  ← Pure logic: utils, hooks, pure functions
        └─────────────┘
```

Component tests give you the best **confidence-per-test ratio**. They test real behavior — what the user sees and does — without the cost of a real device.

### What Makes a Good Component Test

A good component test:

1. **Tests behavior, not implementation** — asserts on what the user sees (text, testIDs), not internal state variables
2. **Covers the full state machine** — loading → empty → error → success → edge cases
3. **Isolates the component** — mocks navigation, storage, and external hooks so failures are deterministic
4. **Uses accessible queries** — prefers `getByText`, `getByPlaceholderText`, `getByTestId` over fragile structural queries
5. **Is fast** — no real API calls, no real async storage; all mocked

---

## 2. Real-World Example

### 2.1 Source Code Under Test

Let's walk through `LoginScreen.tsx` — the entry point of the app.

**File:** `src/screens/LoginScreen.tsx` (lines 19–114)

```tsx
export default function LoginScreen({ navigation }: Props) {
  const { t, isRTL } = useLanguage();
  const { getUser, incrementLoginCount } = useUserStorage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError('');
    if (!username.trim() || !password.trim()) {
      setError(t.common.pleaseFillAllFields);
      return;
    }
    setLoading(true);
    try {
      const user = await getUser(username.trim());
      if (!user || user.password !== password) {
        setError(t.login.errorInvalidCredentials);
        return;
      }
      const updated = await incrementLoginCount(username.trim());
      navigation.reset({ index: 0, routes: [{ name: 'Home', params: { username: updated!.username } }] });
    } catch {
      setError(t.common.somethingWentWrong);
    } finally {
      setLoading(false);
    }
  };
  // ... render ...
}
```

Key changes from the original design:
- `getUser` and `incrementLoginCount` come from the `useUserStorage()` hook (line 21) instead of being imported directly from `userStorage.ts`. This binds them to the active storage adapter from `StorageContext`.
- The global setup file `jest.setup.language.ts` mocks **both** `LanguageContext` (providing `useLanguage`) and `StorageContext` (providing `useStorage` with an AsyncStorage-backed adapter). This means every component test gets English translations by default and a working in-memory storage adapter without any explicit setup.

Key behaviors to test:
- Renders username/password inputs
- Shows "Sign In" button
- Shows error when fields are empty
- Shows "Invalid credentials" when password is wrong
- Navigates to Home on successful login
- Links to Register screen

### 2.2 The Test File

**File:** `__tests__/LoginScreen.component.test.tsx` (77 lines)

```tsx
import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from '../src/screens/LoginScreen';
import { saveUser } from '../src/storage/userStorage';

jest.mock('@react-navigation/native-stack');

const mockNavigate = jest.fn();
const mockReset = jest.fn();
const navigation: any = { navigate: mockNavigate, reset: mockReset };
const route: any = { params: undefined };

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
```

Let's walk through every test block:

#### Test 1: Renders inputs

```tsx
it('renders username and password inputs', () => {
  renderScreen();
  expect(screen.getByPlaceholderText('Enter your username')).toBeTruthy();
  expect(screen.getByPlaceholderText('Enter your password')).toBeTruthy();
});
```

**What it tests:** The component renders both `TextInput` fields with correct placeholder text.

**Why component level:** This is pure rendering — no mocks needed beyond the navigation mock. It confirms the JSX structure matches the design.

**Arrange/Act/Assert:**
- **Arrange:** `renderScreen()` renders the component with mock navigation
- **Act:** (rendering is the action)
- **Assert:** Both placeholders exist in the rendered output

#### Test 2: Renders Sign In button

```tsx
it('renders Sign In button', () => {
  renderScreen();
  expect(screen.getByText('Sign In')).toBeTruthy();
});
```

Same pattern — this verifies the primary CTA button is visible using text query. Using `getByText` is preferred over `getByTestId` when the text is unique and user-facing because it tests what the user actually sees.

#### Test 3: Empty fields validation

```tsx
it('shows error when fields are empty', async () => {
  renderScreen();
  fireEvent.press(screen.getByText('Sign In'));
  await waitFor(() => {
    expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
  });
});
```

**What it tests:** The validation guard at line 31 of `LoginScreen.tsx` — `if (!username.trim() || !password.trim())`.

**Why component level:** This is a critical UX path: user presses submit without entering data. The test verifies the error message appears without any backend call.

**Key detail:** `fireEvent.press` is synchronous, but state updates (the `setError` call) are batched. We wrap the assertion in `waitFor` so Jest waits for React to re-render.

#### Test 4: Invalid credentials

```tsx
it('shows error for invalid credentials', async () => {
  await saveUser(mockUser);
  renderScreen();
  fireEvent.changeText(screen.getByPlaceholderText('Enter your username'), 'testuser');
  fireEvent.changeText(screen.getByPlaceholderText('Enter your password'), 'wrongpass');
  fireEvent.press(screen.getByText('Sign In'));
  await waitFor(() => {
    expect(screen.getByText('Invalid username or password.')).toBeTruthy();
  });
});
```

**What it tests:** The credential check at line 38 — `if (!user || user.password !== password)`.

**Why component level:** We need `AsyncStorage` populated with a user before rendering. The test calls the real `saveUser()` (which uses the mocked AsyncStorage in-memory store), then simulates typing a wrong password.

**Arrange/Act/Assert:**
- **Arrange:** Save a user with password `pass123`, render the screen
- **Act:** Type username + wrong password, press Sign In
- **Assert:** Error text is visible

#### Test 5: Successful login navigates to Home

```tsx
it('navigates to Home on successful login', async () => {
  await saveUser(mockUser);
  renderScreen();
  fireEvent.changeText(screen.getByPlaceholderText('Enter your username'), 'testuser');
  fireEvent.changeText(screen.getByPlaceholderText('Enter your password'), 'pass123');
  fireEvent.press(screen.getByText('Sign In'));
  await waitFor(() => {
    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'Home', params: { username: 'testuser' } }],
    });
  });
});
```

**What it tests:** The navigation reset call at line 42 — `navigation.reset({ index: 0, routes: [{ name: 'Home', params: { username: updated!.username } }] })`.

**Why component level:** This is the core success path. It tests the entire login flow: read user from storage, validate password, increment count, navigate.

**The mock assertion pattern:** Instead of checking that the Home screen rendered (which would require rendering the navigator), we assert that `mockReset` was called with the correct arguments. This keeps the test isolated to one component.

#### Test 6: Register link navigation

```tsx
it('navigates to Register screen on link press', () => {
  renderScreen();
  fireEvent.press(screen.getByText('Register'));
  expect(mockNavigate).toHaveBeenCalledWith('Register');
});
```

**What it tests:** The navigation call at line 105 — `navigation.navigate('Register')`.

**Why component level:** Verifies the bottom link works. Notice this test does NOT use `waitFor` because `navigation.navigate` is called synchronously inside the press handler — there is no async operation before it.

### 2.3 Running the Tests

```bash
# Run all component tests
npm run test:component

# Run a specific component test file
npm run test:file -- LoginScreen.component.test

# Run with watch mode during development
npm run test:watch
```

The `test:component` script uses the pattern `'\.component\.test\.'` (from `package.json` line 22):

```json
"test:component": "NODE_OPTIONS='--no-warnings' jest --testPathPattern='\\.component\\.test\\.'"
```

---

## 3. Global Mock Setup

The file `jest.setup.language.ts` applies two global mocks that every component test inherits:

### 3.1 `useLanguage` Mock

```typescript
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
```

Every screen calls `useLanguage()` to get translated strings. This mock returns English translations by default so tests don't need to wrap components in a `LanguageProvider`.

### 3.2 `useStorage` Mock

```typescript
jest.mock('./src/storage/StorageContext', () => {
  const AsyncStorage = require('@react-native-async-storage/async-storage').default;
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

This mock wires `StorageContext` to the in-memory AsyncStorage mock. When a component calls `useUserStorage()` (which internally calls `useStorage()`), it receives an adapter that reads/writes to the same mocked AsyncStorage used in unit tests. This means:
- `saveUser()`, `getUser()`, etc. work naturally in component tests
- `AsyncStorage.clear()` in `beforeEach` resets both direct storage calls and context-backed calls
- No `StorageProvider` wrapper is needed in test render calls

---

## 4. Best Practices

### 4.1 Use Test IDs for Interactive Elements, Text Queries for Content

```tsx
// ✅ GOOD: testID for interactive elements that don't have unique text
fireEvent.press(screen.getByTestId('register-button'));

// ✅ GOOD: text-based query for user-facing labels
expect(screen.getByText('Welcome back,')).toBeTruthy();

// ❌ BAD: fragile selector
expect(screen.getByTestId('home-screen')).toBeTruthy();
// (testIDs should be for interaction, not just checking visibility)
```

### 4.2 Always Await State Changes

```tsx
// ✅ GOOD: wrap in waitFor for async state
fireEvent.press(screen.getByText('Sign In'));
await waitFor(() => {
  expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
});

// ❌ BAD: assertion may run before state update
fireEvent.press(screen.getByText('Sign In'));
expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
```

### 4.3 Reset State Between Tests

```tsx
beforeEach(async () => {
  jest.clearAllMocks();    // Clear all jest.fn() call history
  await AsyncStorage.clear(); // Reset storage to clean state
});
```

This prevents test pollution. Without it, `mockNavigate` would accumulate calls from previous tests, and AsyncStorage would retain users saved in earlier tests.

### 4.4 Mock Navigation, Not Screens

```tsx
// ✅ GOOD: mock the navigation prop
const mockNavigate = jest.fn();
const navigation: any = { navigate: mockNavigate, reset: mockReset };
render(<LoginScreen navigation={navigation} route={route} />);

// ❌ BAD: trying to render with real navigator
render(
  <NavigationContainer>
    <NativeStackNavigator>
      <LoginScreen />
    </NativeStackNavigator>
  </NavigationContainer>
);
```

Mocking the navigation prop keeps tests fast, focused, and easy to assert. You don't need to render the entire navigation tree.

### 4.5 Create a `renderScreen` Helper

```tsx
// ✅ GOOD: reuse in every test
const renderScreen = () =>
  render(<LoginScreen navigation={navigation} route={route} />);

// ✅ GOOD: keep fixtures together
const mockUser = {
  username: 'testuser',
  name: 'Test User',
  // ...
};
```

### 4.6 Test Error Boundaries and Missing Data

```tsx
// SettingsScreen tests handle missing country gracefully:
it('handles missing country gracefully', async () => {
  await saveUser({ ...mockUser, country: '' });
  renderScreen();
  await waitFor(() => {
    expect(screen.getByText('Test User')).toBeTruthy();
  });
  expect(screen.queryByText('Australia')).toBeNull();
});
```

### 4.7 Use `queryBy` for Absence Assertions

- `getByText()` throws if element not found — use for "should exist"
- `queryByText()` returns null if element not found — use for "should NOT exist"

```tsx
// ✅ GOOD
expect(screen.queryByTestId('country-option-CA')).toBeNull();

// ❌ BAD — would throw and fail the test
expect(screen.getByTestId('country-option-CA')).toBeTruthy();
```

---

## 5. Common Pitfalls

### 5.1 Forgetting to Mock Native Modules

```tsx
// If you forget this, react-native-image-picker crashes in Jest:
jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(),
  launchImageLibrary: jest.fn(),
}));
```

Native modules like `react-native-image-picker`, `AsyncStorage`, and `react-native-screens` are not available in Jest's Node environment. You must mock them. In this project, AsyncStorage is auto-mocked by the `@react-native/jest-preset` and a manual mock at `__mocks__/@react-native-async-storage/async-storage.js`, but other modules need explicit mocks.

### 5.2 Mocking `useFocusEffect` Without a Navigator

`useFocusEffect` from React Navigation only fires when a screen gains focus inside a Navigator. In component tests there is no Navigator, so it never runs. The `HomeScreen.component.test.tsx` file addresses this:

```tsx
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useFocusEffect: (cb: (() => (() => void) | void) => {
      React.useEffect(() => cb(), []);
    },
  };
});
```

### 5.3 Using `act()` Warnings or Missing `waitFor`

If you see warnings like "An update to Component inside a test was not wrapped in act(...)", you likely forgot to `await` a state update. Either use `waitFor` or `act`:

```tsx
// ✅ GOOD
await waitFor(() => expect(screen.queryByTestId('home-loading')).toBeNull());

// ✅ GOOD (alternative)
await act(async () => { /* trigger update */ });
```

### 5.4 Testing Internal State Instead of Behavior

```tsx
// ❌ BAD: testing internal state
expect(error).toBe('Invalid username or password.');

// ✅ GOOD: testing what the user sees
expect(screen.getByText('Invalid username or password.')).toBeTruthy();
```

### 5.5 Not Clearing AsyncStorage Between Tests

If tests share state in AsyncStorage, one test's `saveUser` call can affect another test's assertions. Always clear storage in `beforeEach`.

---

## 6. Exercises

### Exercise 1: Write a Test for the Loading State

Look at `RegisterScreen.tsx` line 35 — the `useCountries` hook has a `loading` state. The test suite in `RegisterScreen.component.test.tsx` already has a test:

```tsx
it('shows a loading indicator while countries are being fetched', () => {
  mockUseCountries.mockReturnValue({ countries: [], loading: true, error: null });
  renderScreen();
  expect(screen.getByTestId('country-loading')).toBeTruthy();
});
```

**Task:** Write a similar test for `ProfileScreen` — verify that before the user data loads, the `loading-indicator` testID is visible and input fields are absent.

**Hint:** Check `ProfileScreen.tsx` lines 118-123 where the loading state renders an `ActivityIndicator` with `testID="loading-indicator"`.

### Exercise 2: Test the "Already Taken" Username Error

In `RegisterScreen.component.test.tsx`, the test at line 95 verifies the "Username already taken" error by pre-saving a user and then trying to register with the same username.

**Task:** Write a similar test for `LoginScreen` — what happens when `getUser` throws an exception? Check `LoginScreen.tsx` line 43 where the catch block sets an error. Mock the `getUser` function to reject.

**Hint:** You'll need to mock `../src/storage/userStorage` and make `getUser` throw.

### Exercise 3: Full Navigation Flow Test

Write a component test that chains two screens together conceptually — render `LoginScreen`, complete a successful login, then verify that `mockReset` was called correctly, then render `HomeScreen` with the same params and verify the user name appears.

**Hint:** This tests the boundary between two screens at the component level. Create a shared `mockUser` fixture, call `saveUser(mockUser)`, then test each screen independently with the correct props.

---

## 7. Key Takeaways

- Component tests verify **real user-visible behavior** — rendering, interactions, navigation
- Mock navigation, native modules, and external hooks; test the component in isolation
- Use `fireEvent` to simulate interactions and `waitFor` to await async state changes
- Prefer `getByText`/`getByPlaceholderText` for user-facing content, `getByTestId` for interactive elements
- Test all states: loading → empty → data → error → edge cases (missing fields, wrong input)
- Create reusable `renderScreen()` helpers and fixtures to keep tests DRY
- Always clear mocks and storage in `beforeEach` to prevent test pollution
- The `queryBy` variant returns null (not throw) — use it to assert elements are absent
- The global `jest.setup.language.ts` mocks both `useLanguage` and `useStorage`, so every component test gets English translations and a working storage backend automatically

---

## Quiz Questions

**Q1:** What is the difference between `getByText` and `queryByText` in `@testing-library/react-native`?

**A1:** `getByText` throws an error if the element is not found; `queryByText` returns `null`. Use `getByText` when the element MUST exist and `queryByText` when checking for absence.

**Q2:** Why does `LoginScreen.component.test.tsx` mock `@react-navigation/native-stack` at line 7?

**A2:** The `LoginScreen` component receives `navigation` and `route` as props typed with `NativeStackScreenProps`. The import of `@react-navigation/native-stack` provides these TypeScript types. After mocking, the test can pass plain JavaScript objects as navigation props without TypeScript errors or import issues.

**Q3:** In `LoginScreen.component.test.tsx` test "navigates to Home on successful login", why is the assertion on `mockReset` rather than checking for the Home screen's content?

**A3:** Because component tests isolate one screen. The LoginScreen's responsibility is to call `navigation.reset()` with the correct arguments. Verifying the actual Home screen rendering belongs to `HomeScreen.component.test.tsx`.

**Q4:** What would happen if you removed `await AsyncStorage.clear()` from the `beforeEach` block in `LoginScreen.component.test.tsx`?

**A4:** Tests that save users would leave them in storage, polluting subsequent tests. For example, the "navigates to Home on successful login" test (which expects success with `pass123`) would still pass, but the "invalid credentials" test might find the user from a previous test and behave incorrectly.

**Q5:** The `RegisterScreen.component.test.tsx` file uses `mockUseCountries.mockReturnValue(...)` to control what the `useCountries` hook returns. Why is this necessary instead of using the real hook?

**A5:** The real `useCountries` hook makes an HTTP request via `fetch` to a real API. In component tests, real network calls would make tests slow, flaky (dependent on network/server), and non-deterministic. By mocking the hook, tests can instantly inject any state (loading, success, error) and verify the component's response.
