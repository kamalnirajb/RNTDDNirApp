# App Store & Google Play Publishing Guide

> Covers two approaches: **Expo (EAS)** and **Bare React Native CLI**  
> From source code → IPA / AAB → App Store / Play Store

---

## Table of Contents

1. [Choosing Your Approach](#1-choosing-your-approach)
2. [End-to-End Overview](#2-end-to-end-overview)
3. [Prerequisites](#3-prerequisites)
4. [Approach A — Expo (EAS Build + EAS Submit)](#4-approach-a--expo-eas-build--eas-submit)
   - [A1. Project Setup & EAS Init](#a1-project-setup--eas-init)
   - [A2. Configure eas.json](#a2-configure-easjson)
   - [A3. Build IPA / AAB with EAS](#a3-build-ipa--aab-with-eas)
   - [A4. Submit with EAS Submit](#a4-submit-with-eas-submit)
   - [A5. EAS Review & Release Flow](#a5-eas-review--release-flow)
5. [Approach B — Bare React Native CLI](#5-approach-b--bare-react-native-cli)
   - [B1. iOS: Certificates & Provisioning](#b1-ios-certificates--provisioning)
   - [B2. iOS: Xcode Project Configuration](#b2-ios-xcode-project-configuration)
   - [B3. iOS: Build the IPA](#b3-ios-build-the-ipa)
   - [B4. iOS: Submit to App Store Connect](#b4-ios-submit-to-app-store-connect)
   - [B5. Android: Keystore Setup](#b5-android-keystore-setup)
   - [B6. Android: Gradle Signing Configuration](#b6-android-gradle-signing-configuration)
   - [B7. Android: Build the AAB](#b7-android-build-the-aab)
   - [B8. Android: Submit to Play Console](#b8-android-submit-to-play-console)
   - [B9. Review & Release (Both Stores)](#b9-review--release-both-stores)
6. [Version Bump Checklist](#6-version-bump-checklist)
7. [Common Errors & Fixes](#7-common-errors--fixes)

---

## 1. Choosing Your Approach

```mermaid
flowchart TD
    A([Your React Native Project]) --> B{What kind of project?}

    B -->|Created with\ncreate-expo-app\nor uses Expo SDK| C[Approach A\nExpo EAS Build + Submit]
    B -->|Created with\nreact-native init\nor bare CLI project| D[Approach B\nBare React Native CLI]

    C --> E[EAS manages:\n• Certs & provisioning\n• Cloud builds\n• Store submission\n• OTA updates]

    D --> F[You manage:\n• Xcode certs manually\n• Local or CI builds\n• Transporter / Play Console upload]

    E --> G{Can I migrate?}
    G -->|Yes| H[npx install-expo-modules\nConverts CLI project to Expo]
    G -->|Prefer CLI| D

    style A fill:#4A90D9,color:#fff
    style C fill:#4630EB,color:#fff
    style D fill:#1A1A2E,color:#fff
    style E fill:#4630EB,color:#fff
    style F fill:#1A1A2E,color:#fff
```

**Decision table:**

| Factor | Expo (EAS) | Bare CLI |
|---|---|---|
| Cert management | Automatic — EAS stores & rotates | Manual — you own every file |
| Build machine | Expo's cloud servers | Your Mac or CI runner |
| Build cost | Free tier (30 builds/month), paid plans | Free — your hardware |
| OTA updates | Built-in with EAS Update | Not available natively |
| Native module support | Full support with config plugins | Full support |
| macOS required for iOS build | No — EAS builds in cloud | Yes |
| Best for | Teams, CI-first, no Mac | Solo devs, full control |

---

## 2. End-to-End Overview

```mermaid
flowchart TD
    SRC([React Native Source Code]) --> CHK{Choose approach}

    CHK -->|Expo EAS| EA_IOS
    CHK -->|Expo EAS| EA_AND
    CHK -->|Bare CLI| BA_IOS
    CHK -->|Bare CLI| BA_AND

    subgraph EXPO["Expo EAS Path"]
        EA_IOS[eas build --platform ios] --> EA_IPA[.ipa in EAS cloud]
        EA_AND[eas build --platform android] --> EA_AAB[.aab in EAS cloud]
        EA_IPA --> EA_SUB_IOS[eas submit --platform ios]
        EA_AAB --> EA_SUB_AND[eas submit --platform android]
    end

    subgraph CLI["Bare CLI Path"]
        BA_IOS[Xcode Archive\n+ Export IPA] --> BA_IPA[.ipa on disk]
        BA_AND[gradlew bundleRelease] --> BA_AAB[.aab on disk]
        BA_IPA --> BA_SUB_IOS[Transporter / altool upload]
        BA_AAB --> BA_SUB_AND[Play Console upload]
    end

    EA_SUB_IOS & BA_SUB_IOS --> ASC[App Store Connect\nMetadata + Review]
    EA_SUB_AND & BA_SUB_AND --> GPC[Google Play Console\nMetadata + Review]

    ASC --> APPLE_REV{Apple Review\n1–3 days}
    GPC --> GOOGLE_REV{Google Review\n1–3 days}

    APPLE_REV -->|Approved| IOS_LIVE([Live on App Store])
    GOOGLE_REV -->|Approved| AND_LIVE([Live on Play Store])

    style SRC fill:#4A90D9,color:#fff
    style IOS_LIVE fill:#27AE60,color:#fff
    style AND_LIVE fill:#27AE60,color:#fff
    style APPLE_REV fill:#E67E22,color:#fff
    style GOOGLE_REV fill:#E67E22,color:#fff
    style EXPO fill:#2D2D5E,color:#fff
    style CLI fill:#1A252F,color:#fff
```

---

## 3. Prerequisites

### Expo (EAS) Prerequisites

| Requirement | iOS | Android |
|---|---|---|
| Expo account (free) at expo.dev | Required | Required |
| EAS CLI installed | Required | Required |
| Apple Developer Account ($99/yr) | Required | Not needed |
| Google Play Developer Account ($25) | Not needed | Required |
| macOS + Xcode | Not needed (cloud builds) | Not needed |
| Node 18+ | Required | Required |

```sh
# Install EAS CLI globally
npm install -g eas-cli

# Log in to Expo account
eas login
```

### Bare CLI Prerequisites

| Requirement | iOS | Android |
|---|---|---|
| macOS machine | Required | Required for RN build |
| Xcode 15+ | Required | Not needed |
| Apple Developer Account ($99/yr) | Required | Not needed |
| Google Play Developer Account ($25) | Not needed | Required |
| Android Studio + JDK 17 | Not needed | Required |
| Ruby + Bundler + CocoaPods | Required | Not needed |
| Node 22+ (see package.json engines field) | Required | Required |

---

## 4. Approach A — Expo (EAS Build + EAS Submit)

### A1. Project Setup & EAS Init

```mermaid
flowchart TD
    A([New or Existing Project]) --> B{Already using Expo?}
    B -->|Yes\ncreate-expo-app| C[eas init]
    B -->|No\nbare CLI project| D[npx install-expo-modules\nAdds Expo to CLI project]
    D --> C
    C --> E[Creates project on expo.dev\nLinks eas.json to project]
    E --> F[eas build:configure\nGenerates / updates eas.json]
    F --> G{First iOS build?}
    G -->|Yes| H[eas credentials\nEAS generates & stores certs]
    G -->|Already have certs| I[Import existing certs\neas credentials --platform ios]
    H & I --> J([Ready to build])

    style A fill:#4630EB,color:#fff
    style J fill:#27AE60,color:#fff
```

```sh
# For a new project
npx create-expo-app MyApp
cd MyApp

# For an existing bare CLI project
npx install-expo-modules@latest

# Initialize EAS in either case
eas init
eas build:configure
```

**`app.json` / `app.config.js` required fields:**

```json
{
  "expo": {
    "name": "RNTDDNirApp",
    "slug": "rntddnirapp",
    "version": "1.0.0",
    "ios": {
      "bundleIdentifier": "com.yourcompany.rntddnirapp",
      "buildNumber": "1"
    },
    "android": {
      "package": "com.yourcompany.rntddnirapp",
      "versionCode": 1
    }
  }
}
```

---

### A2. Configure eas.json

```mermaid
flowchart LR
    A[eas.json] --> B{Build profiles}
    B --> C[development\nDebug build\nFor Expo Go / dev client]
    B --> D[preview\nRelease build\nInternal distribution]
    B --> E[production\nRelease build\nApp Store / Play Store]
    E --> F[iOS: autoIncrement buildNumber]
    E --> G[Android: autoIncrement versionCode]

    style A fill:#4630EB,color:#fff
    style E fill:#27AE60,color:#fff
```

**`eas.json`:**

```json
{
  "cli": {
    "version": ">= 10.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal",
      "ios": { "simulator": false },
      "android": { "buildType": "apk" }
    },
    "production": {
      "autoIncrement": true,
      "ios": {
        "distribution": "store"
      },
      "android": {
        "buildType": "app-bundle"
      }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "you@example.com",
        "ascAppId": "1234567890",
        "appleTeamId": "ABCDE12345"
      },
      "android": {
        "serviceAccountKeyPath": "./google-play-key.json",
        "track": "production"
      }
    }
  }
}
```

---

### A3. Build IPA / AAB with EAS

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant EAS as EAS Cloud
    participant Certs as Cert Storage
    participant Output as Build Artifact

    Dev->>EAS: eas build --platform ios --profile production
    EAS->>Certs: Fetch or create\nDistribution cert + Profile
    Certs-->>EAS: Signing materials ready
    EAS->>EAS: Clone repo + npm install
    EAS->>EAS: pod install (macOS worker)
    EAS->>EAS: xcodebuild archive + export
    EAS-->>Output: .ipa uploaded to EAS CDN

    Dev->>EAS: eas build --platform android --profile production
    EAS->>Certs: Fetch upload keystore
    Certs-->>EAS: Keystore ready
    EAS->>EAS: Clone repo + npm install
    EAS->>EAS: gradlew bundleRelease
    EAS-->>Output: .aab uploaded to EAS CDN

    Dev->>EAS: eas build:list
    EAS-->>Dev: Build status + download URLs
```

```sh
# Build for iOS (runs on Expo cloud macOS worker)
eas build --platform ios --profile production

# Build for Android
eas build --platform android --profile production

# Build both at once
eas build --platform all --profile production

# Check build status
eas build:list

# Download the artifact
eas build:download --id <build-id>
```

**EAS handles automatically:**
- Apple Distribution certificate creation & renewal
- Provisioning profile generation & registration of devices
- Android keystore generation & secure storage
- Incrementing build numbers (`autoIncrement: true`)

---

### A4. Submit with EAS Submit

```mermaid
flowchart TD
    A([EAS Build Artifact\n.ipa / .aab on CDN]) --> B{Submit platform}

    B -->|iOS| C[eas submit --platform ios]
    B -->|Android| D[eas submit --platform android]

    C --> E{Auth method}
    E -->|App Store API Key| F[Requires:\nascAppId, appleTeamId\n+ API Key credentials]
    E -->|Apple ID + Password| G[Requires:\nappleId\n+ app-specific password]
    F & G --> H[EAS uploads IPA\nto App Store Connect]

    D --> I[Requires:\nGoogle Service Account\ngoogle-play-key.json]
    I --> J{Which track?}
    J -->|internal| K[Internal testing\n< 5 min — no review]
    J -->|alpha| L[Closed alpha]
    J -->|beta| M[Open beta]
    J -->|production| N[Full release]
    K & L & M & N --> O[EAS uploads AAB\nto Play Console]

    H --> P([In App Store Connect\nReady for metadata + review])
    O --> Q([In Play Console\nReady for metadata + review])

    style A fill:#4630EB,color:#fff
    style P fill:#27AE60,color:#fff
    style Q fill:#27AE60,color:#fff
```

```sh
# Submit iOS — uses eas.json submit.production.ios config
eas submit --platform ios --profile production

# Submit Android
eas submit --platform android --profile production

# Build AND submit in one command
eas build --platform all --profile production --auto-submit

# Submit a specific previously built artifact
eas submit --platform ios --id <build-id>
```

**Google Play service account setup (one-time):**

```
1. Google Play Console → Setup → API access
2. Link to a Google Cloud project
3. Create a Service Account → grant "Release Manager" role
4. Download JSON key → save as google-play-key.json
5. Reference in eas.json: "serviceAccountKeyPath": "./google-play-key.json"
```

---

### A5. EAS Review & Release Flow

```mermaid
flowchart TD
    A([EAS Submit Complete]) --> B[Add metadata in store consoles\nDescriptions, screenshots, privacy]

    B --> C{Submit for review}

    C -->|Apple| D{Apple Review\n1–3 days}
    D -->|Approved ✅| E[Release manually\nor auto-release]
    D -->|Rejected ❌| F[Fix code\neas build again\neas submit again]
    F --> D

    C -->|Google| G{Google Review\n1–3 days for prod\nMinutes for internal}
    G -->|Approved ✅| H[Staged rollout\n10% → 100%]
    G -->|Rejected ❌| I[Fix policy issue\neas build again\neas submit again]
    I --> G

    E --> J([Live on App Store])
    H --> K([Live on Play Store])

    style J fill:#27AE60,color:#fff
    style K fill:#27AE60,color:#fff
    style D fill:#E67E22,color:#fff
    style G fill:#3DDC84,color:#000
    style F fill:#E74C3C,color:#fff
    style I fill:#E74C3C,color:#fff
```

**OTA updates (Expo-only bonus):**

```sh
# Push a JS-only update without going through store review
eas update --branch production --message "Fix login crash"
```

> OTA updates only work for JS/asset changes. Native code changes always require a new build and store review.

---

## 5. Approach B — Bare React Native CLI

> This approach covers React Native 0.86 project setup.

### B1. iOS: Certificates & Provisioning

```mermaid
flowchart TD
    A([developer.apple.com]) --> B[Create App ID\nIdentifiers → App IDs]
    B --> C[Enable Capabilities\nPush, Camera, etc.]
    C --> D[Create Distribution Certificate\nCertificates → (+) → Apple Distribution]
    D --> E[Generate CSR from Keychain Access\nUpload CSR → Download .cer]
    E --> F[Double-click .cer\nInstalls into Keychain]
    F --> G[Create Provisioning Profile\nProfiles → (+) → App Store Connect]
    G --> H[Link: App ID + Dist Cert]
    H --> I[Download .mobileprovision\nDouble-click to install]
    I --> J([Certs installed\nReady for Xcode])

    style A fill:#4A90D9,color:#fff
    style J fill:#27AE60,color:#fff
```

**Generate CSR (one-time per machine):**

```
Keychain Access → Certificate Assistant
→ Request a Certificate from a Certificate Authority
→ Saved to disk
→ Upload to developer.apple.com
```

---

### B2. iOS: Xcode Project Configuration

```mermaid
flowchart LR
    A[Open\nios/RNTDDNirApp.xcworkspace] --> B[Select RNTDDNirApp target]
    B --> C[General tab\nSet Bundle ID + Version + Build]
    C --> D[Signing & Capabilities]
    D --> E{Auto-manage?}
    E -->|Yes — simpler| F[Select Team\nXcode handles certs automatically]
    E -->|No — manual| G[Select downloaded\nProvisioning Profile]
    F & G --> H[Info.plist\nAdd NSUsage keys]
    H --> I[Set Deployment Target\niOS 15.0+]
    I --> J([Xcode ready\nfor Archive])

    style A fill:#4A90D9,color:#fff
    style J fill:#27AE60,color:#fff
```

**Key Xcode fields:**

| Field | Location | Value |
|---|---|---|
| Bundle Identifier | General → Identity | `com.yourcompany.rntddnirapp` |
| Version | General → Identity | `1.0.0` (user-facing) |
| Build | General → Identity | `1` (increment each upload) |
| Deployment Target | General | iOS 15.0+ |
| Signing Team | Signing & Capabilities | Your Developer team |

**`ios/RNTDDNirApp/Info.plist` — required usage keys:**

```xml
<key>NSCameraUsageDescription</key>
<string>Used to update your profile photo</string>

<key>NSPhotoLibraryUsageDescription</key>
<string>Used to select a profile photo</string>

<key>CFBundleDisplayName</key>
<string>RNTDDNirApp</string>
```

---

### B3. iOS: Build the IPA

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant Terminal
    participant Xcode
    participant Organizer as Xcode Organizer
    participant Disk as Local Disk

    Dev->>Terminal: npm install
    Dev->>Terminal: bundle exec pod install
    Terminal-->>Dev: ✅ Dependencies ready

    Dev->>Terminal: npx react-native bundle\n--platform ios --dev false\n--entry-file index.js\n--bundle-output ios/main.jsbundle
    Terminal-->>Dev: ✅ JS bundle created

    Dev->>Xcode: Set Destination:\n"Any iOS Device (arm64)"
    Dev->>Xcode: Product → Archive
    Xcode-->>Organizer: ✅ .xcarchive created

    Dev->>Organizer: Distribute App
    Organizer-->>Dev: Method?
    Dev->>Organizer: App Store Connect
    Organizer-->>Dev: Upload or Export?
    Dev->>Organizer: Export IPA
    Organizer-->>Disk: RNTDDNirApp.ipa
```

**Via command line (CI/CD):**

```sh
# 1. Install JS dependencies
npm install

# 2. Install iOS native dependencies
bundle exec pod install

# 3. Bundle JS
npx react-native bundle \
  --platform ios \
  --dev false \
  --entry-file index.js \
  --bundle-output ios/main.jsbundle \
  --assets-dest ios

# 4. Archive
xcodebuild archive \
  -workspace ios/RNTDDNirApp.xcworkspace \
  -scheme RNTDDNirApp \
  -sdk iphoneos \
  -archivePath ./build/RNTDDNirApp.xcarchive \
  CODE_SIGN_IDENTITY="Apple Distribution" \
  PROVISIONING_PROFILE_SPECIFIER="RNTDDNirApp App Store"

# 5. Export IPA
xcodebuild -exportArchive \
  -archivePath ./build/RNTDDNirApp.xcarchive \
  -exportOptionsPlist ExportOptions.plist \
  -exportPath ./build/ipa
```

**`ExportOptions.plist`:**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
  <key>method</key><string>app-store</string>
  <key>teamID</key><string>YOURTEAMID</string>
  <key>uploadBitcode</key><false/>
  <key>uploadSymbols</key><true/>
  <key>signingStyle</key><string>manual</string>
  <key>provisioningProfiles</key>
  <dict>
    <key>com.yourcompany.rntddnirapp</key>
    <string>RNTDDNirApp App Store</string>
  </dict>
</dict>
</plist>
```

---

### B4. iOS: Submit to App Store Connect

```mermaid
flowchart TD
    A([appstoreconnect.apple.com]) --> B[My Apps → + New App]
    B --> C[Name, Bundle ID, SKU\nPrimary Language]
    C --> D[App Information\nCategory, Age Rating, Privacy URL]
    D --> E[Pricing & Availability\nPrice tier + countries]
    E --> F[App Privacy\nDeclare data types collected]
    F --> G[iOS App — Prepare for Submission]
    G --> H[Screenshots\niPhone 6.7 required\niPad 12.9 if iPad supported]
    H --> I[Description, Keywords\nWhat's New]
    I --> J[Build section\nSelect uploaded build]
    J --> K[Review Info\nContact + demo credentials]
    K --> L[Submit for Review]
    L --> M([In Review])

    style A fill:#4A90D9,color:#fff
    style M fill:#E67E22,color:#fff
```

**Upload IPA via command line:**

```sh
# Via Transporter (GUI — drag and drop)
open -a Transporter

# Via xcrun altool (CLI)
xcrun altool --upload-app \
  --type ios \
  --file ./build/ipa/RNTDDNirApp.ipa \
  --apiKey YOUR_API_KEY \
  --apiIssuer YOUR_ISSUER_ID

# Via xcrun notarytool / newer tooling
xcrun notarytool submit ./build/ipa/RNTDDNirApp.ipa \
  --apple-id "you@example.com" \
  --password "@keychain:APP_SPECIFIC_PWD" \
  --team-id YOURTEAMID
```

**Screenshot sizes required:**

| Device | Size | Required |
|---|---|---|
| iPhone 6.7" (15 Pro Max) | 1290 × 2796 | Yes |
| iPhone 6.5" (11 Pro Max) | 1242 × 2688 | Optional |
| iPad Pro 12.9" (6th gen) | 2048 × 2732 | If iPad supported |

---

### B5. Android: Keystore Setup

```mermaid
flowchart TD
    A([Google Play Console\nplay.google.com/console]) --> B[Create Developer Account\nPay $25 one-time]
    B --> C[Create App\nTitle + Default language]
    C --> D[Generate Keystore\nkeytool command — one time only]
    D --> E[android/app/release.keystore]
    E --> F[Record securely:\nalias, keyPassword, storePassword]
    F --> G{Use Play App Signing?}
    G -->|Yes — Recommended| H[Upload keystore to Google\nGoogle manages distribution key\nYou only sign uploads]
    G -->|No — Self-managed| I[You manage both\nupload + distribution keys]
    H & I --> J([Ready for Gradle config])

    style A fill:#3DDC84,color:#000
    style J fill:#27AE60,color:#fff
```

**Generate keystore (one-time — never delete this file):**

```sh
keytool -genkey -v \
  -keystore android/app/release.keystore \
  -alias rntddnirapp-key-alias \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

> **Critical:** Back up `release.keystore` + all passwords to a password manager immediately. Losing it means you can never update your app on the Play Store.

---

### B6. Android: Gradle Signing Configuration

```mermaid
flowchart LR
    A[release.keystore\nfile on disk] --> B[android/gradle.properties\nStore passwords as env-style vars]
    B --> C[android/app/build.gradle\nsigningConfigs block reads vars]
    C --> D[buildTypes.release\nuses signingConfig.release]
    D --> E([Signed AAB / APK output])

    style A fill:#3DDC84,color:#000
    style E fill:#27AE60,color:#fff
```

**`android/gradle.properties`** — do not commit to git:

```properties
MYAPP_UPLOAD_STORE_FILE=release.keystore
MYAPP_UPLOAD_KEY_ALIAS=rntddnirapp-key-alias
MYAPP_UPLOAD_STORE_PASSWORD=your_store_password
MYAPP_UPLOAD_KEY_PASSWORD=your_key_password
```

**`android/app/build.gradle`:**

```groovy
android {
    defaultConfig {
        applicationId "com.yourcompany.rntddnirapp"
        versionCode 1          // Integer — increment each release
        versionName "1.0.0"    // User-facing string
        minSdkVersion 24
        targetSdkVersion 34
    }

    signingConfigs {
        release {
            storeFile file(MYAPP_UPLOAD_STORE_FILE)
            storePassword MYAPP_UPLOAD_STORE_PASSWORD
            keyAlias MYAPP_UPLOAD_KEY_ALIAS
            keyPassword MYAPP_UPLOAD_KEY_PASSWORD
        }
    }

    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled true
            proguardFiles getDefaultProguardFile("proguard-android.txt"), "proguard-rules.pro"
        }
    }
}
```

**`.gitignore`:**

```gitignore
android/app/release.keystore
android/gradle.properties
```

---

### B7. Android: Build the AAB

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant Terminal
    participant Gradle
    participant Output as build/outputs/

    Dev->>Terminal: npm install
    Terminal-->>Dev: ✅ JS dependencies ready

    Dev->>Terminal: npx react-native bundle\n--platform android --dev false\n--entry-file index.js\n--bundle-output android/app/src/main/assets/index.android.bundle
    Terminal-->>Dev: ✅ JS bundle created

    Dev->>Terminal: cd android && ./gradlew bundleRelease
    Terminal->>Gradle: Compile Java / Kotlin
    Gradle->>Gradle: Sign with release keystore
    Gradle-->>Output: app-release.aab ✅

    Note over Dev,Output: Optional: build APK for direct install
    Dev->>Terminal: ./gradlew assembleRelease
    Gradle-->>Output: app-release.apk ✅
```

```sh
# 1. Install JS dependencies
npm install

# 2. Bundle JS
npx react-native bundle \
  --platform android \
  --dev false \
  --entry-file index.js \
  --bundle-output android/app/src/main/assets/index.android.bundle \
  --assets-dest android/app/src/main/res

# 3. Build AAB (required for Play Store)
cd android && ./gradlew bundleRelease

# Optional: APK for direct install testing
cd android && ./gradlew assembleRelease
```

**Output location:**

```
android/app/build/outputs/
├── bundle/release/app-release.aab    ← upload to Play Store
└── apk/release/app-release.apk       ← direct install / testing
```

---

### B8. Android: Submit to Play Console

```mermaid
flowchart TD
    A([play.google.com/console]) --> B[Select your App]
    B --> C[Release → Testing or Production]
    C --> D{Choose track}
    D -->|Internal testing| E[≤100 testers\nNo review — live in minutes]
    D -->|Closed Alpha| F[Invite-only\nLight review]
    D -->|Open Beta| G[Public opt-in\nLight review]
    D -->|Production| H[Full public\nFull review 1–3 days]
    E & F & G & H --> I[Create new release]
    I --> J[Upload app-release.aab]
    J --> K[Release name + What's new]
    K --> L[Review release]
    L --> M[Roll out to track]
    M --> N([In Review / Live])

    style A fill:#3DDC84,color:#000
    style N fill:#27AE60,color:#fff
    style E fill:#27AE60,color:#fff
```

**Store listing required fields:**

| Section | Fields |
|---|---|
| Main store listing | App name, Short description (80 chars), Full description (4000 chars) |
| Graphics | Feature graphic (1024×500), App icon (512×512 PNG) |
| Phone screenshots | Min 2, max 8 per device type |
| Content rating | Complete IARC questionnaire |
| Privacy Policy URL | Required — must be a live URL |
| Data safety | Declare all data your app collects |

---

### B9. Review & Release (Both Stores)

```mermaid
flowchart TD
    subgraph APPLE["Apple Review"]
        AR([Submit for Review]) --> AB{Apple\nReview}
        AB -->|Approved ✅| AC{Release method}
        AB -->|Rejected ❌| AD[Read Resolution Center\nFix code\nIncrement Build number\nRe-archive + upload]
        AD --> AB
        AC -->|Manual| AE[App Store Connect\n→ Release This Version]
        AC -->|Auto| AF[Goes live immediately\nafter approval]
        AE & AF --> AG([Live on App Store 🎉])
    end

    subgraph GOOGLE["Google Review"]
        GR([Submit to Production]) --> GB{Google\nReview}
        GB -->|Approved ✅| GC[Staged rollout\n10% → 25% → 50% → 100%]
        GB -->|Rejected ❌| GD[Fix policy violation\nIncrement versionCode\nRebuild + upload AAB]
        GD --> GB
        GC --> GE([Live on Play Store 🎉])
    end

    style AG fill:#27AE60,color:#fff
    style GE fill:#27AE60,color:#fff
    style AB fill:#E67E22,color:#fff
    style GB fill:#3DDC84,color:#000
    style AD fill:#E74C3C,color:#fff
    style GD fill:#E74C3C,color:#fff
    style APPLE fill:#1A1A2E,color:#fff
    style GOOGLE fill:#1A2E1A,color:#fff
```

**Staged rollout schedule (recommended for Android):**

```
Day 1 →  10%  — monitor ANR rate + crash rate in Android Vitals
Day 2 →  25%  — check reviews for new complaints
Day 3 →  50%
Day 5 → 100%
```

---

## 6. Version Bump Checklist

```mermaid
flowchart LR
    START([Before every release]) --> A
    START --> B
    START --> C
    START --> D

    A[iOS user version\nInfo.plist\nCFBundleShortVersionString] --> E[e.g. 1.0.1]
    B[iOS build number\nInfo.plist\nCFBundleVersion] --> F[e.g. 12 — must be higher\nthan last upload]
    C[Android versionName\nbuild.gradle] --> G[e.g. 1.0.1]
    D[Android versionCode\nbuild.gradle] --> H[e.g. 12 — integer\nmust be strictly higher]

    E & F & G & H --> I[package.json version\nKeep in sync]
    I --> J[app.json version\nIf using Expo]
    J --> K[CHANGELOG.md\ngit tag v1.0.1]
    K --> DONE([Build & submit])

    style START fill:#4A90D9,color:#fff
    style DONE fill:#27AE60,color:#fff
```

**Files to update per release:**

| Platform | File | Field |
|---|---|---|
| iOS user-facing | `ios/RNTDDNirApp/Info.plist` | `CFBundleShortVersionString` → `1.0.1` |
| iOS build number | `ios/RNTDDNirApp/Info.plist` | `CFBundleVersion` → `12` |
| Android user-facing | `android/app/build.gradle` | `versionName "1.0.1"` |
| Android store code | `android/app/build.gradle` | `versionCode 12` |
| JS reference | `package.json` | `"version": "1.0.1"` |
| Expo only | `app.json` | `"version"`, `"buildNumber"`, `"versionCode"` |

---

## 7. Common Errors & Fixes

### iOS (Both Approaches)

| Error | Cause | Fix |
|---|---|---|
| `No profiles for ... were found` | Provisioning profile not installed | Re-download from developer.apple.com + double-click |
| `Archive scheme must have a run destination` | Device not set to "Any iOS Device" | Change destination in Xcode to "Any iOS Device (arm64)" |
| `ITMS-90096` | Missing iPhone 6.7" screenshots | Upload required screenshots in App Store Connect |
| `ITMS-90683` | Missing NSCameraUsageDescription | Add NSUsage keys to Info.plist |
| Build uploaded but not visible in ASC | Processing delay | Wait 15–30 min then refresh |
| `Provisioning profile doesn't include signing cert` | Cert mismatch | Regenerate provisioning profile that includes your cert |

### Android (Both Approaches)

| Error | Cause | Fix |
|---|---|---|
| `Keystore was tampered with` | Wrong store password | Double-check MYAPP_UPLOAD_STORE_PASSWORD |
| `Failed to read key` | Wrong alias | Verify with `keytool -list -keystore release.keystore` |
| `versionCode must be greater` | Forgot to increment | Increase versionCode in build.gradle |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Different signing key | Must use same keystore as all previous releases |
| `targetSdkVersion too low` | Play Store policy | Set targetSdkVersion to 34+ in build.gradle |
| AAB rejected: `You need a different package name` | Bundle ID taken | Change applicationId in build.gradle |

### EAS-Specific Errors

| Error | Cause | Fix |
|---|---|---|
| `eas: command not found` | EAS CLI not installed | `npm install -g eas-cli` |
| `Project not found` | Not linked to Expo account | Run `eas init` in project root |
| `Invalid credentials` | Apple ID / API key wrong | Run `eas credentials` to reset |
| `Build failed: pod install` | Native dep conflict | Check `ios/Podfile` for version pins |
| `Google Play API error 403` | Service account lacks permission | Grant "Release Manager" role in Play Console |
| `No bundle found at...` | entry-file mismatch in eas.json | Set `"entryFile"` in eas.json build profile |

---

## Full Pipeline Comparison

```mermaid
flowchart TD
    SRC([Source Code\n+ Tests passing]) --> VER[Bump versions]

    VER --> EAS_PATH
    VER --> CLI_PATH

    subgraph EAS_PATH["Expo EAS Path"]
        direction LR
        E1[eas build\n--platform all] --> E2[EAS cloud builds\n~15–25 min]
        E2 --> E3[eas submit\n--platform all]
        E3 --> E4[Add metadata\nin store consoles]
        E4 --> E5[Submit for review]
    end

    subgraph CLI_PATH["Bare CLI Path"]
        direction LR
        C1[iOS: pod install\nxcodebuild archive] --> C2[Export IPA\nUpload via Transporter]
        C3[Android: gradlew\nbundleRelease] --> C4[Upload AAB\nvia Play Console]
        C2 & C4 --> C5[Add metadata\nin store consoles]
        C5 --> C6[Submit for review]
    end

    E5 & C6 --> REV{Store Review\n1–3 days}

    REV -->|Approved| LIVE([Live in both stores 🎉])
    REV -->|Rejected| FIX[Fix → rebuild → resubmit]
    FIX --> REV

    style SRC fill:#4A90D9,color:#fff
    style LIVE fill:#27AE60,color:#fff
    style REV fill:#E67E22,color:#fff
    style FIX fill:#E74C3C,color:#fff
    style EAS_PATH fill:#2D2D5E,color:#fff
    style CLI_PATH fill:#1A252F,color:#fff
```
