# Store release checklist

The `deployer` agent fills in a copy of this checklist for every store release, as `docs/release/RELEASE-<version>.md`, and reports which items are done, which are missing, and who must act. The owner does every item marked **Owner**, because those need accounts, credentials, legal judgment or approval that no agent may handle. Details and limits for each item are in `docs/release/STORE_REQUIREMENTS.md`.

Release: `<version>`   Date: `<YYYY-MM-DD>`   Type: `<first release / store update / over-the-air update>`

## A. One-time setup (first release only)
- [ ] **Owner:** Apple Developer Program and Google Play Console accounts active.
- [ ] **Owner:** app records created in App Store Connect and Play Console.
- [ ] Bundle ID and package name set in `app.json` and matching the store records (permanent; check spelling).
- [ ] `eas.json` has development, preview and production profiles, `cli.appVersionSource: "remote"` and `autoIncrement: true` for production (set through a brief).
- [ ] **Owner:** EAS project linked; `EXPO_TOKEN`, App Store Connect API key and Google service-account key stored as CI or EAS secrets.
- [ ] **Owner:** privacy policy and support pages published at `https://` URLs.
- [ ] **Owner:** for a new personal Google Play account, closed test with at least 12 testers for at least 14 consecutive days completed, and production access granted.
- [ ] **Owner:** EU trader status declared in App Store Connect, if distributing in the EU.

## B. Build readiness
- [ ] `main` is clean and all pull requests in this release are merged by the owner.
- [ ] `npm ci`, `npm test`, `npm run typecheck`, `npm run lint` and `npm run audit` pass.
- [ ] `npx expo-doctor` reports no problems.
- [ ] `npx expo config --type public` shows no secrets.
- [ ] Release type decided: store build or over-the-air update, with reasons.
- [ ] Version planned: `expo.version` = `<x.y.z>`; build number and version code handled by EAS auto-increment.
- [ ] `runtimeVersion` policy confirmed.

## C. Store assets (run `npm run store:check`)
- [ ] iPhone screenshots: 6.9" and 6.3" sets, 1 to 10 each, no transparency.
- [ ] iPad 13" screenshots, if the app supports iPad.
- [ ] Google Play phone screenshots: 2 to 8, at least 4 at 1080 x 1920 or larger.
- [ ] Google Play large-screen screenshots, if offered on tablets or Chromebooks.
- [ ] Google Play feature graphic 1024 x 500, no transparency.
- [ ] Google Play icon 512 x 512 PNG, up to 1024 KB.
- [ ] App icon 1024 x 1024 in the app.
- [ ] Screenshots show the current version, use sample data, and contain no personal data.

## D. Listing text (in `store/metadata/<locale>/listing.json`)
- [ ] Names, subtitle, short and full descriptions within limits.
- [ ] Apple keywords within 100 bytes.
- [ ] What's new (Apple) and release notes (Google, up to 500 characters) written for this version.
- [ ] Privacy policy URL, support URL and contact email filled in.
- [ ] No banned promotional words; no competitor names.

## E. Declarations (Owner confirms; compliance-reviewer checks)
- [ ] Apple App Privacy details and Google data safety form match what the app and its SDKs collect (C-8, C-16).
- [ ] Privacy manifest up to date (C-9).
- [ ] Permission usage descriptions present and accurate (C-10, C-17).
- [ ] Age rating and content rating questionnaires answered.
- [ ] Ads, tracking and App Tracking Transparency declarations correct (C-11).
- [ ] Export compliance answered (C-15).
- [ ] Account deletion in the app, and the Google web deletion link, if accounts exist (C-12, C-19).
- [ ] Review notes and demo account ready, if login is required.
- [ ] **Owner:** items flagged "Needs legal advice" resolved.

## F. Release (Owner approves; CI runs)
- [ ] **Owner:** approves the release in the CI environment.
- [ ] CI runs EAS Build and EAS Submit (store build) or EAS Update (over-the-air).
- [ ] TestFlight and Google internal testing checked on real devices before promotion to production.
- [ ] **Owner:** submits for review, or promotes the build, with a phased or staged rollout.
- [ ] `CHANGELOG.md` and `docs/STATUS.md` updated.
