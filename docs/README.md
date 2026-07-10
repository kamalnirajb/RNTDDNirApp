# RNTDDNirApp — Documentation Index

> Full-featured React Native app (v0.86, New Architecture) with auth, profiles, i18n (7 languages, RTL), storage backends, and security training.

---

## Quick Start

| What you need | Go to |
|---|---|
| Run the app | [README.md](../README.md) — Prerequisites & Running |
| Set up testing | [Testing_Setup_Guide.md](Testing_Setup_Guide.md) |
| Learn TDD + SOLID | [TDD_SOLID_Training_Guide.md](TDD_SOLID_Training_Guide.md) |
| All terminal commands | [Commands_Reference.md](Commands_Reference.md) |
| Publish to stores | [App_Store_Publishing_Guide.md](App_Store_Publishing_Guide.md) |

---

## Architecture & Design

| Document | What it covers |
|---|---|
| [TDD_SOLID_Training_Guide.md](TDD_SOLID_Training_Guide.md) | SOLID principles applied to RN, TDD cycle, module-by-module walkthrough with code snippets |
| [GOOGLE_DRIVE_INTEGRATION.md](GOOGLE_DRIVE_INTEGRATION.md) | Google Drive storage adapter: Cloud Console setup, OAuth, AES-256 encryption, testing |
| [Security_Guide.md](Security_Guide.md) | OWASP Mobile Top 10 mapping, SSL pinning, biometrics, encryption, input sanitization |

---

## Testing

| Document | What it covers |
|---|---|
| [Testing_Setup_Guide.md](Testing_Setup_Guide.md) | Jest config, MSW v2 setup, ESM/CJS fixes, native module mocks, CI integration |
| [Test_Levels_Training_Guide.md](Test_Levels_Training_Guide.md) | 5-level Testing Trophy, naming conventions, decision matrix, running by level |

### Test Chapters (Progressive Learning)

| Chapter | Level | Focus |
|---|---|---|
| [01 — Unit Tests](tests/01-unit-tests.md) | Level 1 | Pure functions, backward compatibility, `userStorage` |
| [02 — Integration Tests](tests/02-integration-tests.md) | Level 2 | MSW network interception, `countriesApi`, `announcementApi` |
| [03 — Component Tests](tests/03-component-tests.md) | Level 3 | RNTL, `LoginScreen`, fireEvent, waitFor, testID patterns |
| [04 — Mock Tests](tests/04-mock-tests.md) | Level 4 | Mock contract verification, AsyncStorage, LanguageContext |
| [05 — E2E Tests](tests/05-e2e-tests.md) | Level 5 | Detox, full flow tests, device.launchApp, testID contracts |

---

## Commands & Operations

| Document | What it covers |
|---|---|
| [Commands_Reference.md](Commands_Reference.md) | Every command: dev server, run, test, lint, build, clean, EAS, Git, device management |
| [Updating_Dependencies_Guide.md](Updating_Dependencies_Guide.md) | Semver, npm/Pod/Gradle updates, RN upgrade, nuclear reset |
| [App_Store_Publishing_Guide.md](App_Store_Publishing_Guide.md) | Expo EAS + bare CLI publishing, iOS certificates, Android keystore, store submission |

---

## Project Structure

```
src/
├── api/              REST API clients (countriesApi, announcementApi)
├── components/       Shared components
│   └── CountryPickerModal.tsx     FlatList/SectionList country picker
├── context/          React contexts (LanguageContext)
├── data/             Static data (callingCodes — 32 country dial codes)
├── hooks/            Custom hooks (useCountries)
├── localization/     i18n strings for 7 languages + type definitions
│   └── translations/ en, hi, or, mr, ta, ur, ar
├── navigation/       AppNavigator (NativeStack, 14 routes)
├── screens/          App screens
│   ├── StorageSelectionScreen    First-run storage backend picker
│   ├── LoginScreen               Authentication
│   ├── RegisterScreen            Account creation (with CountryPickerModal)
│   ├── HomeScreen                Dashboard with user info
│   ├── ProfileScreen             Edit profile, photo, address (with CountryPickerModal)
│   ├── SettingsScreen            Language, logout
│   └── security/                 Security training demos (7 screens)
│       ├── SecurityMenuScreen
│       ├── SecureStorageScreen
│       ├── BiometricScreen
│       ├── EncryptionScreen
│       ├── InputSanitizationScreen
│       ├── SSLPinningScreen
│       └── DeviceSecurityScreen
├── storage/          Pluggable storage layer
│   ├── StorageAdapter.ts         Unified interface (8 methods)
│   ├── StorageContext.tsx         React Context + useStorage() hook
│   ├── userStorage.ts            User CRUD + useUserStorage() hook
│   └── adapters/                 4 backend adapters
│       ├── asyncStorageAdapter.ts   AsyncStorage passthrough
│       ├── mmkvAdapter.ts           MMKV with lazy loading + encryption
│       ├── googleDriveAdapter.ts    Google Drive AES-256 cloud sync
│       └── localDatabaseAdapter.ts  SQLite key-value store
└── utils/            Pure utilities
    ├── rtl.ts                     RTL layout helpers
    ├── groupCountriesByRegion.ts  Groups countries by continent for SectionList
    └── countryPagination.ts       Paginated lazy-loading (PAGE_SIZE = 50)
```

---

## Test Infrastructure

```
__tests__/                          22 test files
├── storageAdapter.unit.test.ts     24 tests — 3 adapters
├── StorageContext.unit.test.tsx     6 tests — provider + hook
├── StorageSelectionScreen.component.test.tsx  11 tests
├── userStorage.unit.test.ts        19 tests — CRUD + backward compat
├── LanguageContext.unit.test.tsx     6 tests
├── localization.unit.test.ts        7 tests
├── rtl.unit.test.ts                 6 tests
├── callingCodes.unit.test.ts        7 tests
├── groupCountriesByRegion.unit.test.ts  6 tests — region grouping
├── countryPagination.unit.test.ts   6 tests — lazy load pagination
├── countriesApi.integration.test.ts  5 tests — MSW
├── announcementApi.integration.test.ts  6 tests — MSW
├── useCountries.integration.test.tsx   4 tests — MSW + RNTL
├── asyncStorage.mock.test.ts        8 tests — mock contract
├── useLanguage.mock.test.ts         3 tests — mock contract
├── App.component.test.tsx           1 test — smoke
├── LoginScreen.component.test.tsx   7 tests
├── RegisterScreen.component.test.tsx 11 tests — modal flow
├── CountryPickerModal.component.test.tsx  14 tests — modal component
├── HomeScreen.component.test.tsx    5 tests
├── ProfileScreen.component.test.tsx  8 tests
└── SettingsScreen.component.test.tsx 7 tests

e2e/                                5 test files (Detox)
├── login.e2e.test.ts
├── register.e2e.test.ts
├── home.e2e.test.ts
├── profile.e2e.test.ts
└── settings.e2e.test.ts

__mocks__/                          7 native module mocks
├── @react-native-async-storage/async-storage.js
├── @react-native-google-signin/google-signin.js
├── react-native-config.js
├── react-native-gesture-handler.js
├── react-native-image-picker.js
├── react-native-mmkv.js
└── react-native-sqlite-storage.js
```

---

## Storage Backends

| Backend | Speed | Encryption | Cloud | Best for |
|---|---|---|---|---|
| **AsyncStorage** | Baseline | No | No | Simple local storage |
| **MMKV** | ~30x faster | Optional | No | High-performance local |
| **Google Drive** | Network | AES-256 | Yes | Cross-device sync |
| **Local Database** | Fast | No | No | Structured queries |

Selectable on first launch via `StorageSelectionScreen`. See [GOOGLE_DRIVE_INTEGRATION.md](GOOGLE_DRIVE_INTEGRATION.md) for cloud setup.

---

## Navigation Flow

```
App Start
  └─ StorageSelection ──── Login ──── Home ──┬── Profile (with CountryPickerModal)
                           │                   ├── Settings
                           └── Register        └── SecurityMenu ──┬── SecureStorage
                                (with CountryPickerModal)        ├── Biometric
                                                                 ├── Encryption
                                                                 ├── InputSanitization
                                                                 ├── SSLPinning
                                                                 └── DeviceSecurity
```

---

## Localization

| Language | Code | RTL |
|---|---|---|
| English | `en` | No |
| Hindi | `hi` | No |
| Odia | `or` | No |
| Marathi | `mr` | No |
| Tamil | `ta` | No |
| Urdu | `ur` | Yes |
| Arabic | `ar` | Yes |

English (`strings.ts`) is the single source of truth. RTL languages trigger `I18nManager.forceRTL()` + reload.

---

## Related Resources

- [Main README](../README.md) — Setup, run, and test commands
- [package.json](../package.json) — Dependencies and npm scripts
- [jest.config.js](../jest.config.js) — Jest configuration
- [.detoxrc.json](../.detoxrc.json) — Detox E2E configuration
