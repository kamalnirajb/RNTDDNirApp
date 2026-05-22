# Terminal Commands Guide — React Native

> Covers macOS, Windows (PowerShell / WSL), and Linux  
> Every phase: Setup → Development → Testing → Build → Publish

---

## Platform Notation

| Icon | Platform |
|---|---|
| 🍎 | macOS only |
| 🪟 | Windows only (PowerShell unless noted) |
| 🐧 | Linux only |
| ✅ | All platforms (macOS / Windows WSL / Linux) |

---

## Table of Contents

1. [System & Environment Setup](#1-system--environment-setup)
2. [Project Initialization](#2-project-initialization)
3. [Package Management](#3-package-management)
4. [Metro Bundler](#4-metro-bundler)
5. [Running the App](#5-running-the-app)
6. [Device & Simulator Management](#6-device--simulator-management)
7. [Testing](#7-testing)
8. [Debugging & Logs](#8-debugging--logs)
9. [iOS Build & Archive](#9-ios-build--archive)
10. [Android Build](#10-android-build)
11. [Code Signing & Certificates](#11-code-signing--certificates)
12. [Publishing to Stores](#12-publishing-to-stores)
13. [EAS (Expo) Commands](#13-eas-expo-commands)
14. [Git Workflow](#14-git-workflow)
15. [Performance & Profiling](#15-performance--profiling)
16. [Troubleshooting & Cleanup](#16-troubleshooting--cleanup)
17. [Quick Reference Card](#17-quick-reference-card)

---

## 1. System & Environment Setup

### Node.js Version Management

```sh
# ✅ Check Node version
node --version
node -v

# ✅ Check npm version
npm --version

# ✅ Install nvm (Node Version Manager) — macOS/Linux
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

# 🪟 Install nvm-windows (PowerShell — run as Administrator)
# Download from: https://github.com/coreybutler/nvm-windows/releases
# Then:
nvm install 23
nvm use 23

# ✅ Install and use a specific Node version
nvm install 23
nvm use 23
nvm alias default 23       # set as default for new terminals

# ✅ List installed Node versions
nvm ls
nvm list                   # Windows alias

# ✅ Use version from .nvmrc file
nvm use
```

### Java / JDK (Android builds)

```sh
# ✅ Check Java version (must be JDK 17 for React Native 0.73+)
java -version
javac -version

# 🍎 Install JDK 17 via Homebrew
brew install openjdk@17
echo 'export PATH="/usr/local/opt/openjdk@17/bin:$PATH"' >> ~/.zshrc

# ✅ Check JAVA_HOME
echo $JAVA_HOME            # macOS / Linux
echo %JAVA_HOME%           # Windows CMD
$env:JAVA_HOME             # Windows PowerShell

# 🍎 Set JAVA_HOME permanently (add to ~/.zshrc or ~/.bashrc)
export JAVA_HOME=$(/usr/libexec/java_home -v 17)
```

### Ruby & CocoaPods (iOS — macOS only)

```sh
# 🍎 Check Ruby version
ruby --version

# 🍎 Install rbenv (Ruby version manager)
brew install rbenv ruby-build
rbenv install 3.2.0
rbenv global 3.2.0

# 🍎 Install Bundler gem
gem install bundler

# 🍎 Install CocoaPods via Bundler (recommended — project-local version)
bundle install

# 🍎 Or install CocoaPods globally (not recommended)
sudo gem install cocoapods

# 🍎 Check CocoaPods version
pod --version
bundle exec pod --version  # project-local version
```

### Android SDK Tools

```sh
# ✅ Check Android SDK location
echo $ANDROID_HOME          # macOS / Linux
$env:ANDROID_HOME           # Windows PowerShell

# 🍎 Add to ~/.zshrc
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
export PATH=$PATH:$ANDROID_HOME/tools/bin

# 🪟 Add to PowerShell profile ($PROFILE)
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:PATH += ";$env:ANDROID_HOME\platform-tools"
$env:PATH += ";$env:ANDROID_HOME\emulator"

# ✅ List installed SDK packages
sdkmanager --list

# ✅ Install a specific SDK package
sdkmanager "platforms;android-34"
sdkmanager "build-tools;34.0.0"
```

### Xcode Command Line Tools (macOS only)

```sh
# 🍎 Install Xcode CLI tools (required even without full Xcode)
xcode-select --install

# 🍎 Show current Xcode path
xcode-select -p

# 🍎 Switch active Xcode version (if multiple installed)
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer

# 🍎 Accept Xcode license
sudo xcodebuild -license accept

# 🍎 Check Xcode version
xcodebuild -version
```

### Homebrew (macOS)

```sh
# 🍎 Install Homebrew
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 🍎 Update Homebrew
brew update

# 🍎 Install a package
brew install watchman
brew install ios-deploy
brew install ffmpeg

# 🍎 List installed packages
brew list

# 🍎 Check for outdated packages
brew outdated

# 🍎 Upgrade all packages
brew upgrade
```

---

## 2. Project Initialization

### React Native CLI (Bare)

```sh
# ✅ Create a new project (React Native CLI)
npx @react-native-community/cli init MyApp

# ✅ Specify React Native version
npx @react-native-community/cli init MyApp --version 0.85.3

# ✅ Use TypeScript template
npx @react-native-community/cli init MyApp --template react-native-template-typescript

# ✅ Navigate into the project
cd MyApp
```

### Expo

```sh
# ✅ Create a new Expo project
npx create-expo-app MyApp

# ✅ With TypeScript template
npx create-expo-app MyApp --template expo-template-blank-typescript

# ✅ With tabs navigation template
npx create-expo-app MyApp --template tabs

# ✅ Convert existing CLI project to Expo
npx install-expo-modules@latest
```

### iOS Native Setup (after init or adding native deps)

```sh
# 🍎 Install iOS pods (always run after npm install if native deps changed)
bundle exec pod install

# 🍎 Force update pods (clear cache first)
bundle exec pod install --repo-update

# 🍎 Install pods from a specific directory
cd ios && bundle exec pod install && cd ..
```

---

## 3. Package Management

### npm

```sh
# ✅ Install all dependencies from package.json
npm install
npm i                        # shorthand

# ✅ Install a specific package
npm install react-navigation
npm install --save-dev jest  # dev dependency

# ✅ Install a specific version
npm install react-native@0.85.3

# ✅ Uninstall a package
npm uninstall react-navigation

# ✅ Update all packages
npm update

# ✅ Check for outdated packages
npm outdated

# ✅ List installed packages (top level)
npm list --depth=0

# ✅ Audit for security vulnerabilities
npm audit
npm audit fix

# ✅ Clean install (delete node_modules, reinstall)
rm -rf node_modules && npm install          # macOS / Linux
Remove-Item -Recurse -Force node_modules; npm install   # Windows PowerShell
```

### Yarn (alternative to npm)

```sh
# ✅ Install Yarn
npm install -g yarn

# ✅ Install dependencies
yarn install
yarn                         # shorthand

# ✅ Add a package
yarn add react-navigation
yarn add --dev jest

# ✅ Remove a package
yarn remove react-navigation

# ✅ Upgrade packages
yarn upgrade
yarn upgrade react-native@0.85.3

# ✅ Check for outdated
yarn outdated
```

---

## 4. Metro Bundler

```mermaid
flowchart LR
    A[npm start] -->|starts| B[Metro Server\nlocalhost:8081]
    B -->|serves JS bundle| C[Device / Simulator]
    C -->|hot reload on save| D[Live UI update]
```

```sh
# ✅ Start Metro (development server)
npm start
npx react-native start

# ✅ Start with clean cache (fixes most mysterious Metro errors)
npm start -- --reset-cache
npx react-native start --reset-cache

# ✅ Start on a custom port (if 8081 is taken)
npm start -- --port 8082
npx react-native start --port 8082

# ✅ Check if port 8081 is in use
lsof -i :8081               # macOS / Linux
netstat -ano | findstr :8081  # Windows CMD
Get-NetTCPConnection -LocalPort 8081  # Windows PowerShell

# ✅ Kill process on port 8081
lsof -ti :8081 | xargs kill   # macOS / Linux
# Windows: find PID from netstat then:
taskkill /PID <PID> /F

# ✅ Generate JS bundle to disk (production — Metro runs once and exits)
npx react-native bundle \
  --platform ios \
  --dev false \
  --entry-file index.js \
  --bundle-output ios/main.jsbundle \
  --assets-dest ios

npx react-native bundle \
  --platform android \
  --dev false \
  --entry-file index.js \
  --bundle-output android/app/src/main/assets/index.android.bundle \
  --assets-dest android/app/src/main/res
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

## 5. Running the App

### iOS

```sh
# 🍎 Run on default iOS simulator (Debug mode — requires Metro)
npx react-native run-ios

# 🍎 Run on specific simulator
npx react-native run-ios --simulator "iPhone 16 Pro"
npx react-native run-ios --simulator "iPhone SE (3rd generation)"

# 🍎 Run on connected physical device
npx react-native run-ios --device "Niraj's iPhone"

# 🍎 Run in Release mode (NO Metro needed — bundle pre-compiled)
npx react-native run-ios --mode Release
npx react-native run-ios --mode Release --simulator "iPhone 16 Pro"

# 🍎 List available simulators
xcrun simctl list devices available

# 🍎 Run on specific simulator by UDID
npx react-native run-ios --udid "B1234567-89AB-CDEF-0123-456789ABCDEF"
```

### Android

```sh
# ✅ Run on connected emulator or device (Debug — requires Metro)
npx react-native run-android

# ✅ Run in Release mode (NO Metro needed)
npx react-native run-android --mode release

# ✅ Run on specific device
npx react-native run-android --deviceId emulator-5554

# ✅ List connected devices
adb devices

# ✅ Run on all connected devices
npx react-native run-android --deviceId all

# 🍎 🐧 Start Android emulator from CLI
emulator -avd Pixel_7_API_34
emulator -list-avds              # list available AVDs
```

---

## 6. Device & Simulator Management

### iOS Simulator (macOS)

```sh
# 🍎 List all simulators
xcrun simctl list devices
xcrun simctl list devices available    # only available ones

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
xcrun simctl install booted path/to/MyApp.app

# 🍎 Uninstall an app from simulator
xcrun simctl uninstall booted com.yourcompany.example

# 🍎 Take screenshot of simulator
xcrun simctl io booted screenshot ~/Desktop/screenshot.png

# 🍎 Record video of simulator
xcrun simctl io booted recordVideo ~/Desktop/recording.mov

# 🍎 Open URL in simulator
xcrun simctl openurl booted "myapp://deep-link-path"

# 🍎 Trigger push notification on simulator (iOS 16+)
xcrun simctl push booted com.yourcompany.example notification.json

# 🍎 Create a new simulator
xcrun simctl create "My iPhone 16" "iPhone 16" "iOS-18-0"
```

### Android Device (ADB)

```sh
# ✅ List connected devices
adb devices
adb devices -l                 # with device details

# ✅ Connect to device over Wi-Fi
adb tcpip 5555
adb connect 192.168.1.100:5555

# ✅ Disconnect Wi-Fi device
adb disconnect 192.168.1.100:5555

# ✅ Reboot device
adb reboot
adb reboot recovery
adb reboot bootloader

# ✅ Install APK on device
adb install app-release.apk
adb install -r app-release.apk   # reinstall (keep data)

# ✅ Install on specific device
adb -s emulator-5554 install app.apk

# ✅ Uninstall app
adb uninstall com.yourcompany.example

# ✅ Push file to device
adb push localfile.txt /sdcard/localfile.txt

# ✅ Pull file from device
adb pull /sdcard/file.txt ./file.txt

# ✅ Open shell on device
adb shell

# ✅ View device logs (logcat)
adb logcat
adb logcat -s ReactNative       # filter React Native logs
adb logcat | grep -i error      # filter errors

# ✅ Clear app data
adb shell pm clear com.yourcompany.example

# ✅ Force-stop app
adb shell am force-stop com.yourcompany.example

# ✅ Start app via adb
adb shell am start -n com.yourcompany.example/.MainActivity

# ✅ Get device info
adb shell getprop ro.product.model
adb shell getprop ro.build.version.release   # Android OS version

# ✅ Take screenshot
adb exec-out screencap -p > screenshot.png

# ✅ Record screen
adb shell screenrecord /sdcard/recording.mp4
adb pull /sdcard/recording.mp4
```

### Android Emulator

```sh
# ✅ List available AVDs
emulator -list-avds

# ✅ Start an emulator
emulator -avd Pixel_7_API_34

# ✅ Start emulator headless (no window)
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

## 7. Testing

### Jest

```sh
# ✅ Run all tests
npx jest
npm test

# ✅ Run without coverage (faster)
npx jest --no-coverage

# ✅ Run a single test file
npx jest __tests__/LoginScreen.test.tsx

# ✅ Run tests matching a name pattern
npx jest -t "navigates to Home"
npx jest -t "saves user"

# ✅ Run tests in a directory
npx jest __tests__/

# ✅ Watch mode (re-runs on file save)
npx jest --watch
npx jest --watchAll              # watch all files, not just changed

# ✅ With coverage report
npx jest --coverage

# ✅ Update snapshots
npx jest --updateSnapshot
npx jest -u                      # shorthand

# ✅ Run in verbose mode (shows each test name)
npx jest --verbose

# ✅ Run with specific number of workers
npx jest --maxWorkers=2

# ✅ Bail after first failure
npx jest --bail
npx jest --bail=3                # stop after 3 failures

# ✅ Run only failed tests from last run
npx jest --onlyFailures

# ✅ Force exit after tests complete (useful in CI)
npx jest --forceExit

# ✅ Show why a test is slow
npx jest --logHeapUsage

# ✅ Clear Jest cache
npx jest --clearCache
```

### Lint

```sh
# ✅ Run ESLint
npm run lint
npx eslint .

# ✅ Lint a specific file
npx eslint src/screens/LoginScreen.tsx

# ✅ Auto-fix lint issues
npx eslint . --fix

# ✅ TypeScript type check (without building)
npx tsc --noEmit

# ✅ Check types on a specific file
npx tsc --noEmit src/screens/LoginScreen.tsx
```

---

## 8. Debugging & Logs

### React Native Logs

```sh
# 🍎 View iOS simulator logs
npx react-native log-ios
xcrun simctl spawn booted log stream --predicate 'processImagePath contains "Example"'

# ✅ View Android logs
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

### Flipper / DevTools

```sh
# ✅ Open React Native DevTools (built-in debugger, RN 0.73+)
# Shake device or press Cmd+D (iOS) / Cmd+M (Android) → Open DevTools
# Or from terminal:
npx react-native start
# then press 'd' in the Metro terminal to open debugger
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

## 9. iOS Build & Archive

```mermaid
flowchart LR
    A[npm install] --> B[pod install]
    B --> C[react-native bundle\n--platform ios --dev false]
    C --> D[xcodebuild archive]
    D --> E[xcodebuild exportArchive]
    E --> F[.ipa file]
```

```sh
# 🍎 Install pods
bundle exec pod install
bundle exec pod install --repo-update   # also update spec repos

# 🍎 Clean pods (nuclear option)
bundle exec pod deintegrate
bundle exec pod install

# 🍎 Build iOS debug (same as run-ios)
xcodebuild build \
  -workspace ios/Example.xcworkspace \
  -scheme Example \
  -sdk iphonesimulator \
  -configuration Debug

# 🍎 Build iOS release for simulator
xcodebuild build \
  -workspace ios/Example.xcworkspace \
  -scheme Example \
  -sdk iphonesimulator \
  -configuration Release

# 🍎 Archive for device (produces .xcarchive)
xcodebuild archive \
  -workspace ios/Example.xcworkspace \
  -scheme Example \
  -sdk iphoneos \
  -configuration Release \
  -archivePath ./build/Example.xcarchive

# 🍎 Export IPA from archive (App Store)
xcodebuild -exportArchive \
  -archivePath ./build/Example.xcarchive \
  -exportOptionsPlist ExportOptions.plist \
  -exportPath ./build/ipa

# 🍎 List available schemes
xcodebuild -list -workspace ios/Example.xcworkspace

# 🍎 List available SDKs
xcodebuild -showsdks

# 🍎 Clean build folder
xcodebuild clean \
  -workspace ios/Example.xcworkspace \
  -scheme Example
```

**ExportOptions.plist — method values:**

| Method | Use case |
|---|---|
| `app-store` | Upload to App Store Connect |
| `ad-hoc` | Install on registered devices |
| `development` | Development devices only |
| `enterprise` | Enterprise distribution |

---

## 10. Android Build

```mermaid
flowchart LR
    A[npm install] --> B[react-native bundle\n--platform android --dev false]
    B --> C[gradlew bundleRelease]
    C --> D[app-release.aab]
    D --> E[Play Store upload]
```

```sh
# ✅ Run Gradle tasks (from android/ directory)
cd android

# ✅ Build debug APK
./gradlew assembleDebug                        # macOS / Linux
.\gradlew assembleDebug                        # Windows PowerShell

# ✅ Build release APK (signed)
./gradlew assembleRelease

# ✅ Build release AAB (for Play Store — required since Aug 2021)
./gradlew bundleRelease

# ✅ Build debug AAB
./gradlew bundleDebug

# ✅ Install debug APK directly to connected device
./gradlew installDebug

# ✅ Install release APK directly to connected device
./gradlew installRelease

# ✅ Clean build output
./gradlew clean

# ✅ Clean and rebuild
./gradlew clean assembleRelease

# ✅ List all Gradle tasks
./gradlew tasks

# ✅ Check Gradle dependencies
./gradlew dependencies

# ✅ Show build output location after build
# android/app/build/outputs/apk/release/app-release.apk
# android/app/build/outputs/bundle/release/app-release.aab

# ✅ Build with specific variant
./gradlew assembleStagingRelease       # if you have flavors
./gradlew bundleProductionRelease

# ✅ Run Android unit tests (Java/Kotlin — separate from Jest)
./gradlew test

# ✅ Run Android instrumented tests (on device)
./gradlew connectedAndroidTest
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

## 11. Code Signing & Certificates

### iOS Keychain & Certificates (macOS)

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
codesign -dv --verbose=4 ./build/Example.app

# 🍎 Verify IPA signature
codesign -dv ./build/ipa/Example.ipa
```

### Android Keystore

```sh
# ✅ Generate a new keystore (one-time — never delete this)
keytool -genkey -v \
  -keystore android/app/release.keystore \
  -alias example-key-alias \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000

# ✅ List contents of a keystore
keytool -list -keystore android/app/release.keystore

# ✅ List with verbose details
keytool -list -v -keystore android/app/release.keystore

# ✅ Check certificate expiry
keytool -list -v -keystore android/app/release.keystore -alias example-key-alias

# ✅ Get SHA-1 fingerprint (needed for Google Maps, Firebase)
keytool -list -v -keystore android/app/release.keystore -alias example-key-alias | grep SHA1

# ✅ Get SHA-256 fingerprint
keytool -list -v -keystore android/app/release.keystore | grep SHA256

# ✅ Export certificate from keystore
keytool -exportcert \
  -keystore android/app/release.keystore \
  -alias example-key-alias \
  -file release.cer

# ✅ Verify APK signature
apksigner verify --verbose android/app/build/outputs/apk/release/app-release.apk

# ✅ Sign APK manually (if unsigned)
apksigner sign \
  --ks android/app/release.keystore \
  --ks-key-alias example-key-alias \
  app-unsigned.apk

# ✅ Align APK (required before manual signing)
zipalign -v 4 app-unsigned.apk app-aligned.apk
```

---

## 12. Publishing to Stores

### iOS — Upload to App Store Connect

```sh
# 🍎 Upload IPA via altool (API key auth — recommended)
xcrun altool --upload-app \
  --type ios \
  --file ./build/ipa/Example.ipa \
  --apiKey YOUR_API_KEY_ID \
  --apiIssuer YOUR_ISSUER_ID

# 🍎 Upload IPA via altool (Apple ID auth)
xcrun altool --upload-app \
  --type ios \
  --file ./build/ipa/Example.ipa \
  --username "you@example.com" \
  --password "@keychain:AC_PASSWORD"

# 🍎 Validate IPA before uploading
xcrun altool --validate-app \
  --type ios \
  --file ./build/ipa/Example.ipa \
  --apiKey YOUR_API_KEY_ID \
  --apiIssuer YOUR_ISSUER_ID

# 🍎 Open Transporter (GUI upload tool)
open -a Transporter

# 🍎 Upload via xcrun notarytool
xcrun notarytool submit ./build/ipa/Example.ipa \
  --apple-id "you@example.com" \
  --password "@keychain:APP_SPECIFIC_PWD" \
  --team-id YOURTEAMID \
  --wait
```

### Android — Upload to Play Store

```sh
# ✅ Install bundletool (Google's AAB tool)
brew install bundletool        # macOS
# Windows: download bundletool.jar from GitHub releases

# ✅ Test AAB locally — build APK set from AAB
bundletool build-apks \
  --bundle=./android/app/build/outputs/bundle/release/app-release.aab \
  --output=./build/app.apks \
  --ks=android/app/release.keystore \
  --ks-key-alias=example-key-alias \
  --ks-pass=pass:yourpassword

# ✅ Install APK set from AAB to connected device
bundletool install-apks --apks=./build/app.apks

# ✅ Get device spec for targeted install
bundletool get-device-spec --output=./device.json

# ✅ Upload AAB via Google Play Developer API (needs google-play-key.json)
# Typically done via Fastlane or EAS — see Section 13
```

### TestFlight (iOS Beta)

```sh
# 🍎 Upload to TestFlight (same as App Store upload — both go to ASC)
xcrun altool --upload-app \
  --type ios \
  --file ./build/ipa/Example.ipa \
  --apiKey YOUR_API_KEY_ID \
  --apiIssuer YOUR_ISSUER_ID

# After upload, go to appstoreconnect.apple.com:
# TestFlight → your build → Add internal/external testers
```

### Firebase App Distribution

```sh
# ✅ Install Firebase CLI
npm install -g firebase-tools

# ✅ Log in
firebase login

# ✅ Distribute iOS IPA
firebase appdistribution:distribute ./build/ipa/Example.ipa \
  --app "1:123456789:ios:abcdef" \
  --groups "internal-testers" \
  --release-notes "Bug fixes and improvements"

# ✅ Distribute Android APK
firebase appdistribution:distribute ./android/app/build/outputs/apk/release/app-release.apk \
  --app "1:123456789:android:abcdef" \
  --groups "internal-testers"
```

---

## 13. EAS (Expo) Commands

```sh
# ✅ Install EAS CLI
npm install -g eas-cli

# ✅ Log in to Expo account
eas login
eas whoami             # check logged-in user

# ✅ Log out
eas logout

# ✅ Initialize EAS in project
eas init

# ✅ Configure eas.json build profiles
eas build:configure

# ✅ Build for iOS (cloud build — no Mac needed)
eas build --platform ios
eas build --platform ios --profile production
eas build --platform ios --profile preview

# ✅ Build for Android
eas build --platform android
eas build --platform android --profile production

# ✅ Build for both platforms
eas build --platform all --profile production

# ✅ Build locally (on your machine, not EAS cloud)
eas build --platform ios --local
eas build --platform android --local

# ✅ List recent builds
eas build:list
eas build:list --platform ios --limit 5

# ✅ View a build
eas build:view <build-id>

# ✅ Cancel a running build
eas build:cancel <build-id>

# ✅ Download build artifact
eas build:download --id <build-id>

# ✅ Submit to App Store Connect
eas submit --platform ios
eas submit --platform ios --profile production

# ✅ Submit to Google Play
eas submit --platform android
eas submit --platform android --profile production

# ✅ Build and submit in one command
eas build --platform all --profile production --auto-submit

# ✅ Manage credentials
eas credentials
eas credentials --platform ios
eas credentials --platform android

# ✅ Push OTA JS update (no new build needed for JS changes)
eas update --branch production --message "Fix login bug"
eas update --branch main --message "Update strings"

# ✅ List updates
eas update:list

# ✅ Roll back to previous update
eas update:rollback --branch production

# ✅ List channels
eas channel:list

# ✅ View EAS project info
eas project:info
```

---

## 14. Git Workflow

```sh
# ✅ Initialize git repo
git init

# ✅ Check status
git status
git status -s              # short format

# ✅ Stage files
git add .                  # all changes
git add src/               # a directory
git add package.json       # a specific file

# ✅ Commit
git commit -m "Add login screen tests"

# ✅ View commit history
git log --oneline
git log --oneline --graph

# ✅ Create and switch to new branch
git checkout -b feature/profile-screen
git switch -c feature/profile-screen   # modern syntax

# ✅ Switch branches
git checkout main
git switch main

# ✅ Merge branch
git merge feature/profile-screen

# ✅ Tag a release
git tag v1.0.0
git tag -a v1.0.0 -m "Release 1.0.0"
git push origin v1.0.0

# ✅ Push to remote
git push origin main
git push -u origin feature/my-branch   # set upstream

# ✅ Pull latest
git pull origin main

# ✅ Stash uncommitted changes
git stash
git stash pop              # restore
git stash list             # list stashes

# ✅ Undo last commit (keep changes staged)
git reset --soft HEAD~1

# ✅ Discard all uncommitted changes (destructive)
git checkout .
git restore .              # modern syntax

# ✅ View diff
git diff
git diff HEAD~1            # diff against last commit
```

---

## 15. Performance & Profiling

```sh
# ✅ Analyze bundle size
npx react-native bundle \
  --platform android \
  --dev false \
  --entry-file index.js \
  --bundle-output /tmp/bundle.js \
  --sourcemap-output /tmp/bundle.map

# ✅ Visualize bundle with source-map-explorer
npm install -g source-map-explorer
source-map-explorer /tmp/bundle.js /tmp/bundle.map

# ✅ Check RAM usage on Android
adb shell dumpsys meminfo com.yourcompany.example

# ✅ Monitor CPU on Android
adb shell top -p $(adb shell pidof com.yourcompany.example)

# ✅ Check FPS on Android
adb shell dumpsys gfxinfo com.yourcompany.example

# ✅ Android strict mode — detect slow operations
# Add to MainActivity.java or enable via adb:
adb shell setprop debug.strictmode 1

# ✅ iOS memory and CPU — use Instruments via Xcode
# Xcode → Product → Profile (Cmd+I)
# Choose: Leaks, Allocations, Time Profiler
```

---

## 16. Troubleshooting & Cleanup

### General

```sh
# ✅ Full clean — nuclear option, fixes most issues
rm -rf node_modules
npm install

# ✅ Clear npm cache
npm cache clean --force

# ✅ Clear Jest cache
npx jest --clearCache

# ✅ Clear Metro cache
npx react-native start --reset-cache
```

### iOS-specific

```sh
# 🍎 Clean Xcode build folder
xcodebuild clean -workspace ios/Example.xcworkspace -scheme Example
# Or in Xcode: Product → Clean Build Folder (Shift+Cmd+K)

# 🍎 Remove derived data
rm -rf ~/Library/Developer/Xcode/DerivedData

# 🍎 Remove all pods and reinstall
cd ios
rm -rf Pods Podfile.lock
bundle exec pod install
cd ..

# 🍎 Fix pod install on Apple Silicon
arch -arm64 pod install
env /usr/bin/arch -arm64 /bin/bash --login -c "bundle exec pod install"

# 🍎 Check CocoaPods repo
bundle exec pod repo update

# 🍎 Check CocoaPods environment
bundle exec pod env

# 🍎 Check iOS device is trusted
# On device: Settings → General → VPN & Device Management → Trust
ideviceinfo -u <UDID>       # install via: brew install libimobiledevice
```

### Android-specific

```sh
# ✅ Clean Gradle build
cd android && ./gradlew clean && cd ..

# ✅ Kill Gradle daemon
cd android && ./gradlew --stop

# ✅ Delete Gradle caches
rm -rf ~/.gradle/caches                  # macOS / Linux
Remove-Item -Recurse -Force $env:USERPROFILE\.gradle\caches   # Windows

# ✅ Reset Android emulator
emulator -avd Pixel_7_API_34 -wipe-data

# ✅ Restart ADB server
adb kill-server
adb start-server

# ✅ Fix "device unauthorized"
adb kill-server
adb start-server
adb devices                # accept prompt on device

# ✅ Check Android build tools version
sdkmanager --list | grep "build-tools"

# ✅ Fix duplicate resources error
cd android && ./gradlew clean && cd ..
rm -rf android/app/src/main/res/drawable-*   # remove auto-generated asset dirs
npm run bundle:android                        # re-bundle
```

### React Native Doctor

```sh
# ✅ Check your environment for issues
npx react-native doctor

# ✅ Fix issues automatically (where possible)
npx react-native doctor --fix
```

---

## 17. Quick Reference Card

```mermaid
flowchart TD
    A([Start here]) --> B{What do you need?}
    B -->|Start coding| C[npm install\nnpm start\nnpm run ios/android]
    B -->|Run tests| D[npx jest\nnpx jest --watch]
    B -->|Build release| E[react-native bundle\nxcodebuild archive\ngradlew bundleRelease]
    B -->|Fix broken Metro| F[npm start --reset-cache\nrm -rf node_modules && npm i]
    B -->|Fix iOS build| G[bundle exec pod install\nrm -rf DerivedData]
    B -->|Fix Android build| H[cd android\ngradlew clean]
    B -->|Publish| I[EAS: eas build + eas submit\nCLI: altool + Play Console]

    style A fill:#4A90D9,color:#fff
    style C fill:#27AE60,color:#fff
    style D fill:#27AE60,color:#fff
    style E fill:#E67E22,color:#fff
    style F fill:#E74C3C,color:#fff
    style G fill:#E74C3C,color:#fff
    style H fill:#E74C3C,color:#fff
    style I fill:#4630EB,color:#fff
```

### Most-Used Commands at a Glance

| Task | Command |
|---|---|
| Start Metro | `npm start` |
| Clean start | `npm start -- --reset-cache` |
| Run iOS | `npx react-native run-ios` |
| Run iOS release | `npx react-native run-ios --mode Release` |
| Run Android | `npx react-native run-android` |
| Run Android release | `npx react-native run-android --mode release` |
| All tests | `npx jest --no-coverage` |
| Single test file | `npx jest __tests__/LoginScreen.test.tsx` |
| Watch tests | `npx jest --watch` |
| Bundle iOS | `npx react-native bundle --platform ios --dev false ...` |
| Bundle Android | `npx react-native bundle --platform android --dev false ...` |
| Build AAB | `cd android && ./gradlew bundleRelease` |
| Build APK | `cd android && ./gradlew assembleRelease` |
| List simulators | `xcrun simctl list devices available` |
| List ADB devices | `adb devices` |
| View Android logs | `adb logcat -s ReactNative` |
| Clean iOS | `xcodebuild clean` + `rm -rf DerivedData` |
| Clean Android | `cd android && ./gradlew clean` |
| Check environment | `npx react-native doctor` |
| EAS build all | `eas build --platform all --profile production` |
| EAS submit all | `eas submit --platform all --profile production` |
| EAS OTA update | `eas update --branch production --message "..."` |
