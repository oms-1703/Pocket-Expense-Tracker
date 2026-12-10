# Pocket Expense Tracker

![Platform](https://img.shields.io/badge/Platform-Android%20%28Capacitor%207%29-3DDC84?style=flat-square&logo=android&logoColor=white)
![Stack](https://img.shields.io/badge/Frontend-HTML5%20%7C%20Tailwind%20CSS%20%7C%20Vanilla%20JS-F7DF1E?style=flat-square)
![Auth](https://img.shields.io/badge/Auth-Local%20Only%20%28%2B91%20%2B%204--Digit%20PIN%29-6B3E20?style=flat-square)
![Storage](https://img.shields.io/badge/Storage-On--Device%20localStorage-574538?style=flat-square)

**Pocket** is a calm, mobile-first personal expense tracker packaged as an Android application with **Capacitor**. Built with vanilla HTML, CSS, and JavaScript using the **Pocket** design system, it lets users record income, categorized expenses, and recurring fixed-expense rules locally on their device with `+91` mobile registration and a hashed 4-digit PIN lock.

---

## Project Overview

Pocket started as a Google Stitch mobile prototype and was unified into a single-page web application (`www/`) wrapped for Android (`com.pocket.expensetracker`) using Capacitor 7.

- **100% On-Device Data:** All user profile data, expense entries, and fixed-expense rules stay inside the device's `localStorage`.
- **No Backend or Cloud Services:** There is no Firebase, no OTP/SMS verification, no remote API, and no cloud sync.
- **Tactile Cushion Visual Design:** Charcoal-black canvas (`#141210`) paired with warm cream cards (`#FAF4EC`), espresso-brown primary actions (`#6B3E20`), `Outfit` / `Commissioner` / `Red Hat Mono` typography, and `₹` (`en-IN`) currency formatting.

---

## Features

### 1. Local Mobile Number Registration (`+91`)

- First-time onboarding prompts for a **10-digit Indian mobile number** with a fixed `+91` prefix.
- Validates digits client-side (`/^[6-9]\d{9}$/`)—no OTP or SMS is sent.

### 2. 4-Digit PIN Setup and Confirmation

- Users create and confirm a **4-digit numeric PIN** (`/^\d{4}$/`) with show/hide visibility toggles.
- Validates PIN format and confirmation match before saving the local profile (`pocket_auth_profile`).

### 3. PIN Lock on Subsequent Launches and Lock / Log Out

- Every fresh app launch starts locked and displays the **PIN Lock** screen showing the masked mobile number (`+91 ••••••XXXX`).
- Includes a **Lock** button in the main hub header and footer to lock the session immediately.
- Includes a **Log out** option (with an inline confirmation prompt) that clears only `pocket_auth_profile` so a new number/PIN can be configured **without deleting saved expenses or fixed rules**.
- Integrates with the Android hardware Back button via `@capacitor/app`.

### 4. Personal Expense Tracking

- **Summary and Date-Range Filter:** Filter entries across any date range up to the last **6 months** (defaults to the 1st of the current month through today).
- **Totals and Ledger:** Displays **Total received** and **Total spent** in Indian Rupees (`₹`) alongside a reverse-chronological date-wise list of entries.

### 5. Money Received and Money Spent

- **Date Selector:** Choose the entry date (defaults to today) before logging a transaction.
- **Money Received:** Record income source (required), amount in `₹` (required, `> 0`), and an optional note.
- **Money Spent:** Pick one of 8 built-in categories, then enter the amount in `₹` and an optional note:
  - Food, drinks, and cafés
  - Transport and vehicle expenses, including petrol
  - Groceries
  - Medicine
  - Fees and rent
  - Clothes shopping
  - Study materials
  - Other

### 6. Fixed Expense Rules

- Create recurring **Daily** or **Monthly** (day `1–31`) expense rules with a name, amount (`₹`), category, start date, and optional end date.
- Rules are listed in the Fixed Expense Rules screen and automatically expanded into date-wise expense records up to today when viewing **Track expenses**.

### 7. Delete Expense

- Accessible from the **Add an update** screen below **Fixed expense**.
- **Date Picker:** Choose a transaction date (defaults to the active selected date or today) to view `spent` expenses recorded on that date, or an empty state if none exist.
- **Select and Confirm:** Select a single expense card (displaying its category and amount in `₹`) to open the confirmation dialog, with the option to **Cancel** and leave all stored data unchanged.
- **Targeted Deletion and Recalculation:** Verifies both the unique transaction ID and `type === 'spent'` so only the selected expense is deleted; **Total spent** recalculates and updates immediately while **Total received**, `received` transactions, and fixed-expense rules remain unaffected.

---

## **Screenshots**

| Dashboard | Add Expense | Expense History |
|:---:|:---:|:---:|
| ![Dashboard](screenshots/dashboard.png.jpeg) | ![Add Expense](screenshots/add-expense.png.jpeg) | ![Expense History](screenshots/history.png.jpeg) |

---

## Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES5-style IIFE in `www/app.js`)
- **Styling and Icons:** Tailwind CSS (Play CDN with `@tailwindcss/forms` and `@tailwindcss/container-queries` plugins + inline design-token config), custom CSS (`www/styles.css`), Google Fonts (`Outfit`, `Commissioner`, `Red Hat Mono`), and `Material Symbols Outlined`
- **Local Cryptography:** Web Crypto API (`crypto.subtle` PBKDF2-SHA256, 100,000 iterations with a 16-byte random salt from `crypto.getRandomValues`), plus a pure-JS iterated SHA-256 fallback (`SHA256-ITER-4096`) when `crypto.subtle` is unavailable
- **Mobile Runtime and Native Wrapper:** Capacitor `^7.0.0` (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/app`)
- **Android Build Toolchain:** Gradle `8.11.1`, Android Gradle Plugin `8.7.2`, Android `minSdkVersion` `23`, `compileSdkVersion` `35`, `targetSdkVersion` `35`

---

## Project Folder Structure

```text
stitch_mobile_expense_tracker_prototype/
├── www/                           # Active Capacitor web bundle packaged into Android
│   ├── index.html                 # Unified SPA markup (onboarding, PIN lock, hub, forms, tracker)
│   ├── app.js                     # Routing, auth/PIN hashing, localStorage persistence, Back button
│   └── styles.css                 # Icon rules, SVG background fallback, surface enter animation
├── android/                       # Native Android Gradle project generated by Capacitor
│   ├── app/
│   │   ├── build.gradle
│   │   └── src/main/
│   │       ├── AndroidManifest.xml
│   │       ├── java/com/pocket/expensetracker/MainActivity.java
│   │       └── res/               # Launcher icons, splash screens, strings, styles
│   ├── build.gradle
│   ├── capacitor.settings.gradle
│   ├── variables.gradle           # minSdkVersion 23, compileSdkVersion 35, targetSdkVersion 35
│   ├── gradlew                    # Gradle 8.11.1 wrapper (Unix/macOS)
│   └── gradlew.bat                # Gradle 8.11.1 wrapper (Windows)
├── 1._welcome_sign_in/            # Original standalone Stitch export screens (reference)
├── 2._verification_code/
├── 4a._personal_expenses/
├── 5a._add_update_date_type/
├── 5b._money_received/
├── 5c._money_spent/
├── 5d._fixed_expense_rules/
├── 6._track_expenses/
├── index.html                     # Original unified Stitch web prototype (root)
├── app.js
├── styles.css
├── pocket_design_system.md        # Pocket color, typography, spacing, and motion tokens
├── capacitor.config.json          # Capacitor config (appId: com.pocket.expensetracker, webDir: www)
├── package.json                   # npm scripts and Capacitor dependencies
├── package-lock.json
└── .gitignore                     # Excludes node_modules, build outputs, APKs, local.properties, _backup/
```

> Local-only directories and generated artifacts (`node_modules/`, `_backup/`, `android/local.properties`, `android/.gradle/`, and `android/app/build/`) are excluded via `.gitignore`.

---

## Prerequisites

- **Node.js and npm** (verified with Node `v26.14.0` and npm `11.21.3`)
- **Java JDK 21 LTS** (or JDK 17 LTS) with `JAVA_HOME` configured
  - Gradle `8.11.1` fails on Java 25 (`Unsupported class file major version 69`), so use JDK 21 or JDK 17 rather than Android Studio's bundled JBR 25.
- **Android Studio and Android SDK** with:
  - Android SDK Platform **API 35** (`android-35`)
  - Android SDK Build-Tools (`34.0.0` / `36.0.0`) and Platform-Tools (`adb`)
  - `ANDROID_HOME` environment variable pointing to your Android SDK directory

---

## Installation and Setup

1. **Clone the repository and enter the project directory:**

   ```bash
   git clone https://github.com/oms-1703/<your-repo-name>.git
   cd <your-repo-name>
   ```

2. **Install npm dependencies:**

   ```bash
   npm install
   ```

   If Windows PowerShell blocks `npm.ps1` due to execution policy, use Command Prompt or run:

   ```powershell
   npm.cmd install
   ```

3. **Sync web assets (`www/`) into the Android project:**

   ```bash
   npm run cap:sync
   ```

   This runs `npx cap sync android` (use `npm.cmd run cap:sync` or `npx.cmd cap sync android` in restricted PowerShell).

---

## Running and Building the Android Application

### Option 1: Build Debug APK via Gradle CLI

From the project root (after running `npm run cap:sync`):

**Windows (PowerShell / Command Prompt):**

```powershell
cd android
.\gradlew.bat assembleDebug --no-daemon
cd ..
```

**macOS / Linux:**

```bash
cd android
./gradlew assembleDebug --no-daemon
cd ..
```

The generated debug APK will be written to:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

To install the APK on a connected Android device or running emulator via `adb` (from the project root):

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### Option 2: Open in Android Studio

```bash
npm run cap:open
```

In Android Studio, verify **Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK** is set to **JDK 21** (or **JDK 17**), then click **Run** or **Build → Build APK(s)**.

### Option 3: Preview the Web App Locally in a Browser

Serve the `www/` directory over HTTP (for example, using any static file server):

```bash
npx serve www
```

> Serving over `http://localhost` (a secure context) enables the Web Crypto `crypto.subtle` PBKDF2-SHA256 path.

---

## Privacy and Security Notes

- **Local-Only Authentication:** Mobile number registration (`+91`) and 4-digit PIN verification happen strictly on the device. There is no server, no OTP service, no Firebase, and no external authentication provider.
- **PIN Hashing:** During onboarding, a random 16-byte salt is generated (`crypto.getRandomValues`) and the PIN is hashed using **PBKDF2 with SHA-256 (100,000 iterations)** via `window.crypto.subtle` (or a 4,096-iteration salted SHA-256 fallback if `crypto.subtle` is unavailable). Only `{ mobile, countryCode, pinSalt, pinHash, hashAlgo, createdAt }` is stored in `localStorage` under `pocket_auth_profile`—the raw PIN is never stored.
- **Storage Characteristics (`localStorage`):** `localStorage` is **not an encrypted database**. While the PIN itself is stored as a salted hash, expense records (`pocket_personal_entries`) and recurring rules (`pocket_personal_fixed_rules`) are stored as plaintext JSON inside the app's WebView `localStorage` sandbox.

---

## Current Limitations

- **Unencrypted Expense Storage and No Cloud Backup:** Expense entries and fixed rules are stored in WebView `localStorage`—uninstalling the app or clearing app storage permanently deletes local data.
- **External CDN Assets:** `www/index.html` currently loads Tailwind CSS (`cdn.tailwindcss.com`), Google Fonts (`Outfit`, `Commissioner`, `Red Hat Mono`), Material Symbols Outlined icons, and an optional background image from external URLs. An internet connection is required on first/uncached load for full styling and icon fonts (a local SVG background pattern fallback is included in `www/styles.css`).
- **Limited Editing and Deletion:** Individual `spent` expenses can be removed via **Delete Expense**, while editing entries or deleting `received` transactions and fixed-expense rules from the UI is not yet supported.
- **No PIN Recovery Without Re-Onboarding:** Because there is no OTP or backend, forgetting the PIN requires using **Switch number / Log out** (which resets the PIN profile while keeping saved expenses intact).
- **Debug Build Only:** Release signing configuration (`keystore` / `signingConfigs`) is not yet configured for Play Store distribution.

---

## Future Improvements

- Bundle Tailwind CSS and fonts/icons locally inside `www/` for 100% offline UI rendering.
- Migrate storage from `localStorage` to SQLite (`@capacitor-community/sqlite`) or encrypted on-device storage, plus JSON/CSV export and import.
- Add edit actions for transactions and edit/delete actions for received entries and fixed-expense rules.
- Add spending analytics, monthly budgets, and category breakdowns.
- Optional biometric unlock (Android BiometricPrompt) alongside the 4-digit PIN.
- Configure release keystore signing to produce release `.apk` / `.aab` builds.

---

## Author

**oms-1703**
