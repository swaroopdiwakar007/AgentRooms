# App Store and Google Play requirements

Reference for the `deployer` agent and the owner when preparing an Expo app for the Apple App Store and Google Play. It lists every asset, text field, version number and declaration the stores need, with exact sizes and limits.

> **Last checked: 2026-12-04.** Store rules change several times a year. Before each submission, re-check the official pages in "Sources" below.
> - **Google Play** values were read from Google's official pages.
> - **Apple** screenshot, preview and text values come from a summary of Apple's App Store Connect pages, because the exact page text could not be captured. Items marked **(verify)** must be confirmed on the live Apple page before relying on them.
>
> `npm run store:check` checks the files in `store/` against these rules automatically. Its rules are in `tools/store/check-store-assets.js`.

---

## 1. Accounts and one-time setup

| Item | Apple App Store | Google Play |
|---|---|---|
| Developer account | Apple Developer Program, paid yearly. An organization account needs a D-U-N-S number. | Google Play Console, one-time registration fee. An organization account needs a D-U-N-S number. |
| App record | Create the app in App Store Connect: name, primary language, bundle ID, SKU. | Create the app in Play Console: name, default language, app or game, free or paid. |
| Permanent identifier | **Bundle ID** (Expo `ios.bundleIdentifier`, for example `com.yourcompany.yourapp`). Cannot change after the app is created. | **Package name** (Expo `android.package`). Cannot change after the first upload. |
| Signing | EAS creates and stores the distribution certificate and provisioning profile. No agent handles them. | Google Play App Signing. EAS creates and stores the upload keystore. No agent handles it. |
| Upload credentials for CI | App Store Connect API key, stored as an EAS or CI secret by the owner. | Google service-account JSON key, stored as an EAS or CI secret by the owner. |
| Testing before release | TestFlight: internal testers (team members) and external testers (needs a short beta review). | Internal, closed and open testing tracks. **New personal developer accounts** (created after 13 November 2023) must run a closed test with **at least 12 testers opted in for at least 14 days in a row** before they can apply for production access. Review of that application usually takes up to 7 days. |
| EU distribution | Trader status under the EU Digital Services Act must be declared to distribute in the EU. **(verify)** | Developer contact details are shown publicly according to account type. |

---

## 2. App icon

| Store | Requirement |
|---|---|
| Expo source icon (`expo.icon` in `app.json`) | 1024 x 1024 px PNG. Expo generates every iOS and Android size from it. |
| Apple App Store | The 1024 x 1024 icon comes from the build. It must be square with no transparency and no rounded corners; Apple applies the mask. Apps built for iOS 26 or later can also provide a layered icon made with Apple's Icon Composer. **(verify)** |
| Android adaptive icon (`android.adaptiveIcon`) | Foreground image 1024 x 1024 px PNG with the important content inside the central safe zone, plus a background colour or image. |
| Google Play listing icon | **512 x 512 px, 32-bit PNG (transparency allowed), up to 1024 KB.** No badges or text suggesting ranking, price or category. |

---

## 3. Screenshots

### 3.1 Apple App Store (verify)
- **Formats:** `.png`, `.jpg` or `.jpeg`. **No transparency (alpha channel).**
- **Count:** at least 1 and at most **10 per device size**, per language.
- **Scaling:** provide the largest required size; App Store Connect scales it down for smaller devices.

| Device size | Folder in `store/` | Accepted portrait sizes (px) | When needed |
|---|---|---|---|
| iPhone 6.9" (Dynamic Island, large) | `ios/screenshots/iphone-6.9` | 1320 x 2868, 1290 x 2796, 1260 x 2736 | **Recommended.** Apple's current rules were summarized as requiring the 6.3" set, with the 6.9" and 6.5" sets as alternatives. Providing both 6.9" and 6.3" sets is safe under any reading. |
| iPhone 6.5" (Face ID, large) | `ios/screenshots/iphone-6.5` | 1284 x 2778, 1242 x 2688 | Fallback if no 6.9" set is provided. |
| iPhone 6.3" (Dynamic Island, medium) | `ios/screenshots/iphone-6.3` | 1206 x 2622, 1179 x 2556 | **Recommended.** Summarized as required. |
| iPad 13" | `ios/screenshots/ipad-13` | 2064 x 2752, 2048 x 2732 | **Required if the app runs on iPad** (Expo `ios.supportsTablet: true`). |

Landscape screenshots use the same sizes with width and height swapped. Smaller iPhone and iPad sizes are optional and scaled from the ones above. Apple also lists sizes for a new foldable iPhone; screenshots for it become required for apps built with the iOS 27.1 SDK or later, from April 2027. **(verify)**

### 3.2 Apple app previews (optional videos) (verify)
| Item | Value |
|---|---|
| Count | Up to 3 per device size and language |
| Length | 15 to 30 seconds |
| File | Up to 500 MB; H.264 (`.mov`, `.m4v`, `.mp4`) or ProRes 422 HQ (`.mov`); up to 30 frames per second |
| Audio | Stereo AAC, 44.1 or 48 kHz |
| iPhone resolution | 886 x 1920 portrait for Dynamic Island and Face ID iPhones (1920 x 886 landscape) |
| iPad resolution | 1200 x 1600 portrait (1600 x 1200 landscape) |

### 3.3 Google Play
| Asset | Folder in `store/` | Requirement |
|---|---|---|
| Phone screenshots | `android/screenshots/phone` | **2 to 8**, PNG or JPEG, up to 8 MB each. Each side **320 to 3840 px**; the long side at most **2.3 times** the short side. 9:16 portrait or 16:9 landscape. |
| For recommendations | same | At least **4 screenshots of at least 1080 px** on the short side (for example **1080 x 1920**) for the app to be eligible for screenshot-based promotion. |
| Tablet and Chromebook ("large screens") | `android/screenshots/large-screen` | At least **4**, each side **1080 to 7680 px**, 16:9 or 9:16. Needed if the app is offered for tablets or Chromebooks. |
| Feature graphic | `android/feature-graphic/feature-graphic.png` or `.jpg` | **1024 x 500 px**, JPEG or 24-bit PNG, **no transparency**. Required. |
| Promo video | YouTube link in `listing.json` | Optional. Public or unlisted, embeddable, not age-restricted, ads off. A video link, not a playlist or channel. |
| Other devices | not set up | Foldables (3 to 8, 960 to 3840 px), Wear OS (1:1, at least 384 x 384), Android TV (screenshot plus 1280 x 720 banner), Automotive and XR have their own rules. Not needed for a phone app. |

**Recommended capture plan for a phone app:** 4 to 6 screens, the same screens on both stores, in this order: the main value of the app, the core task, a secondary feature, personalization or settings, and trust (privacy or support). Capture at 1320 x 2868 and 1206 x 2622 for iPhone, and 1080 x 1920 or higher for Android, with realistic sample data and no personal data. Text overlays are allowed, but must not claim rankings or awards the app does not have.

---

## 4. Listing text

All limits are per language. Write the text in `store/metadata/<locale>/listing.json`.

| Field | Apple App Store | Google Play |
|---|---|---|
| App name | **2 to 30** characters. Required. | **30** characters. Required. |
| Subtitle or short description | Subtitle, **30** characters. Optional. | Short description, **80** characters. Required. |
| Promotional text | **170** characters. Optional; can change without a new version. | Not available. |
| Description | **4000** characters, plain text. Required. | Full description, **4000** characters. Required. |
| Keywords | **100 bytes** in total, comma-separated, no spaces needed after commas. Required. Not shown publicly. | Not available; Google uses the listing text. |
| What's new or release notes | **4000** characters. Required for every version after the first. | **500** characters per release. |
| Support | Support URL, full `https://` URL. Required. | Contact email required; website and phone optional. |
| Marketing URL | Optional. | Not available. |
| Privacy policy URL | Required. | Required if the app handles personal or sensitive data, which almost every app does. |
| Copyright | Required, for example `2026 Your Company Ltd`. | Not available. |
| Category | Primary category required; secondary optional. | Category required; tags optional. |

**Writing rules:**
- Do not use promotional claims such as "best", "#1", "top", "free", "new", "sale" or "million downloads" in the Google Play title, icon or short description. Avoid them on Apple too unless they are true and verifiable.
- Do not use other apps' or companies' names or trademarks.
- Descriptions must describe what the app actually does now, not planned features.
- Keep the text consistent with the privacy labels and data safety form.

---

## 5. Version numbers

| Number | Expo `app.json` field | Apple name | Google name | Rule |
|---|---|---|---|---|
| Marketing version | `expo.version`, for example `1.4.0` | Version (CFBundleShortVersionString) | versionName | Shown to users. Use semantic versioning: major.minor.patch. Increase it for every store release. |
| iOS build number | `expo.ios.buildNumber` | Build (CFBundleVersion) | n/a | Must increase for every upload with the same version. |
| Android version code | `expo.android.versionCode` | n/a | versionCode | Whole number, must increase with every upload, never reused, maximum **2,100,000,000**. |
| Runtime version | `expo.runtimeVersion` | n/a | n/a | Decides which builds can receive an EAS Update. Recommended: `{ "policy": "appVersion" }`, so each marketing version is its own runtime. |

**Recommended setup:** in `eas.json`, set `"cli": { "appVersionSource": "remote" }` and `"autoIncrement": true` in the production build profile. EAS then stores and increases the iOS build number and Android version code itself, so they never collide. The developer still sets `expo.version` through a brief when a release is planned.

**When a new store build is needed rather than an over-the-air update:** native code or native dependencies changed, the Expo SDK changed, permissions or other `app.json` native settings changed, the app icon or splash screen changed, or the runtime version changed. JavaScript-only and asset-only changes can ship as an EAS Update to the matching runtime.

---

## 6. Declarations and questionnaires

| Topic | Apple App Store | Google Play |
|---|---|---|
| Privacy | App Privacy details ("nutrition label") for all data the app and its SDKs collect. Privacy manifest for required-reason APIs (Expo `ios.privacyManifests`). | Data safety form for all data collected and shared, including by SDKs. |
| Age rating | Age rating questionnaire. Apple's ratings are 4+, 9+, 13+, 16+ and 18+. **(verify)** | Content rating questionnaire (IARC). |
| Audience | Kids Category is optional and has strict rules. | Target audience and content form. Apps aimed at children must follow the Families policy. |
| Ads | Declare if the app uses tracking; show the App Tracking Transparency prompt before tracking. | Declare whether the app contains ads. Ads ID permission declaration. |
| Encryption | Export compliance. Standard HTTPS only: set `ios.config.usesNonExemptEncryption: false`. | Not required. |
| App access | Review notes, plus a demo account and password if login is needed. | App access instructions and a demo account if login is needed. |
| Account deletion | Required in the app if users can create an account. | Required in the app **and** through a web link listed in Play Console. |
| Target API level | Built with the current Xcode and iOS SDK required by Apple. EAS uses a compliant image. | New apps and updates must target **Android 16 (API 36)** since 31 August 2026 (an extension to 1 November 2026 was available). Expo SDK 58 builds should meet this; check with `npx expo-doctor` and Play Console. |
| Other declarations | Content rights, if the app shows third-party content. | Government, financial, health and news app declarations when they apply. |
| Pricing and availability | Price, countries, release method (manual or automatic, phased release). | Price, countries, staged rollout percentage. |

---

## 7. Sources
Check these before each submission:
- Apple screenshot specifications: https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications
- Apple app preview specifications: https://developer.apple.com/help/app-store-connect/reference/app-preview-specifications
- Apple app information fields: https://developer.apple.com/help/app-store-connect/reference/app-information
- Apple platform version fields: https://developer.apple.com/help/app-store-connect/reference/platform-version-information
- Apple App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- Google Play preview assets: https://support.google.com/googleplay/android-developer/answer/9866151
- Google Play store listing limits: https://support.google.com/googleplay/android-developer/answer/9859152
- Google Play release notes: https://support.google.com/googleplay/android-developer/answer/9859348
- Google Play target API level: https://developer.android.com/google/play/requirements/target-sdk
- Google Play testing for new personal accounts: https://support.google.com/googleplay/android-developer/answer/14151465
- Android versioning: https://developer.android.com/studio/publish/versioning
- Expo app version management: https://docs.expo.dev/build-reference/app-versions/
- Expo store submission: https://docs.expo.dev/submit/introduction/
