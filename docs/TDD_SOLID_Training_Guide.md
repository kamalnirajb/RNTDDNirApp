# React Native App Development
## Training Guide — TDD + SOLID Principles

> All examples in this guide come directly from the project you already have running.

---

## How to Use This Guide

```mermaid
flowchart LR
    A([Read the concept]) --> B[Study the diagram]
    B --> C[Read the real code example]
    C --> D[Write the test first — RED]
    D --> E[Write code to pass the test — GREEN]
    E --> F[Clean up — REFACTOR]
    F --> G([Move to next concept])

    style D fill:#E74C3C,color:#fff
    style E fill:#27AE60,color:#fff
    style F fill:#4A90D9,color:#fff
```

Every module follows this loop. You will never write code without a test first.

---

## Table of Contents

- [Module 0: What Is React Native?](#module-0-what-is-react-native)
- [Module 1: The SOLID Principles](#module-1-the-solid-principles)
- [Module 2: TDD — Test Driven Development](#module-2-tdd--test-driven-development)
- [Module 3: Testing Tools & Project Setup](#module-3-testing-tools--project-setup)
- [Module 4: Data Layer — Single Responsibility](#module-4-data-layer--single-responsibility)
- [Module 5: API Layer — Open/Closed Principle](#module-5-api-layer--openclosed-principle)
- [Module 6: Custom Hooks — Dependency Inversion](#module-6-custom-hooks--dependency-inversion)
- [Module 7: Screens — Interface Segregation](#module-7-screens--interface-segregation)
- [Module 8: Navigation — Liskov Substitution](#module-8-navigation--liskov-substitution)
- [Module 9: Context & Global State — Dependency Inversion](#module-9-context--global-state--dependency-inversion)
- [Module 10: Full Feature Walkthrough](#module-10-full-feature-walkthrough)
- [Module 11: Common Mistakes for Beginners](#module-11-common-mistakes-for-beginners)
- [Module 12: Testing Patterns Cheat Sheet](#module-12-testing-patterns-cheat-sheet)
- [Module 13: Project Test Map](#module-13-project-test-map)

---

## Module 0: What Is React Native?

### The Big Picture

```mermaid
flowchart TD
    A[Your TypeScript / JavaScript Code] --> B[Metro Bundler\nCompiles + bundles JS]
    B --> C{Platform}
    C -->|iOS| D[Hermes JS Engine\ninside iPhone/iPad]
    C -->|Android| E[Hermes JS Engine\ninside Android device]
    D --> F[React Native Bridge /\nJSI — talks to native UI]
    E --> F
    F -->|iOS| G[UIKit / SwiftUI\nReal native components]
    F -->|Android| H[Android Views\nReal native components]

    style A fill:#4A90D9,color:#fff
    style G fill:#E8E8E8
    style H fill:#3DDC84,color:#000
```

You write **one codebase** in TypeScript. React Native converts it into **real native UI** on both iOS and Android. You are not writing a web app in a browser — you get actual native buttons, text, and scrolling.

| Your code | What appears on screen |
|---|---|
| `<View>` | UIView (iOS) / ViewGroup (Android) |
| `<Text>` | UILabel (iOS) / TextView (Android) |
| `<TextInput>` | UITextField (iOS) / EditText (Android) |
| `<ScrollView>` | UIScrollView (iOS) / ScrollView (Android) |
| `<TouchableOpacity>` | UIButton (iOS) / Button (Android) |
| `<Image>` | UIImageView (iOS) / ImageView (Android) |

---

## Module 1: The SOLID Principles

SOLID is a set of five design rules that make your code easier to understand, test, and change.

```mermaid
flowchart TD
    S["S — Single Responsibility\nEvery module/function does ONE thing.\nEasy to test. Easy to change."]
    O["O — Open / Closed\nOpen for extension (add new behaviour)\nClosed for modification (don't break existing)"]
    L["L — Liskov Substitution\nA child can replace its parent\nwithout breaking the app"]
    I["I — Interface Segregation\nDon't force a component to receive\nprops it doesn't use"]
    D["D — Dependency Inversion\nDepend on abstractions (interfaces, hooks)\nnot concrete implementations"]

    S --> O --> L --> I --> D

    style S fill:#4F46E5,color:#fff
    style O fill:#0891B2,color:#fff
    style L fill:#059669,color:#fff
    style I fill:#D97706,color:#fff
    style D fill:#DC2626,color:#fff
```

| Principle | In React Native it means |
|---|---|
| **S** | Each file/function has one job — `userStorage.ts` only handles storage |
| **O** | Add new API endpoints by creating a new file, not editing the existing one |
| **L** | Any screen component can receive standard navigation props and work correctly |
| **I** | `LoginScreen` only gets `navigation` — not unused props like `theme` or `adminLevel` |
| **D** | `RegisterScreen` uses `useCountries()` hook — it doesn't care if data comes from REST, GraphQL, or cache |

---

### S — Single Responsibility Principle

> **"A module should have one, and only one, reason to change."**

**`src/storage/userStorage.ts`** — the entire file has exactly one job: persist and retrieve user data. It makes no HTTP calls, renders no UI, and handles no navigation.

```ts
import { useStorage } from './StorageContext';
import type { StorageAdapter } from './StorageAdapter';

export interface User {
  username: string;
  name: string;
  email: string;
  password: string;
  loginCount: number;
  country: string;
  profileImage?: string;
  phoneCode?: string;
  phone?: string;
  addressLine1?: string;
  addressLine2?: string;
  addressLine3?: string;
  pincode?: string;
}

const key = (username: string) => `user_${username.toLowerCase()}`;

export async function saveUser(user: User, adapter?: StorageAdapter): Promise<void> {
  const store = adapter ?? getDefaultAdapter();
  await store.setItem(key(user.username), JSON.stringify(user));
}

export async function getUser(username: string, adapter?: StorageAdapter): Promise<User | null> {
  const store = adapter ?? getDefaultAdapter();
  const data = await store.getItem(key(username));
  if (!data) return null;
  const parsed = JSON.parse(data) as Partial<User>;
  return { country: '', ...parsed } as User;
}

export async function incrementLoginCount(username: string, adapter?: StorageAdapter): Promise<User | null> {
  const store = adapter ?? getDefaultAdapter();
  const user = await getUser(username, store);
  if (!user) return null;
  const updated: User = { ...user, loginCount: user.loginCount + 1 };
  await saveUser(updated, store);
  return updated;
}

export async function deleteUser(username: string, adapter?: StorageAdapter): Promise<void> {
  const store = adapter ?? getDefaultAdapter();
  await store.removeItem(key(username));
}

export function useUserStorage() {
  const { adapter } = useStorage();
  return {
    saveUser: (user: User) => saveUser(user, adapter),
    getUser: (username: string) => getUser(username, adapter),
    incrementLoginCount: (username: string) => incrementLoginCount(username, adapter),
    deleteUser: (username: string) => deleteUser(username, adapter),
  };
}
```

**Why this is SRP:** If AsyncStorage is replaced by SQLite tomorrow, only the adapter changes. Zero other files are affected because every other module that needs user data calls these functions — it never touches any storage backend directly.

---

### O — Open/Closed Principle

> **"Software entities should be open for extension, but closed for modification."**

The localization system demonstrates OCP perfectly. Each translation file is a new **extension** — you create `hi.ts`, `ar.ts`, etc. — but you never modify existing translation files or consumer code.

```ts
// src/localization/translations/en.ts
import type { TranslationMap } from '../index';

const en: TranslationMap = {
  common: { cancel: 'Cancel', ok: 'OK', error: 'Error', save: 'Save',
    somethingWentWrong: 'Something went wrong. Please try again.',
    pleaseFillAllFields: 'Please fill in all fields.' },
  login: { title: 'Welcome Back', subtitle: 'Sign in to your account',
    signInButton: 'Sign In', errorInvalidCredentials: 'Invalid username or password.',
    registerPrompt: "Don't have an account?", registerLink: 'Register' },
  // ... other sections
};
export default en;
```

**`src/localization/translations/hi.ts`** — a new file, conforming to the same `TranslationMap` type; nothing else is touched. To add German (`de`), you create `de.ts`, add it to the imports and `translations` record, and add `'de'` to the `LanguageCode` union. **No screen, hook, or component ever changes.**

---

### L — Liskov Substitution Principle

> **"Objects of a subtype must be substitutable for objects of their supertype without altering the correctness of the program."**

The navigation type system enforces LSP. Every screen receives typed `navigation` and `route` props via `NativeStackScreenProps<RootStackParamList, RouteName>`. Any screen can be placed anywhere in the navigator and continues to work correctly — as long as it honours the navigation contract.

```ts
// LoginScreen receives navigation + route for 'Login' — no params
type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;
export default function LoginScreen({ navigation }: Props) {
  navigation.reset({
    index: 0,
    routes: [{ name: 'Home', params: { username: updated!.username } }],
  });
}

// HomeScreen receives navigation + route for 'Home' — has username param
type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;
export default function HomeScreen({ navigation, route }: Props) {
  const { username } = route.params;
  navigation.navigate('Profile', { username });
}
```

TypeScript enforces the contract at compile time. You cannot navigate to `'Home'` without providing `username`.

---

### I — Interface Segregation Principle

> **"A client should not be forced to depend on methods it does not use."**

Each hook and API module exports surgically narrow interfaces — consumers get only the fields they need.

```ts
// src/hooks/useCountries.ts — the interface has exactly 3 fields
export interface UseCountriesResult {
  countries: Country[];
  loading: boolean;
  error: string | null;
}
```

```ts
// src/api/countriesApi.ts — raw API shape is kept private
interface RestCountry { name: { common: string }; cca2: string; }  // private
export interface Country { name: string; code: string; }            // public only
```

**Why this is ISP:** `RegisterScreen` destructures only `const { countries, loading } = useCountries()`. It never sees HTTP internals, caching logic, or retry strategies. The raw `RestCountry` shape is private to `countriesApi.ts`.

---

### D — Dependency Inversion Principle

> **"High-level modules should not depend on low-level modules. Both should depend on abstractions."**

Two concrete examples from this project:

**1. Screens depend on hooks, not on fetch**

```ts
// src/screens/RegisterScreen.tsx — depends on abstraction
import { useCountries } from '../hooks/useCountries';

export default function RegisterScreen({ navigation }: Props) {
  const { countries, loading: countriesLoading } = useCountries();
  // Doesn't know or care whether data comes from REST, GraphQL, or local JSON
}
```

**2. Screens depend on context, not on concrete translations**

```ts
// src/screens/LoginScreen.tsx — depends on abstraction
import { useLanguage } from '../context/LanguageContext';

export default function LoginScreen({ navigation }: Props) {
  const { t } = useLanguage();
  // t.login.title might be "Welcome Back", "वापस स्वागत है", or "مرحباً بعودتك"
  return <Text>{t.login.title}</Text>;
}
```

**How the app wires it:**

```tsx
// App.tsx — composition through abstractions
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { LanguageProvider } from './src/context/LanguageContext';
import { StorageProvider } from './src/storage/StorageContext';

export default function App() {
  return (
    <SafeAreaProvider>
      <StorageProvider>
        <LanguageProvider>
          <AppNavigator />
        </LanguageProvider>
      </StorageProvider>
    </SafeAreaProvider>
  );
}
```

---

### SOLID in this project — at a glance

| Principle | File | What it does |
|---|---|---|
| **S** | `src/storage/userStorage.ts` | One module = one job (user persistence) |
| **S** | `src/utils/rtl.ts` | One file = one job (pure RTL style helpers) |
| **O** | `src/localization/translations/*.ts` | Add new language by adding a file — no consumer changes |
| **L** | `src/navigation/AppNavigator.tsx` | Any screen in any stack position works — typed contract enforced by TS |
| **I** | `src/hooks/useCountries.ts` | `UseCountriesResult`: 3 fields, nothing leaked about HTTP internals |
| **I** | `src/api/countriesApi.ts` | `Country`: only `{ name, code }` exported; raw `RestCountry` kept private |
| **D** | `src/context/LanguageContext.tsx` | Screens depend on `useLanguage()` abstraction, not concrete translations |
| **D** | `src/hooks/useCountries.ts` | Hook depends on `fetchCountries` abstraction, not HTTP details |
| **D** | `App.tsx` | Composition through abstractions, not concrete implementations |

---

## Module 2: TDD — Test Driven Development

### The Three Laws of TDD

```mermaid
flowchart LR
    L1[Law 1\nNo production code\nwithout a failing test] --> L2
    L2[Law 2\nNo more test code\nthan needed to fail] --> L3
    L3[Law 3\nNo more production code\nthan needed to pass] --> L1

    style L1 fill:#E74C3C,color:#fff
    style L2 fill:#E67E22,color:#fff
    style L3 fill:#27AE60,color:#fff
```

### The Red → Green → Refactor Cycle

```mermaid
flowchart LR
    R["🔴 RED\nWrite a test\nthat fails\n\nThe test describes\nwhat the code SHOULD do"] -->|Write minimum\ncode to pass| G
    G["🟢 GREEN\nMake the test pass\nwith the simplest\npossible code\n\nDon't over-engineer"] -->|Clean up without\nbreaking tests| REF
    REF["🔵 REFACTOR\nImprove the code\nTests still pass\n\nRemove duplication\nImprove naming"] -->|Write next\nfailing test| R

    style R fill:#E74C3C,color:#fff
    style G fill:#27AE60,color:#fff
    style REF fill:#4A90D9,color:#fff
```

### Why write tests first?

```mermaid
flowchart TD
    A{Without TDD} --> B[Write code first]
    B --> C[Write tests later... maybe]
    C --> D[Tests are hard to write\nbecause code wasn't designed\nto be testable]
    D --> E[Skip tests or write\nsuperficial ones]
    E --> F([Bugs in production 🐛])

    G{With TDD} --> H[Write test first]
    H --> I[Test forces you to design\na clean, testable interface]
    I --> J[Code is easy to test\nbecause you designed it\nfrom the test's perspective]
    J --> K[High confidence in every change]
    K --> L([Fewer bugs in production ✅])

    style F fill:#E74C3C,color:#fff
    style L fill:#27AE60,color:#fff
```

### The Testing Trophy (5 levels)

This project uses a **Testing Trophy** model — five levels of testing, each with its own purpose, replacing the old 3-layer pyramid:

```mermaid
flowchart BT
    U["🔹 Unit Tests\nuserStorage, rtl, localization\nPure functions — no UI\nFastest · Most numerous"]
    I["🔸 Integration Tests\ncountriesApi, announcementApi,\nuseCountries\nReal code wired together"]
    C["🔺 Component Tests\nLoginScreen, HomeScreen,\nRegisterScreen\nRender + interact via RNTL"]
    M["🔹 Mock Tests\nAsyncStorage mock,\nuseLanguage mock, useStorage mock\nTest infrastructure isolation"]
    E["🔶 E2E Tests\nFull app flows\nDetox / Maestro\nSlowest · Fewest"]

    U --- I --- C --- M --- E

    style U fill:#059669,color:#fff
    style I fill:#0891B2,color:#fff
    style C fill:#4F46E5,color:#fff
    style M fill:#7C3AED,color:#fff
    style E fill:#D97706,color:#fff
```

**Current project status: 19 test suites, 164 tests** covering all five levels.

### Test anatomy — Arrange, Act, Assert (AAA)

Every test follows the same three-step structure:

```ts
it('saves and retrieves a user', async () => {
  // ── ARRANGE ──────────────────────────────────────
  const mockUser = { username: 'johndoe', name: 'John Doe', ... };

  // ── ACT ──────────────────────────────────────────
  await saveUser(mockUser);
  const result = await getUser('johndoe');

  // ── ASSERT ───────────────────────────────────────
  expect(result).toEqual(mockUser);
});
```

---

## Module 3: Testing Tools & Project Setup

### Testing Tools

#### Jest
The **test runner**. It finds test files, runs them, and reports results.

```sh
npx jest                     # run all 19 suites (164 tests)
npx jest __tests__/Login*    # run one file
npx jest --watch             # re-run on file save
npx jest --coverage          # see which lines are covered
```

#### @testing-library/react-native (RNTL)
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

#### MSW (Mock Service Worker) v2
Intercepts real `fetch()` calls at the network layer during tests — no need to mock `fetch` manually.

```ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
const server = setupServer();
```

### Folder structure

```
project root/
├── src/
│   ├── api/              HTTP only — no UI, no storage
│   │   ├── countriesApi.ts
│   │   └── announcementApi.ts
│   ├── storage/          Storage adapters + context
│   │   ├── StorageAdapter.ts          Interface for all backends
│   │   ├── StorageContext.tsx          React context provider + useStorage()
│   │   ├── userStorage.ts             User CRUD via adapter
│   │   └── adapters/                  Backend implementations
│   │       ├── asyncStorageAdapter.ts
│   │       ├── mmkvAdapter.ts
│   │       ├── googleDriveAdapter.ts
│   │       └── localDatabaseAdapter.ts
│   ├── hooks/           Bridges api to screens
│   │   └── useCountries.ts
│   ├── context/          Global state
│   │   └── LanguageContext.tsx
│   ├── screens/          UI only
│   │   ├── LoginScreen.tsx
│   │   ├── RegisterScreen.tsx
│   │   └── ...
│   ├── navigation/       Wires screens together
│   │   └── AppNavigator.tsx
│   ├── localization/     Translation strings
│   └── utils/            Pure helper functions
├── __tests__/            1 test file per source file
└── __mocks__/            Manual mocks for native modules
```

### The dependency flow

```mermaid
flowchart TD
    SC[screens/] -->|uses| HK[hooks/]
    SC -->|uses| ST[storage/]
    SC -->|uses| CT[context/]
    SC -->|uses| UT[utils/]
    HK -->|uses| AP[api/]
    AP -->|HTTP only| NET[Network / fetch]
    ST -->|adapter only| BK[StorageAdapter]

    SC -. must NOT .-> AP
    HK -. must NOT .-> ST

    style SC fill:#4F46E5,color:#fff
    style HK fill:#0891B2,color:#fff
    style AP fill:#059669,color:#fff
    style ST fill:#D97706,color:#fff
```

> **Rule:** Screens never call `fetch()` directly. API modules never touch storage. This separation is Single Responsibility in action.

---

## Module 4: Data Layer — Single Responsibility

### The StorageAdapter interface

The storage system is built around a **pluggable backend architecture**. Every storage backend implements the same interface:

```ts
// src/storage/StorageAdapter.ts
export interface StorageAdapter {
  setItem(key: string, value: string): Promise<void>;
  getItem(key: string): Promise<string | null>;
  removeItem(key: string): Promise<void>;
  clear(): Promise<void>;
  getAllKeys(): Promise<string[]>;
  multiGet(keys: string[]): Promise<[string, string | null][]>;
  multiSet(pairs: [string, string][]): Promise<void>;
  multiRemove(keys: string[]): Promise<void>;
}

export type StorageType = 'async-storage' | 'mmkv' | 'google-drive' | 'local-database';
```

Four backend adapters are available: **AsyncStorage**, **MMKV**, **Google Drive**, and **Local Database**.

### StorageContext and useStorage()

The `StorageProvider` reads the user's saved preference and initializes the corresponding adapter, then exposes it via the `useStorage()` hook:

```tsx
// src/storage/StorageContext.tsx
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StorageAdapter, StorageType } from './StorageAdapter';

export interface StorageContextValue {
  adapter: StorageAdapter;
  storageType: StorageType;
  ready: boolean;
  setStorageType: (type: StorageType) => Promise<void>;
}

function loadAdapter(type: StorageType): StorageAdapter {
  switch (type) {
    case 'async-storage': return require('./adapters/asyncStorageAdapter').default;
    case 'mmkv':          return require('./adapters/mmkvAdapter').default;
    case 'google-drive':  return require('./adapters/googleDriveAdapter').default;
    case 'local-database':return require('./adapters/localDatabaseAdapter').default;
    default:              return require('./adapters/asyncStorageAdapter').default;
  }
}

const StorageContext = createContext<StorageContextValue>({...});

export function StorageProvider({ children }: { children: React.ReactNode }) {
  const [storageType, setStorageTypeState] = useState<StorageType>('async-storage');
  const [adapter, setAdapter] = useState<StorageAdapter>(asyncStorageAdapter);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('storage_backend_preference').then(saved => {
      if (saved && isValidStorageType(saved)) {
        setStorageTypeState(saved);
        setAdapter(loadAdapter(saved));
      }
      setReady(true);
    });
  }, []);

  const setStorageType = useCallback(async (type: StorageType) => {
    await AsyncStorage.setItem('storage_backend_preference', type);
    setStorageTypeState(type);
    setAdapter(loadAdapter(type));
  }, []);

  return (
    <StorageContext.Provider value={{ adapter, storageType, ready, setStorageType }}>
      {children}
    </StorageContext.Provider>
  );
}

export function useStorage(): StorageContextValue {
  return useContext(StorageContext);
}
```

### userStorage — built on the adapter

`userStorage.ts` never imports AsyncStorage directly. It accepts an optional `StorageAdapter` parameter, defaulting to the active context adapter. The `useUserStorage()` hook binds the functions to the active adapter automatically:

```ts
// src/storage/userStorage.ts — excerpt showing useUserStorage
import { useStorage } from './StorageContext';
import type { StorageAdapter } from './StorageAdapter';

export function useUserStorage() {
  const { adapter } = useStorage();
  return {
    saveUser: (user: User) => saveUser(user, adapter),
    getUser: (username: string) => getUser(username, adapter),
    incrementLoginCount: (username: string) => incrementLoginCount(username, adapter),
    deleteUser: (username: string) => deleteUser(username, adapter),
  };
}
```

### TDD: Building `userStorage` step by step

#### Step 1 — RED: Write a failing test

```ts
// __tests__/userStorage.unit.test.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveUser, getUser } from '../src/storage/userStorage';

const mockUser = {
  username: 'johndoe', name: 'John Doe', email: 'john@example.com',
  password: 'secret123', loginCount: 0, country: 'Australia',
};

beforeEach(async () => { await AsyncStorage.clear(); });

describe('saveUser / getUser', () => {
  it('saves and retrieves a user', async () => {
    await saveUser(mockUser);
    const result = await getUser('johndoe');
    expect(result).toEqual(mockUser);
  });

  it('returns null for an unknown username', async () => {
    const result = await getUser('nobody');
    expect(result).toBeNull();
  });
});
```

Run → **RED** (functions don't exist yet).

#### Step 2 — GREEN: Implement

Add `saveUser` and `getUser` to `src/storage/userStorage.ts`. Run → **GREEN**.

#### Step 3 — RED: Add `incrementLoginCount` test

```ts
describe('incrementLoginCount', () => {
  it('increments loginCount by 1', async () => {
    await saveUser(mockUser);
    const updated = await incrementLoginCount('johndoe');
    expect(updated?.loginCount).toBe(1);
  });

  it('persists the incremented count across reads', async () => {
    await saveUser(mockUser);
    await incrementLoginCount('johndoe');
    await incrementLoginCount('johndoe');
    const result = await getUser('johndoe');
    expect(result?.loginCount).toBe(2);
  });

  it('returns null when user is not found', async () => {
    const result = await incrementLoginCount('nobody');
    expect(result).toBeNull();
  });
});
```

Run → **RED**. Implement `incrementLoginCount`. Run → **GREEN**.

#### Step 4 — REFACTOR

SRP check: `saveUser` only writes, `getUser` only reads, `incrementLoginCount` only increments. No UI code, no navigation, no HTTP.

---

## Module 5: API Layer — Open/Closed Principle

### O — Open/Closed Principle

> **"Software entities should be open for extension, but closed for modification."**

Our API layer is designed so that **adding a new API endpoint never requires changing an existing one**.

```mermaid
flowchart LR
    subgraph WRONG["❌ Violates OCP — one god file"]
        WF["apiService.ts\nfetchCountries()\nfetchAnnouncement()\nfetchUserProfile()\n...\nEvery new endpoint = edit this file"]
    end

    subgraph RIGHT["✅ Follows OCP — one file per endpoint group"]
        RF1[countriesApi.ts\nfetchCountries]
        RF2[announcementApi.ts\nfetchAnnouncement]
        RF3[userProfileApi.ts ← new file\nfetchUserProfile]
    end

    style WRONG fill:#E74C3C,color:#fff
    style RIGHT fill:#27AE60,color:#fff
```

### TDD: Building `announcementApi.ts`

#### Step 1 — RED: Write API tests using MSW

```ts
// __tests__/announcementApi.integration.test.ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { fetchAnnouncement, ANNOUNCEMENT_URL } from '../src/api/announcementApi';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('fetchAnnouncement', () => {
  it('returns the announcement when showAlert is true', async () => {
    server.use(
      http.get(ANNOUNCEMENT_URL, () =>
        HttpResponse.json({ showAlert: true, message: 'Maintenance tonight.' }),
      ),
    );
    const result = await fetchAnnouncement();
    expect(result.showAlert).toBe(true);
    expect(result.message).toBe('Maintenance tonight.');
  });

  it('throws when the API returns HTTP 500', async () => {
    server.use(
      http.get(ANNOUNCEMENT_URL, () => new HttpResponse(null, { status: 500 })),
    );
    await expect(fetchAnnouncement()).rejects.toThrow('Announcement API error: 500');
  });

  it('throws on network failure', async () => {
    server.use(http.get(ANNOUNCEMENT_URL, () => HttpResponse.error()));
    await expect(fetchAnnouncement()).rejects.toThrow();
  });
});
```

Run → **RED**. Implement `announcementApi.ts`. Run → **GREEN**.

---

## Module 6: Custom Hooks — Dependency Inversion

### D — Dependency Inversion applied to hooks

`RegisterScreen` needs a list of countries. It should NOT care where the data comes from.

```mermaid
flowchart TD
    subgraph WRONG["❌ Violates DIP — screen depends on concrete fetch"]
        WS[RegisterScreen] -->|directly calls| WA["fetch('https://restcountries.com/...')"]
    end

    subgraph RIGHT["✅ Follows DIP — screen depends on abstraction"]
        RS[RegisterScreen] -->|depends on abstraction| H["useCountries()\nreturns { countries, loading, error }"]
        H -->|concrete implementation| A[fetchCountries\nfrom countriesApi.ts]
    end

    style WRONG fill:#E74C3C,color:#fff
    style RIGHT fill:#27AE60,color:#fff
```

### TDD: Building `useCountries`

```ts
// __tests__/useCountries.integration.test.tsx
import { renderHook, waitFor } from '@testing-library/react-native';
import { useCountries } from '../src/hooks/useCountries';

// In component tests, the hook is mocked — DIP makes this trivial:
jest.mock('../src/hooks/useCountries', () => ({
  useCountries: () => mockUseCountries(),
}));

const mockUseCountries = jest.fn();
mockUseCountries.mockReturnValue({
  countries: [{ name: 'Australia', code: 'AU' }],
  loading: false,
  error: null,
});
```

**Without DIP** (screen calls fetch directly): To test the screen, you MUST set up MSW — can't mock just the hook.

**With DIP** (screen uses the hook abstraction): Replace the entire data source with 2 lines — zero network setup needed.

---

## Module 7: Screens — Interface Segregation

### I — Interface Segregation applied to props

Each screen should receive only the props it actually needs. React Navigation's `NativeStackScreenProps` enforces this automatically:

```ts
// Each screen gets exactly what it needs — ISP in action
type LoginProps = NativeStackScreenProps<RootStackParamList, 'Login'>;
type HomeProps = NativeStackScreenProps<RootStackParamList, 'Home'>;
type ProfileProps = NativeStackScreenProps<RootStackParamList, 'Profile'>;
```

### TDD: Building `LoginScreen`

```ts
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

const mockUser = {
  username: 'testuser', name: 'Test User', email: 'test@example.com',
  password: 'pass123', loginCount: 0, country: 'Australia',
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

  it('shows error when fields are empty', async () => {
    renderScreen();
    fireEvent.press(screen.getByText('Sign In'));
    await waitFor(() => {
      expect(screen.getByText('Please fill in all fields.')).toBeTruthy();
    });
  });

  it('shows error for wrong password', async () => {
    await saveUser(mockUser);
    renderScreen();
    fireEvent.changeText(screen.getByPlaceholderText('Enter your username'), 'testuser');
    fireEvent.changeText(screen.getByPlaceholderText('Enter your password'), 'wrongpass');
    fireEvent.press(screen.getByText('Sign In'));
    await waitFor(() => {
      expect(screen.getByText('Invalid username or password.')).toBeTruthy();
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
});
```

Run → **RED** → implement `LoginScreen.tsx` → **GREEN**.

---

## Module 8: Navigation — Liskov Substitution

### L — Liskov Substitution applied to navigation

Any screen can be placed anywhere in the navigator stack, and the navigation system continues to work correctly — as long as each screen honours the typed navigation contract.

### The full navigator route list

The typed param list defines the contract for every screen. Currently there are **14 routes** including storage selection and all 7 security demo screens:

```tsx
// src/navigation/AppNavigator.tsx
import StorageSelectionScreen from '../screens/StorageSelectionScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SecurityMenuScreen from '../screens/security/SecurityMenuScreen';
import SecureStorageScreen from '../screens/security/SecureStorageScreen';
import BiometricScreen from '../screens/security/BiometricScreen';
import InputSanitizationScreen from '../screens/security/InputSanitizationScreen';
import EncryptionScreen from '../screens/security/EncryptionScreen';
import SSLPinningScreen from '../screens/security/SSLPinningScreen';
import DeviceSecurityScreen from '../screens/security/DeviceSecurityScreen';

export type RootStackParamList = {
  StorageSelection: undefined;
  Login: undefined;
  Register: undefined;
  Home: { username: string };
  Settings: { username: string };
  Profile: { username: string };
  SecurityMenu: undefined;
  SecureStorageDemo: undefined;
  BiometricDemo: undefined;
  InputSanitizationDemo: undefined;
  EncryptionDemo: undefined;
  SSLPinningDemo: undefined;
  DeviceSecurityDemo: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const { t } = useLanguage();
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', gestureEnabled: true }}>
        <Stack.Screen name="StorageSelection" component={StorageSelectionScreen} options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ animation: 'slide_from_left', gestureEnabled: false }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="Home" component={HomeScreen} options={({ navigation, route }) => ({ ...HEADER_STYLE, gestureEnabled: false, title: t.navigation.homeTitle, headerRight: () => (/* security hub, profile, settings buttons */) })} />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ ...HEADER_STYLE, title: t.navigation.settingsTitle }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ ...HEADER_STYLE, title: t.navigation.profileTitle }} />
        <Stack.Screen name="SecurityMenu" component={SecurityMenuScreen} options={{ ...SECURITY_HEADER, title: '🔐 Security Training' }} />
        <Stack.Screen name="SecureStorageDemo" component={SecureStorageScreen} options={{ ...SECURITY_HEADER, title: 'Secure Storage' }} />
        <Stack.Screen name="BiometricDemo" component={BiometricScreen} options={{ ...SECURITY_HEADER, title: 'Biometric Auth' }} />
        <Stack.Screen name="InputSanitizationDemo" component={InputSanitizationScreen} options={{ ...SECURITY_HEADER, title: 'Input Sanitization' }} />
        <Stack.Screen name="EncryptionDemo" component={EncryptionScreen} options={{ ...SECURITY_HEADER, title: 'Data Encryption' }} />
        <Stack.Screen name="SSLPinningDemo" component={SSLPinningScreen} options={{ ...SECURITY_HEADER, title: 'SSL Pinning' }} />
        <Stack.Screen name="DeviceSecurityDemo" component={DeviceSecurityScreen} options={{ ...SECURITY_HEADER, title: 'Device Security' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
```

### LSP and navigation methods

```ts
// Login → Home: reset (replaces stack, user can't go back)
navigation.reset({ index: 0, routes: [{ name: 'Home', params: { username } }] });

// Home → Profile: navigate (adds to stack, user can go back)
navigation.navigate('Profile', { username });

// Settings → Login (logout): reset (clears stack)
navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
```

---

## Module 9: Context & Global State — Dependency Inversion

### D — Dependency Inversion applied to global state

```mermaid
flowchart TD
    subgraph WITHOUT["❌ Without DIP — screens import strings directly"]
        S1[LoginScreen\nimport strings from '../localization/en']
        S2[HomeScreen\nimport strings from '../localization/en']
        S3[ProfileScreen\nimport strings from '../localization/en']
        S1 & S2 & S3 --> PROB[To add Arabic:\nEdit EVERY screen\nTo switch language at runtime:\nImpossible]
    end

    subgraph WITH["✅ With DIP — screens depend on the context abstraction"]
        SC1[LoginScreen\nconst t = useLanguage]
        SC2[HomeScreen\nconst t = useLanguage]
        SC3[ProfileScreen\nconst t = useLanguage]
        SC1 & SC2 & SC3 --> CTX[LanguageContext\nprovides t in the right language]
        CTX --> EN[en.ts] & HI[hi.ts] & AR[ar.ts]
    end

    style WITHOUT fill:#E74C3C,color:#fff
    style WITH fill:#27AE60,color:#fff
```

### Global jest setup — mocking context providers

Screen tests don't need to wrap in `<LanguageProvider>` or `<StorageProvider>`. The global setup mocks both:

```ts
// jest.setup.language.ts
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

This mock replaces the concrete contexts with test doubles — DIP makes this possible. Any screen test can now render without any provider wrapper.

---

## Module 10: Full Feature Walkthrough

### Building the Announcement Modal end to end with TDD + SOLID

```
Feature: After login, fetch an announcement from an API.
         If showAlert is true, display a dismissible modal with the message.
```

```mermaid
flowchart TD
    A([User logs in]) --> B[HomeScreen mounts]
    B --> C[useEffect fires once\nfetchAnnouncement]
    C --> D{API response}
    D -->|showAlert: true| E[Show Modal\nwith message]
    D -->|showAlert: false| F[No modal\nApp works normally]
    D -->|Error| F
    E -->|User presses Skip| G[Modal dismissed\nState: showAnnouncement = false]

    style A fill:#4F46E5,color:#fff
    style E fill:#E67E22,color:#fff
    style G fill:#27AE60,color:#fff
```

### SOLID applied to this feature

| Principle | Where it appears |
|---|---|
| **S** | `announcementApi.ts` only fetches — HomeScreen handles display logic separately |
| **O** | Added `announcementApi.ts` as a new file — `countriesApi.ts` never touched |
| **L** | `HomeScreen` still honours the navigation contract — announcement doesn't change that |
| **I** | HomeScreen doesn't receive the announcement as a prop — it fetches internally |
| **D** | HomeScreen calls `fetchAnnouncement()` but its mock in tests can return anything |

### TDD flow for this feature

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant Test as Test File
    participant API as announcementApi.ts
    participant Screen as HomeScreen.tsx

    Dev->>Test: Write announcementApi tests (RED)
    Dev->>API: Implement fetchAnnouncement (GREEN)
    Test-->>Dev: All API tests pass ✅

    Dev->>Test: Write HomeScreen modal tests (RED)
    Dev->>Screen: Add useEffect + Modal JSX (GREEN)
    Test-->>Dev: All HomeScreen tests pass ✅

    Dev->>Test: Run full suite
    Test-->>Dev: 19 suites, 164 tests passing ✅
```

---

## Module 11: Common Mistakes for Beginners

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
  await saveUser(mockUser);
  expect(await getUser('johndoe')).toBeTruthy();
});
```

---

## Module 12: Testing Patterns Cheat Sheet

### Test file structure

```ts
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const mockNavigate = jest.fn();
const navigation: any = { navigate: mockNavigate, reset: mockNavigate };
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
screen.getByText('Sign In')                          // exact text match
screen.getByPlaceholderText('Enter your username')   // input placeholder
screen.getByTestId('submit-btn')                     // testID prop
screen.getByDisplayValue('john@example.com')         // current input value
screen.queryByTestId('error-msg')                    // returns null if absent (no throw)
screen.getAllByText('Label')                         // returns array (if multiple)
await screen.findByText('Success')                   // async: waits for element
```

### User interactions

```ts
fireEvent.press(element)
fireEvent.changeText(element, 'new value')
fireEvent.scroll(element, { nativeEvent: { contentOffset: { y: 300 } } })
```

### All assertions used in this project

```ts
expect(result).toEqual(mockUser)                        // deep equality (objects)
expect(result?.name).toBe('Jane Doe')                   // strict equality (primitives)
expect(result).toBeNull()                               // exactly null
expect(result).not.toBeNull()                           // not null
expect(result?.loginCount).toBe(1)                      // numeric check
expect(x).toBeTruthy()                                  // truthy
expect(screen.queryByTestId('x')).toBeNull()            // element is ABSENT
expect(fn).toHaveBeenCalledWith(...)                    // mock was called with args
await expect(promise).rejects.toThrow('message')        // promise rejection
await expect(promise).resolves.toBeUndefined()          // promise resolution
```

### Mocking a hook

```ts
const mockUseCountries = jest.fn();
jest.mock('../src/hooks/useCountries', () => ({
  useCountries: () => mockUseCountries(),
}));

beforeEach(() => {
  mockUseCountries.mockReturnValue({
    countries: [{ name: 'Australia', code: 'AU' }],
    loading: false,
    error: null,
  });
});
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
  server.use(http.get(URL, () => HttpResponse.json({ key: 'value' })));
  const result = await fetchSomething();
  expect(result.key).toBe('value');
});

it('throws on HTTP error', async () => {
  server.use(http.get(URL, () => new HttpResponse(null, { status: 500 })));
  await expect(fetchSomething()).rejects.toThrow('500');
});
```

### Mock navigation hooks (useFocusEffect)

```ts
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useFocusEffect: (cb: () => (() => void) | void) => {
      React.useEffect(() => cb(), []);
    },
  };
});
```

### Async assertions

```ts
// Wait for element to appear
await waitFor(() => expect(screen.getByText('Done')).toBeTruthy());

// Wait for element to disappear
await waitFor(() => expect(screen.queryByTestId('loading')).toBeNull());

// Wait for mock to be called
await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('Home'));
```

### Layer templates

**Unit test template:**
```ts
import { functionToTest } from '../src/module/file';
beforeEach(() => jest.clearAllMocks());
describe('functionToTest', () => {
  it('does X when Y', async () => {
    const input = ...;
    const result = await functionToTest(input);
    expect(result).toEqual(expected);
  });
});
```

**Component test template:**
```ts
jest.mock('@react-navigation/native-stack');
const navigation: any = { navigate: jest.fn(), reset: jest.fn(), goBack: jest.fn() };
const route: any = { params: { username: 'testuser' } };
const renderScreen = () => render(<MyScreen navigation={navigation} route={route} />);
```

---

## Module 13: Project Test Map

### Current test files (19 suites, 164 tests)

```mermaid
flowchart LR
    subgraph Tests["__tests__/"]
        T1["userStorage.unit.test.ts\n12 tests"]
        T2["countriesApi.integration.test.ts\n5 tests"]
        T3["announcementApi.integration.test.ts\n6 tests"]
        T4["LanguageContext.unit.test.tsx\n5 tests"]
        T5["localization.unit.test.ts\n8 tests"]
        T6["LoginScreen.component.test.tsx\n12 tests"]
        T7["RegisterScreen.component.test.tsx\n12 tests"]
        T8["HomeScreen.component.test.tsx\n10 tests"]
        T9["ProfileScreen.component.test.tsx\n9 tests"]
        T10["SettingsScreen.component.test.tsx\n8 tests"]
        T11["StorageSelectionScreen.component.test.tsx\n5 tests"]
        T12["App.component.test.tsx\n1 test"]
        T13["rtl.unit.test.ts\n6 tests"]
        T14["callingCodes.unit.test.ts\n4 tests"]
        T15["storageAdapter.unit.test.ts\n8 tests"]
        T16["StorageContext.unit.test.tsx\n6 tests"]
        T17["useCountries.integration.test.tsx\n6 tests"]
        T18["asyncStorage.mock.test.ts\n4 tests"]
        T19["useLanguage.mock.test.ts\n4 tests"]
    end

    subgraph Source["src/"]
        S1["storage/userStorage.ts"]
        S2["api/countriesApi.ts"]
        S3["api/announcementApi.ts"]
        S4["context/LanguageContext.tsx"]
        S5["localization/index.ts"]
        S6["screens/LoginScreen.tsx"]
        S7["screens/RegisterScreen.tsx"]
        S8["screens/HomeScreen.tsx"]
        S9["screens/ProfileScreen.tsx"]
        S10["screens/SettingsScreen.tsx"]
        S11["screens/StorageSelectionScreen.tsx"]
        S12["App.tsx"]
        S13["utils/rtl.ts"]
        S14["utils/callingCodes.ts"]
        S15["storage/StorageAdapter.ts"]
        S16["storage/StorageContext.tsx"]
        S17["hooks/useCountries.ts"]
    end

    subgraph Mocks["__mocks__ / jest.setup"]
        M1["AsyncStorage\n(in-memory)"]
        M2["MSW server\n(fake network)"]
        M3["useLanguage\n(English strings)"]
        M4["useStorage\n(AsyncStorage adapter)"]
        M5["react-native-image-picker\n(jest.fn stubs)"]
        M6["navigation\n(jest.fn)"]
    end

    T1 -->|tests| S1
    T2 -->|tests| S2
    T3 -->|tests| S3
    T4 -->|tests| S4
    T5 -->|tests| S5
    T6 -->|tests| S6
    T7 -->|tests| S7
    T8 -->|tests| S8
    T9 -->|tests| S9
    T10 -->|tests| S10
    T11 -->|tests| S11
    T12 -->|smoke test| S12
    T13 -->|tests| S13
    T14 -->|tests| S14
    T15 -->|tests| S15
    T16 -->|tests| S16
    T17 -->|tests| S17

    M1 -.->|replaces native| T1 & T4 & T6 & T7 & T8 & T9 & T10 & T11 & T12
    M2 -.->|intercepts fetch| T2 & T3 & T17
    M3 -.->|i18n strings| T6 & T7 & T8 & T9 & T10 & T11
    M4 -.->|storage adapter| T15 & T16
    M5 -.->|image picker| T9
    M6 -.->|navigation| T6 & T7 & T8 & T9 & T10 & T11

    style Tests fill:#FEF3C7
    style Source fill:#DCFCE7
    style Mocks fill:#EDE9FE
```

### Naming convention

| Suffix | Purpose | Example |
|---|---|---|
| `.unit.test.ts` | Pure logic tests (no RNTL, no network) | `userStorage.unit.test.ts`, `rtl.unit.test.ts` |
| `.integration.test.ts` | Tests that wire real code together | `countriesApi.integration.test.ts`, `useCountries.integration.test.tsx` |
| `.component.test.tsx` | UI render + interaction tests | `LoginScreen.component.test.tsx`, `HomeScreen.component.test.tsx` |
| `.mock.test.ts` | Tests verifying mock infrastructure | `asyncStorage.mock.test.ts`, `useLanguage.mock.test.ts` |

---

### SOLID Summary Card

| Letter | Principle | React Native Rule | Violation Sign |
|---|---|---|---|
| **S** | Single Responsibility | One file, one job | A file imports from `api/`, `storage/`, AND `navigation/` |
| **O** | Open/Closed | New endpoint = new file | Editing `countriesApi.ts` to add `fetchUsers` |
| **L** | Liskov Substitution | Any screen works in any stack position | Screen that reads `global.__hack` set by another screen |
| **I** | Interface Segregation | Screens receive only the props they use | Screen receiving `adminLevel` it never reads |
| **D** | Dependency Inversion | Screens depend on hooks/context, not `fetch()` | `useEffect(() => fetch('...'), [])` inside a screen |

---

### Learning Path — What to Build Next

```mermaid
flowchart TD
    A([This Guide\nLogin · Register · Home\nProfile · Settings · Security\nTDD + SOLID]) --> B

    B[Next Steps] --> C[Add Form Validation\nWrite failing tests for email format\nPhone number format]
    B --> D[Add Biometric Login\nFaceID / TouchID\nMock the native module]
    B --> E[Add Notifications\nPush notification setup\nTest the handler logic]
    B --> F[Add Offline Mode\nCache API responses\nTest with MSW returning errors]
    B --> G[Add Analytics\nTrack screen views\nTest that events fire correctly]

    C & D & E & F & G --> H[Apply the same pattern\nfor every new feature:]
    H --> I[1. Write failing tests first RED\n2. Implement GREEN\n3. Refactor BLUE\n4. Check SOLID principles\n5. Run full test suite]
    I --> J([Ship with confidence])

    style A fill:#4F46E5,color:#fff
    style J fill:#27AE60,color:#fff
    style I fill:#4A90D9,color:#fff
```

### The pattern never changes

```mermaid
flowchart TD
    P1[1. Understand what the feature needs to do] --> P2
    P2[2. Identify the layer\nstorage - api - hook - screen] --> P3
    P3[3. Write the test first\nRED] --> P4
    P4[4. Write minimum code to pass\nGREEN] --> P5
    P5[5. Clean up\nREFACTOR] --> P6
    P6[6. Check SOLID\nS - one job per file\nO - new file not modify old\nL - honours navigation contract\nI - only props it needs\nD - depends on abstraction] --> P7
    P7[7. Run npm test\nAll 164 tests must stay green]

    style P3 fill:#E74C3C,color:#fff
    style P4 fill:#27AE60,color:#fff
    style P5 fill:#4A90D9,color:#fff
    style P6 fill:#4F46E5,color:#fff
    style P7 fill:#059669,color:#fff
```

---

> **Next step:** Open `__tests__/userStorage.unit.test.ts` and read through each test alongside `src/storage/userStorage.ts`. Then open a screen test file and trace the TDD cycle in action. Every module you build from now on follows the same RED → GREEN → REFACTOR → CHECK SOLID loop.
