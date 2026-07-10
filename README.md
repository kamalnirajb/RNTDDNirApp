# RNTDDNirApp — React Native App

A full-featured React Native application (v0.86, New Architecture) with authentication, user profiles, localization (7 languages with RTL support), pluggable storage backends (AsyncStorage, MMKV, Google Drive, SQLite), and a security training module.

---

## Prerequisites

- **Node.js** 23+ (use `nvm use 23`)
- **Xcode** 15+ with iOS Simulator (macOS only)
- **Android Studio** with an AVD configured, or a physical device
- **Ruby / Bundler** (for CocoaPods on iOS)
- **CocoaPods** (installed via Bundler)

---

## Installation

```sh
nvm use 23
npm install
```

### iOS — install native dependencies

```sh
bundle install          # first time only, installs CocoaPods
bundle exec pod install # run again after any native dependency change
```

---

## Running the App

### iOS Simulator

```sh
npm run ios
```

To target a specific simulator:

```sh
npm run ios -- --simulator="iPhone 16 Pro"
```

### Android Emulator / Device

Start an AVD from Android Studio first, then:

```sh
npm run android
```

### Web

React Native CLI does not support web out of the box. Web support requires `react-native-web` and a bundler such as Webpack or Vite. It is not configured in this project.

---

## Running Tests

### All tests

```sh
npx jest --no-coverage
```

### Single test file

```sh
npx jest __tests__/LoginScreen.test.tsx
```

### With coverage report

```sh
npx jest --coverage
```

### Watch mode

```sh
npx jest --watch
```

### Current test suites (19 suites, 164 tests)

| Level | Suite | File |
|---|---|---|
| Unit | Storage adapter | `__tests__/storageAdapter.unit.test.ts` |
| Unit | Storage context | `__tests__/StorageContext.unit.test.tsx` |
| Unit | User storage | `__tests__/userStorage.unit.test.ts` |
| Unit | Language context | `__tests__/LanguageContext.unit.test.tsx` |
| Unit | Localization | `__tests__/localization.unit.test.ts` |
| Unit | RTL utils | `__tests__/rtl.unit.test.ts` |
| Unit | Calling codes | `__tests__/callingCodes.unit.test.ts` |
| Integration | Countries API | `__tests__/countriesApi.integration.test.ts` |
| Integration | Announcement API | `__tests__/announcementApi.integration.test.ts` |
| Integration | useCountries hook | `__tests__/useCountries.integration.test.tsx` |
| Component | App smoke | `__tests__/App.component.test.tsx` |
| Component | Login screen | `__tests__/LoginScreen.component.test.tsx` |
| Component | Register screen | `__tests__/RegisterScreen.component.test.tsx` |
| Component | Home screen | `__tests__/HomeScreen.component.test.tsx` |
| Component | Profile screen | `__tests__/ProfileScreen.component.test.tsx` |
| Component | Settings screen | `__tests__/SettingsScreen.component.test.tsx` |
| Component | Storage selection | `__tests__/StorageSelectionScreen.component.test.tsx` |
| Mock | AsyncStorage mock | `__tests__/asyncStorage.mock.test.ts` |
| Mock | useLanguage mock | `__tests__/useLanguage.mock.test.ts` |

See [docs/Test_Levels_Training_Guide.md](docs/Test_Levels_Training_Guide.md) for the 5-level Testing Trophy breakdown.

---

## App Architecture

### Technology Stack

| Layer | Library |
|---|---|
| Framework | React Native 0.86, React 19 |
| Language | TypeScript |
| Navigation | `@react-navigation/native-stack` (7 screens + 7 security demos) |
| Persistence | Pluggable: AsyncStorage / MMKV / Google Drive / SQLite |
| Image picker | `react-native-image-picker` |
| Encryption | `crypto-js` (AES-256 for Google Drive adapter) |
| API calls | Native `fetch` with `AbortController` |
| Testing | Jest + `@testing-library/react-native` + MSW v2 |
| E2E Testing | Detox |

### Directory Structure

```
src/
├── api/              REST API clients (countriesApi, announcementApi)
├── components/       Shared components (reserved)
├── context/          React contexts (LanguageContext)
├── data/             Static data (callingCodes — 32 country dial codes)
├── hooks/            Custom hooks (useCountries)
├── localization/     i18n strings for 7 languages + type definitions
│   └── translations/ en, hi, or, mr, ta, ur, ar
├── navigation/       AppNavigator (NativeStack, 14 routes)
├── screens/          App screens
│   ├── StorageSelectionScreen   First-run storage backend picker
│   ├── LoginScreen              Authentication
│   ├── RegisterScreen           Account creation
│   ├── HomeScreen               Dashboard with user info
│   ├── ProfileScreen            Edit profile, photo, address
│   ├── SettingsScreen           Language, logout
│   └── security/                Security training demos (7 screens)
│       ├── SecurityMenuScreen
│       ├── SecureStorageScreen
│       ├── BiometricScreen
│       ├── EncryptionScreen
│       ├── InputSanitizationScreen
│       ├── SSLPinningScreen
│       └── DeviceSecurityScreen
├── storage/          Pluggable storage layer
│   ├── StorageAdapter.ts        Unified interface (8 methods)
│   ├── StorageContext.tsx        React Context + useStorage() hook
│   ├── userStorage.ts           User CRUD + useUserStorage() hook
│   └── adapters/                4 backend adapters
│       ├── asyncStorageAdapter.ts
│       ├── mmkvAdapter.ts
│       ├── googleDriveAdapter.ts
│       └── localDatabaseAdapter.ts
└── utils/            RTL layout helpers
```

### Data Model

```ts
interface User {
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
```

Users are stored in the active storage backend under the key `user_<username>`. Login count is incremented on each successful login.

### Storage Backends

The app supports four storage backends, selectable on first launch:

| Backend | Speed | Encryption | Cloud Sync | Best For |
|---|---|---|---|---|
| **AsyncStorage** | Baseline | No | No | Simple local storage |
| **MMKV** | ~30x faster | Yes (optional) | No | High-performance local |
| **Google Drive** | Network-dependent | AES-256 | Yes | Cross-device sync |
| **Local Database** | Fast | No | No | Structured queries |

See [docs/GOOGLE_DRIVE_INTEGRATION.md](docs/GOOGLE_DRIVE_INTEGRATION.md) for Google Drive setup instructions.

### Localization

Supported languages and their locale codes:

| Language | Code | RTL |
|---|---|---|
| English | `en` | No |
| Hindi | `hi` | No |
| Odia | `or` | No |
| Marathi | `mr` | No |
| Tamil | `ta` | No |
| Urdu | `ur` | Yes |
| Arabic | `ar` | Yes |

`src/localization/strings.ts` is the English single source of truth. All other translation files must match its shape (`TranslationMap` type). Language preference is persisted to AsyncStorage (`language_preference`). RTL languages trigger `I18nManager.forceRTL()` + a JS reload.

---

## Navigation & Auth Flow

```mermaid
flowchart TD
    A([App Start]) --> S[Storage Selection]
    S -->|Select backend| B[Login Screen]
    B -->|Register link| C[Register Screen]
    C -->|Sign In link / back| B
    B -->|Login success\nnavigation.reset| D[Home Screen]
    D -->|Profile icon| E[Profile Screen]
    E -->|Save / Back| D
    D -->|Settings icon| F[Settings Screen]
    F -->|Back| D
    F -->|Logout\nnavigation.reset| B
```

### Navigation Animation Rules

| Transition | Animation |
|---|---|
| Push any screen | `slide_from_right` (left-to-right enter) |
| Back / pop | `slide_from_left` (right-to-left enter of previous screen) |
| Login → Home (reset) | `slide_from_right` |
| Logout → Login (reset) | `slide_from_left` |
| Login & Home root screens | `gestureEnabled: false` (no swipe back) |

---

## Data & API Flow

```mermaid
sequenceDiagram
    participant User
    participant RegisterScreen
    participant useCountries
    participant CountriesAPI as REST Countries API
    participant AsyncStorage

    User->>RegisterScreen: Types country name
    RegisterScreen->>useCountries: calls hook on mount
    useCountries->>CountriesAPI: GET /v3.1/all?fields=name,cca2
    CountriesAPI-->>useCountries: [{name, cca2}, ...]
    useCountries-->>RegisterScreen: {countries, loading}
    RegisterScreen-->>User: Dropdown with filtered results

    User->>RegisterScreen: Submits form
    RegisterScreen->>AsyncStorage: saveUser(user)
    AsyncStorage-->>RegisterScreen: OK
    RegisterScreen-->>User: "Account created" success

    User->>LoginScreen: Enters credentials
    LoginScreen->>AsyncStorage: getUser(username)
    AsyncStorage-->>LoginScreen: User record
    LoginScreen->>AsyncStorage: saveUser({...user, loginCount: +1})
    LoginScreen-->>User: Navigate to Home (reset stack)
```

---

## Profile Screen Flow

```mermaid
flowchart LR
    P[Profile Screen] -->|Tap avatar| Picker{Alert}
    Picker -->|Camera| Camera[launchCamera]
    Picker -->|Photo Library| Gallery[launchImageLibrary]
    Picker -->|Files| Files[launchImageLibrary]
    Camera & Gallery & Files -->|uri| State[profileImage state]
    State -->|Save button| Storage[(AsyncStorage)]
    Storage -->|useFocusEffect on return| Home[Home Screen\nshows updated avatar]
```

---

## Troubleshooting

**Pod install fails with arch warning (Apple Silicon)**

```sh
env /usr/bin/arch -arm64 /bin/bash --login -c "bundle exec pod install"
```

**Metro cache issues**

```sh
npm start -- --reset-cache
```

**Android build fails — clean**

```sh
cd android && ./gradlew clean && cd ..
npm run android
```
