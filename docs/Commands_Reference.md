# Commands Reference

All commands are run from the **project root** unless noted otherwise.  
Prefix any `npm run` command with `npm run` or swap it for `yarn` if you use Yarn.

**Platform notation:**

| Icon | Platform |
|------|----------|
| 🍎 | macOS only |
| 🪟 | Windows only (PowerShell unless noted) |
| 🐧 | Linux only |
| ✅ | All platforms |

---

## Table of Contents

1. [Dev Servers](#1-dev-servers)
2. [Run on Device / Simulator](#2-run-on-device--simulator)
3. [Device & Simulator Management](#3-device--simulator-management)
4. [Testing](#4-testing)
5. [Linting & Type Checking](#5-linting--type-checking)
6. [iOS Build & Distribution](#6-ios-build--distribution)
7. [Android Build & Distribution](#7-android-build--distribution)
8. [Code Signing & Certificates](#8-code-signing--certificates)
9. [Environment](#9-environment)
10. [Cleaning](#10-cleaning)
11. [Troubleshooting](#11-troubleshooting)
12. [EAS (Expo Application Services)](#12-eas-expo-application-services)
13. [Performance & Profiling](#13-performance--profiling)
14. [Debugging & Logs](#14-debugging--logs)
15. [Raw CLI Commands (no npm run)](#15-raw-cli-commands-no-npm-run)

---

## 1. Dev Servers

| 🍎✅ Command | What it does |
|---|---|
| `npm start` | Start Metro bundler (JS dev server on port 8081) |
| `npm run start:reset` | Start Metro and clear its JS bundle cache first |
| `npm start -- --port 8082` | Start Metro on a custom port if 8081 is taken |

> **When to use `start:reset`:** after changing `babel.config.js`, adding a new native library, or when Metro shows stale module errors.

**Check if port 8081 is in use:**
```sh
🍎 lsof -i :8081
🪟 netstat -ano | findstr :8081
🪟 Get-NetTCPConnection -LocalPort 8081
```

**Kill process on port 8081:**
```sh
🍎 lsof -ti :8081 | xargs kill
🪟 taskkill /PID <PID> /F
```

**Generate a production JS bundle (no Metro server needed):**
```sh
🍎 npx react-native bundle --platform ios --dev false --entry-file index.js --bundle-output ios/main.jsbundle --assets-dest ios
✅ npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res
```

**Metro bundle flags explained:**

| Flag | Purpose |
|---|---|
| `--platform` | `ios` or `android` |
| `--dev false` | Minifies output, disables `__DEV__`, strips `console.log` |
| `--entry-file` | Root JS file (usually `index.js`) |
| `--bundle-output` | Where to write the bundle file |
| `--assets-dest` | Where to copy image/font assets |
| `--sourcemap-output` | Write source map for crash symbolication |

---

## 2. Run on Device / Simulator

### iOS

| 🍎 Command | What it does |
|---|---|
| `npm run ios` | Build and run on the default iOS simulator |
| `npm run ios -- --simulator "iPhone 16 Pro"` | Run on a specific simulator by name |
| `npm run ios:device` | Run on a physically connected iPhone (must be trusted) |
| `npm run ios -- --configuration Release` | Build in Release mode (no dev tools, faster) |
| `npm run ios -- --udid <UDID>` | Run on a specific simulator by UDID |

### Android

| ✅ Command | What it does |
|---|---|
| `npm run android` | Build and run on a connected Android device or running emulator |
| `npm run android -- --deviceId <id>` | Target a specific device by its ADB ID |
| `npm run android:device` | Launch on a specific device |
| `npm run android -- --mode release` | Build in Release mode |
| `npm run android -- --deviceId all` | Run on all connected devices |

---

## 3. Device & Simulator Management

### iOS Simulator

```sh
# 🍎 List all available simulators
xcrun simctl list devices
xcrun simctl list devices available

# 🍎 Boot a simulator
xcrun simctl boot "iPhone 16 Pro"
xcrun simctl boot <UDID>

# 🍎 Open Simulator app
open -a Simulator

# 🍎 Shutdown a simulator
xcrun simctl shutdown "iPhone 16 Pro"
xcrun simctl shutdown all

# 🍎 Erase / factory reset a simulator
xcrun simctl erase "iPhone 16 Pro"
xcrun simctl erase all

# 🍎 Install an app on simulator
xcrun simctl install booted path/to/App.app

# 🍎 Uninstall an app from simulator
xcrun simctl uninstall booted com.yourcompany.appname

# 🍎 Launch app by bundle ID
xcrun simctl launch booted com.yourcompany.appname

# 🍎 Take screenshot of simulator
xcrun simctl io booted screenshot ~/Desktop/screenshot.png

# 🍎 Record video of simulator
xcrun simctl io booted recordVideo ~/Desktop/recording.mov

# 🍎 Open URL / deep link in simulator
xcrun simctl openurl booted "myapp://deep-link-path"

# 🍎 Trigger push notification on simulator (iOS 16+)
xcrun simctl push booted com.yourcompany.appname notification.json

# 🍎 Create a new simulator
xcrun simctl create "My iPhone 16" "iPhone 16" "iOS-18-0"
```

### Android Device (ADB)

```sh
# ✅ List connected devices
adb devices
adb devices -l

# ✅ Connect to device over Wi-Fi
adb tcpip 5555
adb connect 192.168.1.100:5555

# ✅ Disconnect Wi-Fi device
adb disconnect 192.168.1.100:5555

# ✅ Reboot device
adb reboot
adb reboot recovery
adb reboot bootloader

# ✅ Install APK
adb install app-release.apk
adb install -r app-release.apk        # reinstall (keep data)

# ✅ Install on specific device
adb -s emulator-5554 install app.apk

# ✅ Uninstall app
adb uninstall com.yourcompany.appname

# ✅ Push file to device
adb push localfile.txt /sdcard/

# ✅ Pull file from device
adb pull /sdcard/file.txt .

# ✅ Open shell on device
adb shell

# ✅ Stream device logs
adb logcat
adb logcat -s ReactNative             # React Native JS logs only
adb logcat | grep -i error

# ✅ Clear app data
adb shell pm clear com.yourcompany.appname

# ✅ Force-stop app
adb shell am force-stop com.yourcompany.appname

# ✅ Start app via adb
adb shell am start -n com.yourcompany.appname/.MainActivity

# ✅ Get device info
adb shell getprop ro.product.model
adb shell getprop ro.build.version.release

# ✅ Take screenshot
adb exec-out screencap -p > screenshot.png

# ✅ Record screen
adb shell screenrecord /sdcard/recording.mp4
adb pull /sdcard/recording.mp4

# ✅ Forward Metro port to device
adb reverse tcp:8081 tcp:8081
```

### Android Emulator

```sh
# ✅ List available AVDs
emulator -list-avds

# ✅ Start an emulator
emulator -avd Pixel_7_API_34

# ✅ Start emulator headless (no window, for CI)
emulator -avd Pixel_7_API_34 -no-window -no-audio

# ✅ Wipe emulator data on start
emulator -avd Pixel_7_API_34 -wipe-data

# ✅ Create AVD via avdmanager
avdmanager create avd -n "Pixel_7_API_34" -k "system-images;android-34;google_apis;x86_64"

# ✅ List AVDs
avdmanager list avd

# ✅ Delete AVD
avdmanager delete avd -n "Pixel_7_API_34"
```

---

## 4. Testing

### Unit, Integration & Component Tests (Jest)

| Command | What it does |
|---|---|
| `npm test` | Run full test suite once |
| `npm run test:watch` | Run tests in interactive watch mode (re-runs on file save) |
| `npm run test:coverage` | Run tests and generate coverage report in `/coverage` |
| `npm run test:ci` | Run tests for CI — no interactivity, forced exit, serial |
| `npm run test:unit` | Run only `*.unit.test.*` files |
| `npm run test:integration` | Run only `*.integration.test.*` files |
| `npm run test:component` | Run only `*.component.test.*` files |
| `npm run test:mock` | Run only `*.mock.test.*` files |
| `npm run test:file -- LoginScreen` | Run only tests matching a filename pattern |

> **CI flag explained:** `--ci` disables interactive mode, `--forceExit` closes Jest after all tests finish (prevents hanging), `--runInBand` runs tests serially (avoids port conflicts in shared CI environments).

**Run a single test file:**
```sh
✅ npx jest __tests__/HomeScreen.test.tsx
```

**Run a single test by name:**
```sh
✅ npx jest -t "shows the announcement modal"
✅ npx jest --testNamePattern="navigates to Home"
```

**Run with verbose output:**
```sh
✅ npx jest --verbose
```

**Update snapshots:**
```sh
✅ npx jest --updateSnapshot
✅ npx jest -u
```

**Coverage for a specific file:**
```sh
✅ npx jest --coverage --collectCoverageFrom="src/api/announcementApi.ts"
```

**Jest flags at a glance:**

| Flag | Purpose |
|---|---|
| `--watch` | Re-run on file changes |
| `--watchAll` | Watch all files, not just changed |
| `--no-coverage` | Skip coverage (faster runs) |
| `--bail` | Stop after first failure |
| `--bail=3` | Stop after 3 failures |
| `--onlyFailures` | Run only failed tests from last run |
| `--maxWorkers=2` | Limit parallel workers |
| `--forceExit` | Exit after tests complete (CI) |
| `--clearCache` | Clear Jest cache |
| `--logHeapUsage` | Show memory usage per test |
| `--passWithNoTests` | Pass even if no tests found |

### E2E Tests (Detox)

| Command | What it does |
|---|---|
| `npm run e2e:build` | Build Detox for iOS debug |
| `npm run test:e2e` | Run Detox E2E tests on iOS |
| `npm run e2e:android:build` | Build Detox for Android debug |
| `npm run e2e:android` | Run Detox E2E tests on Android |

---

## 5. Linting & Type Checking

| Command | What it does |
|---|---|
| `npm run lint` | Check all `.ts` / `.tsx` files for ESLint errors |
| `npm run lint:fix` | Check and auto-fix fixable ESLint errors |
| `npm run ts:check` | Run TypeScript compiler in check-only mode (no output files) |

**Lint a single file:**
```sh
✅ npx eslint src/screens/HomeScreen.tsx
```

**Check types in a single file:**
```sh
✅ npx tsc --noEmit --file src/screens/HomeScreen.tsx
```

> Run `npm run lint && npm run ts:check` before every commit to catch errors early.

---

## 6. iOS Build & Distribution

### CocoaPods (native dependencies)

| 🍎 Command | What it does |
|---|---|
| `npm run pods` | Install iOS native dependencies (`pod install`) |
| `npm run pods:update` | Update all pods to their latest allowed versions |

**When to run `npm run pods`:**
- After `npm install` adds a native library
- After any change to `ios/Podfile`
- After `react-native upgrade`

**Update a single pod:**
```sh
🍎 cd ios && pod update <PodName>
```

**Pod troubleshooting:**
```sh
🍎 bundle exec pod install --repo-update     # update spec repos too
🍎 bundle exec pod deintegrate                # nuclear clean + reinstall
🍎 bundle exec pod install
🍎 arch -arm64 pod install                    # Apple Silicon fix
```

### Xcode Builds

| 🍎 Command | What it does |
|---|---|
| `npm run build:ios:debug` | Build a debug `.app` for simulator |
| `npm run build:ios:release` | Build a release `.app` signed for device/distribution |

**Build via xcodebuild (command line):**
```sh
🍎 cd ios

# Archive for distribution
xcodebuild archive \
  -workspace RNTDDNirApp.xcworkspace \
  -scheme RNTDDNirApp \
  -configuration Release \
  -archivePath build/RNTDDNirApp.xcarchive

# Export IPA from archive
xcodebuild -exportArchive \
  -archivePath build/RNTDDNirApp.xcarchive \
  -exportOptionsPlist ExportOptions.plist \
  -exportPath build/ipa
```

**List available schemes and SDKs:**
```sh
🍎 xcodebuild -list -workspace ios/RNTDDNirApp.xcworkspace
🍎 xcodebuild -showsdks
```

**Open the project in Xcode:**
```sh
🍎 open ios/RNTDDNirApp.xcworkspace
```

> Always open `.xcworkspace` — never `.xcodeproj` — when CocoaPods is in use.

**ExportOptions.plist — method values:**

| Method | Use case |
|---|---|
| `app-store` | Upload to App Store Connect |
| `ad-hoc` | Install on registered devices |
| `development` | Development devices only |
| `enterprise` | Enterprise distribution |

---

## 7. Android Build & Distribution

| ✅ Command | What it does |
|---|---|
| `npm run build:android:debug` | Build a debug APK → `android/app/build/outputs/apk/debug/` |
| `npm run build:android:release` | Build a release APK (requires keystore) |
| `npm run build:android:bundle` | Build a release AAB for Google Play submission |

**Install APK directly on a device:**
```sh
✅ adb install android/app/build/outputs/apk/debug/app-debug.apk
```

**Run Gradle tasks directly (from `android/`):**
```sh
✅ ./gradlew tasks                  # list all available tasks
✅ ./gradlew assembleDebug          # debug APK
✅ ./gradlew assembleRelease        # release APK
✅ ./gradlew bundleRelease          # release AAB (for Play Store)
✅ ./gradlew bundleDebug            # debug AAB
✅ ./gradlew installDebug           # install debug APK to device
✅ ./gradlew installRelease         # install release APK to device
✅ ./gradlew dependencies           # list all dependencies
✅ ./gradlew signingReport          # show keystore fingerprints
✅ ./gradlew clean assembleRelease  # clean and rebuild
✅ ./gradlew test                   # run Android unit tests (Java/Kotlin)
✅ ./gradlew connectedAndroidTest   # run instrumented tests on device

# Build with specific variant (if flavors are configured)
✅ ./gradlew assembleStagingRelease
✅ ./gradlew bundleProductionRelease
```

**Check Gradle wrapper version:**
```sh
✅ cd android && ./gradlew --version
```

**APK output location:**
```
android/app/build/outputs/
├── apk/
│   ├── debug/app-debug.apk
│   └── release/app-release.apk
└── bundle/
    ├── debug/app-debug.aab
    └── release/app-release.aab
```

---

## 8. Code Signing & Certificates

### iOS Keychain & Certificates

```sh
# 🍎 List all keychains
security list-keychains

# 🍎 List certificates in login keychain
security find-identity -v -p codesigning

# 🍎 Import a .p12 certificate into keychain
security import MyCert.p12 -k ~/Library/Keychains/login.keychain-db -P "password" -T /usr/bin/codesign

# 🍎 Check certificate expiry
security find-certificate -a -c "Apple Distribution" -p | openssl x509 -noout -dates

# 🍎 Verify app is signed
codesign -dv --verbose=4 ./build/RNTDDNirApp.app

# 🍎 Verify IPA signature
codesign -dv ./build/ipa/RNTDDNirApp.ipa
```

### Android Keystore

```sh
# ✅ Generate a new keystore (one-time — never delete this)
keytool -genkey -v \
  -keystore android/app/release.keystore \
  -alias my-key-alias \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000

# ✅ List contents of a keystore
keytool -list -keystore android/app/release.keystore

# ✅ List with verbose details
keytool -list -v -keystore android/app/release.keystore

# ✅ Check certificate expiry
keytool -list -v -keystore android/app/release.keystore -alias my-key-alias

# ✅ Get SHA-1 fingerprint (needed for Google Maps, Firebase)
keytool -list -v -keystore android/app/release.keystore -alias my-key-alias | grep SHA1

# ✅ Get SHA-256 fingerprint
keytool -list -v -keystore android/app/release.keystore | grep SHA256

# ✅ Export certificate from keystore
keytool -exportcert -keystore android/app/release.keystore -alias my-key-alias -file release.cer

# ✅ Verify APK signature
apksigner verify --verbose android/app/build/outputs/apk/release/app-release.apk

# ✅ Sign APK manually (if unsigned)
apksigner sign --ks android/app/release.keystore --ks-key-alias my-key-alias app-unsigned.apk

# ✅ Align APK (required before manual signing)
zipalign -v 4 app-unsigned.apk app-aligned.apk
```

---

## 9. Environment

| Command | What it does |
|---|---|
| `npm run sync-env` | Read `.env` and regenerate native configs with current values |

**Workflow when changing bundle ID or API URL:**
```sh
# 1. Edit .env
nano .env

# 2. Sync native files
npm run sync-env

# 3. Rebuild
npm run ios        # or: npm run android
```

**Variables in `.env`:**

| Variable | Used by | Example value |
|---|---|---|
| `IOS_BUNDLE_ID` | Xcode build (`ios/env.xcconfig`) | `com.yourcompany.appname` |
| `ANDROID_APP_ID` | Gradle `applicationId` | `com.yourcompany.appname` |
| `APP_ENV` | JS code (`Config.APP_ENV`) | `development` |
| `ANNOUNCEMENT_API_URL` | `announcementApi.ts` | `https://api.example.com/v1/announcement` |
| `COUNTRIES_API_URL` | `countriesApi.ts` | `https://restcountries.com/v3.1/all` |
| `ANALYTICS_API_KEY` | Analytics service | *(set per environment)* |
| `PUSH_NOTIFICATION_KEY` | Push notifications | *(set per environment)* |
| `MAPS_API_KEY` | Maps integration | *(set per environment)* |

**Access any `.env` variable in JS:**
```ts
import Config from 'react-native-config';
const url = Config.ANNOUNCEMENT_API_URL;
const env = Config.APP_ENV;
```

---

## 10. Cleaning

Use these when you have mysterious build failures, stale caches, or after renaming files.

| Command | What it does |
|---|---|
| `npm run clean:metro` | Delete Metros JS bundle cache & watchman watches |
| `npm run clean:ios` | Run `xcodebuild clean` to remove the iOS build folder |
| `npm run clean:android` | Run `./gradlew clean` to remove Android build outputs |
| `npm run clean:all` | All three above in sequence |

**Clear Xcode DerivedData:**
```sh
🍎 rm -rf ~/Library/Developer/Xcode/DerivedData
```

**Reset Android Gradle caches:**
```sh
✅ rm -rf ~/.gradle/caches
🪟 Remove-Item -Recurse -Force $env:USERPROFILE\.gradle\caches
```

**Clear npm cache:**
```sh
✅ npm cache clean --force
```

**Clear Jest cache:**
```sh
✅ npx jest --clearCache
```

---

## 11. Troubleshooting

### Nuclear Reset (when all else fails)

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

### iOS-specific

```sh
# 🍎 Clean Xcode build folder
xcodebuild clean -workspace ios/RNTDDNirApp.xcworkspace -scheme RNTDDNirApp

# 🍎 Remove DerivedData
rm -rf ~/Library/Developer/Xcode/DerivedData

# 🍎 Remove all pods and reinstall
cd ios
rm -rf Pods Podfile.lock
bundle exec pod install
cd ..

# 🍎 Fix pod install on Apple Silicon
arch -arm64 pod install

# 🍎 Check CocoaPods environment
bundle exec pod env

# 🍎 Check device is trusted (Settings → General → VPN & Device Management → Trust)
ideviceinfo -u <UDID>       # install via: brew install libimobiledevice
```

### Android-specific

```sh
# ✅ Kill Gradle daemon
cd android && ./gradlew --stop

# ✅ Restart ADB server
adb kill-server
adb start-server

# ✅ Fix "device unauthorized"
adb kill-server && adb start-server && adb devices

# ✅ Reset Android emulator (wipe data)
emulator -avd Pixel_7_API_34 -wipe-data

# ✅ Check Android build tools version
sdkmanager --list | grep "build-tools"

# ✅ Fix duplicate resources error
cd android && ./gradlew clean && cd ..
rm -rf android/app/src/main/res/drawable-*
```

### React Native Doctor

```sh
# ✅ Check your development environment for issues
npx react-native doctor

# ✅ Fix issues automatically (where possible)
npx react-native doctor --fix
```

---

## 12. EAS (Expo Application Services)

EAS is Expo's cloud build and submission service. Use this to build without a local Mac/Xcode setup.

> **Prerequisite:** `npm install -g eas-cli && eas login`

### npm Scripts

| Command | What it does |
|---|---|
| `npm run eas:build:ios` | Trigger a cloud iOS build |
| `npm run eas:build:android` | Trigger a cloud Android build |
| `npm run eas:submit:ios` | Submit the last iOS build to App Store Connect |
| `npm run eas:submit:android` | Submit the last Android build to Google Play |

### Full EAS CLI

```sh
# ✅ Account management
eas login
eas whoami
eas logout

# ✅ Project setup
eas init                          # link project to Expo account
eas build:configure               # generate eas.json

# ✅ Build
eas build --platform ios
eas build --platform android
eas build --platform all --profile production
eas build --platform ios --profile preview

# ✅ Build locally (on your machine, not EAS cloud)
eas build --platform ios --local
eas build --platform android --local

# ✅ Build status
eas build:list
eas build:list --platform ios --limit 5
eas build:view <build-id>
eas build:cancel <build-id>
eas build:download --id <build-id>

# ✅ Submit to stores
eas submit --platform ios
eas submit --platform android
eas submit --platform ios --profile production

# ✅ Build and submit in one command
eas build --platform all --profile production --auto-submit

# ✅ Build for TestFlight
eas build --platform ios --profile preview
eas submit --platform ios --latest

# ✅ OTA JS updates
eas update --branch production --message "Fix login bug"
eas update --branch main --message "Update strings"
eas update:list
eas update:rollback --branch production

# ✅ Credentials management
eas credentials
eas credentials --platform ios
eas credentials --platform android

# ✅ Channels and project info
eas channel:list
eas project:info
```

---

## 13. Performance & Profiling

### Bundle Size

```sh
# ✅ Generate a bundle with source map for analysis
npx react-native bundle \
  --platform android \
  --dev false \
  --entry-file index.js \
  --bundle-output /tmp/bundle.js \
  --sourcemap-output /tmp/bundle.map

# ✅ Visualize bundle composition
npm install -g source-map-explorer
source-map-explorer /tmp/bundle.js /tmp/bundle.map
```

### Android Performance

```sh
# ✅ Check RAM usage
adb shell dumpsys meminfo com.yourcompany.appname

# ✅ Monitor CPU
adb shell top -p $(adb shell pidof com.yourcompany.appname)

# ✅ Check FPS
adb shell dumpsys gfxinfo com.yourcompany.appname

# ✅ Enable strict mode (detect slow operations)
adb shell setprop debug.strictmode 1
```

### iOS Performance

```sh
# 🍎 Use Instruments via Xcode
# Xcode → Product → Profile (Cmd+I)
# Choose: Leaks, Allocations, Time Profiler
```

---

## 14. Debugging & Logs

### iOS Logs

```sh
# 🍎 View iOS simulator logs
npx react-native log-ios

# 🍎 Stream system logs for your app
xcrun simctl spawn booted log stream --predicate 'processImagePath contains "RNTDDNirApp"'
```

### Android Logs

```sh
# ✅ View Android device logs
npx react-native log-android
adb logcat

# ✅ Android logs — React Native only
adb logcat -s ReactNative ReactNativeJS

# ✅ Android logs — filter by tag
adb logcat -s "MyApp"

# ✅ Android logs — save to file
adb logcat > logs.txt

# ✅ Android logs — clear buffer first
adb logcat -c && adb logcat
```

### DevTools / Debugger

```sh
# ✅ Open React Native DevTools (RN 0.73+)
# Shake device or press Cmd+D (iOS) / Cmd+M (Android) → Open DevTools
# Or press 'd' in the Metro terminal
```

### Crash Symbolication

```sh
# 🍎 Symbolicate iOS crash log with source map
npx react-native symbolicate \
  --sourcemap ios/main.jsbundle.map \
  crash.log

# ✅ Generate source map during bundle
npx react-native bundle \
  --platform ios \
  --dev false \
  --entry-file index.js \
  --bundle-output ios/main.jsbundle \
  --sourcemap-output ios/main.jsbundle.map
```

---

## 15. Raw CLI Commands (no npm run)

### Watchman

```sh
✅ watchman watch-del-all                 # clear all watches (fixes stale cache)
✅ watchman watch-project .               # watch current project
✅ watchman watch-list                    # list active watches
```

### TypeScript

```sh
✅ npx tsc --noEmit                       # type check only (no build)
✅ npx tsc --noEmit --watch              # type check in watch mode
```

### Git Hooks / Husky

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

### Most-Used Commands

| Task | Command |
|---|---|
| Start Metro | `npm start` |
| Clean start | `npm run start:reset` |
| Run iOS | `npm run ios` |
| Run Android | `npm run android` |
| All tests | `npm test` |
| Watch tests | `npm run test:watch` |
| Single test file | `npx jest __tests__/HomeScreen.test.tsx` |
| Coverage | `npm run test:coverage` |
| Lint | `npm run lint` |
| Lint & fix | `npm run lint:fix` |
| Type check | `npm run ts:check` |
| Pod install | `npm run pods` |
| Sync env | `npm run sync-env` |
| Clean all | `npm run clean:all` |
| Run doctor | `npx react-native doctor` |
| List simulators | `xcrun simctl list devices available` |
| List ADB devices | `adb devices` |
| View Android logs | `adb logcat -s ReactNative` |
| EAS build iOS | `npm run eas:build:ios` |
| EAS build Android | `npm run eas:build:android` |
| EAS OTA update | `eas update --branch production --message "..."` |

### Troubleshooting at a Glance

| Problem | Fix |
|---|---|
| Metro stale cache | `npm run start:reset` |
| Mysterious build failure | `npm run clean:all` + `rm -rf node_modules && npm install` |
| iOS pod issue | `npm run pods` (or `cd ios && rm -rf Pods Podfile.lock && bundle exec pod install`) |
| iOS build fails | `rm -rf ~/Library/Developer/Xcode/DerivedData` |
| Android build fails | `cd android && ./gradlew clean` |
| ADB device unauthorized | `adb kill-server && adb start-server` |
| Port 8081 in use | `lsof -ti :8081 \| xargs kill` |
| Tests hanging in CI | Use `npm run test:ci` (`--forceExit --runInBand`) |
| Env changes not applied | Run `npm run sync-env` then rebuild |
