# Updating Dependencies Guide — React Native

> A beginner-friendly step-by-step guide to safely updating npm packages,  
> CocoaPods (iOS), Gradle (Android), and React Native itself.

---

## Before You Start — The Golden Rules

```mermaid
flowchart LR
    A([Start]) --> B[✅ Commit all\nuncommitted changes\nto git first]
    B --> C[✅ Create a\ndedicated branch\ngit checkout -b update/deps]
    C --> D[✅ Run tests\nbefore updating\nnpm test]
    D --> E[✅ Update one\nthing at a time\nnot everything at once]
    E --> F[✅ Test after\neach update\nnpm test + run app]
    F --> G([Safe updates])

    style A fill:#4A90D9,color:#fff
    style G fill:#27AE60,color:#fff
    style B fill:#F59E0B,color:#fff
    style C fill:#F59E0B,color:#fff
    style D fill:#F59E0B,color:#fff
    style E fill:#F59E0B,color:#fff
    style F fill:#F59E0B,color:#fff
```

> **Never update everything at once.** When something breaks you won't know what caused it.

---

## Table of Contents

1. [Understanding Version Numbers](#1-understanding-version-numbers)
2. [The Update Workflow Overview](#2-the-update-workflow-overview)
3. [Step 1 — Check What Needs Updating](#3-step-1--check-what-needs-updating)
4. [Step 2 — Update npm Packages](#4-step-2--update-npm-packages)
5. [Step 3 — Update iOS Pods (CocoaPods)](#5-step-3--update-ios-pods-cocoapods)
6. [Step 4 — Update Android Gradle & SDK](#6-step-4--update-android-gradle--sdk)
7. [Step 5 — Update React Native Itself](#7-step-5--update-react-native-itself)
8. [Step 6 — Verify Everything Works](#8-step-6--verify-everything-works)
9. [Useful Tools to Help You](#9-useful-tools-to-help-you)
10. [Version Number Reference](#10-version-number-reference)
11. [Common Errors After Updating](#11-common-errors-after-updating)
12. [Quick Command Reference](#12-quick-command-reference)

---

## 1. Understanding Version Numbers

Every package has a version number with three parts: `MAJOR.MINOR.PATCH`

```mermaid
flowchart LR
    A["1 . 4 . 2"]
    A --> B["1 = MAJOR\nBreaking changes\nRequires code changes"]
    A --> C["4 = MINOR\nNew features\nBackwards compatible"]
    A --> D["2 = PATCH\nBug fixes only\nSafest to update"]

    style B fill:#E74C3C,color:#fff
    style C fill:#F59E0B,color:#fff
    style D fill:#27AE60,color:#fff
```

### What the symbols in `package.json` mean

```json
"react-navigation": "^7.2.4"
```

| Symbol | Meaning | Example allows |
|---|---|---|
| `^7.2.4` | Caret — allow MINOR and PATCH updates | `7.2.5`, `7.3.0` but NOT `8.0.0` |
| `~7.2.4` | Tilde — allow PATCH updates only | `7.2.5` but NOT `7.3.0` |
| `7.2.4` | Exact — never auto-update | Only `7.2.4` exactly |
| `*` | Any version | Dangerous — avoid |

### Safe vs risky updates

| Update type | Risk | Approach |
|---|---|---|
| PATCH (`1.0.0` → `1.0.1`) | Very low | Update freely |
| MINOR (`1.0.0` → `1.1.0`) | Low-Medium | Read changelog, test well |
| MAJOR (`1.0.0` → `2.0.0`) | High | Read migration guide carefully |
| React Native itself | Very High | Use upgrade helper, plan a full day |

---

## 2. The Update Workflow Overview

```mermaid
flowchart TD
    START([Your Existing Project]) --> GIT[git checkout -b update/deps\nCreate a safe branch]
    GIT --> CHECK[Check outdated packages\nnpm outdated]
    CHECK --> DECIDE{What to update?}

    DECIDE -->|Small library\npatch or minor| NPM_SAFE[npm update\nor npm install pkg@version]
    DECIDE -->|iOS native dep| PODS[bundle exec pod update PodName]
    DECIDE -->|Android SDK\nor Gradle| GRADLE[Edit build.gradle\n+ Sync]
    DECIDE -->|React Native\nmajor update| RN_UPGRADE[Use RN Upgrade Helper\nrn-diff-purge.vercel.app]

    NPM_SAFE --> TEST[npm test\n+ run on simulator]
    PODS --> TEST
    GRADLE --> TEST
    RN_UPGRADE --> TEST

    TEST --> PASS{All good?}
    PASS -->|Yes ✅| COMMIT[git commit\ngit push]
    PASS -->|No ❌| FIX[Read error\nCheck changelog\nApply fixes]
    FIX --> TEST

    style START fill:#4A90D9,color:#fff
    style COMMIT fill:#27AE60,color:#fff
    style FIX fill:#E74C3C,color:#fff
```

---

## 3. Step 1 — Check What Needs Updating

### See all outdated npm packages

```sh
npm outdated
```

**Sample output — how to read it:**

```
Package                          Current   Wanted   Latest   Location
@react-navigation/native          7.2.4     7.2.6    7.2.6   node_modules/...
@react-navigation/native-stack   7.15.1   7.15.3   8.0.0   node_modules/...
react-native                      0.86.0   0.86.0   0.86.0  node_modules/...
msw                                2.5.0    2.8.4    2.8.4   node_modules/...
```

| Column | What it means |
|---|---|
| **Current** | Version you have installed right now |
| **Wanted** | Highest version allowed by your `^` or `~` range |
| **Latest** | Absolute latest published version |

> **Strategy for beginners:** first update **Current → Wanted** (safe, within your range). Only consider **Wanted → Latest** after reading the changelog.

---

### Check your Node.js version

```sh
node --version
```

Your project requires **Node 22+** (see `package.json` engines field: `>= 22.11.0`).

---

### See outdated iOS Pods

```sh
# From your project root
bundle exec pod outdated
```

**Sample output:**

```
The following pod updates are available:
- RNCAsyncStorage 1.21.0 -> 1.23.0 (latest version 1.23.0)
- React-Core 0.74.0 -> 0.75.0 (latest version 0.75.0)
```

---

### See outdated Android dependencies

Android doesn't have a built-in "outdated" command but you can check:

```sh
# Check current Gradle version
cat android/gradle/wrapper/gradle-wrapper.properties | grep distributionUrl

# Check Android Gradle Plugin version (look for com.android.tools.build:gradle)
cat android/build.gradle | grep "com.android.tools.build"
```

Compare those with the latest at:
- Gradle: [gradle.org/releases](https://gradle.org/releases/)
- Android Gradle Plugin: [developer.android.com/build/releases/gradle-plugin](https://developer.android.com/build/releases/gradle-plugin)

---

### Check for security vulnerabilities

```sh
npm audit
```

**Sample output:**

```
# npm audit report
lodash  <4.17.21
Severity: critical
Prototype Pollution — fix available via `npm audit fix`

3 vulnerabilities (1 moderate, 2 critical)
```

```sh
# Auto-fix vulnerabilities (safe — only applies patch/minor fixes)
npm audit fix

# Fix including major version bumps (read output carefully!)
npm audit fix --force
```

---

## 4. Step 2 — Update npm Packages

### Option A — Update within your allowed range (safest)

This updates all packages to the highest version allowed by `^` or `~` in your `package.json`:

```sh
npm update
```

Then reinstall to ensure `node_modules` is clean:

```sh
rm -rf node_modules
npm install
```

---

### Option B — Update a single package to a specific version

Use this when you want to control exactly which version you install:

```sh
# Update to a specific version
npm install @react-navigation/native@7.3.0

# Update to the latest version
npm install @react-navigation/native@latest

# Update a dev dependency
npm install --save-dev jest@latest
```

---

### Option C — Update all packages to latest (advanced — read changelogs first)

Install `npm-check-updates` — a tool that rewrites `package.json` to the latest versions:

```sh
# Install the tool globally
npm install -g npm-check-updates

# Preview what would change (does NOT install anything yet)
ncu

# Update package.json with latest versions
ncu -u

# Now install the updated versions
npm install
```

**Sample `ncu` output:**

```
 @react-navigation/native    ^7.2.4  →  ^7.3.1
 @react-navigation/native-stack  ^7.15.1  →  ^8.0.1
 msw                          ^2.5.0  →  ^2.8.4
 jest                         ^29.6.3  →  ^29.7.0
```

> **Beginner tip:** Use `ncu` to **see** what's available. Then update packages one group at a time — navigation together, testing tools together, etc.

---

### After any npm update — always do this

```sh
# 1. Clean node_modules and reinstall
rm -rf node_modules
npm install                    # macOS / Linux

# Windows PowerShell:
Remove-Item -Recurse -Force node_modules
npm install

# 2. Run your tests
npm test

# 3. Run the app and verify it still works
npx react-native run-ios --simulator "iPhone 16 Pro"
npx react-native run-android
```

---

### Updating specific package groups

#### Navigation packages

```sh
# Always update @react-navigation/* together — they must match
npm install \
  @react-navigation/native@latest \
  @react-navigation/native-stack@latest \
  @react-navigation/bottom-tabs@latest

# After navigation update, also update peer deps
npm install react-native-screens@latest react-native-safe-area-context@latest
```

#### Testing packages

```sh
# Update testing tools together
npm install --save-dev \
  jest@latest \
  @types/jest@latest \
  @testing-library/react-native@latest \
  @testing-library/jest-native@latest

# react-test-renderer MUST match your react version exactly
npm install --save-dev react-test-renderer@$(node -e "console.log(require('./node_modules/react/package.json').version)")

# Simpler: check react version first, then install matching renderer
node -e "console.log(require('./node_modules/react/package.json').version)"
# → 19.2.3
npm install --save-dev react-test-renderer@19.2.3
```

#### TypeScript and types

```sh
npm install --save-dev \
  typescript@latest \
  @types/react@latest \
  @types/react-native@latest
```

---

## 5. Step 3 — Update iOS Pods (CocoaPods)

Pods are iOS native libraries. They are managed separately from npm.

```mermaid
flowchart TD
    A([npm install done]) --> B{Any native\niOS deps updated?}
    B -->|Yes| C[bundle exec pod install]
    B -->|No native changes| D[pod install usually not needed\nbut safe to run anyway]
    C --> E[Build and run iOS\nnpm run ios]
    D --> E

    style A fill:#4A90D9,color:#fff
    style E fill:#27AE60,color:#fff
```

### Understanding what controls Pod versions

Unlike npm where `package.json` controls versions, iOS pods are version-locked by `Podfile.lock`. You usually don't edit pod versions manually — they follow the npm package that wraps them.

```
npm install react-native-xyz@2.0.0
         ↓
bundle exec pod install
         ↓
Pods/react-native-xyz updated automatically
```

### Update a single Pod

```sh
cd ios   # or stay at root with bundle exec
bundle exec pod update PodName

# Example
bundle exec pod update RNCAsyncStorage
bundle exec pod update React-Core
```

### Update all Pods

```sh
# Option 1 — Update all pods to latest versions allowed by Podfile
bundle exec pod update

# Option 2 — Update pod repo specs first (fetch latest version info), then update
bundle exec pod repo update
bundle exec pod update
```

> **Warning:** `pod update` (no pod name) updates everything. Some pod updates pull in incompatible React Native native code. Do this after an npm update, not independently.

### The standard iOS update sequence

```sh
# Step 1 — Update npm packages first
npm install

# Step 2 — Navigate to ios/ and update pods
cd ios
bundle exec pod install    # use install first — respects Podfile.lock
# OR if you want to update to newer pod versions:
bundle exec pod update
cd ..

# Step 3 — Clean Xcode derived data (avoids stale cache errors)
rm -rf ~/Library/Developer/Xcode/DerivedData

# Step 4 — Run on simulator
npx react-native run-ios --simulator "iPhone 16 Pro"
```

### Understanding `pod install` vs `pod update`

| Command | What it does | When to use |
|---|---|---|
| `pod install` | Installs pods at versions in `Podfile.lock` | After `npm install` — respects locked versions |
| `pod update PodName` | Updates one pod to the latest allowed version | When you want a specific pod updated |
| `pod update` | Updates ALL pods to latest allowed versions | After a React Native version bump |
| `pod repo update` | Fetches latest pod version info from CocoaPods CDN | When `pod install` says "unable to find pod" |

---

## 6. Step 4 — Update Android Gradle & SDK

Android has three separate version numbers to manage:

```mermaid
flowchart LR
    A[android/gradle/wrapper/\ngradle-wrapper.properties] --> B[Gradle Wrapper\ne.g. 9.3.1\nThe build tool itself]
    C[android/build.gradle] --> D[Android Gradle Plugin\ne.g. 8.5.0\nPlugin that understands Android]
    C --> E[compileSdkVersion\ntargetSdkVersion\nminSdkVersion\nAndroid API levels]
    F[android/app/build.gradle] --> G[App-level dependencies\ne.g. androidx libs]

    style B fill:#3DDC84,color:#000
    style D fill:#3DDC84,color:#000
    style E fill:#3DDC84,color:#000
    style G fill:#3DDC84,color:#000
```

### Update Gradle Wrapper version

The Gradle wrapper is what downloads and runs Gradle. Update it by changing one line:

```sh
# Check current version
cat android/gradle/wrapper/gradle-wrapper.properties
```

**`android/gradle/wrapper/gradle-wrapper.properties`:**

```properties
# Change the version number in this URL
distributionUrl=https\://services.gradle.org/distributions/gradle-9.3.1-bin.zip
```

Find the latest version at [gradle.org/releases](https://gradle.org/releases/) — then update the number:

```properties
# Example: updating to 9.4.0
distributionUrl=https\://services.gradle.org/distributions/gradle-9.4.0-bin.zip
```

Or use the Gradle wrapper command:

```sh
cd android
./gradlew wrapper --gradle-version 9.4.0 --distribution-type bin
cd ..
```

---

### Update Android Gradle Plugin (AGP)

**`android/build.gradle`:**

```groovy
buildscript {
    ext {
        buildToolsVersion = "36.0.0"      // ← update this
        minSdkVersion = 24                 // ← minimum Android version to support
        compileSdkVersion = 36             // ← Android SDK version to compile against
        targetSdkVersion = 36             // ← Android version you optimise for
        ndkVersion = "27.1.12297006"       // ← Native Development Kit version
        kotlinVersion = "2.1.20"           // ← Kotlin version
    }
    dependencies {
        classpath("com.android.tools.build:gradle:8.5.0")   // ← AGP version
        classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:2.1.20")  // ← Kotlin plugin
    }
}
```

**Compatibility table — Gradle Wrapper vs AGP:**

| Android Gradle Plugin | Requires Gradle |
|---|---|
| 8.5.x | 8.7+ |
| 8.6.x | 8.7+ |
| 8.7.x | 8.9+ |
| 8.8.x | 8.10+ |

> Always check the [AGP release notes](https://developer.android.com/build/releases/gradle-plugin) for the required Gradle version before updating.

---

### Update `compileSdkVersion` and `targetSdkVersion`

Google Play requires apps to target a recent SDK. Update these in `android/app/build.gradle`:

```groovy
android {
    compileSdk = 36        // ← use latest stable

    defaultConfig {
        minSdkVersion 24   // ← minimum Android version (don't lower this)
        targetSdkVersion 36 // ← must be within 1 year of latest (Play Store requirement)
    }
}
```

**Find the latest SDK version:** [developer.android.com/tools/releases/platforms](https://developer.android.com/tools/releases/platforms)

---

### After Gradle changes — sync and rebuild

```sh
# Clean old build artifacts
cd android && ./gradlew clean && cd ..

# Verify the build works
cd android && ./gradlew assembleDebug && cd ..

# Run on emulator/device
npx react-native run-android
```

---

### Update Kotlin version

Kotlin is used in the RN Android build system. Update in `android/build.gradle`:

```groovy
ext {
    kotlinVersion = "2.1.20"   // ← update to latest stable
}
```

Find the latest: [kotlinlang.org/docs/releases.html](https://kotlinlang.org/docs/releases.html)

---

## 7. Step 5 — Update React Native Itself

This is the most complex update. React Native releases happen every few months and often include breaking changes.

```mermaid
flowchart TD
    A([Plan an RN version update]) --> B[Check the RN Upgrade Helper\nrn-diff-purge.vercel.app]
    B --> C[See EVERY file change\nbetween your version and target]
    C --> D{How big is the diff?}
    D -->|Small: patch/minor\ne.g. 0.74.0 → 0.74.3| E[npm install react-native@0.74.3\n+ pod install\n+ gradlew clean]
    D -->|Large: major\ne.g. 0.74 → 0.75| F[Apply changes file by file\nusing the Upgrade Helper diff]
    E --> G[Test everything]
    F --> G
    G --> DONE([Done])

    style A fill:#4A90D9,color:#fff
    style DONE fill:#27AE60,color:#fff
    style B fill:#4630EB,color:#fff
    style F fill:#E74C3C,color:#fff
```

### Step-by-step RN update

#### 1. Check the Upgrade Helper first

Go to: **https://react-native-upgrade-helper.vercel.app**

- Select your current RN version
- Select the target version
- Read every file that changed — especially `android/`, `ios/`, and config files

#### 2. Update the npm package

```sh
# Update React Native and React together (they must stay in sync)
npm install react-native@0.86.0 react@19.2.3

# Also update the RN preset and related packages
npm install --save-dev \
  @react-native/babel-preset@0.86.0 \
  @react-native/jest-preset@0.86.0 \
  @react-native/typescript-config@0.86.0 \
  @react-native/metro-config@0.86.0 \
  @react-native/eslint-config@0.86.0

# And react-test-renderer must match react
npm install --save-dev react-test-renderer@19.2.3
```

#### 3. Apply template changes from the Upgrade Helper

The Upgrade Helper shows diffs for these files — review and apply each one:

```
Files you may need to update manually:
├── android/
│   ├── build.gradle             ← AGP version, SDK versions
│   ├── app/build.gradle         ← compileSdk, targetSdk
│   ├── gradle.properties        ← new flags RN adds
│   └── gradle/wrapper/gradle-wrapper.properties  ← Gradle version
├── ios/
│   ├── Podfile                  ← platform version, new pods
│   └── Example/AppDelegate.swift / .mm
├── metro.config.js              ← new Metro options
├── babel.config.js              ← preset name changes
├── package.json                 ← scripts, engines field
└── tsconfig.json                ← strict mode changes
```

#### 4. Update iOS after RN update

```sh
cd ios
bundle exec pod install --repo-update
cd ..
```

#### 5. Update Android after RN update

```sh
cd android && ./gradlew clean && cd ..
```

#### 6. Clear all caches

```sh
# Clear Metro cache
npx react-native start --reset-cache &
sleep 5 && kill %1   # start then stop

# Clear Watchman cache
watchman watch-del-all

# Clear npm cache
npm cache clean --force

# iOS: clear DerivedData
rm -rf ~/Library/Developer/Xcode/DerivedData
```

#### 7. Run and verify

```sh
npm test
npx react-native run-ios --simulator "iPhone 16 Pro"
npx react-native run-android
```

---

### RN version compatibility matrix

| React Native | React | Hermes | Min iOS | Min Android |
|---|---|---|---|---|
| 0.86.x | 19.2.x | Bundled | 15.1 | API 24 |
| 0.85.x | 19.x | Bundled | 15.1 | API 24 |
| 0.76.x | 18.3.x | Bundled | 15.1 | API 24 |
| 0.75.x | 18.3.x | Bundled | 15.1 | API 24 |
| 0.74.x | 18.2.x | Bundled | 13.4 | API 23 |
| 0.73.x | 18.2.x | Bundled | 13.4 | API 23 |

---

## 8. Step 6 — Verify Everything Works

After any update, run through this checklist in order:

```mermaid
flowchart TD
    A([After Update]) --> B[npm test\nAll unit + component tests]
    B --> C{Tests pass?}
    C -->|❌ No| FIX1[Read test error\nCheck package changelog\nApply fix]
    FIX1 --> B
    C -->|✅ Yes| D[npx react-native run-ios\nBuild and check iOS]
    D --> E{iOS builds?}
    E -->|❌ No| FIX2[Read Xcode error\nCheck pod versions]
    FIX2 --> D
    E -->|✅ Yes| F[npx react-native run-android\nBuild and check Android]
    F --> G{Android builds?}
    G -->|❌ No| FIX3[Read Gradle error\nCheck SDK versions]
    FIX3 --> F
    G -->|✅ Yes| H[Walk through the app manually\nTest all features]
    H --> I[git commit\nUpdate complete]

    style A fill:#4A90D9,color:#fff
    style I fill:#27AE60,color:#fff
    style FIX1 fill:#E74C3C,color:#fff
    style FIX2 fill:#E74C3C,color:#fff
    style FIX3 fill:#E74C3C,color:#fff
```

### Verification checklist

```sh
# 1. TypeScript type check (catches API changes)
npx tsc --noEmit

# 2. Lint check
npm run lint

# 3. All Jest tests
npm test

# 4. iOS build
npx react-native run-ios --simulator "iPhone 16 Pro"

# 5. Android build
npx react-native run-android

# 6. Release mode build (catches production-only issues)
npx react-native run-ios --mode Release --simulator "iPhone 16 Pro"
```

### Manual test — things to check in the running app

- [ ] App launches without crashing
- [ ] Login / Register flow works
- [ ] Navigation between screens works (forward and back)
- [ ] Data loads from storage correctly
- [ ] API calls succeed
- [ ] Images / camera picker works
- [ ] Text inputs work
- [ ] Keyboard shows and dismisses correctly
- [ ] App works on both iOS and Android

---

## 9. Useful Tools to Help You

### `npm-check-updates` — see all available updates

```sh
npm install -g npm-check-updates

# Show all updates available
ncu

# Update patch versions only (safest)
ncu --target patch
ncu -u --target patch && npm install

# Update minor versions only
ncu --target minor
ncu -u --target minor && npm install

# Interactive mode — choose which packages to update
ncu -i
```

### `depcheck` — find unused dependencies

```sh
npm install -g depcheck

# Show packages in package.json not actually used in code
depcheck
```

**Sample output:**

```
Unused dependencies
* react-native-vector-icons        ← you removed this from code but forgot package.json

Missing dependencies
* lodash                           ← you use this in code but forgot to install it
```

### `npm-check` — interactive update tool

```sh
npm install -g npm-check

# Interactively choose what to update
npm-check -u
```

### React Native Upgrade Helper

**URL:** https://react-native-upgrade-helper.vercel.app

Shows a diff of every file change between any two RN versions. Indispensable for major RN version updates.

### React Native Doctor

```sh
# Check your entire environment for problems
npx react-native doctor
```

**Sample output:**

```
✓ Node.js - Version 22.11.0
✓ npm - Version 10.8.2
✓ Watchman - Version 2023.06.19.00
✓ Xcode - Version 16.0
✗ CocoaPods - Not found            ← tells you what to fix
✓ Android SDK - Android SDK found
```

---

## 10. Version Number Reference

### Where each version lives in the project

```mermaid
flowchart TD
    A[package.json] -->|npm packages| B["react-native: 0.86.0\n@react-navigation: 7.2.4\njest: 29.6.3"]
    C[package-lock.json] -->|exact locked versions\nauto-generated, don't edit| D[All transitive dependencies\nat exact versions]
    E[ios/Podfile.lock] -->|exact pod versions\nauto-generated, don't edit| F[All CocoaPods\nat exact versions]
    G[android/build.gradle] -->|Android build| H["compileSdkVersion = 36\nkotlinVersion = 2.1.20"]
    I[android/gradle/wrapper/\ngradle-wrapper.properties] -->|Gradle tool| J["gradle-9.3.1-bin.zip"]
    K[android/app/build.gradle] -->|app config| L["versionCode = 1\nversionName = 1.0.0\ntargetSdkVersion = 36"]

    style A fill:#4A90D9,color:#fff
    style G fill:#3DDC84,color:#000
    style I fill:#3DDC84,color:#000
    style K fill:#3DDC84,color:#000
```

### File reference — what to edit where

| What you want to update | File to edit | Key field |
|---|---|---|
| npm package version | `package.json` | `"package-name": "^1.0.0"` |
| React Native version | `package.json` | `"react-native": "0.86.0"` |
| Gradle Wrapper | `android/gradle/wrapper/gradle-wrapper.properties` | `distributionUrl=...gradle-X.Y.Z-bin.zip` |
| Android Gradle Plugin | `android/build.gradle` | `classpath("com.android.tools.build:gradle:X.Y.Z")` |
| Android target SDK | `android/build.gradle` or `android/app/build.gradle` | `targetSdkVersion = 36` |
| Android Kotlin | `android/build.gradle` | `kotlinVersion = "2.1.20"` |
| iOS platform version | `ios/Podfile` | `platform :ios, '15.1'` |
| App version (user-facing) | `android/app/build.gradle` + `ios/.../Info.plist` | `versionName` / `CFBundleShortVersionString` |
| Storage adapter type | `src/storage/StorageAdapter.ts` + `src/storage/StorageContext.tsx` | Adapter type and context |
| Async storage adapter | `src/storage/adapters/asyncStorageAdapter.ts` | Async storage implementation |
| Google Drive adapter | `src/storage/adapters/googleDriveAdapter.ts` | Google Drive storage implementation |
| Local database adapter | `src/storage/adapters/localDatabaseAdapter.ts` | Local DB adapter |
| MMKV adapter | `src/storage/adapters/mmkvAdapter.ts` | MMKV adapter |
| Security screens | `src/screens/security/*.tsx` | SSL pinning, biometrics, encryption, device security, etc. |
| Storage selection screen | `src/screens/StorageSelectionScreen.tsx` | Storage type picker |

---

## 11. Common Errors After Updating

### npm / JavaScript errors

| Error | Cause | Fix |
|---|---|---|
| `Cannot find module 'X'` | Package not installed or wrong version | `rm -rf node_modules && npm install` |
| `TypeError: X is not a function` | API changed in new version | Read the package CHANGELOG for breaking changes |
| `Invariant Violation: X` | Component API changed | Check the migration guide for the updated package |
| `SyntaxError: Cannot use import statement` | ESM package not in `transformIgnorePatterns` | Add the package to the list in `jest.config.js` |
| React hooks error (`invalid hook call`) | Two copies of React installed | Run `npm ls react` — should show only one version |

### iOS / Pod errors

| Error | Cause | Fix |
|---|---|---|
| `Unable to find a specification for 'X'` | Pod spec not in local cache | `bundle exec pod repo update && bundle exec pod install` |
| `CDN: trunk Repo update failed` | No internet / CocoaPods CDN issue | `bundle exec pod install --repo-update` |
| `Podfile.lock out of date` | npm packages updated but pods not re-installed | `cd ios && bundle exec pod install && cd ..` |
| `Undefined symbols for architecture arm64` | Native library built for wrong arch | `rm -rf ios/Pods && bundle exec pod install` |
| `Command PhaseScriptExecution failed` | Build script error after pod update | Clean DerivedData: `rm -rf ~/Library/Developer/Xcode/DerivedData` |
| `Multiple commands produce 'X'` | Duplicate files in build | Clean: `Product → Clean Build Folder` in Xcode |

### Android / Gradle errors

| Error | Cause | Fix |
|---|---|---|
| `Minimum supported Gradle version is X` | AGP version requires newer Gradle | Update `gradle-wrapper.properties` to the required Gradle version |
| `compileSdkVersion is not specified` | Missing SDK config | Add `compileSdkVersion` to `android/app/build.gradle` |
| `Failed to find Build Tools revision X` | Build tools version not installed | Install via Android Studio → SDK Manager |
| `JAVA_HOME is not set` | Java not configured | Set `JAVA_HOME` to JDK 17 path |
| `Could not resolve com.android.tools.build:gradle:X` | AGP version doesn't exist | Check spelling and use a real released version |
| `Duplicate class kotlin.collections` | Kotlin version conflict | Pin `kotlinVersion` in `android/build.gradle` |
| `minSdkVersion X < X` | Library requires higher min SDK | Raise `minSdkVersion` in `android/app/build.gradle` |

### Full reset — when nothing else works

```sh
# Nuclear option — clears everything and starts fresh

# 1. Clear npm
rm -rf node_modules
npm cache clean --force
npm install

# 2. Clear iOS
rm -rf ios/Pods ios/build ios/.xcode.env.local
bundle exec pod install

# 3. Clear Android
cd android && ./gradlew clean && cd ..
rm -rf android/.gradle

# 4. Clear Xcode derived data
rm -rf ~/Library/Developer/Xcode/DerivedData

# 5. Clear Metro cache
npx react-native start --reset-cache
```

---

## 12. Quick Command Reference

### Check what's outdated

```sh
npm outdated                              # npm packages
bundle exec pod outdated                  # iOS pods
cat android/gradle/wrapper/gradle-wrapper.properties  # Gradle version
```

### Safe update workflow (beginner recommended)

```sh
# 1. Create a branch
git checkout -b update/dependencies

# 2. Check what's outdated
npm outdated

# 3. Update within safe range
npm update

# 4. Reinstall cleanly
rm -rf node_modules && npm install

# 5. Update iOS pods
cd ios && bundle exec pod install && cd ..

# 6. Clean Android
cd android && ./gradlew clean && cd ..

# 7. Run tests
npm test

# 8. Run iOS
npx react-native run-ios --simulator "iPhone 16 Pro"

# 9. Run Android
npx react-native run-android

# 10. Commit if everything works
git add .
git commit -m "chore: update dependencies"
```

### Update a single package safely

```sh
# Check what version is available
npm info react-navigation versions

# Install specific version
npm install @react-navigation/native@7.3.0

# Reinstall pods if it's a native library
cd ios && bundle exec pod install && cd ..

# Test
npm test && npx react-native run-ios
```

### Update React Native version

```sh
# 1. Read the diff at https://react-native-upgrade-helper.vercel.app
# 2. Update npm
npm install react-native@NEW_VERSION react@MATCHING_REACT_VERSION
# 3. Apply file changes from Upgrade Helper
# 4. Update pods
cd ios && bundle exec pod install --repo-update && cd ..
# 5. Clean Android
cd android && ./gradlew clean && cd ..
# 6. Clear all caches
npx react-native start --reset-cache
watchman watch-del-all
# 7. Verify
npm test && npx react-native run-ios && npx react-native run-android
```
