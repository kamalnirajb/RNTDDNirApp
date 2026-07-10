# Chapter 1: Unit Tests

## Learning Objectives

- Understand what unit tests are and where they fit in the testing strategy
- Write isolated tests for pure functions, data transforms, and utility modules
- Mock external dependencies (AsyncStorage) to keep tests fast and deterministic
- Test React Context providers without a full rendering pipeline
- Organise test suites with `describe`/`it` blocks using the Arrange-Act-Assert pattern

## Prerequisites

- Familiarity with JavaScript/TypeScript syntax, especially arrow functions and async/await
- Basic knowledge of Jest: `describe`, `it`, `expect`, `beforeEach`
- A React Native project set up with Jest (see `jest.config.js` at project root)
- Understanding of `@testing-library/react-native` for component-like unit tests

---

## 1. Theory: What and Why of Unit Tests

### 1.1 Definition

A **unit test** verifies the smallest isolated piece of behaviour in your application — typically a single function, a pure utility, or a single module — in complete isolation from its real dependencies (network, disk, databases). In the RNTDDNirApp project, unit tests live in `__tests__/*.unit.test.{ts,tsx}` files.

### 1.2 When to Use Unit Tests

- **Pure data transformations**: sorting countries alphabetically (`src/data/callingCodes.ts`), mapping API response shapes, filtering arrays
- **Utility functions**: helper functions like `rtlStyle()` and `textAlignStyle()` in `src/utils/rtl.ts`
- **Data-layer logic**: reading/writing via a `StorageAdapter` wrapper like `src/storage/userStorage.ts`
- **Storage adapter conformance**: verifying every backend (AsyncStorage, MMKV, Local Database) adheres to the `StorageAdapter` interface via `src/__tests__/storageAdapter.unit.test.ts`
- **Business logic**: validation rules, string manipulation, formatting
- **Context providers** (light rendering): verifying that a React Context initialises with default values and responds to state changes

Unit tests are **not** for:
- Testing UI layout, styling, or visual appearance
- Testing how two modules wire together (that is integration)
- Testing navigation flows or screen transitions

### 1.3 The Testing Trophy / Pyramid Context

The React Native testing world follows the **Testing Trophy** (popularised by Kent C. Dodds), which expands on the classic pyramid:

```
        ╱  E2E  ╲
       ╱──────────╲
      ╱ Integration ╲
     ╱────────────────╲
    ╱   Unit + Static   ╲
   ╱──────────────────────╲
```

- **Static analysis** (TypeScript, ESLint) catches type errors and style violations at compile time — the cheapest feedback loop.
- **Unit tests** (this chapter) validate individual functions and modules in milliseconds. They form the broad base: many small, fast, reliable tests.
- **Integration tests** verify that two or more modules work together (e.g., a React hook calling a real API wrapper). Fewer, slower, but higher confidence.
- **E2E tests** (Detox, Appium) run on a real device or emulator. The fewest, slowest, most expensive — but catch real device issues.

A healthy project has **lots of unit tests**, a **moderate number of integration tests**, and a **handful of critical-path E2E tests**.

### 1.4 What Makes a Good Unit Test

| Quality | Description |
|---------|-------------|
| **Isolated** | Tests should never hit a real network, filesystem, or database. Mocks or stubs replace external I/O. |
| **Fast** | A unit test should complete in under 100 ms. Thousands should run in seconds. |
| **Deterministic** | Same input always produces the same output. No flakiness from timing or side effects. |
| **Focused** | Each `it` block tests exactly one behaviour. If it fails, you know immediately what broke. |
| **Readable** | Follow Arrange-Act-Assert so the intent is obvious. Descriptive test names read like sentences. |

---

## 2. Real-World Example: `userStorage`

### 2.1 Source Code Under Test

The module `src/storage/userStorage.ts` provides a thin data-access layer backed by a pluggable **StorageAdapter**. It no longer imports AsyncStorage directly — instead every function accepts an optional `adapter?: StorageAdapter` parameter, defaulting to the built-in `asyncStorageAdapter` via a `getDefaultAdapter()` helper.

The module also exports a React hook `useUserStorage()` that binds the functions to the adapter from `StorageContext`, so components never need to pass the adapter manually.

It exports four async functions and one hook:

- **`saveUser(user, adapter?)`** — serialises a `User` object to JSON and stores it under key `user_{username}` (lowercased).
- **`getUser(username, adapter?)`** — retrieves and deserialises the record, defaulting the `country` field to `''` for legacy records.
- **`incrementLoginCount(username, adapter?)`** — atomically reads, increments, and re-saves the `loginCount` field.
- **`deleteUser(username, adapter?)`** — removes the record entirely.
- **`useUserStorage()`** — returns `{ saveUser, getUser, incrementLoginCount, deleteUser }` pre-bound to the active adapter from context.

Key design detail at `userStorage.ts:48`:

```typescript
const key = (username: string) => `user_${username.toLowerCase()}`;
```

This ensures case-insensitive lookups. The `getUser` function at lines 65-72 uses a default-spread pattern for backward compatibility:

```typescript
export async function getUser(username: string, adapter?: StorageAdapter): Promise<User | null> {
  const store = adapter ?? getDefaultAdapter();
  const data = await store.getItem(key(username));
  if (!data) return null;
  const parsed = JSON.parse(data) as Partial<User>;
  // Spread defaults first so new fields are filled in for old records.
  return { country: '', ...parsed } as User;
}
```

If a record was written before the `country` field existed, it gets `''` instead of `undefined`. This is a common pattern when evolving persisted schemas.

### 2.2 The Test File

**File: `__tests__/userStorage.unit.test.ts`**

```typescript
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveUser, getUser, incrementLoginCount, deleteUser } from '../src/storage/userStorage';
import asyncStorageAdapter from '../src/storage/adapters/asyncStorageAdapter';

const mockUser = {
  username: 'johndoe',
  name: 'John Doe',
  email: 'john@example.com',
  password: 'secret123',
  loginCount: 0,
  country: 'Australia',
};

beforeEach(async () => {
  await AsyncStorage.clear();
});
```

**Setup analysis:**

- `AsyncStorage` is mocked by the manual mock at `__mocks__/@react-native-async-storage/async-storage.js` (an in-memory store wrapped with `jest.fn()`).
- `asyncStorageAdapter` is imported explicitly — every function call passes it as the last parameter. This keeps the tests decoupled from the `getDefaultAdapter()` fallback while still exercising real adapter code.
- `beforeEach` calls `AsyncStorage.clear()` to guarantee isolation between tests — no test can accidentally read data written by another.
- The `mockUser` object represents a typical registered user.

#### Group 1: `saveUser` / `getUser` (describe block at lines 19-43)

**Test 1 — happy path (line 20):**

```typescript
it('saves and retrieves a user', async () => {
  await saveUser(mockUser, asyncStorageAdapter);
  const result = await getUser('johndoe', asyncStorageAdapter);
  expect(result).toEqual(mockUser);
});
```

- **Arrange**: define `mockUser`
- **Act**: `saveUser(mockUser, asyncStorageAdapter)` then `getUser('johndoe', asyncStorageAdapter)`
- **Assert**: the retrieved object deep-equals what was saved
- **Why unit?** Everything runs against an in-memory mock of AsyncStorage. No real disk I/O, no network.

**Test 2 — not-found (line 26):**

```typescript
it('returns null for unknown username', async () => {
  const result = await getUser('nobody', asyncStorageAdapter);
  expect(result).toBeNull();
});
```

Tests that `getUser` returns `null` (not `undefined`, not an empty object) when no record exists.

**Test 3 — case-insensitivity (line 31):**

```typescript
it('is case-insensitive for username key', async () => {
  await saveUser({ ...mockUser, username: 'JohnDoe' }, asyncStorageAdapter);
  const result = await getUser('johndoe', asyncStorageAdapter);
  expect(result).not.toBeNull();
});
```

This validates the `key()` helper at `userStorage.ts:48`. The username is stored as `user_johndoe` but retrieved with `johndoe`. The spread operator creates a modified copy to avoid mutating the shared `mockUser`.

**Test 4 — overwrite (line 37):**

```typescript
it('overwrites existing user on re-save', async () => {
  await saveUser(mockUser, asyncStorageAdapter);
  await saveUser({ ...mockUser, name: 'Jane Doe' }, asyncStorageAdapter);
  const result = await getUser('johndoe', asyncStorageAdapter);
  expect(result?.name).toBe('Jane Doe');
});
```

Verifies that re-saving with the same key replaces the previous record rather than merging. The optional chaining `result?.name` provides a clear error if `result` is unexpectedly `null`.

#### Group 2: `incrementLoginCount` (describe block at lines 45-63)

**Test 5 — single increment (line 46):**

```typescript
it('increments loginCount by 1', async () => {
  await saveUser(mockUser, asyncStorageAdapter);
  const updated = await incrementLoginCount('johndoe', asyncStorageAdapter);
  expect(updated?.loginCount).toBe(1);
});
```

Returns the updated user so callers can display it immediately without a second read.

**Test 6 — cumulative persistence (line 52):**

```typescript
it('persists the incremented count', async () => {
  await saveUser(mockUser, asyncStorageAdapter);
  await incrementLoginCount('johndoe', asyncStorageAdapter);
  await incrementLoginCount('johndoe', asyncStorageAdapter);
  const result = await getUser('johndoe', asyncStorageAdapter);
  expect(result?.loginCount).toBe(2);
});
```

Proves that the incremented value is actually persisted to storage (the mock store) — not just returned in memory.

**Test 7 — not-found (line 60):**

```typescript
it('returns null for unknown username', async () => {
  const result = await incrementLoginCount('nobody', asyncStorageAdapter);
  expect(result).toBeNull();
});
```

Consistent with `getUser`, the function returns `null` when the username does not exist.

#### Group 3: `deleteUser` (describe block at lines 66-72)

**Test 8 (line 67):**

```typescript
it('removes the user from storage', async () => {
  await saveUser(mockUser, asyncStorageAdapter);
  await deleteUser('johndoe', asyncStorageAdapter);
  const result = await getUser('johndoe', asyncStorageAdapter);
  expect(result).toBeNull();
});
```

Standard create-delete-verify pattern. After `deleteUser`, `getUser` must return `null`.

#### Group 4: `country` field (describe block at lines 75-105)

**Test 9 — happy path (line 76):**

```typescript
it('saves and retrieves the country field', async () => {
  await saveUser({ ...mockUser, country: 'Canada' }, asyncStorageAdapter);
  const result = await getUser('johndoe', asyncStorageAdapter);
  expect(result?.country).toBe('Canada');
});
```

**Test 10 — backward compatibility with legacy records (line 82):**

```typescript
it('returns empty string for country on legacy records that have no country field', async () => {
  // Simulate a record written before the country field was introduced
  // by storing raw JSON without the "country" key.
  const legacyRecord = {
    username: 'legacyuser',
    name: 'Legacy User',
    email: 'legacy@example.com',
    password: 'pass123',
    loginCount: 5,
    // NOTE: no "country" key
  };
  await AsyncStorage.setItem('user_legacyuser', JSON.stringify(legacyRecord));

  const result = await getUser('legacyuser', asyncStorageAdapter);
  expect(result).not.toBeNull();
  expect(result?.country).toBe('');
});
```

This is an **excellent example of a migration test**. It simulates data written by an older version of the app that did not include the `country` field. The test writes raw JSON via `AsyncStorage.setItem` (bypassing `saveUser`), then reads through the public API to verify the default kicks in. This gives confidence that users who installed v1.0 will not crash after upgrading to v1.1.

**Test 11 — preserve country on increment (line 100):**

```typescript
it('preserves an existing country value when incrementing login count', async () => {
  await saveUser({ ...mockUser, country: 'Zimbabwe' }, asyncStorageAdapter);
  const updated = await incrementLoginCount('johndoe', asyncStorageAdapter);
  expect(updated?.country).toBe('Zimbabwe');
});
```

Ensures `incrementLoginCount` spreads the existing user rather than constructing a partial object that drops fields.

### 2.3 Running the Tests

Run only the user storage unit tests:

```bash
npx jest __tests__/userStorage.unit.test.ts
```

Or use the file pattern matcher:

```bash
npx jest userStorage
```

Run all unit tests in the project:

```bash
npx jest --testPathPattern='\.unit\.'
```

---

## 3. Best Practices

### 3.1 Use `describe` Blocks to Group by Feature

```typescript
// BAD — flat structure
it('saves user', async () => { ... });
it('gets user', async () => { ... });
it('increments login count', async () => { ... });

// GOOD — nested describe groups
describe('userStorage', () => {
  describe('saveUser / getUser', () => { ... });
  describe('incrementLoginCount', () => { ... });
  describe('deleteUser', () => { ... });
  describe('country field', () => { ... });
});
```

### 3.2 Name Tests as Behavioural Statements

Write test names that complete the sentence "It should...":

```typescript
// BAD — too vague
it('incrementLoginCount', async () => { ... });

// GOOD — describes the behaviour
it('increments loginCount by 1', async () => { ... });
it('persists the incremented count across multiple calls', async () => { ... });
it('returns null for unknown username', async () => { ... });
```

### 3.3 Reset State Between Tests

Use `beforeEach` to clear shared state:

```typescript
beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});
```

This prevents test order dependency — a common source of flaky tests.

### 3.4 Prefer `toEqual` Over `toBe` for Objects

```typescript
// BAD — toBe uses Object.is, fails for different object references
expect(result).toBe(mockUser);

// GOOD — toEqual deep-compares all fields
expect(result).toEqual(mockUser);
```

### 3.5 Write Migration Tests for Backward Compatibility

When a schema evolves, write a test that simulates old data:

```typescript
// Simulate a v1 record that lacked the "country" field
const legacyRecord = { username: 'legacyuser', name: 'Legacy', ... };
await AsyncStorage.setItem('user_legacyuser', JSON.stringify(legacyRecord));
const result = await getUser('legacyuser', asyncStorageAdapter);
expect(result?.country).toBe('');  // defaulted, not undefined
```

### 3.6 Do Not Test Implementation Details

Test the **public API**, not internal helpers:

```typescript
// BAD — testing the internal key function directly
import { key } from '../src/storage/userStorage';
expect(key('John')).toBe('user_john');

// GOOD — test the observable behaviour
await saveUser({ ...mockUser, username: 'JohnDoe' }, asyncStorageAdapter);
const result = await getUser('johndoe', asyncStorageAdapter);
expect(result).not.toBeNull();
```

---

## 4. Common Pitfalls

### 4.1 Tests Pass in Isolation but Fail in a Suite

**Symptom**: Running a single file passes; running the whole suite fails.

**Root cause**: Shared mutable state between tests — a mock or storage leak.

**Fix**: Always use `beforeEach` to reset state:

```typescript
beforeEach(async () => {
  await AsyncStorage.clear();   // clear persisted data
  jest.clearAllMocks();         // clear mock call history
});
```

### 4.2 Forgetting to `await` Async Functions

**Symptom**: Test passes immediately but assertions never run.

```typescript
// BROKEN — missing await
it('saves user', () => {
  saveUser(mockUser, asyncStorageAdapter);  // returns a promise that is not awaited
  expect(true).toBe(true);  // always passes
});

// FIXED
it('saves user', async () => {
  await saveUser(mockUser, asyncStorageAdapter);
  const result = await getUser('johndoe', asyncStorageAdapter);
  expect(result).toEqual(mockUser);
});
```

Enable the Jest ESLint rule `jest/valid-expect` to catch these.

### 4.3 Over-Mocking

**Symptom**: Tests mock so much they no longer test real code paths.

```typescript
// BAD — mocking AsyncStorage AND userStorage defeats the purpose
jest.mock('../src/storage/userStorage');
const { saveUser } = require('../src/storage/userStorage');

// GOOD — let the real module run against the mocked AsyncStorage
import { saveUser } from '../src/storage/userStorage';
```

### 4.4 Tests That Depend on Test Execution Order

Jest runs `describe` blocks in file order but `it` blocks in random order within a `describe`:

```typescript
// BAD — depends on a previous test's side effect
it('creates user', async () => { await saveUser(mockUser, asyncStorageAdapter); });
it('reads user', async () => {
  const result = await getUser('johndoe', asyncStorageAdapter);  // assumes previous test ran first
});

// GOOD — each test sets up its own data
it('reads user after save', async () => {
  await saveUser(mockUser, asyncStorageAdapter);
  const result = await getUser('johndoe', asyncStorageAdapter);
  expect(result).toEqual(mockUser);
});
```

---

## 5. Exercises

### Exercise 1: Write a Test for `rtl.ts`

**Objective**: Write unit tests for the `rtlStyle` and `textAlignStyle` functions in `src/utils/rtl.ts`.

**Source** (`src/utils/rtl.ts`):
```typescript
export const rtlStyle = (isRTL: boolean) => ({
  flexDirection: isRTL ? 'row-reverse' : 'row',
  writingDirection: isRTL ? 'rtl' : 'ltr',
}) as const;

export const textAlignStyle = (isRTL: boolean) => ({
  textAlign: isRTL ? 'right' : 'left',
}) as const;
```

**Steps**:
1. Create a new file `__tests__/rtl.unit.test.ts` (if it does not exist — the project already has one, so read it at `rtl.unit.test.ts:1-25`).
2. Import both functions.
3. Write a `describe('rtlStyle')` block with two tests: one for `isRTL = false` (expect `row` + `ltr`), one for `isRTL = true` (expect `row-reverse` + `rtl`).
4. Write a `describe('textAlignStyle')` block with two tests: `false` → `left`, `true` → `right`.
5. Run with `npx jest rtl`.

**Expected observation**: Tests pass without any mocking — these are pure functions with no dependencies.

**Reference**: See `__tests__/rtl.unit.test.ts` for the solution already in the project.

### Exercise 2: Write a Test for `callingCodes.ts` Data Integrity

**Objective**: Validate the static `CALLING_CODES` array.

**Source** (`src/data/callingCodes.ts`):
```typescript
export const CALLING_CODES: CallingCode[] = [
  { name: 'Australia', code: '+61', iso: 'AU' },
  // ... 31 more entries
].sort((a, b) => a.name.localeCompare(b.name));
```

**Steps**:
1. Create `__tests__/callingCodes.unit.test.ts`.
2. Import `CALLING_CODES`.
3. Write tests that verify:
   - The list is sorted alphabetically by name.
   - Every entry has a truthy `name`, a `code` matching `^\+\d+`, and an `iso` matching `^[A-Z]{2}$`.
   - ISO codes are unique.
   - Names are unique.
   - The array has at least 30 entries.
   - Specific expected countries are present (Australia, India, United States).

**Expected observation**: If a developer accidentally mutates the sorting or duplicates an entry, the tests fail immediately during CI.

**Reference**: See `__tests__/callingCodes.unit.test.ts` for the solution.

### Exercise 3: Write a Test for `LanguageContext` with a Real Provider

**Objective**: Test the `LanguageProvider` and `useLanguage` hook by rendering components inside the real provider.

**Source** (`src/context/LanguageContext.tsx`):

The provider reads a saved language from AsyncStorage on mount, exposes `setLanguage` to change it, and provides translated strings and an `isRTL` flag.

**Steps**:
1. Create `__tests__/LanguageContext.unit.test.tsx`.
2. Import `render`, `act`, `waitFor` from `@testing-library/react-native`.
3. Use `jest.unmock('../src/context/LanguageContext')` to ensure the real implementation is used (the global setup file `jest.setup.language.ts` mocks `useLanguage` by default).
4. Create helper components: `LangDisplay` (renders the current language, a translated string, and the RTL flag) and `LangSetter` (calls `setLanguage` on mount).
5. Write tests for:
   - Default language is English (`'en'`), translations are English, `isRTL` is `false`.
   - Calling `setLanguage('hi')` updates both the language and translation.
   - Language is persisted to AsyncStorage.
   - On mount, it loads a pre-set language from AsyncStorage.
   - Urdu and Arabic are marked as RTL; all others are LTR.

**Expected observation**: The React rendering lifecycle is exercised; `waitFor` handles the async `useEffect` that loads from AsyncStorage.

**Reference**: See `__tests__/LanguageContext.unit.test.tsx` for the full solution.

---

## 6. Key Takeaways

1. **Unit tests validate the smallest piece of behaviour** — a pure function, a data-access method, a utility — in complete isolation.
2. **Isolation comes from mocking**. AsyncStorage is auto-mocked; network calls are never made. Tests are fast (milliseconds) and deterministic.
3. **The Arrange-Act-Assert pattern** makes tests readable: set up inputs, invoke the function under test, check the outputs.
4. **Use descriptive test names** that read as behavioural statements: "increments loginCount by 1", "returns null for unknown username".
5. **Reset state in `beforeEach`** with `AsyncStorage.clear()` and `jest.clearAllMocks()` to prevent cross-test contamination.
6. **Write migration tests** for backward compatibility when schemas evolve — simulate old data and verify defaults.
7. **Avoid testing implementation details**. Test the public API — what the user of the module calls.
8. **Unit tests are the base of the testing trophy**: many, fast, reliable. Every pure utility and data-access layer should have them.
9. **Adapter pattern keeps tests decoupled**: the `asyncStorageAdapter` parameter lets tests inject any backend without changing function signatures.

---

## Quiz Questions

**Q1**: Why does `getUser` at `userStorage.ts:70` use `{ country: '', ...parsed }` instead of just `parsed as User`?

<details>
<summary>Answer</summary>
The spread with `country: ''` first sets the default, then `...parsed` overwrites it if the key exists. This ensures legacy records (written before the `country` field was added) receive an empty string instead of `undefined`, preventing crashes or `undefined` checks throughout the app.
</details>

**Q2**: In `__tests__/userStorage.unit.test.ts`, why do we call `AsyncStorage.clear()` in `beforeEach`?

<details>
<summary>Answer</summary>
To guarantee test isolation. Each test starts with a clean in-memory store, so no test reads data written by a previous test. This prevents order-dependent flakiness.
</details>

**Q3**: What is the difference between `expect(result).toBe(mockUser)` and `expect(result).toEqual(mockUser)`?

<details>
<summary>Answer</summary>
`toBe` uses `Object.is` (reference equality). Two separate objects with identical fields are not `toBe`. `toEqual` performs a deep structural comparison, which is correct when checking that a deserialised JSON object matches the original.
</details>

**Q4**: How does the test at `LanguageContext.unit.test.tsx:80-89` verify that persisted language is loaded on mount?

<details>
<summary>Answer</summary>
It first writes `'mr'` directly to AsyncStorage via `AsyncStorage.setItem('language_preference', 'mr')`. Then it renders `LanguageProvider` with `LangDisplay` inside. The provider's `useEffect` (line 31-36 of `LanguageContext.tsx`) reads AsyncStorage on mount and sets the language to the saved value. The test uses `waitFor` to wait until the async effect resolves and asserts the language is `'mr'`.
</details>

**Q5**: When testing `incrementLoginCount` for an unknown user, what should the test assert and why?

<details>
<summary>Answer</summary>
The test should assert `expect(result).toBeNull()`. This matches the contract defined in `userStorage.ts:78-85`: if `getUser` returns `null` (user does not exist), `incrementLoginCount` returns `null` immediately. Callers can check for `null` to show a "user not found" error.
</details>
