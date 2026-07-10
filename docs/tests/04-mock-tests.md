# Chapter 4: Mock Tests

## Learning Objectives

- Understand the role of mock contract tests in validating your testing infrastructure
- Write tests that verify mocks behave like the real APIs they replace
- Use manual mocks (`jest.mock`) and learn when to verify their contract
- Distinguish between mock verification tests and mock assertions inside component tests
- Recognize when a mock contract test prevents a silent CI failure

## Prerequisites

- Jest manual mocks (`jest.mock('module')`)
- Understanding of `jest.fn()` and mock return values
- Familiarity with `@react-native-async-storage/async-storage` and its in-memory mock
- Experience with React context and hooks (specifically `LanguageContext`)
- Understanding of the `StorageContext` adapter pattern and its global mock

---

## 1. What Are Mock Tests?

### Definition

A **mock contract test** (or mock verification test) is a test that validates the behavior of a mock implementation — not the real production code. Its purpose is to ensure that the mock correctly mimics the real dependency's API so that other tests (component, integration) can trust the mock.

In this project there are two dedicated mock contract test files:

```
__tests__/
├── asyncStorage.mock.test.ts       ← Verifies AsyncStorage mock API
└── useLanguage.mock.test.ts        ← Verifies LanguageContext mock shape
```

### When to Use Mock Contract Tests

- When you have a **shared mock** used across many tests (e.g., the global `useLanguage` mock in `jest.setup.language.ts`)
- When the dependency has a **complex API** that could break if the mock drifts from reality (e.g., AsyncStorage with `setItem`, `getItem`, `removeItem`, `clear`, `getAllKeys`, `multiGet`, `multiSet`, `multiRemove`)
- When upgrading a library — the real API might change, and the mock should be updated to match
- **Not** for simple one-off mocks inside a single test file (those are covered by the tests that use them)

### The Testing Trophy Context

```
         ┌─────────────┐
         │   E2E tests  │
         ├─────────────┤
         │ Integration  │ ← uses mocked storage & context
         ├─────────────┤
         │ Component    │ ← relies on mock contracts being correct
         ├─────────────┤
         │  Unit tests  │ ← tests pure logic
         ├─────────────┤
         │  Mock tests  │ ← YOU ARE HERE: verify the mocks themselves
         └─────────────┘
```

Mock contract tests sit at the **foundation** of the testing pyramid. If the AsyncStorage mock is broken, nearly every component test that calls `saveUser()` or `getUser()` will fail — but silently, with confusing error messages. These tests catch that early.

### What Makes a Good Mock Contract Test

1. **Documents the expected API** — every method and its signature is explicitly tested
2. **Tests boundary behaviors** — e.g., `getItem` returns `null` for missing keys, `clear` wipes everything
3. **Covers multi-operations** — `multiGet`, `multiSet`, `multiRemove` for bulk storage APIs
4. **Is simple and standalone** — no other mocks or complex setup
5. **Runs fast** — these are the fastest tests in the suite

---

## 2. Real-World Example

### 2.1 The AsyncStorage Mock Contract

**File:** `__tests__/asyncStorage.mock.test.ts` (72 lines)

This project uses `@react-native-async-storage/async-storage` for persistence. The Jest preset provides auto-mocking, but the project also includes a **manual mock** at `__mocks__/@react-native-async-storage/async-storage.js` that overrides the preset default. This manual mock wraps an in-memory `store` object with `jest.fn()` spies so every call can be inspected:

```javascript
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
  multiGet: jest.fn(keys => Promise.resolve(keys.map(k => [k, store[k] ?? null]))),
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

The contract test exercises this mock to verify every method matches the real API:

```tsx
import AsyncStorage from '@react-native-async-storage/async-storage';

const storage = AsyncStorage as unknown as {
  setItem: (key: string, value: string) => Promise<void>;
  getItem: (key: string) => Promise<string | null>;
  removeItem: (key: string) => Promise<void>;
  clear: () => Promise<void>;
  getAllKeys: () => Promise<string[]>;
  multiGet: (keys: string[]) => Promise<[string, string | null][]>;
  multiSet: (pairs: [string, string][]) => Promise<void>;
  multiRemove: (keys: string[]) => Promise<void>;
};

describe('AsyncStorage mock contract', () => {
  beforeEach(async () => {
    await storage.clear();
  });

  it('setItem stores a string value', async () => {
    await storage.setItem('key1', 'value1');
    const result = await storage.getItem('key1');
    expect(result).toBe('value1');
  });

  it('getItem returns null for missing keys', async () => {
    const result = await storage.getItem('nonexistent');
    expect(result).toBeNull();
  });

  it('removeItem deletes a key', async () => {
    await storage.setItem('key1', 'value1');
    await storage.removeItem('key1');
    const result = await storage.getItem('key1');
    expect(result).toBeNull();
  });

  it('clear removes all keys', async () => {
    await storage.setItem('key1', 'value1');
    await storage.setItem('key2', 'value2');
    await storage.clear();
    expect(await storage.getItem('key1')).toBeNull();
    expect(await storage.getItem('key2')).toBeNull();
  });

  it('getAllKeys returns all stored keys', async () => {
    await storage.setItem('a', '1');
    await storage.setItem('b', '2');
    const keys = await storage.getAllKeys();
    expect(keys.sort()).toEqual(['a', 'b']);
  });

  it('multiGet returns key-value pairs', async () => {
    await storage.setItem('x', '10');
    await storage.setItem('y', '20');
    const pairs = await storage.multiGet(['x', 'y']);
    expect(pairs).toEqual([['x', '10'], ['y', '20']]);
  });

  it('multiSet stores multiple key-value pairs', async () => {
    await storage.multiSet([['a', '1'], ['b', '2']]);
    expect(await storage.getItem('a')).toBe('1');
    expect(await storage.getItem('b')).toBe('2');
  });

  it('multiRemove deletes multiple keys', async () => {
    await storage.multiSet([['a', '1'], ['b', '2'], ['c', '3']]);
    await storage.multiRemove(['a', 'c']);
    expect(await storage.getItem('a')).toBeNull();
    expect(await storage.getItem('b')).toBe('2');
    expect(await storage.getItem('c')).toBeNull();
  });
});
```

#### Walkthrough of Each Test

**Test 1: `setItem stores a string value`** — Verifies the fundamental write/read cycle. Set a key, get it back, assert the value matches. This confirms the in-memory map works.

**Test 2: `getItem returns null for missing keys`** — Tests edge case behavior. Real AsyncStorage returns `null` when a key doesn't exist (not `undefined`). The mock must replicate this exactly because `LoginScreen.tsx:37` checks `if (!user || user.password !== password)` — if `getUser` returned `undefined` instead of `null`, the `!user` check would still work, but strict equality checks elsewhere could break.

**Test 3: `removeItem deletes a key`** — The full lifecycle: set → remove → get null. Ensures deletion doesn't corrupt adjacent keys.

**Test 4: `clear removes all keys`** — Tests destruction of the entire store. Without this, tests that call `AsyncStorage.clear()` in `beforeEach` might not actually reset state.

**Test 5: `getAllKeys returns all stored keys`** — Tests enumeration. The `sort()` call in the assertion is important because the mock (like real AsyncStorage) does not guarantee key ordering.

**Test 6: `multiGet returns key-value pairs`** — Tests batch reads. The return format `[['x', '10'], ['y', '20']]` must match exactly — note the `null` in the type `[string, string | null][]` for the case where some keys don't exist.

**Test 7: `multiSet stores multiple key-value pairs`** — Tests batch writes, then verifies each key individually.

**Test 8: `multiRemove deletes multiple keys`** — Tests batch deletion and confirms remaining keys are untouched.

### 2.2 The LanguageContext Mock Contract

**File:** `__tests__/useLanguage.mock.test.ts` (36 lines)

The `useLanguage` hook provides translations and RTL support to every screen. A **global mock** is registered in `jest.setup.language.ts`:

```tsx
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

This mock is loaded automatically for every test file — no individual test needs to call `jest.mock`. The contract test verifies the mock returns the correct shape:

```tsx
import { useLanguage } from '../src/context/LanguageContext';

jest.mock('../src/context/LanguageContext');

describe('useLanguage mock contract', () => {
  it('mock returns English by default', () => {
    const mockUseLanguage = useLanguage as jest.Mock;
    const result = mockUseLanguage();
    expect(result.language).toBe('en');
    expect(result.isRTL).toBe(false);
    expect(typeof result.t).toBe('object');
    expect(typeof result.setLanguage).toBe('function');
  });

  it('mock has all required keys', () => {
    const mockUseLanguage = useLanguage as jest.Mock;
    const result = mockUseLanguage();
    expect(result).toHaveProperty('language');
    expect(result).toHaveProperty('t');
    expect(result).toHaveProperty('isRTL');
    expect(result).toHaveProperty('setLanguage');
  });

  it('t object has translation keys', () => {
    const mockUseLanguage = useLanguage as jest.Mock;
    const result = mockUseLanguage();
    expect(result.t).toHaveProperty('common');
    expect(result.t).toHaveProperty('auth');
    expect(result.t).toHaveProperty('login');
    expect(result.t).toHaveProperty('register');
    expect(result.t).toHaveProperty('home');
    expect(result.t).toHaveProperty('settings');
    expect(result.t).toHaveProperty('profile');
    expect(result.t).toHaveProperty('navigation');
  });
});
```

#### Why This Matters

Every screen component calls `useLanguage()` to get translated strings:

```tsx
// LoginScreen.tsx:20
const { t, isRTL } = useLanguage();
// ...
<Text>{t.login.title}</Text>
```

If the global mock's `t` object is missing keys (e.g., after adding a new screen's translations), component tests would crash with `TypeError: Cannot read properties of undefined`. The contract test catches this during CI instead of during development.

### 2.3 The StorageContext Global Mock

In addition to `LanguageContext`, `jest.setup.language.ts` also globally mocks `StorageContext`:

```tsx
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

This mock provides:
- A `defaultAdapter` that delegates to the in-memory AsyncStorage mock
- `storageType` set to `'async-storage'`
- `ready: true` so components don't show loading spinners
- A `setStorageType` spy

Because every screen that uses `useUserStorage()` internally calls `useStorage()`, this global mock ensures storage operations work in component tests without any wrapper. The `asyncStorage.mock.test.ts` contract test validates the underlying AsyncStorage mock that this adapter delegates to.

### 2.4 Inline Mocks in Component Tests (Bonus Pattern)

The `RegisterScreen.component.test.tsx` file demonstrates a critical pattern: **mock factories injected into the global mock**.

```tsx
// RegisterScreen.component.test.tsx:8-11
const mockUseCountries = jest.fn();
jest.mock('../src/hooks/useCountries', () => ({
  useCountries: () => mockUseCountries(),
}));
```

This creates a **controllable mock** — instead of the global mock returning a fixed value, it delegates to `mockUseCountries()`, which each test can configure:

```tsx
// Loading state
mockUseCountries.mockReturnValue({ countries: [], loading: true, error: null });

// Success state
mockUseCountries.mockReturnValue({ countries: MOCK_COUNTRIES, loading: false, error: null });
```

The `beforeEach` sets the default:

```tsx
beforeEach(async () => {
  mockUseCountries.mockReturnValue({ countries: MOCK_COUNTRIES, loading: false, error: null });
});
```

This pattern is essential when a single hook controls multiple visual states (loading, success, empty, error) and each test needs different behavior.

### 2.5 Running the Mock Contract Tests

```bash
# Run all mock contract tests
npm run test:mock

# Run a specific mock test file
npm run test:file -- asyncStorage.mock.test
npm run test:file -- useLanguage.mock.test
```

From `package.json` line 23:

```json
"test:mock": "NODE_OPTIONS='--no-warnings' jest --passWithNoTests --testPathPattern='\\.mock\\.test\\.'"
```

Note the `--passWithNoTests` flag — if no mock test files exist (e.g., on a fresh branch), the command still exits with code 0 instead of failing.

---

## 3. Best Practices

### 3.1 One Assertion "Theme" Per Test

```tsx
// ✅ GOOD: focused on one behavior
it('setItem stores a string value', async () => {
  await storage.setItem('key1', 'value1');
  expect(await storage.getItem('key1')).toBe('value1');
});

// ❌ BAD: testing too many things
it('storage works', async () => {
  await storage.setItem('a', '1');
  expect(await storage.getItem('a')).toBe('1');
  await storage.removeItem('a');
  expect(await storage.getItem('a')).toBeNull();
});
```

Each test in `asyncStorage.mock.test.ts` targets exactly one operation or one edge case. This makes failures obvious: "multiSet stores multiple key-value pairs" failing tells you exactly which operation broke.

### 3.2 Type the Mock Interface

```tsx
// ✅ GOOD: explicitly type the mock's interface
const storage = AsyncStorage as unknown as {
  setItem: (key: string, value: string) => Promise<void>;
  getItem: (key: string) => Promise<string | null>;
  // ...
};

// ❌ BAD: implicit any
const storage = AsyncStorage;
```

Typing the mock interface documents the expected API and provides TypeScript checking. When the real AsyncStorage API changes (e.g., a new method), the type cast will need updating — serving as a reminder to update the test.

### 3.3 Test Both Existence and Behavior

```tsx
// ✅ GOOD: verifies shape and behavior
it('mock has all required keys', () => {
  const result = mockUseLanguage();
  expect(result).toHaveProperty('language');
  expect(result).toHaveProperty('t');
});

it('t object has translation keys', () => {
  const result = mockUseLanguage();
  expect(result.t).toHaveProperty('common');
  expect(result.t).toHaveProperty('login');
});
```

`useLanguage.mock.test.ts` separates shape verification (keys exist) from behavior verification (values are correct). If a translation key is accidentally removed from `localization/index.ts`, the "t object has translation keys" test catches it.

### 3.4 Reset Mock State Between Contract Tests

```tsx
// ✅ GOOD: clear storage before each contract test
beforeEach(async () => {
  await storage.clear();
});
```

Without this, tests that modify state (setItem, multiSet, removeItem, clear) would interfere with each other.

### 3.5 Use the Mock Factory Pattern for Configurable Hooks

When a hook can return multiple states, use the mutable mock reference pattern:

```tsx
// ✅ GOOD: configurable mock
const mockUseCountries = jest.fn();
jest.mock('../src/hooks/useCountries', () => ({
  useCountries: () => mockUseCountries(),
}));

// In test:
mockUseCountries.mockReturnValue({ countries: [], loading: true, error: null });
```

This is used in `RegisterScreen.component.test.tsx` for the `useCountries` hook (lines 8–11). Compare this with the fixed mock in `LoginScreen.component.test.tsx` where the hook always returns the same shape — no factory needed.

---

## 4. Common Pitfalls

### 4.1 Mock Drift (Mock Doesn't Match Real API)

The biggest risk with mocks is **mock drift** — the mock behaves differently from the real implementation. This creates false confidence: component tests pass with the mock but fail in production.

**Example:** If `AsyncStorage.getItem` in the real library returns `undefined` for missing keys (instead of `null`), but the mock returns `null`, code that checks `if (value === null)` would work in tests but not in production.

**Mitigation:** Mock contract tests. By explicitly testing `getItem returns null for missing keys`, you document the expected behavior and catch drift when upgrading the library.

### 4.2 Testing the Mock, Not the Integration

```tsx
// ❌ BAD: this tests the mock, not real storage → fragile and useless
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve('mocked-value')),
}));
it('returns mocked value', async () => {
  const result = await AsyncStorage.getItem('key');
  expect(result).toBe('mocked-value');
});
```

This tests that the manual mock returns what you told it to return — it provides zero confidence. The `asyncStorage.mock.test.ts` file avoids this: it uses the **real project mock** (the manual mock at `__mocks__/`) and tests its actual behavior.

### 4.3 Mocking Everything

It's tempting to mock every dependency, but that leaves no test exercising the real wiring. Use mock contract tests for shared infrastructure (AsyncStorage, context), but prefer integration tests (Chapter 2) for API + storage combinations.

### 4.4 Forgetting to Match AsyncStorage's Return Type

`AsyncStorage.getItem` has the signature `Promise<string | null>`, not `Promise<string | undefined>`. If your manual mock returns `undefined`, code like:

```tsx
const user = await getUser(username); // returns null if not found
if (!user) { ... } // works with both null and undefined
```

will work, but `JSON.parse` will fail if the stored value is not valid JSON. The contract test catches type mismatches early.

### 4.5 Overlooking the Global Mock Setup

The `jest.setup.language.ts` file applies the `useLanguage` and `useStorage` mocks globally. If you create a new test file that needs a different mock configuration, your override might conflict with the global one. The `useLanguage.mock.test.ts` file actually re-mocks the context **again** (line 3: `jest.mock('../src/context/LanguageContext')`), which overrides the global mock for that specific test file.

---

## 5. Exercises

### Exercise 1: Add a `multiMerge` Contract Test

Research the real AsyncStorage API — it has a `multiMerge` method. Add a test to `asyncStorage.mock.test.ts` that verifies the mock supports `multiMerge`.

**Hint:** The mock from `__mocks__/@react-native-async-storage/async-storage.js` may not implement `multiMerge`. Check whether the test passes — if it fails, you've discovered a gap in the mock.

### Exercise 2: Verify the `error` State in the Mock Contract

The `useCountries` hook can return an `error` field. Add a contract test for the `useLanguage` mock that verifies error-related keys exist if `useLanguage` returns an `error` property.

**Hint:** Look at the `useCountries` hook real implementation to see its return shape. Then check if your global mock includes `error`. Update both if needed.

### Exercise 3: Write a Mock Contract Test for `announcementApi`

The `HomeScreen.component.test.tsx` file uses MSW to mock the announcement API endpoint. Write a contract test that verifies the MSW server properly intercepts `GET` requests to `ANNOUNCEMENT_URL` and returns JSON responses.

**Hint:** Import `server` from `jest.setup.msw.ts`, register a handler with `server.use()`, then use `fetch(ANNOUNCEMENT_URL)` and assert on the response body.

---

## 6. Key Takeaways

- **Mock contract tests** verify your mocks behave like the real dependencies they replace
- They prevent **mock drift** — when a library upgrade changes an API but the mock isn't updated
- `asyncStorage.mock.test.ts` documents every AsyncStorage method the project relies on (lines 19–71)
- `useLanguage.mock.test.ts` verifies translation keys exist (lines 27–34), catching missing keys before component tests fail confusingly
- `jest.setup.language.ts` now also mocks `StorageContext` with a `useStorage` spy that delegates to the in-memory AsyncStorage — every component test gets a working storage backend automatically
- The **mock factory pattern** (a mutable `jest.fn()` injected via `jest.mock`) allows each test to control what a hook returns
- Global mocks (like `jest.setup.language.ts`) need their own verification because every screen depends on them
- Run mock contract tests with `npm run test:mock` or target individual files with `npx jest --testPathPattern asyncStorage.mock`

---

## Quiz Questions

**Q1:** What is the difference between a "mock contract test" and a "manual mock"?

**A1:** A manual mock (using `jest.mock('module', factory)`) replaces a real module with a test double. A mock contract test exercises that double to verify its behavior matches the real module's API. The mock is the replacement; the contract test validates the replacement.

**Q2:** In `asyncStorage.mock.test.ts`, why does the `getItem returns null for missing keys` test matter for `LoginScreen.component.test.tsx`?

**A2:** `LoginScreen.tsx:36` calls `getUser(username.trim())`, which internally calls `AsyncStorage.getItem()`. If the mock returned `undefined` instead of `null` for a non-existent user, the `if (!user)` check would still work, but code that explicitly checks `if (user === null)` would behave differently in tests vs production. The contract test documents and enforces the `null` contract.

**Q3:** Why does `useLanguage.mock.test.ts` not need to clear mocks in `beforeEach`?

**A3:** Because it does not modify any state. The `useLanguage` mock is a pure function that always returns the same shape. There is no mutable storage to reset between tests.

**Q4:** How does the `RegisterScreen.component.test.tsx` file control whether `useCountries` returns loading or success state?

**A4:** It defines a mutable `mockUseCountries = jest.fn()` (line 8), then uses `jest.mock` with a factory that delegates to `mockUseCountries()` (lines 9–11). Each test calls `mockUseCountries.mockReturnValue(...)` to set the desired return value. The default is set in `beforeEach` (line 47).

**Q5:** What would happen if a new translation key `profile.someNewKey` was added to `localization/index.ts` but the mock contract test wasn't updated?

**A5:** Nothing immediately — the contract test only verifies keys exist, not that all keys are listed. The new key would work in production and in tests. But if the key was **removed**, the contract test's "t object has translation keys" section would need updating. A better approach would be to dynamically assert that all sections of `translations.en` are mirrored in the mock, but that's more complex than the static key checks in the current test.
