# RNTDDNirApp — React Native App

A full-featured React Native application (v0.85.3, New Architecture) with authentication, user profiles, localization (7 languages with RTL support), and a REST Countries API integration.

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

### Current test suites (65+ tests, 10 suites)

| Suite | File |
|---|---|
| App smoke test | `__tests__/App.component.test.tsx` |
| Storage adapter | `__tests__/storageAdapter.unit.test.ts` |
| Storage context | `__tests__/StorageContext.unit.test.tsx` |
| Storage selection | `__tests__/StorageSelectionScreen.component.test.tsx` |
| Countries API | `__tests__/countriesApi.integration.test.ts` |
| Announcement API | `__tests__/announcementApi.integration.test.ts` |
| Language context | `__tests__/LanguageContext.unit.test.tsx` |
| Localization | `__tests__/localization.unit.test.ts` |
| Login screen | `__tests__/LoginScreen.component.test.tsx` |
| Profile screen | `__tests__/ProfileScreen.component.test.tsx` |
| Register screen | `__tests__/RegisterScreen.component.test.tsx` |
| Settings screen | `__tests__/SettingsScreen.component.test.tsx` |
| Home screen | `__tests__/HomeScreen.component.test.tsx` |
| User storage | `__tests__/userStorage.unit.test.ts` |
| RTL utils | `__tests__/rtl.unit.test.ts` |
| Calling codes | `__tests__/callingCodes.unit.test.ts` |
| AsyncStorage mock | `__tests__/asyncStorage.mock.test.ts` |
| useLanguage mock | `__tests__/useLanguage.mock.test.ts` |
| useCountries hook | `__tests__/useCountries.integration.test.tsx` |

---

## App Architecture

### Technology Stack

| Layer | Library |
|---|---|
| Framework | React Native 0.85.3, React 19 |
| Language | TypeScript |
| Navigation | `@react-navigation/native-stack` |
| Persistence | `@react-native-async-storage/async-storage` |
| Image picker | `react-native-image-picker` |
| API calls | Native `fetch` with `AbortController` |
| Testing | Jest + `@testing-library/react-native` + MSW v2 |

### Directory Structure

```
src/
├── api/           # REST API clients (countriesApi.ts, announcementApi.ts)
├── context/       # React contexts (LanguageContext)
├── data/          # Static data (callingCodes.ts — 32 country dial codes)
├── hooks/         # Custom hooks (useCountries)
├── localization/  # Translation strings for 7 languages + LanguageCode types
│   └── translations/  # en, hi, or, mr, ta, ur, ar
├── navigation/    # AppNavigator (NativeStack, 6 screens)
├── screens/       # StorageSelectionScreen, LoginScreen, RegisterScreen,
│                  # HomeScreen, SettingsScreen, ProfileScreen
├── storage/       # StorageAdapter interface + 4 backend adapters
│   ├── StorageAdapter.ts       # Unified interface
│   ├── StorageContext.tsx       # React Context providing the active adapter
│   ├── userStorage.ts          # User CRUD via the active adapter
│   └── adapters/
│       ├── asyncStorageAdapter.ts
│       ├── mmkvAdapter.ts
│       ├── googleDriveAdapter.ts
│       └── localDatabaseAdapter.ts
└── utils/         # rtl.ts (RTL layout helpers)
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
