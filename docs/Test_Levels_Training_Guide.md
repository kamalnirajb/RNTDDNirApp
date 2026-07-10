# Test Levels Training Guide — React Native

> A practical guide to the five levels of testing used in this project:  
> **Unit** · **Integration** · **Component** · **Mock** · **End-to-End**

---

## Table of Contents

1. [The Testing Trophy](#1-the-testing-trophy)
2. [Level 1 — Unit Tests](#2-level-1--unit-tests)
3. [Level 2 — Integration Tests](#3-level-2--integration-tests)
4. [Level 3 — Component Tests](#4-level-3--component-tests)
5. [Level 4 — Mock Tests](#5-level-4--mock-tests)
6. [Level 5 — End-to-End Tests](#6-level-5--end-to-end-tests)
7. [Naming Convention](#7-naming-convention)
8. [Running Tests by Level](#8-running-tests-by-level)
9. [Test Level Decision Matrix](#9-test-level-decision-matrix)
10. [FAQ](#10-faq)

---

## 1. The Testing Trophy

```mermaid
flowchart LR
    subgraph Trophy["Testing Trophy (hierarchy of confidence)"]
        E2E["🔭 End-to-End\nFull app on device\nDetox / Maestro\nFewest · Slowest"]
        INT["🔗 Integration\nModule boundaries\nMSW + real code\nSome · Medium"]
        COMP["🖥 Component\nScreens with RNTL\nUser interactions\nMany · Fast"]
        UNIT["⚡ Unit\nPure functions\nStorage helpers\nMost · Fastest"]
        MOCK["🎭 Mock\nContract verification\nMock behaviour\nTargeted · Fast"]
    end

    UNIT --> COMP --> INT --> E2E
    MOCK -.->|supports| INT
    MOCK -.->|supports| COMP

    style UNIT fill:#059669,color:#fff
    style COMP fill:#4F46E5,color:#fff
    style INT fill:#0891B2,color:#fff
    style MOCK fill:#7C3AED,color:#fff
    style E2E fill:#DC2626,color:#fff
```

| Level | What it tests | Tools | Speed | Count |
|---|---|---|---|---|
| **Unit** | Single function in isolation | Jest | ⚡ ~1ms | 7 suites |
| **Integration** | Multiple modules working together (API + network) | Jest + MSW | ⚡⚡ ~50ms | 3 suites |
| **Component** | UI screens from user's perspective | Jest + RNTL | ⚡⚡ ~100ms | 7 suites |
| **Mock** | Contract between layers, mock behaviour | Jest | ⚡ ~5ms | 2 suites |
| **End-to-End** | Full app on real device/emulator | Detox / Maestro | 🐢 ~30s | 5 suites |

**Total: 19 suites, ~164 tests** across 5 test levels.

### Chapter Docs

- [Chapter 1: Unit Tests](tests/01-unit-tests.md)
- [Chapter 2: Integration Tests](tests/02-integration-tests.md)
- [Chapter 3: Component Tests](tests/03-component-tests.md)
- [Chapter 4: Mock Tests](tests/04-mock-tests.md)
- [Chapter 5: End-to-End (E2E) Tests](tests/05-e2e-tests.md)

---

## 2. Level 1 — Unit Tests

### What they test

A single function or module in complete isolation. No UI, no network, no file system. All dependencies are mocked at the module boundary.

### Where to find them

| File | Tests what | Lines |
|---|---|---|
| `__tests__/storageAdapter.unit.test.ts` | AsyncStorage wrapper methods | ~80 |
| `__tests__/StorageContext.unit.test.tsx` | `StorageContext` provider, switch storage | ~120 |
| `__tests__/userStorage.unit.test.ts` | `saveUser`, `getUser`, `incrementLoginCount`, `deleteUser` | ~200 |
| `__tests__/LanguageContext.unit.test.tsx` | `LanguageProvider`, `useLanguage`, language persistence | ~130 |
| `__tests__/localization.unit.test.ts` | i18n localization helpers | ~60 |
| `__tests__/rtl.unit.test.ts` | RTL layout utilities | ~50 |
| `__tests__/callingCodes.unit.test.ts` | Country calling code formatting | ~40 |

### Example — testing a storage helper

```ts
// __tests__/userStorage.unit.test.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveUser, getUser } from '../src/storage/userStorage';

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

it('saves and retrieves a user', async () => {
  await saveUser(mockUser);
  const result = await getUser('johndoe');
  expect(result).toEqual(mockUser);
});

it('returns null for unknown username', async () => {
  const result = await getUser('nobody');
  expect(result).toBeNull();
});
```

### What makes a good unit test

- Tests **one function** per `it()` block
- Uses **real function implementations**, mocked dependencies only at module boundaries
- No `render()`, no `fireEvent`, no `waitFor` — pure data in, data out
- Covers: happy path, edge cases, error cases, boundary conditions

### When to write

- Pure business logic (formatting, validation, storage)
- Utility/helper functions
- Any function that takes input and returns output

---

## 3. Level 2 — Integration Tests

### What they test

Multiple modules working together — typically the network layer (API client + real `fetch()` intercepted by MSW + response parsing).

### Where to find them

| File | Tests what | Lines |
|---|---|---|
| `__tests__/countriesApi.integration.test.ts` | `fetchCountries` with MSW | ~80 |
| `__tests__/announcementApi.integration.test.ts` | `fetchAnnouncement` with MSW | ~60 |
| `__tests__/useCountries.integration.test.tsx` | `useCountries` hook with MSW | ~90 |

### Example — testing an API client

```ts
// __tests__/countriesApi.integration.test.ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { fetchCountries } from '../src/api/countriesApi';

const API_URL = 'https://restcountries.com/v3.1/all?fields=name,cca2';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it('returns countries sorted alphabetically by name', async () => {
  server.use(
    http.get(API_URL, () =>
      HttpResponse.json([
        { name: { common: 'Zimbabwe' }, cca2: 'ZW' },
        { name: { common: 'Australia' }, cca2: 'AU' },
      ]),
    ),
  );

  const result = await fetchCountries();

  expect(result).toEqual([
    { name: 'Australia', code: 'AU' },
    { name: 'Zimbabwe', code: 'ZW' },
  ]);
});

it('throws when the API returns 500', async () => {
  server.use(
    http.get(API_URL, () => new HttpResponse(null, { status: 500 })),
  );
  await expect(fetchCountries()).rejects.toThrow('REST Countries API error: 500');
});
```

### Key difference from unit tests

- Tests **real production code paths** (no mocking of `fetch` or the API module)
- Only the **network boundary** is intercepted by MSW
- Exercises request construction, response parsing, error handling, timeouts

### When to write

- Any module that calls `fetch()` or `XMLHttpRequest`
- API client functions
- Data transformation pipelines
- WebSocket or streaming logic

---

## 4. Level 3 — Component Tests

### What they test

UI screens from the user's perspective: renders correctly, responds to user input, shows/hides elements, navigates on success.

### Where to find them

| File | Tests what | Lines |
|---|---|---|
| `__tests__/App.component.test.tsx` | Smoke test — app mounts | ~15 |
| `__tests__/LoginScreen.component.test.tsx` | Login form, validation, navigation | ~150 |
| `__tests__/RegisterScreen.component.test.tsx` | Registration form, field validation | ~200 |
| `__tests__/HomeScreen.component.test.tsx` | Country list, announcement banner | ~160 |
| `__tests__/ProfileScreen.component.test.tsx` | Profile editing, storage updates | ~180 |
| `__tests__/SettingsScreen.component.test.tsx` | Settings toggles, theme, language | ~90 |
| `__tests__/StorageSelectionScreen.component.test.tsx` | Storage type selection | ~70 |

### Example — testing a screen

```tsx
// __tests__/LoginScreen.component.test.tsx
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

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

it('shows error when fields are empty and Sign In is tapped', async () => {
  renderScreen();
  fireEvent.press(screen.getByText('Sign In'));
  await waitFor(() => {
    expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
  });
});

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

### What makes a good component test

- Tests **user-visible behaviour**, not implementation details
- Uses `screen.getByText()`, `getByPlaceholderText()`, `getByTestId()` — real queries
- Mocks **native modules** (navigation, image picker) and **hooks** (useCountries)
- Uses **real AsyncStorage mock** for data persistence
- Uses `waitFor` for any async state updates

### When to write

- Every screen in the app
- Shared/reusable UI components
- Form validation flows
- Navigation flows

---

## 5. Level 4 — Mock Tests

### What they test

Mock tests verify that **mocks behave correctly** and that **contracts between layers** are maintained. They ensure that when a module is mocked for higher-level tests, the mock accurately represents the real behaviour.

### Where to find them

| File | Tests what | Lines |
|---|---|---|
| `__tests__/asyncStorage.mock.test.ts` | AsyncStorage mock contract verification | ~50 |
| `__tests__/useLanguage.mock.test.ts` | `useLanguage` mock behaviour and shape | ~60 |

### Example — contract verification mock test

```ts
// __tests__/api/countriesApi.mock.test.ts
import { http, HttpResponse } from 'msw';

// Verify that the MSW handler shape matches what the API client expects
describe('countriesApi mock contract', () => {
  it('mock response shape matches Country type', () => {
    const mockResponse = [
      { name: { common: 'Australia' }, cca2: 'AU' },
    ];

    const typed: Array<{ name: { common: string }; cca2: string }> = mockResponse;
    expect(typed[0].name.common).toBe('Australia');
    expect(typed[0].cca2).toBe('AU');
  });

  it('handler function has correct MSW signature', () => {
    const handler = http.get('https://example.com/api', () =>
      HttpResponse.json([{ name: { common: 'Test' }, cca2: 'TT' }]),
    );
    expect(handler).toBeDefined();
    expect(handler.info.path).toBe('https://example.com/api');
  });
});
```

### What to put in mock tests

- **Contract tests** — verify mock response shapes match TypeScript types
- **Mock behaviour** — verify that a mocked function returns the expected data
- **Snapshot mocks** — verify mock implementations don't drift from real APIs
- **Edge case mocks** — test that mocks correctly simulate timeouts, errors, empty responses

### Naming convention

```
__tests__/<module>.mock.test.ts
```

### When to write

- When creating a new MSW handler for integration tests
- When mocking a complex native module
- When you want to document the expected behaviour of a mock

---

## 6. Level 5 — End-to-End Tests

### What they test

The full app running on a real device or emulator. Every layer is real: native modules, network, storage, navigation. These tests replicate what a real user does.

### Where to find them

| File | Tests what | Lines |
|---|---|---|
| `e2e/login.e2e.test.ts` | Login flow | ~40 |
| `e2e/register.e2e.test.ts` | Registration flow | ~50 |
| `e2e/home.e2e.test.ts` | Home screen interactions | ~45 |
| `e2e/profile.e2e.test.ts` | Profile editing | ~40 |
| `e2e/settings.e2e.test.ts` | Settings toggles | ~35 |

Configuration: `.detoxrc.json`

### Recommended tools

| Tool | Platform | Language |
|---|---|---|
| **Detox** | iOS + Android | JavaScript/TypeScript |
| **Maestro** | iOS + Android | YAML |
| **Cypress** (React Native Web only) | Web | JavaScript |

### Example — Detox test

```ts
// e2e/login.test.ts
describe('Login flow', () => {
  beforeAll(async () => {
    await device.launchApp();
  });

  it('should login successfully', async () => {
    await element(by.id('username-input')).typeText('testuser');
    await element(by.id('password-input')).typeText('pass123');
    await element(by.id('sign-in-button')).tap();
    await expect(element(by.id('home-screen'))).toBeVisible();
  });
});
```

### Setup steps (Detox)

```sh
npm install --save-dev detox @types/detox
# Configure .detoxrc.json for iOS/Android
brew install applesimutils
```

Key configuration notes:
- `.detoxrc.json` v20 format uses top-level `devices`, `apps`, `configurations`
- Session must have `"autoStart": true` (setting `server` disables autoStart)
- Build needs `FORCE_BUNDLING=1` (Debug skips JS bundling for simulator)
- `env.xcconfig` is required if `IOS_BUNDLE_ID` is in `.env`
- For Xcode 27+, AppDelegate must adopt UIScene lifecycle with a `SceneDelegate.swift`

### When to write

- Critical user journeys (login, registration, purchase)
- Release regression suite
- Flows that depend on native behaviour (push notifications, deep links)

---

## 7. Naming Convention

Every test file uses a suffix to indicate its level:

```
__tests__/
├── storageAdapter.unit.test.ts       ← Level 1: Unit (7 suites, ~50 tests)
├── StorageContext.unit.test.tsx
├── userStorage.unit.test.ts
├── LanguageContext.unit.test.tsx
├── localization.unit.test.ts
├── rtl.unit.test.ts
├── callingCodes.unit.test.ts
├── countriesApi.integration.test.ts  ← Level 2: Integration (3 suites, ~25 tests)
├── announcementApi.integration.test.ts
├── useCountries.integration.test.tsx
├── App.component.test.tsx            ← Level 3: Component (7 suites, ~75 tests)
├── LoginScreen.component.test.tsx
├── RegisterScreen.component.test.tsx
├── HomeScreen.component.test.tsx
├── ProfileScreen.component.test.tsx
├── SettingsScreen.component.test.tsx
├── StorageSelectionScreen.component.test.tsx
├── asyncStorage.mock.test.ts         ← Level 4: Mock (2 suites, ~12 tests)
├── useLanguage.mock.test.ts
    └── e2e/
        ├── login.e2e.test.ts             ← Level 5: E2E (5 suites)
        ├── register.e2e.test.ts
        ├── home.e2e.test.ts
        ├── profile.e2e.test.ts
        └── settings.e2e.test.ts
```

Pattern: `<name>.<level>.test.<ext>`

| Level | Suffix | Extension |
|---|---|---|
| Unit | `.unit.test.` | `.ts` or `.tsx` |
| Integration | `.integration.test.` | `.ts` or `.tsx` |
| Component | `.component.test.` | `.tsx` |
| Mock | `.mock.test.` | `.ts` |
| End-to-End | `.e2e.test.` | `.ts` |

---

## 8. Running Tests by Level

### All tests

```sh
npm test
```

### By level

```sh
npm run test:unit          # ~50 tests (7 suites)
npm run test:integration   # ~25 tests (3 suites)
npm run test:component     # ~75 tests (7 suites)
npm run test:mock          # ~12 tests (2 suites)
npm run test:e2e           # 5 suites
```

### Other useful commands

```sh
npm run test:watch         # watch mode — re-runs on save
npm run test:coverage      # with coverage report
npm run test:file          # npx jest __tests__/LoginScreen*
npm test -- -t "navigates" # tests matching a description
```

### CI pipeline

In CI, run all levels together:

```sh
npm run test:ci
```

Or split into parallel jobs by level for faster feedback:

```yaml
# .github/workflows/test.yml
jobs:
  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run test:unit

  integration:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run test:integration

  component:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run test:component
```

---

## 9. Test Level Decision Matrix

Use this table to decide which level of test to write for new code:

| You're building… | Start with… | Then add… |
|---|---|---|
| A new utility function | **Unit** test | — |
| A new storage function | **Unit** test | **Component** test if it feeds a screen |
| A new API client | **Integration** test | **Mock** contract test |
| A new screen | **Component** test | — |
| A new context/provider | **Unit** test | — |
| A new native module wrapper | **Mock** test | **Integration** test |
| A critical user journey | **Component** test | **E2E** test |

### Which mock to use at each level

```mermaid
flowchart LR
    subgraph TestLevel["Test Level"]
        direction TB
        UL["Unit Test"]
        IL["Integration Test"]
        CL["Component Test"]
    end

    subgraph Mocked["What gets mocked"]
        UM["Dependencies via\njest.mock()"]
        IM["Network via\nMSW server"]
        CM["Native modules\nNavigation\nHooks"]
    end

    subgraph Real["What stays real"]
        UR["Function under test"]
        IR["API client\nFetch logic\nParsing"]
        CR["Screen component\nUser interactions\nState management"]
    end

    UL --> UM
    UL --> UR

    IL --> IM
    IL --> IR

    CL --> CM
    CL --> CR

    style UL fill:#059669,color:#fff
    style IL fill:#0891B2,color:#fff
    style CL fill:#4F46E5,color:#fff
```

---

## 10. FAQ

### Why 5 levels instead of the traditional 3?

The traditional pyramid (unit → integration → e2e) omits **component** and **mock** tests. Component tests are the highest-ROI test for React Native apps — they catch UI regressions fast. Mock tests formalise the contract between layers, making mocks more reliable.

### Can I run a single test file?

```sh
npx jest __tests__/LoginScreen.component.test.tsx
npx jest -t "navigates to Home"
npx jest LoginScreen
```

### How do I add a new test level?

1. Create the test file with the correct suffix: `<name>.<level>.test.ts`
2. Add a script in `package.json` if a new level pattern is needed
3. Document it in this guide

### Why do e2e tests fail with keyboard visibility errors?

Detox reports "View is clipped by one or more of its superviews' bounds" when the on-screen keyboard overlaps a text field. This often occurs on smaller simulator screens where the keyboard covers lower input fields. The app may need `KeyboardAvoidingView` or the tests may need to scroll before typing. See [Detox visibility docs](https://wix.github.io/Detox/docs/api/matchers/#visibility) for details.

### What about snapshot tests?

This project deliberately avoids snapshot tests — they produce large diffs for trivial changes and encourage testing implementation details. User-visible behaviour tests (assertions with `getByText`, `getByTestId`) are preferred.
