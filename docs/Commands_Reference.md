# Commands Reference

All commands are run from the **project root** unless noted otherwise.  
Prefix any `npm run` command with `npm run` or swap it for `yarn` if you use Yarn.

---

## Table of Contents

1. [Dev Servers](#1-dev-servers)
2. [Run on Device / Simulator](#2-run-on-device--simulator)
3. [Testing](#3-testing)
4. [Linting & Type Checking](#4-linting--type-checking)
5. [iOS Build & Distribution](#5-ios-build--distribution)
6. [Android Build & Distribution](#6-android-build--distribution)
7. [Environment](#7-environment)
8. [Cleaning](#8-cleaning)
9. [EAS (Expo Application Services)](#9-eas-expo-application-services)
10. [Raw CLI Commands (no npm run)](#10-raw-cli-commands-no-npm-run)

---

## 1. Dev Servers

| Command | What it does |
|---|---|
| `npm start` | Start Metro bundler (JS dev server on port 8081) |
| `npm run start:reset` | Start Metro and clear its JS bundle cache first |

> **When to use `start:reset`:** after changing `babel.config.js`, adding a new native library, or when Metro shows stale module errors.

---

## 2. Run on Device / Simulator

### iOS

| Command | What it does |
|---|---|
| `npm run ios` | Build and run on the default iOS simulator |
| `npm run ios -- --simulator="iPhone 17 Pro"` | Run on a specific simulator by name |
| `npm run ios -- --device` | Run on a physically connected iPhone (must be trusted) |
| `npm run ios -- --configuration Release` | Build in Release mode (no dev tools, faster) |

**List available simulators:**
```sh
xcrun simctl list devices available
```

**Boot a specific simulator:**
```sh
xcrun simctl boot <UDID>
open -a Simulator
```

### Android

| Command | What it does |
|---|---|
| `npm run android` | Build and run on a connected Android device or running emulator |
| `npm run android -- --deviceId <id>` | Target a specific device by its ADB ID |
| `npm run android -- --mode release` | Build in Release mode |

**List connected Android devices:**
```sh
adb devices
```

**Start an Android emulator:**
```sh
emulator -list-avds                   # list available AVDs
emulator -avd <avd-name>             # launch an AVD
```

---

## 3. Testing

| Command | What it does |
|---|---|
| `npm test` | Run full test suite once |
| `npm run test:watch` | Run tests in interactive watch mode (re-runs on file save) |
| `npm run test:coverage` | Run tests and generate coverage report in `/coverage` |
| `npm run test:ci` | Run tests for CI — no interactivity, forced exit, serial |
| `npm run test:file -- LoginScreen` | Run only tests matching a filename pattern |

**Run a single test file:**
```sh
npx jest __tests__/HomeScreen.test.tsx
```

**Run a single test by name:**
```sh
npx jest --testNamePattern="shows the announcement modal"
```

**Run with verbose output:**
```sh
npx jest --verbose
```

**Show coverage for a specific file:**
```sh
npx jest --coverage --collectCoverageFrom="src/api/announcementApi.ts"
```

> **CI flag explained:** `--ci` disables interactive mode, `--forceExit` closes Jest after all tests finish (prevents hanging), `--runInBand` runs tests serially (avoids port conflicts in shared CI environments).

---

## 4. Linting & Type Checking

| Command | What it does |
|---|---|
| `npm run lint` | Check all `.ts` / `.tsx` files for ESLint errors |
| `npm run lint:fix` | Check and auto-fix fixable ESLint errors |
| `npm run ts:check` | Run TypeScript compiler in check-only mode (no output files) |

**Lint a single file:**
```sh
npx eslint src/screens/HomeScreen.tsx
```

**Check types in a single file:**
```sh
npx tsc --noEmit --file src/screens/HomeScreen.tsx
```

> Run `npm run lint && npm run ts:check` before every commit to catch errors early.

---

## 5. iOS Build & Distribution

### CocoaPods (native dependencies)

| Command | What it does |
|---|---|
| `npm run pods` | Install iOS native dependencies (`pod install`) |
| `npm run pods:update` | Update all pods to their latest allowed versions |

**When to run `npm run pods`:**
- After `npm install` adds a native library
- After any change to `ios/Podfile`
- After `react-native upgrade`

**Update a single pod:**
```sh
cd ios && pod update <PodName>
```

### Xcode Builds

| Command | What it does |
|---|---|
| `npm run build:ios:debug` | Build a debug `.app` for simulator |
| `npm run build:ios:release` | Build a release `.app` signed for device/distribution |

**Build IPA via xcodebuild (command line):**
```sh
cd ios
xcodebuild -workspace RNTDDNirApp.xcworkspace \
           -scheme RNTDDNirApp \
           -configuration Release \
           -archivePath build/RNTDDNirApp.xcarchive \
           archive

xcodebuild -exportArchive \
           -archivePath build/RNTDDNirApp.xcarchive \
           -exportOptionsPlist ExportOptions.plist \
           -exportPath build/ipa
```

**Open the project in Xcode:**
```sh
open ios/RNTDDNirApp.xcworkspace
```

> Always open `.xcworkspace` — never `.xcodeproj` — when CocoaPods is in use.

---

## 6. Android Build & Distribution

| Command | What it does |
|---|---|
| `npm run build:android:debug` | Build a debug APK → `android/app/build/outputs/apk/debug/` |
| `npm run build:android:release` | Build a release APK (requires keystore) |
| `npm run build:android:bundle` | Build a release AAB for Google Play submission |

**Install APK directly on a device:**
```sh
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

**Run Gradle tasks directly:**
```sh
cd android
./gradlew tasks                  # list all available tasks
./gradlew assembleDebug          # debug APK
./gradlew assembleRelease        # release APK
./gradlew bundleRelease          # release AAB (for Play Store)
./gradlew dependencies           # list all dependencies
./gradlew signingReport          # show keystore fingerprints
```

**Check Gradle wrapper version:**
```sh
cd android && ./gradlew --version
```

---

## 7. Environment

| Command | What it does |
|---|---|
| `npm run sync-env` | Read `.env` and regenerate `ios/env.xcconfig` with the current `IOS_BUNDLE_ID` |

**Workflow when changing bundle ID or API URL:**
```sh
# 1. Edit .env
nano .env

# 2. Sync native files
npm run sync-env

# 3. Rebuild
npm run ios
```

**Variables in `.env`:**

| Variable | Used by | Example value |
|---|---|---|
| `IOS_BUNDLE_ID` | Xcode build (`ios/env.xcconfig`) | `io.ml.tdd` |
| `ANDROID_APP_ID` | Gradle `applicationId` | `com.rntddnirapp` |
| `APP_ENV` | JS code (`Config.APP_ENV`) | `development` |
| `ANNOUNCEMENT_API_URL` | `announcementApi.ts` | `https://api.example.com/v1/announcement` |
| `COUNTRIES_API_URL` | `countriesApi.ts` | `https://restcountries.com/v3.1/all` |

**Access any `.env` variable in JS:**
```ts
import Config from 'react-native-config';
const url = Config.ANNOUNCEMENT_API_URL;
const env = Config.APP_ENV;
```

---

## 8. Cleaning

Use these when you have mysterious build failures, stale caches, or after renaming files.

| Command | What it does |
|---|---|
| `npm run clean:metro` | Delete Metro's JS bundle cache from the temp folder |
| `npm run clean:ios` | Run `xcodebuild clean` to remove the iOS build folder |
| `npm run clean:android` | Run `./gradlew clean` to remove Android build outputs |
| `npm run clean:all` | All three above in sequence |

**Nuclear reset (when all else fails):**
```sh
# 1. Kill all running servers
pkill -f "react-native" && pkill -f metro

# 2. Clear caches
npm run clean:all
watchman watch-del-all

# 3. Delete and reinstall node_modules
rm -rf node_modules && npm install

# 4. Reinstall iOS pods
npm run pods

# 5. Restart fresh
npm start
```

**Clear Xcode DerivedData:**
```sh
rm -rf ~/Library/Developer/Xcode/DerivedData
```

**Reset Android Gradle cache:**
```sh
rm -rf ~/.gradle/caches
```

---

## 9. EAS (Expo Application Services)

EAS is Expo's cloud build and submission service. Use this if you want to build without a local Mac/Xcode setup.

> **Prerequisite:** `npm install -g eas-cli && eas login`

| Command | What it does |
|---|---|
| `npm run eas:build:ios` | Trigger a cloud iOS build |
| `npm run eas:build:android` | Trigger a cloud Android build |
| `npm run eas:submit:ios` | Submit the last iOS build to App Store Connect |
| `npm run eas:submit:android` | Submit the last Android build to Google Play |

**First-time setup:**
```sh
eas init                          # link project to Expo account
eas build:configure               # generate eas.json
```

**Build for TestFlight:**
```sh
eas build --platform ios --profile preview
eas submit --platform ios --latest
```

**Build status:**
```sh
eas build:list                    # list recent builds
eas build:view <build-id>        # view a specific build
```

---

## 10. Raw CLI Commands (no npm run)

These are direct CLI commands useful during development, debugging, and CI.

### Metro / Bundler

```sh
# Create a production JS bundle (no Metro server needed)
npx react-native bundle \
  --platform ios \
  --dev false \
  --entry-file index.js \
  --bundle-output ios/main.jsbundle \
  --assets-dest ios

# Check Metro config
npx react-native config
```

### React Native Doctor

```sh
# Check your development environment for issues
npx react-native doctor
```

### Simulator Management (iOS)

```sh
xcrun simctl list devices available          # list simulators
xcrun simctl boot <UDID>                     # boot simulator
xcrun simctl install booted <path/to.app>   # install app
xcrun simctl launch booted io.ml.tdd        # launch app by bundle ID
xcrun simctl shutdown all                   # shut down all simulators
xcrun simctl erase <UDID>                   # factory reset a simulator
```

### ADB (Android)

```sh
adb devices                                 # list connected devices
adb logcat                                  # stream device logs
adb logcat -s ReactNativeJS                 # JS-only logs
adb reverse tcp:8081 tcp:8081              # forward Metro port to device
adb shell am start -n com.rntddnirapp/.MainActivity  # launch app
adb uninstall com.rntddnirapp              # uninstall app
adb shell pm clear com.rntddnirapp        # clear app data
```

### Watchman

```sh
watchman watch-del-all                      # clear all watches (fixes stale cache)
watchman watch-project .                   # watch current project
watchman watch-list                         # list active watches
```

### TypeScript

```sh
npx tsc --noEmit                            # type check only (no build)
npx tsc --noEmit --watch                   # type check in watch mode
```

### Git Hooks (automation)

Add these to `.husky/pre-commit` to enforce quality on every commit:
```sh
npm run lint:fix
npm run ts:check
npm run test:ci
```

**Setup Husky:**
```sh
npm install --save-dev husky
npx husky init
echo "npm run lint && npm run ts:check" > .husky/pre-commit
```

---

## Quick Reference Card

```
START          npm start                  Metro bundler
RUN iOS        npm run ios                Default simulator
RUN ANDROID    npm run android            Connected device/emulator
TEST           npm test                   Full suite
TEST WATCH     npm run test:watch         Interactive
COVERAGE       npm run test:coverage      With report
LINT           npm run lint               Check
LINT FIX       npm run lint:fix           Check + auto-fix
TYPE CHECK     npm run ts:check           TypeScript only
PODS           npm run pods               iOS dependencies
SYNC ENV       npm run sync-env           Apply .env to native
CLEAN ALL      npm run clean:all          Clear all caches
```
