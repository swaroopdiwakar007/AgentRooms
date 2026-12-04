# Store assets and listing text

Everything the Apple App Store and Google Play need that is not part of the app's code lives here. The `deployer` agent prepares and checks it; the owner supplies what agents cannot (real screenshots from devices, legal text, account details).

Check everything with:
```
npm run store:check
```
It reports errors (must fix), warnings (review) and passes. The rules, sizes and limits are explained in `docs/release/STORE_REQUIREMENTS.md`.

## Layout

| Path | What goes there |
|---|---|
| `metadata/<locale>/listing.json` | All listing text for one language (`en-US` first). Add a folder per extra language, for example `metadata/fr-FR/listing.json`. |
| `ios/screenshots/iphone-6.9/` | iPhone 6.9" screenshots: 1320 x 2868 (or 1290 x 2796, 1260 x 2736). Up to 10. |
| `ios/screenshots/iphone-6.5/` | Optional fallback: 1284 x 2778 or 1242 x 2688. |
| `ios/screenshots/iphone-6.3/` | iPhone 6.3" screenshots: 1206 x 2622 (or 1179 x 2556). Up to 10. |
| `ios/screenshots/ipad-13/` | iPad 13" screenshots: 2064 x 2752 or 2048 x 2732. Only if the app supports iPad. |
| `ios/previews/` | Optional app preview videos, 15 to 30 seconds. |
| `android/screenshots/phone/` | 2 to 8 phone screenshots; use 1080 x 1920 or larger, and at least 4. |
| `android/screenshots/large-screen/` | At least 4 tablet or Chromebook screenshots, 1080 to 7680 px per side, if offered on large screens. |
| `android/icon/play-icon-512.png` | Google Play icon, 512 x 512 PNG, up to 1024 KB. |
| `android/feature-graphic/feature-graphic.png` | Feature graphic, 1024 x 500, no transparency (`.jpg` also accepted). |

## listing.json fields

| Field | Limit | Notes |
|---|---|---|
| `shared.privacyPolicyUrl` | `https://` URL | Required by both stores. |
| `shared.supportUrl` | `https://` URL | Required by Apple. |
| `shared.marketingUrl` | `https://` URL | Optional (Apple). |
| `ios.name` | 2 to 30 characters | App name on the App Store. |
| `ios.subtitle` | 30 characters | Shown under the name. |
| `ios.promotionalText` | 170 characters | Can be changed without a new version. |
| `ios.description` | 4000 characters | Plain text. |
| `ios.keywords` | 100 bytes | Comma-separated, no spaces after commas. Not public. |
| `ios.whatsNew` | 4000 characters | Required for every version after the first. |
| `ios.copyright` | | For example `2026 Your Company Ltd`. |
| `ios.primaryCategory`, `ios.secondaryCategory` | | App Store categories. |
| `ios.reviewNotes` | | Notes for Apple's reviewer. Never put real passwords here; give demo-account details to the owner to enter in App Store Connect. |
| `android.title` | 30 characters | App name on Google Play. |
| `android.shortDescription` | 80 characters | Shown on the listing's first screen. |
| `android.fullDescription` | 4000 characters | |
| `android.releaseNotes` | 500 characters | For this release. |
| `android.category` | | Google Play category. |
| `android.contactEmail` | | Required public contact email. |
| `android.contactWebsite` | | Optional. |
| `android.promoVideoUrl` | YouTube URL | Optional. |

## Rules for screenshots
- Show the current version of the app with realistic sample data. Never show real users' personal data.
- Same screens, same order, on both stores; 4 to 6 screens is a good number.
- No transparency on Apple screenshots or the Google feature graphic.
- No claims of rankings, awards or prices that are not true; no other companies' trademarks.
