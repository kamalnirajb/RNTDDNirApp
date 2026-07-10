# React Native App Development
## Beginner Training Guide — TDD + SOLID Principles

> Learn to build a production-quality React Native app step by step,  
> writing tests before code and applying SOLID design principles throughout.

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

1. [What Is React Native?](#module-0-what-is-react-native)
2. [The SOLID Principles](#module-1-the-solid-principles)
3. [TDD — Test Driven Development](#module-2-tdd--test-driven-development)
4. [Project Structure & Setup](#module-3-project-structure--setup)
5. [Module 1 — Data Layer (S: Single Responsibility)](#module-4-data-layer--single-responsibility)
6. [Module 2 — API Layer (O: Open/Closed)](#module-5-api-layer--openclosed-principle)
7. [Module 3 — Custom Hooks (D: Dependency Inversion)](#module-6-custom-hooks--dependency-inversion)
8. [Module 4 — Screens (I: Interface Segregation)](#module-7-screens--interface-segregation)
9. [Module 5 — Navigation (L: Liskov Substitution)](#module-8-navigation--liskov-substitution)
10. [Module 6 — Context & Global State (D: Dependency Inversion)](#module-9-context--dependency-inversion)
11. [Full Feature Walkthrough — End to End](#module-10-full-feature-walkthrough)
12. [SOLID Violations — What NOT to Do](#module-11-solid-violations--what-not-to-do)
13. [Testing Patterns Cheat Sheet](#module-12-testing-patterns-cheat-sheet)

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

> You write **one codebase** in TypeScript. React Native converts it into **real native UI** on both iOS and Android. You are not writing a web app in a browser — you get actual native buttons, text, and scrolling.

### What you write vs what the user sees

| Your code | What appears on screen |
|---|---|
| `<View>` | UIView (iOS) / ViewGroup (Android) |
| `<Text>` | UILabel (iOS) / TextView (Android) |
| `<TextInput>` | UITextField (iOS) / EditText (Android) |
| `<ScrollView>` | UIScrollView (iOS) / ScrollView (Android) |
| `<TouchableOpacity>` | UIButton (iOS) / Button (Android) |
| `<Image>` | UIImageView (iOS) / ImageView (Android) |

### How a screen becomes visible

```mermaid
sequenceDiagram
    participant Code as Your Code
    participant Metro as Metro Bundler
    participant Hermes as Hermes Engine
    participant RN as React Native
    participant Screen as Device Screen

    Code->>Metro: Save LoginScreen.tsx
    Metro->>Hermes: Bundle → send to device
    Hermes->>RN: Evaluate: render <View><TextInput>...
    RN->>Screen: Create native UIView + UITextField
    Screen-->>Code: User sees the Login screen
```

---

## Module 1: The SOLID Principles

SOLID is a set of five design rules that make your code easier to understand, test, and change. Each letter stands for one rule.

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

We will apply each principle as we build each layer of the app. Below is a quick summary followed by a **real code snippet** from this project for each principle.

| Principle | In React Native it means |
|---|---|
| **S** | Each file/function has one job — `userStorage.ts` only handles storage, not API calls |
| **O** | Add new API endpoints by creating a new file, not editing the existing one |
| **L** | Any screen component can receive standard navigation props and work correctly |
| **I** | `LoginScreen` only gets `navigation` — not unused props like `theme` or `adminLevel` |
| **D** | `RegisterScreen` uses `useCountries()` hook — it doesn't care if data comes from REST, GraphQL, or cache |

---

### S — Single Responsibility Principle

> **"A module should have one, and only one, reason to change."**

**`src/storage/userStorage.ts`** — the entire file has exactly one job: persist and retrieve user data via AsyncStorage. It makes no HTTP calls, renders no UI, and handles no navigation.

```ts
// src/storage/userStorage.ts  (entire file is 86 lines — one responsibility)

import AsyncStorage from '@react-native-async-storage/async-storage';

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

// One private helper — derives the storage key from username
const key = (username: string) => `user_${username.toLowerCase()}`;

// One function — one job: save a user
export async function saveUser(user: User): Promise<void> {
  await AsyncStorage.setItem(key(user.username), JSON.stringify(user));
}

// One function — one job: read a user
export async function getUser(username: string): Promise<User | null> {
  const data = await AsyncStorage.getItem(key(username));
  if (!data) return null;
  const parsed = JSON.parse(data) as Partial<User>;
  return { country: '', ...parsed } as User;
}

// One function — one job: increment login count
export async function incrementLoginCount(username: string): Promise<User | null> {
  const user = await getUser(username);
  if (!user) return null;
  const updated: User = { ...user, loginCount: user.loginCount + 1 };
  await saveUser(updated);
  return updated;
}

// One function — one job: delete a user
export async function deleteUser(username: string): Promise<void> {
  await AsyncStorage.removeItem(key(username));
}
```

**Why this is SRP:** If AsyncStorage is replaced by SQLite tomorrow, only this one file changes. Zero other files in the project are affected because every other module that needs user data calls these functions — it never touches AsyncStorage directly.

Similarly, **`src/utils/rtl.ts`** is another SRP example — it contains exactly two pure functions that compute RTL-aware styles, with no side effects:

```ts
// src/utils/rtl.ts — one file, one job: RTL style helpers

export const rtlStyle = (isRTL: boolean) =>
  ({
    flexDirection: isRTL ? 'row-reverse' : 'row',
    writingDirection: isRTL ? 'rtl' : 'ltr',
  } as const);

export const textAlignStyle = (isRTL: boolean) =>
  ({
    textAlign: isRTL ? 'right' : 'left',
  } as const);
```

---

### O — Open/Closed Principle

> **"Software entities should be open for extension, but closed for modification."**

The localization system demonstrates OCP perfectly. Each translation file is a new **extension** — you create `hi.ts`, `ar.ts`, etc. — but you never modify existing translation files or consumer code.

**`src/localization/translations/en.ts`** — the contract is the `TranslationMap` type:

```ts
// src/localization/translations/en.ts

import type { TranslationMap } from '../index';

const en: TranslationMap = {
  common: {
    cancel: 'Cancel',
    ok: 'OK',
    error: 'Error',
    save: 'Save',
    somethingWentWrong: 'Something went wrong. Please try again.',
    pleaseFillAllFields: 'Please fill in all fields.',
  },
  login: {
    title: 'Welcome Back',
    subtitle: 'Sign in to your account',
    signInButton: 'Sign In',
    errorInvalidCredentials: 'Invalid username or password.',
    registerPrompt: "Don't have an account?",
    registerLink: 'Register',
  },
  // ... other sections
};

export default en;
```

**`src/localization/translations/hi.ts`** — a new file, conforming to the same `TranslationMap` type:

```ts
// src/localization/translations/hi.ts — NEW file, nothing else touched

import type { TranslationMap } from '../index';

const hi: TranslationMap = {
  common: {
    cancel: 'रद्द करें',
    ok: 'ठीक है',
    error: 'त्रुटि',
    save: 'सहेजें',
    somethingWentWrong: 'कुछ गलत हो गया। कृपया पुनः प्रयास करें।',
    pleaseFillAllFields: 'कृपया सभी फ़ील्ड भरें।',
  },
  login: {
    title: 'वापस स्वागत है',
    subtitle: 'अपने खाते में साइन इन करें',
    signInButton: 'साइन इन करें',
    errorInvalidCredentials: 'अमान्य उपयोगक्ता नाम या पासवर्ड।',
    registerPrompt: 'खाता नहीं है?',
    registerLink: 'पंजीकरण करें',
  },
  // ... other sections
};

export default hi;
```

**`src/localization/index.ts`** — the registry that wires them together:

```ts
// src/localization/index.ts — registering a new language is an extension, not a modification

import en from './translations/en';
import hi from './translations/hi';
import or from './translations/or';
import mr from './translations/mr';
import ta from './translations/ta';
import ur from './translations/ur';
import ar from './translations/ar';

export type LanguageCode = 'en' | 'hi' | 'or' | 'mr' | 'ta' | 'ur' | 'ar';

export type TranslationMap = {
  common: { cancel: string; ok: string; /* ... */ };
  auth: { usernameLabel: string; /* ... */ };
  login: { title: string; signInButton: string; /* ... */ };
  register: { title: string; /* ... */ };
  home: { welcomeBack: string; /* ... */ };
  settings: { logoutButton: string; /* ... */ };
  profile: { photoHint: string; /* ... */ };
  navigation: { homeTitle: string; /* ... */ };
};

export const translations: Record<LanguageCode, TranslationMap> = {
  en, hi, or, mr, ta, ur, ar,
};
```

**Why this is OCP:** To add German (`de`), you create `de.ts` conforming to `TranslationMap`, add it to the imports and `translations` record, and add `'de'` to the `LanguageCode` union. **No screen, hook, or component ever changes** — they all consume `t` from `useLanguage()` and the type system guarantees structural compatibility.

---

### L — Liskov Substitution Principle

> **"Objects of a subtype must be substitutable for objects of their supertype without altering the correctness of the program."**

The navigation type system enforces LSP. Every screen receives typed `navigation` and `route` props via `NativeStackScreenProps<RootStackParamList, RouteName>`. Any screen can be placed anywhere in the navigator and continues to work correctly — as long as it honours the navigation contract.

**`src/navigation/AppNavigator.tsx`** — the typed route param list is the contract:

```ts
// src/navigation/AppNavigator.tsx — the contract that enforces LSP

export type RootStackParamList = {
  Login: undefined;                    // no params required
  Register: undefined;                 // no params required
  Home: { username: string };          // requires username
  Settings: { username: string };      // requires username
  Profile: { username: string };       // requires username
  SecurityMenu: undefined;
  SecureStorageDemo: undefined;
  BiometricDemo: undefined;
  InputSanitizationDemo: undefined;
  EncryptionDemo: undefined;
  SSLPinningDemo: undefined;
  DeviceSecurityDemo: undefined;
};
```

**How screens use it — each one is substitutable:**

```ts
// LoginScreen receives navigation + route for 'Login' — no params
type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;
export default function LoginScreen({ navigation }: Props) {
  // ...
  navigation.reset({
    index: 0,
    routes: [{ name: 'Home', params: { username: updated!.username } }],
  });
}

// HomeScreen receives navigation + route for 'Home' — has username param
type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;
export default function HomeScreen({ navigation, route }: Props) {
  const { username } = route.params;  // typed correctly
  navigation.navigate('Profile', { username });
}
```

**Why this is LSP:** TypeScript enforces the contract at compile time. You cannot navigate to `'Home'` without providing `username`. Any screen placed in the stack that honours this contract works correctly — `LoginScreen` can be swapped with `HomeScreen` in the navigator and the navigation system doesn't break. The mock navigator in tests proves substitutability:

```ts
// Tests use a mock navigator that honours the same contract
const navigation: any = {
  navigate: jest.fn(),   // same API as real navigation
  reset: jest.fn(),      // same API as real navigation
  goBack: jest.fn(),     // same API as real navigation
};
// LoginScreen works identically with this mock — it is substitutable
```

---

### I — Interface Segregation Principle

> **"A client should not be forced to depend on methods it does not use."**

Each hook and API module exports surgically narrow interfaces — consumers get only the fields they need.

**`src/hooks/useCountries.ts`** — the `UseCountriesResult` interface has exactly 3 fields:

```ts
// src/hooks/useCountries.ts — the interface that consumers depend on

export interface UseCountriesResult {
  countries: Country[];   // sorted list of countries
  loading: boolean;        // true while the network request is in flight
  error: string | null;    // human-readable error, or null
}

export function useCountries(): UseCountriesResult {
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchCountries()
      .then(data => { if (!cancelled) setCountries(data); })
      .catch((err: unknown) => {
        if (!cancelled) {
          setCountries(FALLBACK_COUNTRIES);
          setError(err instanceof Error ? err.message : 'Failed to load countries');
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, []);

  return { countries, loading, error };
}
```

**`src/api/countriesApi.ts`** — the exported `Country` interface exposes only 2 fields, hiding the raw API shape:

```ts
// src/api/countriesApi.ts — narrow public interface, raw shape kept private

// Private: the raw API shape — never exported
interface RestCountry {
  name: { common: string };
  cca2: string;
}

// Public: only the fields consumers actually use
export interface Country {
  name: string;   // "Australia"
  code: string;   // "AU"
}

export async function fetchCountries(): Promise<Country[]> {
  // ... fetches REST Countries API, maps to Country[], sorts alphabetically
  const data: RestCountry[] = await response.json();
  return data
    .map(item => ({ name: item.name.common, code: item.cca2 }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
```

**`src/api/announcementApi.ts`** — another narrow interface:

```ts
// src/api/announcementApi.ts — only 2 fields, nothing the caller doesn't need

export interface AnnouncementResponse {
  showAlert: boolean;   // should the caller show a modal?
  message: string;      // the message to display
}
```

**Why this is ISP:** `RegisterScreen` destructures only what it needs: `const { countries, loading } = useCountries()`. It never sees HTTP internals, caching logic, or retry strategies. The raw `RestCountry` shape is private to `countriesApi.ts` — no consumer is forced to depend on fields it doesn't use.

---

### D — Dependency Inversion Principle

> **"High-level modules should not depend on low-level modules. Both should depend on abstractions."**

Two concrete examples from this project:

#### 1. Screens depend on hooks, not on fetch

**`src/screens/RegisterScreen.tsx`** (excerpt) — depends on the `useCountries()` abstraction:

```ts
// src/screens/RegisterScreen.tsx — depends on abstraction, not concrete API

import { useCountries } from '../hooks/useCountries';  // ← abstraction

export default function RegisterScreen({ navigation }: Props) {
  const { countries, loading: countriesLoading } = useCountries();
  // RegisterScreen doesn't know or care:
  //   - whether data comes from REST, GraphQL, or local JSON
  //   - what the API URL is
  //   - how errors are handled at the network level
  //   - what the raw response shape looks like
}
```

If you switch from REST Countries API to a local JSON file, you only change `countriesApi.ts`. `RegisterScreen` never changes.

#### 2. Screens depend on context, not on concrete translations

**`src/context/LanguageContext.tsx`** — the abstraction layer:

```ts
// src/context/LanguageContext.tsx — provides the abstraction

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { type LanguageCode, type TranslationMap, LANGUAGES, translations } from '../localization/index';

type LanguageContextValue = {
  language: LanguageCode;
  t: TranslationMap;
  isRTL: boolean;
  setLanguage: (code: LanguageCode) => Promise<void>;
};

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  t: translations.en,
  isRTL: false,
  setLanguage: async () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>('en');

  useEffect(() => {
    AsyncStorage.getItem('language_preference').then(saved => {
      if (saved && saved in translations) {
        setLanguageState(saved as LanguageCode);
      }
    });
  }, []);

  const setLanguage = useCallback(async (code: LanguageCode) => {
    await AsyncStorage.setItem('language_preference', code);
    setLanguageState(code);
    // ... RTL handling
  }, []);

  return (
    <LanguageContext.Provider value={{ language, t: translations[language], isRTL, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
```

**How screens consume it — the dependency chain:**

```tsx
// src/screens/LoginScreen.tsx — depends on useLanguage(), never on en.ts or hi.ts directly

import { useLanguage } from '../context/LanguageContext';

export default function LoginScreen({ navigation }: Props) {
  const { t } = useLanguage();   // ← depends on abstraction

  // t.login.title might be:
  //   English: "Welcome Back"
  //   Hindi:   "वापस स्वागत है"
  //   Arabic:  "مرحباً بعودتك"
  // The screen doesn't know or care which one it is.

  return <Text>{t.login.title}</Text>;
}
```

**How the app wires it — composition through abstractions:**

```tsx
// App.tsx — high-level composition depends on abstractions, not concrete screens

import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { LanguageProvider } from './src/context/LanguageContext';

export default function App() {
  return (
    <SafeAreaProvider>          {/* abstraction: safe area insets */}
      <LanguageProvider>        {/* abstraction: language + translations */}
        <AppNavigator />        {/* abstraction: navigation container */}
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
```

**Why this is DIP:** `LoginScreen` calls `useLanguage()` — it doesn't import `en.ts` or `hi.ts` directly. The storage mechanism for language preference could switch from AsyncStorage to Keychain without any consumer change. The RTL implementation could change without touching screens. In tests, a mock context value replaces the real provider in 5 lines — zero network setup needed.

---

### SOLID in this project — at a glance

| Principle | File | What it does |
|---|---|---|
| **S** | `src/storage/userStorage.ts` | One module = one job (user persistence via AsyncStorage) |
| **S** | `src/utils/rtl.ts` | One file = one job (pure RTL style helpers) |
| **S** | `src/api/announcementApi.ts` | One file = one job (fetch announcements) |
| **O** | `src/localization/translations/*.ts` | Add new language by adding a file — no consumer changes |
| **O** | `src/navigation/AppNavigator.tsx` | Add new screen via data-driven `<Stack.Screen>` registration |
| **L** | `src/navigation/AppNavigator.tsx` | Any screen in any stack position works — typed contract enforced by TS |
| **I** | `src/hooks/useCountries.ts` | `UseCountriesResult`: 3 fields, nothing leaked about HTTP internals |
| **I** | `src/api/countriesApi.ts` | `Country`: only `{ name, code }` exported; raw `RestCountry` kept private |
| **I** | `src/api/announcementApi.ts` | `AnnouncementResponse`: only `{ showAlert, message }` |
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

### Testing pyramid for React Native

```mermaid
flowchart BT
    U["🔹 Unit Tests\nsrc/storage/userStorage.ts\nsrc/utils/rtl.ts\nPure functions — no UI\nFastest · Most numerous"]
    A["🔸 API Tests\nsrc/api/countriesApi.ts\nsrc/api/announcementApi.ts\nfetch() intercepted by MSW\nMedium speed"]
    C["🔺 Component Tests\nsrc/screens/LoginScreen.tsx\nsrc/screens/HomeScreen.tsx\nRender + interact via RNTL\nSlower · Fewer"]

    U --> A --> C

    style U fill:#059669,color:#fff
    style A fill:#0891B2,color:#fff
    style C fill:#4F46E5,color:#fff
```

### Test anatomy — Arrange, Act, Assert (AAA)

Every test follows the same three-step structure:

```ts
it('saves and retrieves a user', async () => {
  // ── ARRANGE ──────────────────────────────────────
  // Set up the data and conditions needed for the test
  const mockUser = { username: 'johndoe', name: 'John Doe', ... };

  // ── ACT ──────────────────────────────────────────
  // Do the one thing you are testing
  await saveUser(mockUser);
  const result = await getUser('johndoe');

  // ── ASSERT ───────────────────────────────────────
  // Verify the outcome is what you expected
  expect(result).toEqual(mockUser);
});
```

---

## Module 3: Project Structure & Setup

### Folder structure and what lives where

```mermaid
graph TD
    ROOT[project root] --> SRC[src/]
    ROOT --> TESTS[__tests__/\none test file per source file]
    ROOT --> MOCKS[__mocks__/\nmanual mocks for native modules]

    SRC --> API[api/\nHTTP only - no UI, no storage]
    SRC --> STORAGE[storage/\nAsyncStorage CRUD only]
    SRC --> HOOKS[hooks/\nbridges api to screens]
    SRC --> CONTEXT[context/\nglobal state]
    SRC --> SCREENS[screens/\nUI only]
    SRC --> NAV[navigation/\nwires screens together]
    SRC --> LOC[localization/\ntranslation strings]
    SRC --> UTILS[utils/\npure helper functions]
    SRC --> DATA[data/\nstatic data]

    API --> CA[countriesApi.ts]
    API --> AA[announcementApi.ts]
    STORAGE --> US[userStorage.ts]
    HOOKS --> UC[useCountries.ts]
    CONTEXT --> LC[LanguageContext.tsx]
    SCREENS --> LS[LoginScreen.tsx]
    SCREENS --> RS[RegisterScreen.tsx]
    SCREENS --> HS[HomeScreen.tsx]
    SCREENS --> SS[SettingsScreen.tsx]
    SCREENS --> PS[ProfileScreen.tsx]
    NAV --> AN[AppNavigator.tsx]

    style ROOT fill:#111827,color:#fff
    style SRC fill:#4F46E5,color:#fff
    style API fill:#059669,color:#fff
    style STORAGE fill:#D97706,color:#fff
    style HOOKS fill:#0891B2,color:#fff
    style CONTEXT fill:#7C3AED,color:#fff
    style SCREENS fill:#DC2626,color:#fff
    style NAV fill:#374151,color:#fff
    style TESTS fill:#1F2937,color:#fff
    style MOCKS fill:#1F2937,color:#fff
```

### The dependency flow — what can import what

```mermaid
flowchart TD
    SC[screens/] -->|uses| HK[hooks/]
    SC -->|uses| ST[storage/]
    SC -->|uses| CT[context/]
    SC -->|uses| UT[utils/]
    HK -->|uses| AP[api/]
    AP -->|HTTP only| NET[Network / fetch]
    ST -->|AsyncStorage only| AS[AsyncStorage]

    SC -. must NOT .-> AP
    HK -. must NOT .-> ST

    style SC fill:#4F46E5,color:#fff
    style HK fill:#0891B2,color:#fff
    style AP fill:#059669,color:#fff
    style ST fill:#D97706,color:#fff
```

> **Rule:** Screens never call `fetch()` directly. API modules never touch AsyncStorage. This separation is Single Responsibility in action.

---

## Module 4: Data Layer — Single Responsibility

### S — Single Responsibility Principle

> **"A module should have one, and only one, reason to change."**

`userStorage.ts` has exactly one job: **read and write user data to AsyncStorage**.

It does NOT:
- Make HTTP requests
- Format text for the UI
- Handle navigation
- Validate business rules (that belongs in the screen)

If AsyncStorage is replaced by SQLite tomorrow, only `userStorage.ts` changes — zero other files are affected.

---

### What single responsibility looks like in practice

```mermaid
flowchart LR
    subgraph WRONG["❌ Violates SRP — one file does everything"]
        WF[userManager.ts\nsaveUser\ngetUser\nfetchFromServer\nformatDisplayName\nnavigateTo\nvalidateEmail]
    end

    subgraph RIGHT["✅ Follows SRP — each file has one job"]
        RF1[userStorage.ts\nsaveUser\ngetUser\nincrementLoginCount]
        RF2[countriesApi.ts\nfetchCountries]
        RF3[LoginScreen.tsx\nrender UI\nhandle tap]
        RF4[utils/format.ts\nformatName\nformatDate]
    end

    style WRONG fill:#E74C3C,color:#fff
    style RIGHT fill:#27AE60,color:#fff
```

---

### TDD: Building `userStorage.ts` step by step

#### Step 1 — RED: Write a failing test first

```ts
// __tests__/userStorage.test.ts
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

// ─── Isolate each test: clear storage before every test ───────────────────────
beforeEach(async () => {
  await AsyncStorage.clear();  // in-memory mock — see __mocks__ folder
});

describe('saveUser / getUser', () => {
  it('saves and retrieves a user', async () => {
    // ARRANGE + ACT
    await saveUser(mockUser);
    const result = await getUser('johndoe');

    // ASSERT
    expect(result).toEqual(mockUser);          // ← TEST FAILS: saveUser doesn't exist yet
  });

  it('returns null for an unknown username', async () => {
    const result = await getUser('nobody');
    expect(result).toBeNull();                 // ← TEST FAILS: getUser doesn't exist yet
  });
});
```

Run → **RED** (both tests fail — the functions don't exist yet). That is exactly what we want.

---

#### Step 2 — GREEN: Write the minimum code to pass

```ts
// src/storage/userStorage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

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

// One private helper: derive the storage key from username
const key = (username: string) => `user_${username.toLowerCase()}`;

// One function — one job: save a user
export async function saveUser(user: User): Promise<void> {
  await AsyncStorage.setItem(key(user.username), JSON.stringify(user));
}

// One function — one job: read a user
export async function getUser(username: string): Promise<User | null> {
  const data = await AsyncStorage.getItem(key(username));
  if (!data) return null;
  const parsed = JSON.parse(data) as Partial<User>;
  return { country: '', ...parsed } as User;  // default legacy fields
}
```

Run → **GREEN**. Both tests pass.

---

#### Step 3 — RED again: Add the next test

```ts
describe('incrementLoginCount', () => {
  it('increments loginCount by 1', async () => {
    await saveUser(mockUser);

    const updated = await incrementLoginCount('johndoe');  // ← doesn't exist yet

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

Run → **RED**. `incrementLoginCount` doesn't exist.

#### Step 4 — GREEN: Implement `incrementLoginCount`

Notice this function is small — one job: read, increment, write, return.

```ts
// Add to src/storage/userStorage.ts
export async function incrementLoginCount(username: string): Promise<User | null> {
  const user = await getUser(username);
  if (!user) return null;
  const updated: User = { ...user, loginCount: user.loginCount + 1 };
  await saveUser(updated);
  return updated;
}
```

Run → **GREEN**.

#### Step 5 — REFACTOR

The code is already clean. SRP check:
- ✅ `saveUser` — only writes
- ✅ `getUser` — only reads
- ✅ `incrementLoginCount` — only increments
- ✅ No UI code, no navigation, no HTTP

---

### SRP: The case-insensitive username key

Notice `key()` is a single private helper — its only job is deriving the storage key. If the key format ever changes (`user_` → `usr:`), you change **one line**:

```ts
// Before
const key = (username: string) => `user_${username.toLowerCase()}`;

// After (hypothetical change)
const key = (username: string) => `usr:${username.toLowerCase()}`;
```

All four functions automatically use the new format. That is SRP working correctly.

---

## Module 5: API Layer — Open/Closed Principle

### O — Open/Closed Principle

> **"Software entities should be open for extension, but closed for modification."**

Our API layer is designed so that **adding a new API endpoint never requires changing an existing one**.

```mermaid
flowchart LR
    subgraph WRONG["❌ Violates OCP — one god file"]
        WF["apiService.ts\nfetchCountries()\nfetchAnnouncement()\nfetchUserProfile()\nfetchNews()\n...\nEvery new endpoint = edit this file"]
    end

    subgraph RIGHT["✅ Follows OCP — one file per endpoint group"]
        RF1[countriesApi.ts\nfetchCountries]
        RF2[announcementApi.ts\nfetchAnnouncement]
        RF3[userProfileApi.ts ← new file\nfetchUserProfile]
    end

    style WRONG fill:#E74C3C,color:#fff
    style RIGHT fill:#27AE60,color:#fff
```

Adding `userProfileApi.ts` is **extension** — you create a new file.  
You never **modify** `countriesApi.ts` or `announcementApi.ts`.  
Zero risk of breaking the existing country or announcement code.

---

### TDD: Building `announcementApi.ts`

#### What the API returns

```json
{
  "showAlert": true,
  "message": "App will be down for maintenance tonight."
}
```

#### Step 1 — RED: Write API tests using MSW

MSW (Mock Service Worker) intercepts `fetch()` at the network layer. Your real API function runs — only the HTTP response is mocked.

```ts
// __tests__/announcementApi.test.ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { fetchAnnouncement, ANNOUNCEMENT_URL } from '../src/api/announcementApi';

// Create a local MSW server for this test file
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());   // remove per-test handlers after each test
afterAll(() => server.close());

describe('fetchAnnouncement', () => {
  it('returns the announcement when showAlert is true', async () => {
    // ARRANGE — intercept HTTP at the network layer
    server.use(
      http.get(ANNOUNCEMENT_URL, () =>
        HttpResponse.json({ showAlert: true, message: 'Maintenance tonight.' }),
      ),
    );

    // ACT
    const result = await fetchAnnouncement();      // ← doesn't exist yet → RED

    // ASSERT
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

Run → **RED** (module doesn't exist).

#### Step 2 — GREEN: Implement `announcementApi.ts`

```ts
// src/api/announcementApi.ts
export interface AnnouncementResponse {
  showAlert: boolean;
  message: string;
}

export const ANNOUNCEMENT_URL = 'https://api.example.com/v1/announcement';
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

Run → **GREEN**.

#### OCP in action: adding a new endpoint

To add `fetchUserProfile`, you create a new file:

```ts
// src/api/userProfileApi.ts  ← NEW file, nothing else touched
export async function fetchUserProfile(userId: string) {
  const response = await fetch(`https://api.example.com/users/${userId}`);
  if (!response.ok) throw new Error(`Profile API error: ${response.status}`);
  return response.json();
}
```

`announcementApi.ts` and `countriesApi.ts` are **closed** — never modified.

---

### Why the API layer never touches AsyncStorage

```mermaid
flowchart LR
    A[fetchAnnouncement\nAPI module] -->|only does| B[HTTP fetch]
    A -. must NOT .-> C[AsyncStorage.setItem]
    A -. must NOT .-> D[navigation.navigate]
    A -. must NOT .-> E[setLoading / setState]
```

API functions are pure data-fetchers. If they also saved to storage, they would have two reasons to change (API format change OR storage format change) — violating SRP.

---

## Module 6: Custom Hooks — Dependency Inversion

### D — Dependency Inversion Principle

> **"High-level modules should not depend on low-level modules. Both should depend on abstractions."**

`RegisterScreen` needs a list of countries. It should NOT care:
- Where the data comes from (REST API, GraphQL, local cache, hardcoded list)
- How errors are handled at the network level
- What the raw API response format looks like

It depends on the **abstraction** `useCountries()` — a hook that returns `{ countries, loading, error }`.

```mermaid
flowchart TD
    subgraph WRONG["❌ Violates DIP — screen depends on concrete fetch"]
        WS[RegisterScreen] -->|directly calls| WA["fetch('https://restcountries.com/...')"]
        WA --> WD[Parses raw response\nhandles errors\nformats data\nAll inside the screen]
    end

    subgraph RIGHT["✅ Follows DIP — screen depends on abstraction"]
        RS[RegisterScreen] -->|depends on abstraction| H["useCountries()\nreturns { countries, loading, error }"]
        H -->|concrete implementation| A[fetchCountries\nfrom countriesApi.ts]
        A -->|HTTP| NET[REST Countries API]
    end

    style WRONG fill:#E74C3C,color:#fff
    style RIGHT fill:#27AE60,color:#fff
```

If you switch from REST Countries API to a local JSON file, you only change `countriesApi.ts`. `RegisterScreen` never changes.

---

### TDD: Building `useCountries`

#### Step 1 — RED: Write hook tests

```ts
// __tests__/RegisterScreen.test.tsx (relevant hook-mocking section)
import { render, screen, waitFor } from '@testing-library/react-native';
import RegisterScreen from '../src/screens/RegisterScreen';

// Mock the hook — DIP lets us replace the real implementation with a test double
const mockUseCountries = jest.fn();
jest.mock('../src/hooks/useCountries', () => ({
  useCountries: () => mockUseCountries(),
}));

const MOCK_COUNTRIES = [
  { name: 'Australia', code: 'AU' },
  { name: 'Canada', code: 'CA' },
];

beforeEach(() => {
  // Default state: loaded successfully
  mockUseCountries.mockReturnValue({
    countries: MOCK_COUNTRIES,
    loading: false,
    error: null,
  });
});

it('shows a loading indicator while countries are loading', () => {
  // Override for this test only
  mockUseCountries.mockReturnValue({
    countries: [],
    loading: true,
    error: null,
  });

  render(<RegisterScreen navigation={navigation} route={route} />);

  expect(screen.getByTestId('countries-loading')).toBeTruthy();
});

it('filters the country list by search input', async () => {
  render(<RegisterScreen navigation={navigation} route={route} />);
  fireEvent.changeText(screen.getByTestId('country-input'), 'Aus');

  await waitFor(() => {
    expect(screen.getByText('Australia')).toBeTruthy();
  });
});
```

#### Step 2 — GREEN: Implement the hook

```ts
// src/hooks/useCountries.ts
import { useState, useEffect } from 'react';
import { fetchCountries, type Country } from '../api/countriesApi';

export interface UseCountriesResult {
  countries: Country[];
  loading: boolean;
  error: string | null;
}

export function useCountries(): UseCountriesResult {
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;  // prevents state update on unmounted component

    fetchCountries()
      .then(data => { if (!cancelled) setCountries(data); })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load countries');
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };   // cleanup: mark as cancelled on unmount
  }, []);

  return { countries, loading, error };
}
```

#### How DIP enables easy testing

Without DIP (screen calls fetch directly):
```ts
// RegisterScreen.tsx — violates DIP
const [countries, setCountries] = useState([]);
useEffect(() => {
  fetch('https://restcountries.com/v3.1/all')   // ← directly coupled
    .then(r => r.json())
    .then(data => setCountries(data));
}, []);
// To test this screen, you MUST set up MSW — can't mock just the hook
```

With DIP (screen uses the hook abstraction):
```ts
// RegisterScreen.tsx — follows DIP
const { countries, loading, error } = useCountries();  // abstraction
// In tests: jest.mock('../src/hooks/useCountries', () => ({ useCountries: () => mockFn() }))
// Replace the entire data source with 2 lines — zero network setup needed
```

---

## Module 7: Screens — Interface Segregation

### I — Interface Segregation Principle

> **"A client should not be forced to depend on methods it does not use."**

In React Native, this applies to **props**. Each screen should receive only the props it actually needs — nothing more.

```mermaid
flowchart TD
    subgraph WRONG["❌ Violates ISP — one fat props type for all screens"]
        WP["ScreenProps\nusername: string\nadminLevel: number ← LoginScreen doesn't use this\ntheme: Theme ← ProfileScreen doesn't use this\nfeatureFlags: Flags ← Settings doesn't use this\nnavigation: Navigation\nroute: Route"]
        WP --> L[LoginScreen\nuses 3 of 7 props]
        WP --> P[ProfileScreen\nuses 2 of 7 props]
        WP --> S[SettingsScreen\nuses 4 of 7 props]
    end

    subgraph RIGHT["✅ Follows ISP — each screen gets exactly what it needs"]
        L2[LoginScreen\nnavigation\nroute ← only 2 props needed]
        P2[ProfileScreen\nnavigation\nroute ← only 2 props needed]
        S2[SettingsScreen\nnavigation\nroute ← only 2 props needed]
    end

    style WRONG fill:#E74C3C,color:#fff
    style RIGHT fill:#27AE60,color:#fff
```

---

### How React Navigation enforces ISP automatically

`NativeStackScreenProps` is a generic type that gives each screen **only the props relevant to its route**:

```ts
// LoginScreen only gets Navigation + Route for 'Login'
type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;
//                                  ^ all routes defined  ^ only this screen's route

// HomeScreen gets Navigation + Route for 'Home' (which has username param)
type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;
// route.params.username is typed correctly — LoginScreen doesn't even know 'username' exists
```

---

### TDD: Building `LoginScreen` — component tests

#### Step 1 — RED: Write screen tests first

```ts
// __tests__/LoginScreen.test.tsx
import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from '../src/screens/LoginScreen';
import { saveUser } from '../src/storage/userStorage';

jest.mock('@react-navigation/native-stack');

// These are the ONLY props LoginScreen needs — ISP in action
const mockNavigate = jest.fn();
const mockReset = jest.fn();
const navigation: any = { navigate: mockNavigate, reset: mockReset };
const route: any = { params: undefined };

const renderScreen = () => render(<LoginScreen navigation={navigation} route={route} />);

const mockUser = {
  username: 'testuser', name: 'Test User',
  email: 'test@example.com', password: 'pass123',
  loginCount: 0, country: 'Australia',
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('LoginScreen', () => {
  // ── Rendering ──────────────────────────────────────────────────────────────
  it('renders username and password inputs', () => {
    renderScreen();
    expect(screen.getByPlaceholderText('Enter your username')).toBeTruthy();
    expect(screen.getByPlaceholderText('Enter your password')).toBeTruthy();
  });

  it('renders the Sign In button', () => {
    renderScreen();
    expect(screen.getByText('Sign In')).toBeTruthy();
  });

  // ── Validation ─────────────────────────────────────────────────────────────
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

  // ── Happy path ─────────────────────────────────────────────────────────────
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

  // ── Navigation ─────────────────────────────────────────────────────────────
  it('navigates to Register when Register link is pressed', () => {
    renderScreen();
    fireEvent.press(screen.getByText('Register'));
    expect(mockNavigate).toHaveBeenCalledWith('Register');
  });
});
```

Run → **RED** (LoginScreen doesn't exist yet).

---

#### Step 2 — GREEN: Implement `LoginScreen`

```tsx
// src/screens/LoginScreen.tsx
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet,
         KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { getUser, incrementLoginCount } from '../storage/userStorage';
import { useLanguage } from '../context/LanguageContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { t } = useLanguage();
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
      navigation.reset({
        index: 0,
        routes: [{ name: 'Home', params: { username: updated!.username } }],
      });
    } catch {
      setError(t.common.somethingWentWrong);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.container}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <TextInput
          placeholder={t.auth.usernamePlaceholder}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          style={styles.input}
        />
        <TextInput
          placeholder={t.auth.passwordPlaceholder}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={styles.input}
        />
        <TouchableOpacity onPress={handleLogin} style={styles.button}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Sign In</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text>Register</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  input: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8,
           padding: 12, marginBottom: 12 },
  button: { backgroundColor: '#4F46E5', borderRadius: 8, padding: 14,
            alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  error: { color: '#EF4444', marginBottom: 12 },
});
```

Run → **GREEN**. All tests pass.

---

#### ISP: What LoginScreen does NOT depend on

```ts
// LoginScreen DOES NOT import or use:
import { fetchCountries } from '../api/countriesApi';  // ← NOT HERE (that's RegisterScreen)
import { useCountries } from '../hooks/useCountries';   // ← NOT HERE
import { launchCamera } from 'react-native-image-picker'; // ← NOT HERE (that's ProfileScreen)
```

Each screen's import list is the proof that ISP is working. If `LoginScreen.tsx` imports something only used by Profile, ISP is violated.

---

## Module 8: Navigation — Liskov Substitution

### L — Liskov Substitution Principle

> **"Objects of a subtype must be substitutable for objects of their supertype without altering the correctness of the program."**

In React Native with React Navigation, this means: **any screen can be placed anywhere in the navigator stack, and the navigation system continues to work correctly** — as long as each screen honours the navigation contract.

```mermaid
flowchart TD
    subgraph CONTRACT["Navigation Contract (the abstraction)"]
        C["Every screen receives:\nnavigation: NativeStackNavigationProp\nroute: RouteProp\n\nEvery screen CAN call:\nnavigation.navigate()\nnavigation.goBack()\nnavigation.reset()"]
    end

    subgraph SCREENS["Screens (substitutable implementations)"]
        L[LoginScreen\nhonours the contract]
        H[HomeScreen\nhonours the contract]
        P[ProfileScreen\nhonours the contract]
    end

    CONTRACT --> L
    CONTRACT --> H
    CONTRACT --> P

    style CONTRACT fill:#4F46E5,color:#fff
    style L fill:#059669,color:#fff
    style H fill:#059669,color:#fff
    style P fill:#059669,color:#fff
```

---

### LSP and `navigation.reset()` vs `navigation.navigate()`

A correct screen uses `navigation.reset()` for auth transitions (so the user can't swipe back to Login) and `navigation.navigate()` for normal transitions:

```ts
// Correct: Login → Home uses reset (replaces stack — user can't go back)
navigation.reset({
  index: 0,
  routes: [{ name: 'Home', params: { username: user.username } }],
});

// Correct: Home → Profile uses navigate (adds to stack — user can go back)
navigation.navigate('Profile', { username });

// Correct: Settings → Login (logout) uses reset (clears stack)
navigation.reset({
  index: 0,
  routes: [{ name: 'Login' }],
});
```

**LSP violation** would be a screen that modifies the Navigator's behaviour in ways that break other screens — e.g., directly mutating route params of a sibling screen. React Navigation's typed props prevent this.

---

### TDD: Testing navigation behaviour

Tests verify that each screen calls navigation correctly — substituting the real Navigator with a mock:

```ts
// The mock navigator honours the same contract
const navigation: any = {
  navigate: jest.fn(),   // ← same API as real navigation
  reset: jest.fn(),      // ← same API as real navigation
  goBack: jest.fn(),     // ← same API as real navigation
};

// LoginScreen can be substituted with this mock navigator and tests still pass
it('navigates to Home on successful login', async () => {
  await saveUser(mockUser);
  renderScreen();
  fireEvent.changeText(...);
  fireEvent.press(screen.getByText('Sign In'));
  await waitFor(() => {
    expect(mockReset).toHaveBeenCalledWith({   // ← asserts the correct navigation call
      index: 0,
      routes: [{ name: 'Home', params: { username: 'testuser' } }],
    });
  });
});
```

---

### The navigator definition — typed route params enforce LSP

```ts
// src/navigation/AppNavigator.tsx
export type RootStackParamList = {
  Login: undefined;                    // ← no params
  Register: undefined;                 // ← no params
  Home: { username: string };          // ← requires username
  Settings: { username: string };      // ← requires username
  Profile: { username: string };       // ← requires username
};
```

TypeScript enforces the contract at compile time. You cannot navigate to `'Home'` without providing `username`. This is LSP enforced by the type system.

---

## Module 9: Context — Dependency Inversion

### D — Dependency Inversion: Applied to global state

`LanguageContext` is a second application of Dependency Inversion:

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
        SC1 & SC2 & SC3 --> CTX[LanguageContext\n provides t in the right language]
        CTX --> EN[en.ts]
        CTX --> HI[hi.ts]
        CTX --> AR[ar.ts]
    end

    style WITHOUT fill:#E74C3C,color:#fff
    style WITH fill:#27AE60,color:#fff
```

Every screen calls `const { t } = useLanguage()` — the abstraction. They never know which language file is loaded.

---

### How screens use the context

```tsx
// src/screens/LoginScreen.tsx
const { t, isRTL } = useLanguage();   // ← depends on abstraction

// t.login.title might be:
//   English: "Welcome back"
//   Hindi:   "वापस स्वागत है"
//   Arabic:  "مرحباً بعودتك"
// The screen doesn't know or care which one it is.

return <Text>{t.login.title}</Text>;   // renders whatever language is active
```

---

### TDD: Context is globally mocked for all screen tests

```ts
// jest.setup.language.ts — runs before every test file
jest.mock('./src/context/LanguageContext', () => {
  const { translations } = require('./src/localization/index');
  const actual = jest.requireActual('./src/context/LanguageContext');
  return {
    ...actual,
    useLanguage: jest.fn(() => ({
      language: 'en',
      t: translations.en,   // ← always English in tests
      isRTL: false,
      setLanguage: jest.fn(),
    })),
  };
});
```

This mock **replaces the concrete context** with a test double — DIP makes this possible. Any screen test can now render without wrapping in `<LanguageProvider>`.

---

## Module 10: Full Feature Walkthrough

### Building the Announcement Modal end to end with TDD + SOLID

This section shows all five SOLID principles working together in one feature:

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
    Test-->>Dev: 66 tests passing ✅
```

### The key implementation decisions explained

#### Why `useEffect([], [])` and not `useFocusEffect`?

```ts
// In HomeScreen.tsx:
useEffect(() => {
  fetchAnnouncement().then(...).catch(() => {});
}, []);                           // ← empty array = runs ONCE on mount
```

`useFocusEffect` runs every time the screen gains focus. The announcement should appear **once after login**, not every time the user returns from Profile. `useEffect(fn, [])` is the right tool.

#### Why conditional children inside `Modal`?

```tsx
<Modal visible={showAnnouncement} transparent animationType="fade">
  {showAnnouncement && announcement ? (    // ← conditional children
    <View testID="announcement-modal">
      <Text testID="announcement-message">{announcement.message}</Text>
      <TouchableOpacity testID="skip-btn" onPress={() => setShowAnnouncement(false)}>
        <Text>Skip</Text>
      </TouchableOpacity>
    </View>
  ) : null}
</Modal>
```

When `showAnnouncement` is `false`, the children are `null` — not rendered. This makes `screen.queryByTestId('skip-btn')` return `null` in tests, enabling a clean assertion that the modal is dismissed.

---

## Module 11: SOLID Violations — What NOT to Do

Study these anti-patterns. You will encounter all of them in real codebases.

### Violation 1 — God Screen (breaks S, O, I)

```tsx
// ❌ Bad: LoginScreen does everything
export default function LoginScreen() {
  // User auth logic
  const [username, setUsername] = useState('');

  // Announcement logic — belongs elsewhere!
  const [announcement, setAnnouncement] = useState(null);

  // Country list logic — belongs elsewhere!
  const [countries, setCountries] = useState([]);

  // Theme logic — belongs elsewhere!
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    fetch('https://restcountries.com/...').then(r => r.json()).then(setCountries);
    fetch('https://api.example.com/announcement').then(r => r.json()).then(setAnnouncement);
  }, []);

  // 400 lines of JSX mixing all three concerns...
}
```

**Fix:** Extract into `useCountries()`, `announcementApi.ts`, `ThemeContext`.

---

### Violation 2 — Prop Drilling (breaks I, D)

```tsx
// ❌ Bad: passing props through screens that don't use them
<Stack.Screen name="Home"
  component={HomeScreen}
  initialParams={{
    username: '...',
    adminLevel: 3,          // ← HomeScreen doesn't use this
    featureFlags: { ... },  // ← HomeScreen doesn't use this
    globalTheme: 'dark',    // ← HomeScreen doesn't use this
  }}
/>
```

**Fix:** Put global state in Context. Each screen gets only what it needs.

---

### Violation 3 — Direct fetch in a screen (breaks D, S)

```tsx
// ❌ Bad: screen directly coupled to concrete API
export default function RegisterScreen() {
  useEffect(() => {
    fetch('https://restcountries.com/v3.1/all?fields=name,cca2')
      .then(r => r.json())
      .then(data => setCountries(data.map(c => ({ name: c.name.common, code: c.cca2 }))));
  }, []);
  // ...
}
```

**Fix:**
```tsx
// ✅ Good: screen depends on abstraction
export default function RegisterScreen() {
  const { countries, loading } = useCountries();   // DIP
  // If the API URL, response format, or data source changes:
  //   - useCountries changes
  //   - countriesApi changes
  //   - RegisterScreen.tsx: zero changes
}
```

---

### Violation 4 — Mutating shared state in a side effect (breaks S, L)

```tsx
// ❌ Bad: screen mutates global state as a side effect
export default function ProfileScreen({ route }) {
  const handleSave = async () => {
    await saveUser(updatedUser);
    // Directly modifying another screen's state — breaks LSP
    global.__homeScreenUser = updatedUser;   // ← never do this
  };
}
```

**Fix:** Use `useFocusEffect` on HomeScreen to reload data when it gains focus — each screen manages its own state.

---

## Module 12: Testing Patterns Cheat Sheet

### Layer 1: Unit test template

```ts
import { functionToTest } from '../src/module/file';

beforeEach(() => jest.clearAllMocks());

describe('functionToTest', () => {
  it('does X when Y', async () => {
    // Arrange
    const input = ...;
    // Act
    const result = await functionToTest(input);
    // Assert
    expect(result).toEqual(expected);
  });
});
```

### Layer 2: API test template (MSW)

```ts
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { fetchSomething, API_URL } from '../src/api/someApi';

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it('returns data on success', async () => {
  server.use(http.get(API_URL, () => HttpResponse.json({ key: 'value' })));
  const result = await fetchSomething();
  expect(result.key).toBe('value');
});

it('throws on HTTP error', async () => {
  server.use(http.get(API_URL, () => new HttpResponse(null, { status: 500 })));
  await expect(fetchSomething()).rejects.toThrow('500');
});
```

### Layer 3: Component test template

```ts
import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MyScreen from '../src/screens/MyScreen';

jest.mock('@react-navigation/native-stack');

const navigation: any = { navigate: jest.fn(), reset: jest.fn(), goBack: jest.fn() };
const route: any = { params: { username: 'testuser' } };
const renderScreen = () => render(<MyScreen navigation={navigation} route={route} />);

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('MyScreen', () => {
  it('renders correctly', () => {
    renderScreen();
    expect(screen.getByTestId('my-element')).toBeTruthy();
  });

  it('handles a button press', async () => {
    renderScreen();
    fireEvent.press(screen.getByTestId('my-button'));
    await waitFor(() => {
      expect(navigation.navigate).toHaveBeenCalledWith('NextScreen');
    });
  });
});
```

### Mock navigation hooks (useFocusEffect)

```ts
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    useFocusEffect: (cb: () => (() => void) | void) => {
      React.useEffect(() => cb(), []); // eslint-disable-line react-hooks/exhaustive-deps
    },
  };
});
```

### Mock a custom hook

```ts
const mockUseMyHook = jest.fn();
jest.mock('../src/hooks/useMyHook', () => ({
  useMyHook: () => mockUseMyHook(),
}));

beforeEach(() => {
  mockUseMyHook.mockReturnValue({ data: MOCK_DATA, loading: false, error: null });
});
```

### Selectors quick reference

```ts
screen.getByText('Sign In')                          // exact text match
screen.getByPlaceholderText('Enter your username')   // input placeholder
screen.getByTestId('submit-btn')                     // testID prop
screen.getByDisplayValue('john@example.com')         // current input value
screen.queryByTestId('error-msg')                    // returns null if absent (no throw)
screen.getAllByText('Label')                         // returns array (if multiple)
await screen.findByText('Success')                  // async: waits for element
```

### Events quick reference

```ts
fireEvent.press(element)
fireEvent.changeText(element, 'new value')
fireEvent.scroll(element, { nativeEvent: { contentOffset: { y: 300 } } })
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

---

## Module 13: Learning Path — What to Build Next

```mermaid
flowchart TD
    A([This Guide\nLogin · Register · Home\nProfile · Settings\nTDD + SOLID]) --> B

    B[Next Steps] --> C[Add Form Validation\nWrite failing tests for email format\nPhone number format]
    B --> D[Add Biometric Login\nFaceID / TouchID\nMock the native module]
    B --> E[Add Notifications\nPush notification setup\nTest the handler logic]
    B --> F[Add Offline Mode\nCache API responses in AsyncStorage\nTest with MSW returning errors]
    B --> G[Add Analytics\nTrack screen views\nTest that events fire correctly]

    C & D & E & F & G --> H[Apply the same pattern\nfor every new feature:]
    H --> I[1. Write failing tests first RED\n2. Implement GREEN\n3. Refactor BLUE\n4. Check SOLID principles\n5. Run full test suite]
    I --> J([Ship with confidence])

    style A fill:#4F46E5,color:#fff
    style J fill:#27AE60,color:#fff
    style I fill:#4A90D9,color:#fff
```

### The pattern never changes

No matter how complex your next feature is, the process is always:

```mermaid
flowchart TD
    P1[1. Understand what the feature needs to do] --> P2
    P2[2. Identify the layer\nstorage - api - hook - screen] --> P3
    P3[3. Write the test first\nRED] --> P4
    P4[4. Write minimum code to pass\nGREEN] --> P5
    P5[5. Clean up\nREFACTOR] --> P6
    P6[6. Check SOLID\nS - one job per file\nO - new file not modify old\nL - honours navigation contract\nI - only props it needs\nD - depends on abstraction] --> P7
    P7[7. Run npm test\nAll tests must stay green]

    style P3 fill:#E74C3C,color:#fff
    style P4 fill:#27AE60,color:#fff
    style P5 fill:#4A90D9,color:#fff
    style P6 fill:#4F46E5,color:#fff
    style P7 fill:#059669,color:#fff
```

---

## SOLID Summary Card

| Letter | Principle | React Native Rule | Violation Sign |
|---|---|---|---|
| **S** | Single Responsibility | One file, one job | A file imports from api/, storage/, AND navigation/ |
| **O** | Open/Closed | New endpoint = new file | Editing `countriesApi.ts` to add `fetchUsers` |
| **L** | Liskov Substitution | Any screen works in any stack position | Screen that reads `global.__hack` set by another screen |
| **I** | Interface Segregation | Screens receive only the props they use | Screen receiving `adminLevel` it never reads |
| **D** | Dependency Inversion | Screens depend on hooks/context, not fetch() | `useEffect(() => fetch('...'), [])` inside a screen |
