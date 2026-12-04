# Compliance checklist for AgentRooms

> **DRAFT: needs owner review, and legal review where marked **[Legal review]**.** These items were drafted on 2026-12-04 for a mobile app built with Expo and distributed through the Apple App Store and Google Play. They are generic starting points, **not legal advice**. The app's users, data, business model and countries are not yet known, so which laws apply has not been decided. Have a qualified lawyer review every **[Legal review]** item before the app collects real user data or is published. Remove this banner once reviewed.

## How this document is used
- The `prompt-generator` cites the applicable items by ID in each brief.
- The `compliance-reviewer` checks every change against every item, marks each one met, not met, cannot determine or not applicable, and lists **[Legal review]** questions under "Needs legal advice".
- Cite items by ID. Never renumber; mark removed items "Retired".
- Store policies change several times a year. Re-check the Apple App Store Review Guidelines and Google Play Developer Policy before each store release.

---

## 1. Personal data and privacy
- **C-1 Data minimization.** Collect only the personal data a feature needs, for a stated purpose. **[Legal review]** *Which privacy laws apply (for example the EU and UK GDPR, India's Digital Personal Data Protection Act, US state laws such as the CCPA) depends on where users are; get legal advice.*
- **C-2 Data inventory.** Every new personal data field is recorded in `docs/DATA_INVENTORY.md` with its purpose, legal basis, where it is stored, who can access it, how long it is kept, and which third parties receive it.
- **C-3 Privacy policy.** The app links to a privacy policy, inside the app and on the store listings, that matches what the app actually collects. **[Legal review]** *The policy wording needs legal review.*
- **C-4 Consent.** Where consent is the legal basis (for example optional analytics or marketing), the app asks before collecting, records the choice, and lets the user change it later. **[Legal review]**
- **C-5 Protection in transit and at rest.** Personal data is sent only over HTTPS, stored on the device only with `expo-secure-store` when sensitive, and never written to logs, crash reports or analytics events.
- **C-6 User rights.** Users can see, export and delete their data where the law requires it. **[Legal review]**
- **C-7 Third parties.** No new third-party SDK or service (analytics, crash reporting, ads, authentication, backend) receives personal data unless it is listed in the data inventory and approved by the owner. **[Legal review]** *May require a data processing agreement and a lawful basis for transfers abroad.*

## 2. Apple App Store requirements
- **C-8 Privacy nutrition label.** The App Store privacy details ("App Privacy") match all data collected by the app and its SDKs. Update them before release when data collection changes.
- **C-9 Privacy manifest.** The app and its SDKs declare required-reason APIs and tracking domains in a privacy manifest (configured through `app.json` `ios.privacyManifests` in Expo).
- **C-10 Permission usage descriptions.** Every iOS permission has a clear, specific usage description string in `app.json` (`ios.infoPlist`) explaining why the app needs it.
- **C-11 App Tracking Transparency.** If the app tracks users across other companies' apps or websites (including through ad or attribution SDKs), it shows the App Tracking Transparency prompt (`expo-tracking-transparency`) before tracking. **[Legal review]** *Whether a given SDK counts as tracking can need legal or policy advice.*
- **C-12 Account deletion.** If users can create an account, they can also start deleting it from inside the app.
- **C-13 Sign-in options.** If the app offers third-party or social login, check the current App Store rule on offering an equivalent privacy-focused login option such as Sign in with Apple.
- **C-14 In-app purchases.** Digital goods and subscriptions sold inside the app use Apple's in-app purchase system unless a current, applicable exception allows otherwise. **[Legal review]** *Rules differ by country and change often.*
- **C-15 Export compliance.** The encryption export setting (`ios.config.usesNonExemptEncryption` in `app.json`) is set correctly. Standard HTTPS use is usually exempt. **[Legal review]**

## 3. Google Play requirements
- **C-16 Data safety form.** The Play Console Data safety section matches all data collected and shared by the app and its SDKs.
- **C-17 Permissions.** Android permissions in `app.json` are limited to what features need. Sensitive permissions (location in the background, SMS, call log, all-files access, exact alarms) need a policy declaration and are avoided unless essential.
- **C-18 Target API level.** The app targets the Android API level Google Play currently requires. Expo SDK updates normally handle this; check before each store release.
- **C-19 Account deletion.** If users can create an account, the app and a web page both let them request account and data deletion, and the Play Console lists that web page.
- **C-20 Billing.** Digital goods sold inside the app use Google Play Billing unless a current, applicable exception allows otherwise. **[Legal review]**

## 4. Children and sensitive audiences
- **C-21 Children.** If the app may be used by children (under 13 in the US, or the local age of digital consent), it follows COPPA, GDPR-K, Apple's Kids Category rules and Google Play's Families policy, including limits on analytics and ads. **[Legal review]** *The target audience must be decided with legal advice before launch.*
- **C-22 User-generated content.** If users can post content or chat (for example in rooms), the app provides ways to report content, block users, and filter objectionable material, and publishes contact details, as both stores require. **[Legal review]**

## 5. Licensing and intellectual property
- **C-23 Dependency licenses.** New dependencies use permissive licenses (MIT, BSD, Apache-2.0, ISC) or are approved by the owner. Copyleft licenses (GPL, LGPL, AGPL) need owner approval and legal review. **[Legal review]**
- **C-24 Attribution.** Licenses that require attribution are credited, for example on an in-app "Open-source licenses" screen.
- **C-25 Assets.** Images, icons, fonts, sounds and copied code have a known source and a license that allows use in a commercial app. **[Legal review]**
- **C-26 Trademarks.** The app name, icon and store listing do not use other companies' trademarks without permission. **[Legal review]**

## 6. Accessibility
- **C-27 Accessibility standard.** The app aims to meet WCAG 2.2 level AA. **[Legal review]** *Some countries and sectors make this a legal requirement, for example the European Accessibility Act for certain services from June 2025.*

## 7. Security obligations and release control
- **C-28 Credentials.** Secrets, signing keys, keystores, certificates, provisioning profiles and store credentials are never committed or handled by agents. EAS and CI secrets hold them.
- **C-29 Security disclosure.** Security-relevant changes (authentication, payments, data access, permissions) are listed in the pull request description.
- **C-30 Breach readiness.** Before the app handles real personal data, there is a written plan for responding to a data breach, including who to notify and how quickly. **[Legal review]** *Notification deadlines are set by law, for example 72 hours under the GDPR.*
- **C-31 Controlled releases.** Store builds, submissions and over-the-air updates happen only through CI after the owner's explicit approval.

## 8. User-facing legal text
- **C-32 Terms and policies.** Terms of service, privacy policy, consent text and in-app legal notices are approved by the owner, and reviewed by a lawyer, before release. **[Legal review]**
