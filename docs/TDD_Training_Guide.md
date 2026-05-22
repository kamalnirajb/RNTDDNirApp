# Test-Driven Development (TDD) in React Native — Beginner's Training Guide

> All examples in this guide come directly from the `Example` project you already have running.

---

## Table of Contents

1. [What is TDD?](#1-what-is-tdd)
2. [The Red → Green → Refactor Cycle](#2-the-red--green--refactor-cycle)
3. [Testing Tools in This Project](#3-testing-tools-in-this-project)
4. [Types of Tests](#4-types-of-tests)
5. [Layer 1 — Unit Tests (Business Logic)](#5-layer-1--unit-tests-business-logic)
6. [Layer 2 — API Tests (Network Layer)](#6-layer-2--api-tests-network-layer)
7. [Layer 3 — Component Tests (UI)](#7-layer-3--component-tests-ui)
8. [Key Testing Patterns](#8-key-testing-patterns)
9. [Running Tests](#9-running-tests)
10. [Step-by-Step Exercise: Add a New Feature with TDD](#10-step-by-step-exercise-add-a-new-feature-with-tdd)
11. [Common Mistakes for Beginners](#11-common-mistakes-for-beginners)
12. [Quick Reference Cheatsheet](#12-quick-reference-cheatsheet)

---

## 1. What is TDD?

**Test-Driven Development** means you write the test *before* you write the feature code.

This feels backwards at first. The idea is:

> "Write a test that describes what you *want* the code to do, then write just enough code to make that test pass."

### Why bother?

| Without TDD | With TDD |
|---|---|
| You write code, then wonder if it works | You know exactly what "working" means before you start |
| Bugs are discovered in production | Bugs are caught at your keyboard |
| Refactoring is scary (might break things) | Refactoring is safe (tests will catch regressions) |
| Hard to onboard new team members | Tests document expected behaviour |

---

## 2. The Red → Green → Refactor Cycle

This is the heartbeat of TDD. Every feature follows three steps:

```
🔴 RED      Write a failing test
⬇
🟢 GREEN    Write the minimum code to make it pass
⬇
🔵 REFACTOR Clean up — don't change behaviour, just improve the code
⬇
🔴 RED      Write the next test ...
```

### TDD Cycle — Flow Diagram

```mermaid
flowchart TD
    START([Start: New feature or bug fix]) --> WRITE_TEST

    WRITE_TEST["🔴 RED\nWrite a failing test\n(describe what the code SHOULD do)"]
    WRITE_TEST --> RUN1[Run the test]
    RUN1 --> FAIL{Does it fail?}

    FAIL -->|No — test passes without code| WRONG["⚠️ Test is wrong!\nIt should fail first.\nFix your test."]
    WRONG --> WRITE_TEST

    FAIL -->|Yes ✓| WRITE_CODE

    WRITE_CODE["🟢 GREEN\nWrite minimum code\nto make the test pass"]
    WRITE_CODE --> RUN2[Run the test]
    RUN2 --> PASS{Does it pass?}

    PASS -->|No| FIX["Fix the code\n(not the test)"]
    FIX --> RUN2

    PASS -->|Yes ✓| REFACTOR

    REFACTOR["🔵 REFACTOR\nClean up the code\n(rename, simplify, extract)\nDo NOT change behaviour"]
    REFACTOR --> RUN3[Run all tests]
    RUN3 --> STILL_PASS{All tests still pass?}

    STILL_PASS -->|No| UNDO["Undo refactor step\nand try again"]
    UNDO --> REFACTOR

    STILL_PASS -->|Yes ✓| NEXT{More features\nor edge cases?}

    NEXT -->|Yes| WRITE_TEST
    NEXT -->|No| DONE([Done ✓])

    style WRITE_TEST fill:#DC2626,color:#fff
    style WRITE_CODE fill:#16A34A,color:#fff
    style REFACTOR fill:#1D4ED8,color:#fff
    style DONE fill:#16A34A,color:#fff
    style WRONG fill:#D97706,color:#fff
```

**Real example from this project — adding `deleteUser`:**

```
🔴 RED:     Write test: "removes the user from storage"
             → Run test → FAILS (deleteUser doesn't exist yet)

🟢 GREEN:   Add deleteUser() to userStorage.ts
             → Run test → PASSES

🔵 REFACTOR: Nothing to clean up here — keep going to the next test
```

---

## 3. Testing Tools in This Project

### Jest
The **test runner**. It finds test files, runs them, and reports results.

```sh
npx jest                     # run all tests
npx jest __tests__/Login*    # run one file
```

### @testing-library/react-native (RNTL)
Renders React Native components in a JS environment (no simulator needed) and provides helpers to find and interact with elements.

```ts
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
```

| Function | What it does |
|---|---|
| `render(<Component />)` | Mount the component into a virtual tree |
| `screen.getByText('Sign In')` | Find an element by its visible text |
| `screen.getByPlaceholderText('...')` | Find an input by its placeholder |
| `screen.getByTestId('login-btn')` | Find an element by `testID` prop |
| `screen.queryByTestId('x')` | Like getBy but returns `null` instead of throwing |
| `fireEvent.press(element)` | Simulate a button tap |
| `fireEvent.changeText(input, 'abc')` | Simulate typing into a TextInput |
| `waitFor(() => expect(...))` | Wait for async state updates to settle |

### MSW (Mock Service Worker) v2
Intercepts real `fetch()` calls at the network layer during tests — no need to mock `fetch` manually.

```ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
const server = setupServer();
```

---

## 4. Types of Tests

This project has **three layers** of tests, from simplest to most complex.

```
┌──────────────────────────────────┐
│   Layer 3: Component Tests       │  Tests the UI from a user's perspective
│   (LoginScreen, ProfileScreen…)  │
├──────────────────────────────────┤
│   Layer 2: API Tests             │  Tests network calls
│   (countriesApi.test.ts)         │
├──────────────────────────────────┤
│   Layer 1: Unit Tests            │  Tests pure logic functions
│   (userStorage.test.ts)          │
└──────────────────────────────────┘
```

Start at the bottom. Layer 1 is the easiest to write and fastest to run.

### Testing Pyramid — What each layer covers

```mermaid
flowchart TB
    subgraph L3["Layer 3 · Component Tests  (slowest, most realistic)"]
        direction LR
        CT1["LoginScreen.test.tsx\n12 tests"]
        CT2["RegisterScreen.test.tsx\n12 tests"]
        CT3["ProfileScreen.test.tsx\n9 tests"]
    end

    subgraph L2["Layer 2 · API Tests  (medium)"]
        direction LR
        AT1["countriesApi.test.ts\n5 tests"]
    end

    subgraph L1["Layer 1 · Unit Tests  (fastest, most isolated)"]
        direction LR
        UT1["userStorage.test.ts\n12 tests"]
        UT2["LanguageContext.test.tsx\n5 tests"]
    end

    L3 -->|depends on| L2
    L3 -->|depends on| L1
    L2 -->|verifies| API[(REST Countries API\nhttps://restcountries.com)]
    L1 -->|verifies| AS[(AsyncStorage\nin-memory mock)]

    style L3 fill:#FEF3C7
    style L2 fill:#DBEAFE
    style L1 fill:#DCFCE7
```

### How each layer is isolated

```mermaid
flowchart LR
    subgraph PROD["Production code"]
        SC[Screen Component] --> HOOK[useCountries hook]
        SC --> STORE[userStorage]
        HOOK --> API[countriesApi.ts\nfetch to network]
        STORE --> AS2[AsyncStorage\nnative module]
    end

    subgraph TEST["In tests — what gets replaced"]
        MOCK_NAV["🔄 navigation mock\njest.fn()"]
        MOCK_HOOK["🔄 useCountries mock\nmockUseCountries.fn()"]
        MOCK_AS["🔄 AsyncStorage mock\nin-memory JS object"]
        MSW_INT["🔄 MSW server\nintercepts fetch()"]
    end

    MOCK_NAV -.->|replaces| SC
    MOCK_HOOK -.->|replaces| HOOK
    MOCK_AS -.->|replaces| AS2
    MSW_INT -.->|intercepts| API

    style TEST fill:#FEF9C3
    style PROD fill:#F0FDF4
```

---

## 5. Layer 1 — Unit Tests (Business Logic)

### How a unit test runs — sequence diagram

```mermaid
sequenceDiagram
    participant Jest
    participant Test as userStorage.test.ts
    participant Fn as saveUser / getUser
    participant Mock as AsyncStorage (in-memory mock)

    Jest->>Test: beforeEach — AsyncStorage.clear()
    Mock-->>Test: cleared ✓

    Jest->>Test: run "saves and retrieves a user"
    Test->>Fn: saveUser(mockUser)
    Fn->>Mock: AsyncStorage.setItem('user_johndoe', JSON)
    Mock-->>Fn: OK
    Fn-->>Test: resolved

    Test->>Fn: getUser('johndoe')
    Fn->>Mock: AsyncStorage.getItem('user_johndoe')
    Mock-->>Fn: JSON string
    Fn-->>Test: parsed User object

    Test->>Jest: expect(result).toEqual(mockUser)
    Jest-->>Test: ✓ PASS
```

**File:** `__tests__/userStorage.test.ts`
**Tests:** `src/storage/userStorage.ts`

Unit tests test a single function in isolation. No UI, no network.

### Anatomy of a Unit Test

```ts
// File: __tests__/userStorage.test.ts

import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveUser, getUser } from '../src/storage/userStorage';

// A shared test user — reused across multiple tests
const mockUser = {
  username: 'johndoe',
  name: 'John Doe',
  email: 'john@example.com',
  password: 'secret123',
  loginCount: 0,
  country: 'Australia',
};

// Reset storage before each test so tests don't affect each other
beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('saveUser / getUser', () => {

  it('saves and retrieves a user', async () => {
    // ARRANGE — set up the data
    await saveUser(mockUser);

    // ACT — call the function under test
    const result = await getUser('johndoe');

    // ASSERT — check the result
    expect(result).toEqual(mockUser);
  });

  it('returns null for unknown username', async () => {
    const result = await getUser('nobody');
    expect(result).toBeNull();
  });

});
```

### Reading the structure

| Keyword | Purpose |
|---|---|
| `describe('group name', …)` | Groups related tests together |
| `it('description', async () => {…})` | One test case. The description should read like a sentence. |
| `beforeEach(async () => {…})` | Runs before every `it()` block — used for cleanup |
| `expect(value).toEqual(…)` | Assertion — the test fails if this is not true |

### All assertions used in this project

```ts
expect(result).toEqual(mockUser)           // deep equality (objects)
expect(result?.name).toBe('Jane Doe')      // strict equality (primitives)
expect(result).toBeNull()                  // exactly null
expect(result).not.toBeNull()              // not null
expect(result?.loginCount).toBe(1)         // numeric check
expect(screen.getByText('...')).toBeTruthy() // element exists
expect(screen.queryByTestId('x')).toBeNull() // element is ABSENT
```

### Real test: backward compatibility

This test documents a hidden constraint: old records stored before the `country` field was added must still load correctly.

```ts
it('returns empty string for country on legacy records', async () => {
  // Simulate a record written before the country field existed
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
  expect(result?.country).toBe('');  // default must be empty string, not undefined
});
```

Without this test, a future developer might change `getUser()` and accidentally break users who registered before the `country` field was added.

---

## 6. Layer 2 — API Tests (Network Layer)

### How MSW intercepts the network — sequence diagram

```mermaid
sequenceDiagram
    participant Test as countriesApi.test.ts
    participant Fn as fetchCountries()
    participant MSW as MSW Server (fake)
    participant Real as Real Internet ❌

    Test->>MSW: server.use(http.get(URL, handler))
    Note over MSW: MSW registers a fake handler

    Test->>Fn: fetchCountries()
    Fn->>MSW: fetch('https://restcountries.com/…')
    Note over Real: Never reached
    MSW-->>Fn: HttpResponse.json([…])
    Fn-->>Test: sorted Country[]

    Test->>Test: expect(result).toEqual([…]) ✓

    Note over Test,MSW: afterEach: server.resetHandlers()
    Note over Test,MSW: afterAll: server.close()
```

**File:** `__tests__/countriesApi.test.ts`
**Tests:** `src/api/countriesApi.ts`

These tests verify that your HTTP client handles both success and failure cases.

### MSW Server Setup

```ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { fetchCountries } from '../src/api/countriesApi';

const API_URL = 'https://restcountries.com/v3.1/all';

// Create the fake server — no actual HTTP goes out
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));  // catch accidental real requests
afterEach(() => server.resetHandlers());  // reset between tests
afterAll(() => server.close());
```

### Success case

```ts
it('returns countries sorted alphabetically by name', async () => {
  // Tell MSW what to return when fetchCountries() calls the API
  server.use(
    http.get(API_URL, () =>
      HttpResponse.json([
        { name: { common: 'Zimbabwe' }, cca2: 'ZW' },
        { name: { common: 'Australia' }, cca2: 'AU' },
        { name: { common: 'Canada' }, cca2: 'CA' },
      ]),
    ),
  );

  const result = await fetchCountries();

  // The function must sort the results
  expect(result).toEqual([
    { name: 'Australia', code: 'AU' },
    { name: 'Canada', code: 'CA' },
    { name: 'Zimbabwe', code: 'ZW' },
  ]);
});
```

### Error cases

```ts
it('throws when the API returns a 500 error', async () => {
  server.use(
    http.get(API_URL, () =>
      new HttpResponse(null, { status: 500 }),
    ),
  );

  // .rejects.toThrow() asserts that the promise rejects
  await expect(fetchCountries()).rejects.toThrow('REST Countries API error: 500');
});

it('throws when the request times out', async () => {
  jest.useFakeTimers();  // control the clock

  server.use(
    http.get(API_URL, async () => {
      await new Promise<never>(() => {});  // hang forever
    }),
  );

  const promise = fetchCountries();
  jest.advanceTimersByTime(6_000);  // skip 6 seconds

  await expect(promise).rejects.toThrow();  // AbortController fires

  jest.useRealTimers();  // restore real clock
});
```

> **Key insight:** MSW intercepts the real `fetch()` call your production code makes. You are testing your real code, not a mock of it.

---

## 7. Layer 3 — Component Tests (UI)

### How a login flow test runs — sequence diagram

```mermaid
sequenceDiagram
    participant Test as LoginScreen.test.tsx
    participant RNTL as @testing-library/react-native
    participant Screen as LoginScreen component
    participant Storage as userStorage (real)
    participant AS as AsyncStorage (mock)
    participant Nav as navigation mock (jest.fn)

    Test->>AS: saveUser(mockUser)  — seed storage
    Test->>RNTL: render(<LoginScreen navigation={nav} route={route} />)
    RNTL->>Screen: mount component

    Test->>RNTL: fireEvent.changeText(usernameInput, 'testuser')
    RNTL->>Screen: onChangeText('testuser') → state update

    Test->>RNTL: fireEvent.changeText(passwordInput, 'pass123')
    RNTL->>Screen: onChangeText('pass123') → state update

    Test->>RNTL: fireEvent.press(signInButton)
    RNTL->>Screen: onPress → handleLogin()
    Screen->>Storage: getUser('testuser')
    Storage->>AS: AsyncStorage.getItem('user_testuser')
    AS-->>Storage: JSON string
    Storage-->>Screen: User object

    Screen->>Storage: incrementLoginCount('testuser')
    Storage->>AS: AsyncStorage.setItem(…)

    Screen->>Nav: navigation.reset({ index: 0, routes: [{name: 'Home', params: {username: 'testuser'}}] })
    Nav-->>Screen: (mock records the call)

    Test->>RNTL: await waitFor(() => expect(mockReset).toHaveBeenCalledWith(…))
    RNTL-->>Test: ✓ PASS
```

**Files:** `LoginScreen.test.tsx`, `RegisterScreen.test.tsx`, `ProfileScreen.test.tsx`
**Tests:** The actual screen components as a user would interact with them.

### Setup pattern

Every screen test file follows this structure:

```ts
import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from '../src/screens/LoginScreen';
import { saveUser } from '../src/storage/userStorage';

// 1. Mock navigation — navigation is not available in Jest
jest.mock('@react-navigation/native-stack');
const mockNavigate = jest.fn();
const mockReset = jest.fn();
const navigation: any = { navigate: mockNavigate, reset: mockReset };
const route: any = { params: undefined };

// 2. Helper to render the screen with fake navigation props
const renderScreen = () => render(<LoginScreen navigation={navigation} route={route} />);

// 3. Clean up between tests
beforeEach(async () => {
  jest.clearAllMocks();  // reset mock call counts
  await AsyncStorage.clear();  // wipe storage
});
```

### Finding elements

```ts
// By visible text
screen.getByText('Sign In')

// By placeholder (for TextInput)
screen.getByPlaceholderText('Enter your username')

// By testID (add testID="my-btn" to the component)
screen.getByTestId('register-button')

// By current value of a TextInput
screen.getByDisplayValue('400000000')

// queryBy returns null instead of throwing — use to assert absence
screen.queryByTestId('code-search-input')  // → null if not rendered
```

### Simulating user interactions

```ts
// Tap a button
fireEvent.press(screen.getByText('Sign In'));

// Type in a field
fireEvent.changeText(
  screen.getByPlaceholderText('Enter your username'),
  'testuser'
);
```

### Testing async behaviour

Any time your component does something asynchronous (fetching storage, calling an API), you need `waitFor`:

```ts
it('shows error for invalid credentials', async () => {
  await saveUser(mockUser);      // set up storage first
  renderScreen();

  fireEvent.changeText(screen.getByPlaceholderText('Enter your username'), 'testuser');
  fireEvent.changeText(screen.getByPlaceholderText('Enter your password'), 'wrongpass');
  fireEvent.press(screen.getByText('Sign In'));

  // waitFor keeps retrying the assertion until it passes or times out
  await waitFor(() => {
    expect(screen.getByText('Invalid username or password.')).toBeTruthy();
  });
});
```

### Testing navigation

```ts
it('navigates to Home on successful login', async () => {
  await saveUser(mockUser);
  renderScreen();
  fireEvent.changeText(screen.getByPlaceholderText('Enter your username'), 'testuser');
  fireEvent.changeText(screen.getByPlaceholderText('Enter your password'), 'pass123');
  fireEvent.press(screen.getByText('Sign In'));

  await waitFor(() => {
    // Check what navigation.reset() was called with
    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'Home', params: { username: 'testuser' } }],
    });
  });
});
```

### Testing storage side effects

When `Alert.alert()` is a no-op in Jest, test storage directly instead:

```ts
it('saves updated profile to storage', async () => {
  await saveUser(mockUser);
  renderScreen();
  await waitFor(() => screen.getByTestId('phone-input'));

  // User changes phone number
  fireEvent.changeText(screen.getByTestId('phone-input'), '499999999');
  fireEvent.press(screen.getByTestId('save-profile-btn'));

  // Verify AsyncStorage was actually updated
  const { getUser } = require('../src/storage/userStorage');
  await waitFor(async () => {
    const updated = await getUser('testuser');
    expect(updated?.phone).toBe('499999999');
  });
});
```

### Mocking native modules

React Native native modules (camera, image picker) don't exist in Jest. Mock them:

```ts
// In the test file:
jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(),
  launchImageLibrary: jest.fn(),
}));

// OR as a file: __mocks__/react-native-image-picker.js
export const launchCamera = jest.fn();
export const launchImageLibrary = jest.fn();
```

### Mocking hooks

The `useCountries` hook makes a real network call. In component tests, control it:

```ts
const mockUseCountries = jest.fn();
jest.mock('../src/hooks/useCountries', () => ({
  useCountries: () => mockUseCountries(),
}));

beforeEach(() => {
  // Provide canned data — no network needed
  mockUseCountries.mockReturnValue({
    countries: [{ name: 'Australia', code: 'AU' }],
    loading: false,
    error: null,
  });
});
```

---

## 8. Key Testing Patterns

### Pattern 1 — Arrange / Act / Assert (AAA)

Every test should have these three stages, even if not labeled:

```ts
it('increments loginCount by 1', async () => {
  // ARRANGE
  await saveUser(mockUser);  // loginCount starts at 0

  // ACT
  const updated = await incrementLoginCount('johndoe');

  // ASSERT
  expect(updated?.loginCount).toBe(1);
});
```

### Pattern 2 — Test isolation with beforeEach

Tests must not depend on each other. Always clean up:

```ts
beforeEach(async () => {
  jest.clearAllMocks();    // reset jest.fn() call history
  await AsyncStorage.clear();  // wipe storage
});
```

If you skip this, a test that saves a user might cause the next test (which expects no user) to fail — even though that second test's own logic is correct.

### Pattern 3 — One assertion per concept

Bad (testing two unrelated things in one test):

```ts
it('saves user and increments count', async () => {
  await saveUser(mockUser);
  const result = await getUser('johndoe');
  expect(result).toEqual(mockUser);
  // AND ALSO:
  const updated = await incrementLoginCount('johndoe');
  expect(updated?.loginCount).toBe(1);
});
```

Good (each test has one clear purpose):

```ts
it('saves and retrieves a user', async () => {
  await saveUser(mockUser);
  expect(await getUser('johndoe')).toEqual(mockUser);
});

it('increments loginCount by 1', async () => {
  await saveUser(mockUser);
  const updated = await incrementLoginCount('johndoe');
  expect(updated?.loginCount).toBe(1);
});
```

### Pattern 4 — Test the edge cases

The happy path is only half the job. Always add tests for:
- Empty input
- Wrong input
- Missing data
- Network failure
- Already-exists scenarios

From `userStorage.test.ts`:

```ts
it('returns null for unknown username', async () => { … });
it('is case-insensitive for username key', async () => { … });
it('overwrites existing user on re-save', async () => { … });
it('returns null for unknown username [for incrementLoginCount]', async () => { … });
it('returns empty string for country on legacy records', async () => { … });
```

### Pattern 5 — testID for components with multiple similar elements

When two buttons have the same text or are hard to find uniquely, add `testID`:

```tsx
// In the component:
<TouchableOpacity testID="register-button" onPress={handleRegister}>
  <Text>Create Account</Text>
</TouchableOpacity>

// In the test:
fireEvent.press(screen.getByTestId('register-button'));
```

---

## 9. Running Tests

```sh
# Run all 50 tests
npx jest --no-coverage

# Run one file
npx jest __tests__/userStorage.test.ts

# Run tests matching a name pattern
npx jest -t "increments loginCount"

# Watch mode — re-runs on file save
npx jest --watch

# See which lines are covered
npx jest --coverage
```

### Reading test output

```
PASS __tests__/userStorage.test.ts
  userStorage
    saveUser / getUser
      ✓ saves and retrieves a user (12 ms)
      ✓ returns null for unknown username (3 ms)
      ✓ is case-insensitive for username key (4 ms)
    incrementLoginCount
      ✓ increments loginCount by 1 (5 ms)
      ✗ persists the incremented count (8 ms)   ← FAILING
```

A failing test shows:
- The test name
- The line number where the assertion failed
- What was expected vs. what was received

---

## 10. Step-by-Step Exercise: Add a New Feature with TDD

### Exercise walkthrough — flow diagram

```mermaid
flowchart TD
    E1["📝 Step 1\nAdd import for clearAllUsers\nto the test file"]
    E1 --> E2

    E2["🔴 Step 2\nWrite the test body\n'removes all users from storage'"]
    E2 --> E3

    E3["▶ Step 3\nnpx jest __tests__/userStorage.test.ts"]
    E3 --> E4{Result?}

    E4 -->|"FAIL ✓\n(clearAllUsers not found)"| E5
    E4 -->|"PASS ✗\n(shouldn't pass yet!)"| E_WRONG["Test is wrong — fix it"]
    E_WRONG --> E2

    E5["🟢 Step 4\nAdd clearAllUsers() to userStorage.ts\nfilter 'user_' keys → multiRemove"]
    E5 --> E6

    E6["▶ Step 5\nnpx jest __tests__/userStorage.test.ts"]
    E6 --> E7{Result?}

    E7 -->|"PASS ✓"| E8
    E7 -->|"FAIL"| E9["Fix the code\n(not the test)"]
    E9 --> E6

    E8["🔵 Step 6\nRefactor if needed\nRun all tests to check no regressions"]
    E8 --> E10

    E10["📝 Step 7\nWrite edge case tests:\n• empty storage\n• only removes user_ keys"]
    E10 --> E3

    style E2 fill:#DC2626,color:#fff
    style E5 fill:#16A34A,color:#fff
    style E8 fill:#1D4ED8,color:#fff
    style E_WRONG fill:#D97706,color:#fff
```

Let's add a `clearAllUsers()` function to `userStorage.ts` using TDD.

### Step 1 — 🔴 Write the failing test first

Add to `__tests__/userStorage.test.ts`:

```ts
describe('clearAllUsers', () => {
  it('removes all users from storage', async () => {
    // ARRANGE: save two users
    await saveUser(mockUser);
    await saveUser({ ...mockUser, username: 'janedoe', email: 'jane@example.com' });

    // ACT: clear everything
    await clearAllUsers();

    // ASSERT: both are gone
    expect(await getUser('johndoe')).toBeNull();
    expect(await getUser('janedoe')).toBeNull();
  });
});
```

Update the import at the top:

```ts
import { saveUser, getUser, incrementLoginCount, deleteUser, clearAllUsers } from '../src/storage/userStorage';
```

Run the test — it must fail:

```sh
npx jest __tests__/userStorage.test.ts
# → FAIL — clearAllUsers is not a function
```

### Step 2 — 🟢 Write the minimum code to make it pass

In `src/storage/userStorage.ts`, add:

```ts
export async function clearAllUsers(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const userKeys = keys.filter(k => k.startsWith('user_'));
  await AsyncStorage.multiRemove(userKeys);
}
```

Run the test again:

```sh
npx jest __tests__/userStorage.test.ts
# → PASS ✓
```

### Step 3 — 🔵 Refactor (if needed)

The code is already clean — nothing to refactor. Move on to the next test.

### Step 4 — Think of edge cases and write more tests

```ts
it('does nothing when there are no users', async () => {
  // Should not throw when storage is already empty
  await expect(clearAllUsers()).resolves.toBeUndefined();
});

it('only removes user_ keys, not other AsyncStorage data', async () => {
  await AsyncStorage.setItem('language_preference', 'hi');
  await saveUser(mockUser);

  await clearAllUsers();

  // User is gone
  expect(await getUser('johndoe')).toBeNull();
  // But language preference is still there
  expect(await AsyncStorage.getItem('language_preference')).toBe('hi');
});
```

This is TDD in action: the tests tell you requirements you hadn't thought of yet.

---

## 11. Common Mistakes for Beginners

### Mistake 1 — Forgetting `await`

```ts
// WRONG — getUser returns a Promise, not a User
const result = getUser('johndoe');
expect(result).toEqual(mockUser);  // always fails — result is a Promise object

// CORRECT
const result = await getUser('johndoe');
expect(result).toEqual(mockUser);
```

### Mistake 2 — Not using `waitFor` for async UI updates

```ts
// WRONG — the error text may not be rendered yet
fireEvent.press(screen.getByText('Sign In'));
expect(screen.getByText('Please fill in all fields.')).toBeTruthy();  // flaky!

// CORRECT
fireEvent.press(screen.getByText('Sign In'));
await waitFor(() => {
  expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
});
```

### Mistake 3 — Tests sharing state

```ts
// WRONG — if test A saves a user, test B finds it and fails unexpectedly
it('test A', async () => { await saveUser(mockUser); });
it('test B', async () => { expect(await getUser('johndoe')).toBeNull(); }); // FAILS

// CORRECT — always have beforeEach clear storage
beforeEach(async () => { await AsyncStorage.clear(); });
```

### Mistake 4 — Testing implementation details

```ts
// WRONG — testing internal state, not behaviour
expect(component.state.isLoading).toBe(false);

// CORRECT — test what the user sees
expect(screen.queryByTestId('loading-indicator')).toBeNull();
```

### Mistake 5 — Making tests depend on each other

```ts
// WRONG — test 2 only works if test 1 ran first
it('test 1 — saves user', async () => { await saveUser(mockUser); });
it('test 2 — retrieves user', async () => { expect(await getUser('johndoe')).toBeTruthy(); });

// CORRECT — each test is self-contained
it('test 2 — retrieves user', async () => {
  await saveUser(mockUser);  // set up its own data
  expect(await getUser('johndoe')).toBeTruthy();
});
```

---

## 12. Quick Reference Cheatsheet

### Test file structure

```ts
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const mockNavigate = jest.fn();
const navigation: any = { navigate: mockNavigate };
const route: any = { params: { username: 'testuser' } };

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('MyScreen', () => {
  it('renders correctly', () => { … });
  it('handles user input', async () => { … });
  it('shows error on failure', async () => { … });
  it('navigates on success', async () => { … });
});
```

### Finding elements

```ts
screen.getByText('...')              // visible text
screen.getByPlaceholderText('...')   // input placeholder
screen.getByTestId('my-id')          // testID prop
screen.getByDisplayValue('...')      // current input value
screen.queryByTestId('x')            // returns null if not found (no throw)
```

### User interactions

```ts
fireEvent.press(element)
fireEvent.changeText(input, 'new value')
fireEvent.scroll(list, { nativeEvent: { … } })
```

### Assertions

```ts
expect(x).toBe('exact')             // primitive equality
expect(x).toEqual({ … })            // deep equality
expect(x).toBeNull()
expect(x).not.toBeNull()
expect(x).toBeTruthy()
expect(fn).toHaveBeenCalledWith(…)  // mock was called with args
await expect(promise).rejects.toThrow('message')
```

### Mocking a hook

```ts
jest.mock('../src/hooks/useCountries', () => ({
  useCountries: () => ({ countries: [], loading: false, error: null }),
}));
```

### Mocking a native module

```ts
jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(),
  launchImageLibrary: jest.fn(),
}));
```

### MSW server for API tests

```ts
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it('handles success', async () => {
  server.use(http.get(URL, () => HttpResponse.json({ … })));
  const result = await fetchSomething();
  expect(result).toEqual(…);
});
```

---

---

## 13. Full Project Test Map

```mermaid
flowchart LR
    subgraph Tests["__tests__/"]
        TS1["userStorage.test.ts\n12 tests"]
        TS2["countriesApi.test.ts\n5 tests"]
        TS3["LanguageContext.test.tsx\n5 tests"]
        TS4["LoginScreen.test.tsx\n6 tests"]
        TS5["RegisterScreen.test.tsx\n12 tests"]
        TS6["ProfileScreen.test.tsx\n9 tests"]
        TS7["App.test.tsx\n1 test"]
    end

    subgraph Source["src/"]
        SRC1["storage/userStorage.ts"]
        SRC2["api/countriesApi.ts"]
        SRC3["context/LanguageContext.tsx"]
        SRC4["screens/LoginScreen.tsx"]
        SRC5["screens/RegisterScreen.tsx"]
        SRC6["screens/ProfileScreen.tsx"]
        SRC7["App.tsx"]
    end

    subgraph Mocks["__mocks__ / jest.setup"]
        M1["AsyncStorage\n(in-memory)"]
        M2["MSW server\n(fake network)"]
        M3["useLanguage\n(English strings)"]
        M4["react-native-image-picker\n(jest.fn stubs)"]
        M5["navigation\n(jest.fn)"]
    end

    TS1 -->|tests| SRC1
    TS2 -->|tests| SRC2
    TS3 -->|tests| SRC3
    TS4 -->|tests| SRC4
    TS5 -->|tests| SRC5
    TS6 -->|tests| SRC6
    TS7 -->|smoke test| SRC7

    M1 -.->|replaces native| TS1
    M1 -.->|replaces native| TS4
    M1 -.->|replaces native| TS5
    M1 -.->|replaces native| TS6
    M2 -.->|intercepts fetch| TS2
    M3 -.->|i18n strings| TS4
    M3 -.->|i18n strings| TS5
    M3 -.->|i18n strings| TS6
    M4 -.->|image picker| TS6
    M5 -.->|navigation| TS4
    M5 -.->|navigation| TS5
    M5 -.->|navigation| TS6

    style Tests fill:#FEF3C7
    style Source fill:#DCFCE7
    style Mocks fill:#EDE9FE
```

---

> **Next step:** Open `__tests__/userStorage.test.ts` and read through each test alongside `src/storage/userStorage.ts`. Try adding the `clearAllUsers` exercise in section 10 yourself.
