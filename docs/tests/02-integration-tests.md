# Chapter 2: Integration Tests

## Learning Objectives

- Understand integration tests and how they differ from unit tests
- Use MSW (Mock Service Worker) to intercept HTTP at the network layer
- Test React hooks that call real async API wrappers
- Test API error handling: HTTP errors, network failures, and timeouts
- Combine fake timers with MSW to test timeout behaviour without waiting

## Prerequisites

- Completed Chapter 1 (Unit Tests) or equivalent knowledge
- Understanding of Jest, `describe`/`it`/`expect`, async testing
- Familiarity with React hooks (`useState`, `useEffect`) with `@testing-library/react-native`
- Basic knowledge of `fetch` API and `AbortController`
- Node.js 18+ (MSW requires native `fetch` or a polyfill)

---

## 1. Theory: What and Why of Integration Tests

### 1.1 Definition

An **integration test** verifies that two or more modules work together correctly. Unlike a unit test, which isolates a single function behind mocks, an integration test exercises the real interactions between layers — for example, a React hook calling a real API function over a mocked network.

In RNTDDNirApp, integration tests live in `__tests__/*.integration.test.{ts,tsx}` files.

### 1.2 When to Use Integration Tests

- **Hook + API wrapper**: a React hook like `useCountries` calls `fetchCountries` from `countriesApi.ts` with real argument passing, error propagation, and state management
- **API client + network**: testing that `fetchCountries` handles HTTP success, HTTP errors, network failures, and timeouts without mocking the module itself
- **Component + API**: a screen component that fetches data on mount and renders loading/error/success states

Integration tests are **not** for:
- Testing pure functions (use unit tests)
- Testing full end-to-end flows with a real backend (use Detox / E2E)
- Testing UI pixel-perfection

### 1.3 The Testing Trophy Context

Integration tests sit in the **middle of the trophy**, narrower than unit tests but higher confidence:

```
        ╱  E2E  ╲
       ╱──────────╲
      ╱ Integration ╲       ← YOU ARE HERE
     ╱────────────────╲
    ╱   Unit + Static   ╲
   ╱──────────────────────╲
```

Where unit tests ask "Does function X work in isolation?", integration tests ask "Does module X work correctly with module Y?".

### 1.4 What Makes a Good Integration Test

| Quality | Description |
|---------|-------------|
| **Real module wiring** | Modules are imported and used without mocks. The test exercises real function calls, real argument passing, and real error propagation. |
| **Mocked network layer** | HTTP is intercepted at the network level (via MSW) — not at the module level. This means `fetch` is called naturally but responds with controlled data. |
| **Covers the full lifecycle** | Loading state → data arrives → rendering. Or loading → error → error UI. |
| **Tests error modes** | HTTP 500, network timeout, empty response — every way the external service can fail. |
| **Deterministic** | Fake timers make timeout tests instant; MSW handler overrides make every response predictable. |

---

## 2. Real-World Example: `countriesApi` Integration Tests

### 2.1 Source Code Under Test

**File: `src/api/countriesApi.ts`**

```typescript
import Config from 'react-native-config';

const API_URL =
  Config.COUNTRIES_API_URL ?? 'https://restcountries.com/v3.1/all?fields=name,cca2';

const TIMEOUT_MS = 5_000;

export async function fetchCountries(): Promise<Country[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(API_URL, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(`REST Countries API error: ${response.status}`);
  }

  const data: RestCountry[] = await response.json();

  return data
    .map(item => ({ name: item.name.common, code: item.cca2 }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
```

Key design decisions:
- **`Config.COUNTRIES_API_URL`** allows overriding the URL per environment via `react-native-config`. Falls back to the public REST Countries API.
- **`AbortController` + `setTimeout`** implements a 5-second timeout. If the server does not respond in time, `fetch` throws an `AbortError`.
- **`clearTimeout` in `finally`** prevents the timeout from firing after the response arrives — avoids a memory leak.
- **`response.ok` check** catches any non-2xx status code.
- **Sorting** is done server-side by the API in theory, but the function sorts again to guarantee alphabetical order regardless of API changes.

### 2.2 The Test File

**File: `__tests__/countriesApi.integration.test.ts`**

```typescript
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { fetchCountries } from '../src/api/countriesApi';

const API_URL = 'https://restcountries.com/v3.1/all';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

**Setup analysis:**

- **MSW (Mock Service Worker)** intercepts `fetch` at the network level using Node.js's `http`/`https` modules. The `setupServer` creates a request interceptor.
- `beforeAll` starts the MSW server. `onUnhandledRequest: 'error'` means any request not explicitly handled by `server.use(...)` will throw — this catches accidental real network calls.
- `afterEach` resets all handlers so each test starts with a clean slate.
- `afterAll` closes the server.

**Jest configuration** (`jest.config.js` lines 7-17): MSW ships ESM-only transitive dependencies (like `@open-draft/deferred-promise` and `rettime`), so the `transformIgnorePatterns` must include `msw` and its ESM deps to let Babel convert them to CommonJS:

```javascript
transformIgnorePatterns: [
  'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-gesture-handler|react-native-reanimated|react-native-safe-area-context|react-native-screens|@react-native-async-storage|react-native-image-picker|react-native-mmkv|msw|rettime|@open-draft|@mswjs|until-async)/)',
],
```

The config also transforms `.mjs` files (rettime and `@open-draft` ship exclusively as `.mjs`):

```javascript
transform: {
  '^.+\\.(js|ts|tsx|mjs)$': 'babel-jest',
},
```

Several native modules have manual mocks registered via `moduleNameMapper` (lines 20-30 of `jest.config.js`):

```javascript
moduleNameMapper: {
  'react-native-gesture-handler': '<rootDir>/__mocks__/react-native-gesture-handler.js',
  'react-native-config': '<rootDir>/__mocks__/react-native-config.js',
  'react-native-mmkv': '<rootDir>/__mocks__/react-native-mmkv.js',
  'react-native-sqlite-storage': '<rootDir>/__mocks__/react-native-sqlite-storage.js',
  '@react-native-google-signin/google-signin':
    '<rootDir>/__mocks__/@react-native-google-signin/google-signin.js',
  // msw/node has "react-native": null in its subpath exports, which prevents
  // resolution under the RN Haste environment. Map it directly to the CJS build.
  '^msw/node$': '<rootDir>/node_modules/msw/lib/node/index.js',
},
```

The `^msw/node$` mapping is essential because React Native's Haste resolver cannot follow MSW's subpath exports.

**Helper function** (line 18):

```typescript
function makeRawCountries(items: { common: string; cca2: string }[]) {
  return items.map(i => ({ name: { common: i.common }, cca2: i.cca2 }));
}
```

Produces the shape the REST Countries API returns, keeping test data construction concise.

#### Group 1: Happy Path and Edge Cases (lines 22-51)

**Test 1 — sorted alphabetically (line 23):**

```typescript
it('returns countries sorted alphabetically by name', async () => {
  server.use(
    http.get(API_URL, () =>
      HttpResponse.json(
        makeRawCountries([
          { common: 'Zimbabwe', cca2: 'ZW' },
          { common: 'Australia', cca2: 'AU' },
          { common: 'Canada', cca2: 'CA' },
        ]),
      ),
    ),
  );

  const result = await fetchCountries();

  expect(result).toEqual([
    { name: 'Australia', code: 'AU' },
    { name: 'Canada', code: 'CA' },
    { name: 'Zimbabwe', code: 'ZW' },
  ]);
});
```

- **Arrange**: install an MSW handler that responds with unsorted data (Zimbabwe, Australia, Canada).
- **Act**: call `fetchCountries()` — the real function, not a mock.
- **Assert**: the result is sorted alphabetically. If `fetchCountries` stops sorting, this test catches it.

**What makes this integration?** `fetchCountries` is imported without any module-level mock. It calls the real `fetch` function. MSW intercepts that `fetch` call transparently. The entire data processing pipeline — network request, JSON parsing, mapping, sorting — is exercised.

**Test 2 — empty response (line 45):**

```typescript
it('returns an empty array when the API responds with an empty list', async () => {
  server.use(http.get(API_URL, () => HttpResponse.json([])));

  const result = await fetchCountries();

  expect(result).toEqual([]);
});
```

Verifies that an empty JSON array `[]` does not crash the mapper. The `.map().sort()` chain handles empty arrays gracefully.

#### Group 2: Error Handling (lines 53-95)

**Test 3 — HTTP 500 error (line 53):**

```typescript
it('throws when the API returns a non-OK HTTP status', async () => {
  server.use(
    http.get(API_URL, () =>
      new HttpResponse(null, { status: 500, statusText: 'Internal Server Error' }),
    ),
  );

  await expect(fetchCountries()).rejects.toThrow('REST Countries API error: 500');
});
```

- MSW returns a `HttpResponse` with status 500 and no body.
- `fetchCountries` receives the response, checks `response.ok` (`false`), and throws the error string.
- The `rejects.toThrow` matcher with a string argument checks both that the promise rejects **and** that the error message contains the expected text.

**Test 4 — network failure (line 63):**

```typescript
it('throws when the network request fails (connection refused)', async () => {
  server.use(
    http.get(API_URL, () => {
      return HttpResponse.error();
    }),
  );

  await expect(fetchCountries()).rejects.toThrow();
});
```

`HttpResponse.error()` tells MSW to simulate a network failure (connection refused, DNS failure). The `fetch` promise rejects, the `try/catch` in `fetchCountries` does not catch it (the `try` only wraps `fetch`; the error propagates), and the error is re-thrown.

**Test 5 — timeout (line 74):**

```typescript
it('throws when the request times out', async () => {
  jest.useFakeTimers();

  server.use(
    http.get(API_URL, async () => {
      await new Promise<never>(() => {});
    }),
  );

  const promise = fetchCountries();

  jest.advanceTimersByTime(6_000);

  await expect(promise).rejects.toThrow();

  jest.useRealTimers();
});
```

This is the most sophisticated test in the file:

1. **`jest.useFakeTimers()`** replaces the real timer API with Jest's mock implementation. Without this, the test would have to wait 5 real seconds.
2. **MSW handler hangs** — the handler creates a promise that never resolves, simulating a server that accepts the connection but never sends a response.
3. **`jest.advanceTimersByTime(6_000)`** moves the clock forward by 6 seconds (past the 5-second `TIMEOUT_MS` in `countriesApi.ts`). The `setTimeout` fires, calling `controller.abort()`.
4. The abort causes `fetch` to reject with an `AbortError`.
5. **`jest.useRealTimers()`** restores real timers so other tests are not affected.

---

## 3. Real-World Example: `useCountries` Hook Integration Test

### 3.1 Source Code Under Test

**File: `src/hooks/useCountries.ts`**

```typescript
export function useCountries(): UseCountriesResult {
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);

    fetchCountries()
      .then(data => {
        if (!cancelled) setCountries(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load countries');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  return { countries, loading, error };
}
```

Key design:
- **Three states**: `loading`, `error`, and `countries` (data).
- **Cancellation flag**: `cancelled` prevents state updates after the component unmounts, avoiding React's "Can't perform a React state update on an unmounted component" warning.
- **Error normalisation**: if the caught value is an `Error` instance, use its `.message`; otherwise use a generic fallback.

### 3.2 The Test File

**File: `__tests__/useCountries.integration.test.tsx`**

```typescript
import React from 'react';
import { render, waitFor, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { useCountries } from '../src/hooks/useCountries';

const API_URL = 'https://restcountries.com/v3.1/all';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

**The test component** (line 15):

```typescript
function TestComponent() {
  const { countries, loading, error } = useCountries();
  if (loading) return <View testID="loading" />;
  if (error) return <Text testID="error">{error}</Text>;
  return (
    <View testID="loaded">
      <Text testID="count">{countries.length}</Text>
      <Text testID="first">{countries[0]?.name}</Text>
    </View>
  );
}
```

This component mirrors how real screens use `useCountries` — it renders different UI for each state. `testID` attributes allow querying by `screen.getByTestId()`.

**Test 1 — loading then success (line 28):**

```typescript
it('shows loading then renders country list on success', async () => {
  server.use(
    http.get(API_URL, () =>
      HttpResponse.json([
        { name: { common: 'Canada' }, cca2: 'CA' },
        { name: { common: 'Australia' }, cca2: 'AU' },
      ]),
    ),
  );

  render(<TestComponent />);

  expect(screen.getByTestId('loading')).toBeTruthy();

  await waitFor(() => {
    expect(screen.getByTestId('loaded')).toBeTruthy();
  });

  expect(screen.getByTestId('first')).toHaveTextContent('Australia');
});
```

This test verifies the **full lifecycle**:
1. **Loading state**: immediately after `render`, `loading` is `true`, so `testID="loading"` is present.
2. **Wait for data**: `waitFor` polls until the `loaded` view appears (the async `fetchCountries` completes, state updates, React re-renders).
3. **Data rendered**: the first country is `'Australia'` (the array is sorted alphabetically by `fetchCountries`).

Note that the test does **not** need `act()` wrapping — `waitFor` handles the async state updates internally.

**Test 2 — HTTP error (line 49):**

```typescript
it('renders error state when API fails', async () => {
  server.use(
    http.get(API_URL, () => new HttpResponse(null, { status: 500 })),
  );

  render(<TestComponent />);

  await waitFor(() => {
    expect(screen.getByTestId('error')).toBeTruthy();
  });
});
```

The 500 response triggers `.catch(...)` in `useCountries`, which sets the `error` state. The component renders `<Text testID="error">`.

**Test 3 — network failure (line 61):**

```typescript
it('renders error state on network failure', async () => {
  server.use(
    http.get(API_URL, () => HttpResponse.error()),
  );

  render(<TestComponent />);

  await waitFor(() => {
    expect(screen.getByTestId('error')).toBeTruthy();
  });
});
```

Same pattern but with `HttpResponse.error()` for network-level failure.

**Test 4 — empty response (line 73):**

```typescript
it('handles empty API response', async () => {
  server.use(
    http.get(API_URL, () => HttpResponse.json([])),
  );

  render(<TestComponent />);

  await waitFor(() => {
    expect(screen.getByTestId('loaded')).toBeTruthy();
  });

  expect(screen.getByTestId('count')).toHaveTextContent('0');
});
```

Verifies that an empty array from the API does not crash the hook — `countries.length` is `0`.

### 3.3 What Makes These Integration Tests?

| Aspect | Unit Test Approach | Integration Test Approach (this file) |
|--------|-------------------|----------------------------------------|
| `useCountries` | Mock `fetchCountries` entirely | Import real `useCountries` and `fetchCountries` |
| Network | Mock at module boundary | MSW intercepts `fetch` at HTTP level |
| Rendering | Not tested | `@testing-library/react-native` renders into a virtual tree |
| Loading state | Manually tested | Naturally observed via `screen.getByTestId('loading')` |

---

## 4. Real-World Example: `announcementApi` Integration Tests

### 4.1 Source Code Under Test

**File: `src/api/announcementApi.ts`**

```typescript
export const ANNOUNCEMENT_URL =
  Config.ANNOUNCEMENT_API_URL ?? 'https://api.example.com/v1/announcement';

const TIMEOUT_MS = 5_000;

export async function fetchAnnouncement(): Promise<AnnouncementResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(ANNOUNCEMENT_URL, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(`Announcement API error: ${response.status}`);
  }

  return response.json();
}
```

Identical pattern to `fetchCountries` but simpler (no sorting or mapping). Returns the JSON body directly as `AnnouncementResponse`.

### 4.2 The Test File

**File: `__tests__/announcementApi.integration.test.ts`**

Setup is identical to the countries API test — MSW server, beforeAll/afterEach/afterAll.

**Successful responses (lines 17-54):**

```typescript
describe('successful responses', () => {
  it('returns the announcement when showAlert is true', async () => {
    server.use(
      http.get(ANNOUNCEMENT_URL, () =>
        HttpResponse.json({ showAlert: true, message: 'App will be down for maintenance tonight.' }),
      ),
    );

    const result = await fetchAnnouncement();

    expect(result.showAlert).toBe(true);
    expect(result.message).toBe('App will be down for maintenance tonight.');
  });

  it('returns the announcement when showAlert is false', async () => {
    server.use(
      http.get(ANNOUNCEMENT_URL, () =>
        HttpResponse.json({ showAlert: false, message: '' }),
      ),
    );

    const result = await fetchAnnouncement();

    expect(result.showAlert).toBe(false);
  });

  it('preserves the full message string from the API', async () => {
    const longMessage = 'We have updated our Terms of Service. Please review them at your convenience.';
    server.use(
      http.get(ANNOUNCEMENT_URL, () =>
        HttpResponse.json({ showAlert: true, message: longMessage }),
      ),
    );

    const result = await fetchAnnouncement();

    expect(result.message).toBe(longMessage);
  });
});
```

These three tests cover:
- `showAlert: true` with a meaningful message
- `showAlert: false` with an empty message
- Long message strings are preserved exactly (no truncation)

**Error handling (lines 57-101):**

```typescript
describe('error handling', () => {
  it('throws when the API returns a non-OK status (500)', async () => {
    server.use(
      http.get(ANNOUNCEMENT_URL, () =>
        new HttpResponse(null, { status: 500, statusText: 'Internal Server Error' }),
      ),
    );
    await expect(fetchAnnouncement()).rejects.toThrow('Announcement API error: 500');
  });

  it('throws when the API returns 404', async () => {
    server.use(
      http.get(ANNOUNCEMENT_URL, () =>
        new HttpResponse(null, { status: 404, statusText: 'Not Found' }),
      ),
    );
    await expect(fetchAnnouncement()).rejects.toThrow('Announcement API error: 404');
  });

  it('throws when the network request fails', async () => {
    server.use(
      http.get(ANNOUNCEMENT_URL, () => HttpResponse.error()),
    );
    await expect(fetchAnnouncement()).rejects.toThrow();
  });

  it('throws when the request times out', async () => {
    jest.useFakeTimers();

    server.use(
      http.get(ANNOUNCEMENT_URL, async () => {
        await new Promise<never>(() => {});
      }),
    );

    const promise = fetchAnnouncement();
    jest.advanceTimersByTime(6_000);

    await expect(promise).rejects.toThrow();

    jest.useRealTimers();
  });
});
```

Key additions vs the countries API:
- **404 test**: demonstrates testing different HTTP status codes. Each error code produces a different message: `'Announcement API error: 404'`.
- **Timeout test**: same fake-timer + hanging handler pattern as `countriesApi.integration.test.ts`.

### 4.3 Running the Tests

Run all integration tests:

```bash
npx jest --testPathPattern='\.integration\.'
```

Run a specific file:

```bash
npx jest countriesApi.integration
npx jest announcementApi.integration
npx jest useCountries.integration
```

---

## 5. Best Practices

### 5.1 Always Reset MSW Handlers Between Tests

```typescript
afterEach(() => server.resetHandlers());
```

Forgetting this causes handlers from one test to leak into the next, producing order-dependent failures.

### 5.2 Fail on Unhandled Requests

```typescript
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
```

The `'error'` mode throws if any `fetch` call is made without a matching handler. This catches bugs where your code calls a URL you did not expect.

### 5.3 Test One State Transition Per Test

```typescript
// BAD — tests both success and error in one block
it('works', async () => { ... });

// GOOD — separate tests for each state
it('shows loading then renders country list on success', async () => { ... });
it('renders error state when API fails', async () => { ... });
it('renders error state on network failure', async () => { ... });
it('handles empty API response', async () => { ... });
```

### 5.4 Use Fake Timers for Timeout Tests

```typescript
// BAD — slow, flaky
it('throws on timeout', async () => {
  // ... wait 5 real seconds
}, 10_000);

// GOOD — instant, deterministic
it('throws on timeout', async () => {
  jest.useFakeTimers();
  server.use(http.get(URL, async () => { await new Promise(() => {}); }));
  const promise = fetchAnnouncement();
  jest.advanceTimersByTime(6_000);
  await expect(promise).rejects.toThrow();
  jest.useRealTimers();
});
```

### 5.5 Assert Exact Error Messages

```typescript
// BAD — too vague
await expect(fetchAnnouncement()).rejects.toThrow();

// GOOD — matches the exact error the caller will handle
await expect(fetchAnnouncement()).rejects.toThrow('Announcement API error: 404');
```

### 5.6 Do Not Mock the Module Under Test

```typescript
// BAD — defeats the purpose of integration testing
jest.mock('../src/api/countriesApi');
```

Import the real module and let MSW handle the network. The point is to exercise real function wiring.

---

## 6. Common Pitfalls

### 6.1 MSW Not Intercepting Requests

**Symptom**: Tests make real HTTP requests (slow, flaky, or blocked by firewall).

**Root cause**: Jest is transforming MSW's ESM dependencies incorrectly. The `transformIgnorePatterns` in `jest.config.js` must include `msw` and its dependencies:

```javascript
transformIgnorePatterns: [
  'node_modules/(?!(react-native|...|msw|rettime|@open-draft|@mswjs|until-async)/)',
],
```

Without this, MSW's ESM code is left as ES modules, which Jest cannot parse.

### 6.2 "Cannot find module 'msw/node'"

**Symptom**: `Error: Cannot find module 'msw/node'`

**Root cause**: React Native's Haste module resolver cannot follow MSW's subpath exports (`"exports": { "./node": ... }`).

**Fix** in `jest.config.js`:

```javascript
moduleNameMapper: {
  '^msw/node$': '<rootDir>/node_modules/msw/lib/node/index.js',
},
```

### 6.3 Timeout Test Never Completes

**Symptom**: Timeout tests hang for 5 seconds instead of completing instantly.

**Root cause**: Forgetting `jest.useFakeTimers()` before the test. The real 5-second `setTimeout` runs.

```typescript
// BROKEN — uses real timers, hangs for 5s
it('throws on timeout', async () => {
  const promise = fetchAnnouncement();
  // nothing advances the clock
  await expect(promise).rejects.toThrow();
});

// FIXED — fake timers, instant
it('throws on timeout', async () => {
  jest.useFakeTimers();
  ...
  jest.advanceTimersByTime(6_000);
  await expect(promise).rejects.toThrow();
  jest.useRealTimers();
});
```

### 6.4 Test Passes but the Wrong State Is Rendered

**Symptom**: The error state is present, but the screen still shows stale data.

**Root cause**: Not checking that the **correct** state is rendered. A test that only checks `getByTestId('error').toBeTruthy()` does not verify that `loading` or `loaded` views are absent.

```typescript
// BETTER — verify only the expected state is visible
await waitFor(() => {
  expect(screen.getByTestId('error')).toBeTruthy();
});
expect(screen.queryByTestId('loaded')).toBeNull();
expect(screen.queryByTestId('loading')).toBeNull();
```

### 6.5 Forgetting to Restore Real Timers

**Symptom**: Other tests become slow or behave unexpectedly after a timeout test.

```typescript
// BROKEN — real timers never restored
it('test A', () => {
  jest.useFakeTimers();
  ...
  // jest.useRealTimers() never called
});

it('test B', () => {
  // jest is still in fake timer mode!
  jest.advanceTimersByTime(999999);   // unpredictable
});
```

Always restore with `jest.useRealTimers()` in the same test. Alternatively, use `beforeEach`/`afterEach`:

```typescript
afterEach(() => {
  jest.useRealTimers();
});
```

---

## 7. Exercises

### Exercise 1: Write a Timeout Test for `fetchCountries`

**Objective**: Add a timeout test to the `countriesApi.integration.test.ts` file (it is already present at line 74; replicate the pattern for practice).

**Steps**:
1. Open `__tests__/countriesApi.integration.test.ts`.
2. Add a new `it('throws when the request times out')` test.
3. Use `jest.useFakeTimers()`.
4. Install an MSW handler that hangs indefinitely (returns a promise that never resolves).
5. Call `fetchCountries()` and capture the promise.
6. Advance timers by 6 seconds with `jest.advanceTimersByTime(6_000)`.
7. Assert the promise rejects.
8. Restore real timers.

**Expected observation**: The test passes instantly (no 5-second wait) because fake timers control the AbortController's timeout.

**Reference**: See the existing test at `countriesApi.integration.test.ts:74-95`.

### Exercise 2: Write a Test for a New API Error Code

**Objective**: Add a test that verifies `fetchAnnouncement` throws correctly for HTTP 403 (Forbidden).

**Steps**:
1. Open `__tests__/announcementApi.integration.test.ts`.
2. Inside the `'error handling'` describe block, add:
   ```typescript
   it('throws when the API returns 403', async () => {
     server.use(
       http.get(ANNOUNCEMENT_URL, () =>
         new HttpResponse(null, { status: 403, statusText: 'Forbidden' }),
       ),
     );
     await expect(fetchAnnouncement()).rejects.toThrow('Announcement API error: 403');
   });
   ```
3. Run with `npx jest announcementApi.integration`.

**Expected observation**: The test passes because `fetchAnnouncement` checks `response.ok` and throws with the status code interpolated into the message string at `announcementApi.ts:42`.

### Exercise 3: Write an Integration Test for a New Hook `useAnnouncement`

**Objective**: Create a React hook and test it end-to-end with MSW.

**Part A — Create the hook** (`src/hooks/useAnnouncement.ts`):

```typescript
import { useState, useEffect } from 'react';
import { fetchAnnouncement, AnnouncementResponse } from '../api/announcementApi';

export function useAnnouncement() {
  const [announcement, setAnnouncement] = useState<AnnouncementResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAnnouncement()
      .then(data => { if (!cancelled) setAnnouncement(data); })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return { announcement, loading, error };
}
```

**Part B — Write the test** (`__tests__/useAnnouncement.integration.test.tsx`):

```typescript
import React from 'react';
import { render, waitFor, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { useAnnouncement } from '../src/hooks/useAnnouncement';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function TestComponent() {
  const { announcement, loading, error } = useAnnouncement();
  if (loading) return <View testID="loading" />;
  if (error) return <Text testID="error">{error}</Text>;
  return (
    <View testID="loaded">
      <Text testID="message">{announcement?.message}</Text>
    </View>
  );
}

describe('useAnnouncement', () => {
  it('shows loading then renders announcement on success', async () => {
    server.use(
      http.get('https://api.example.com/v1/announcement', () =>
        HttpResponse.json({ showAlert: true, message: 'Hello' }),
      ),
    );
    render(<TestComponent />);
    expect(screen.getByTestId('loading')).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId('loaded')).toBeTruthy());
    expect(screen.getByTestId('message')).toHaveTextContent('Hello');
  });

  it('renders error on API failure', async () => {
    server.use(
      http.get('https://api.example.com/v1/announcement', () =>
        new HttpResponse(null, { status: 500 }),
      ),
    );
    render(<TestComponent />);
    await waitFor(() => expect(screen.getByTestId('error')).toBeTruthy());
  });
});
```

**Expected observation**: The hook integrates with the real `fetchAnnouncement` function; MSW intercepts the network. The test verifies both loading→success and loading→error transitions without hitting a real server.

---

## 8. Key Takeaways

1. **Integration tests verify module wiring**: the real `useCountries` hook calls the real `fetchCountries` function, which calls the real `fetch`. Only the network is intercepted — by MSW.
2. **MSW intercepts at the network layer**, not the module layer. It is more realistic than mocking `fetch` or the API module, and it requires zero changes to the source code.
3. **Every test covers a state transition**: loading→data, loading→error, loading→empty. This gives confidence that the UI handles every backend scenario.
4. **Fake timers make timeout tests instant**: `jest.useFakeTimers()` + `jest.advanceTimersByTime()` simulates 5 seconds of wall-clock time in zero real time.
5. **Error messages are part of the contract**: assert the exact error string (e.g., `'REST Countries API error: 500'`) so callers know what to catch.
6. **Jest configuration matters**: MSW needs `transformIgnorePatterns` and `moduleNameMapper` adjustments because of ESM dependencies and React Native's Haste resolver (`jest.config.js:7-30`).
7. **Integration tests are fewer than unit tests** but provide higher confidence. Aim for one integration test file per backend-dependent hook or API module.

---

## Quiz Questions

**Q1**: What is the difference between mocking `fetchCountries` with `jest.mock` and intercepting it with MSW?

<details>
<summary>Answer</summary>
`jest.mock('../src/api/countriesApi')` replaces the entire module with a fake — the test never exercises the real `fetch`, `response.ok`, or `response.json()` calls. MSW leaves the module completely real and intercepts the HTTP request at the transport layer. The test exercises the full pipeline: real argument passing, real fetch API, real JSON parsing, real error handling.
</details>

**Q2**: In `countriesApi.integration.test.ts:74-95`, why does the timeout test use `jest.useFakeTimers()` and `jest.advanceTimersByTime(6_000)`?

<details>
<summary>Answer</summary>
The real `setTimeout` in `fetchCountries` waits 5 seconds before aborting. Without fake timers, the test would take 5+ real seconds. Fake timers replace the real timer API so that `jest.advanceTimersByTime(6_000)` instantly fires the timeout callback (`controller.abort()`). This makes the test complete in milliseconds.
</details>

**Q3**: What does `onUnhandledRequest: 'error'` do when passed to `server.listen()`?

<details>
<summary>Answer</summary>
It tells MSW to throw an error if any HTTP request is made without a matching handler. This catches bugs where the code under test makes an unexpected API call, ensuring the test fails loudly rather than accidentally hitting a real server (or silently passing because an unhandled request was ignored).
</details>

**Q4**: Why does the `useCountries` integration test check `screen.getByTestId('loading')` **before** `waitFor`?

<details>
<summary>Answer</summary>
To verify that the loading state is rendered immediately on mount, before the async request completes. This confirms the hook correctly initialises `loading` to `true`. If the test only checked the final loaded state, a bug where `loading` was never `true` (e.g., showing an empty list immediately) would go undetected.
</details>

**Q5**: What would happen if `afterEach(() => server.resetHandlers())` were omitted from `announcementApi.integration.test.ts`?

<details>
<summary>Answer</summary>
MSW handlers would accumulate across tests. A handler installed in one test (e.g., a 500 response) would still be active in the next test, causing it to receive a 500 instead of the expected success response. Tests would become order-dependent and flaky.
</details>
