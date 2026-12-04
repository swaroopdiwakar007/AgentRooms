# Best practices for AgentRooms

> **DRAFT: needs owner review.** These practices were drafted on 2026-12-04 for an Expo SDK 58 + React Native + React + TypeScript app using Node.js 26 LTS. Read each item, then edit, delete or add items to match how you want the app built. Remove this banner once you have reviewed it.

## How this document is used
- The `prompt-generator` subagent copies every applicable item, **verbatim with its ID**, into each brief in `docs/specs/`. The developer and tester then work from the brief.
- The `security-reviewer` checks the Security items. The `developer` and `tester` follow all items that a brief includes.
- Cite items by ID, for example "BP-12". Never renumber existing items; add new ones at the end of a section with the next free number, and mark removed ones "Retired" instead of deleting them, so old briefs stay accurate.

---

## 1. Project setup and tooling
- **BP-1 Node version.** Use Node.js 26 LTS, as pinned in `.nvmrc` and `package.json` `engines`. CI uses the same major version.
- **BP-2 Expo-compatible installs.** Install React Native and Expo packages with `npx expo install <package>` so versions match the Expo SDK. Run `npx expo-doctor` after any dependency change and fix what it reports.
- **BP-3 Lockfile.** Commit `package-lock.json`. Use `npm ci` in CI and for clean installs.
- **BP-4 Few dependencies.** Prefer Expo SDK modules and the React Native core over third-party packages. Add a dependency only when the brief allows it, and prefer well-maintained packages that support the New Architecture.
- **BP-5 Managed workflow.** Keep the app in Expo's managed workflow with Continuous Native Generation. Do not commit generated `ios/` and `android/` folders; change native settings through `app.json`/`app.config.ts` and config plugins.

## 2. Code structure and style
- **BP-6 TypeScript strict.** All app code is TypeScript with `"strict": true`. Avoid `any`; if unavoidable, add a comment explaining why.
- **BP-7 File-based routing.** Screens live under `app/` using Expo Router. Shared components go in `components/`, hooks in `hooks/`, API and data code in `lib/` or `services/`, constants and theme in `constants/`.
- **BP-8 Small components.** Function components with hooks. Keep components focused; extract logic into custom hooks. No class components.
- **BP-9 Naming.** Components and their files in PascalCase, hooks start with `use`, other files in kebab-case or camelCase following the existing folder's style.
- **BP-10 Lint and format.** Code passes `expo lint` (ESLint) and the project formatter with no warnings ignored without a comment.
- **BP-11 Comments.** Comment why something is done, not what the code does. Remove commented-out code.

## 3. User interface and experience
- **BP-12 All states.** Every screen that loads data handles loading, empty, error and offline states, with a way to retry.
- **BP-13 Lists.** Use virtualized lists (`FlatList`, `SectionList` or the project's chosen list library) for any list that can grow, with stable `keyExtractor` keys.
- **BP-14 Safe areas and sizes.** Respect safe areas (notches, home indicators) and support small phones, large phones and tablets in portrait. Test both light and dark mode.
- **BP-15 Images.** Use `expo-image` with explicit sizes and caching.
- **BP-16 Platform differences.** Handle iOS, Android and web differences explicitly with `Platform.select` or `.ios.tsx`/`.android.tsx`/`.web.tsx` files. Never assume behaviour is identical.

## 4. Accessibility
- **BP-17 Labels and roles.** Every interactive element has an `accessibilityRole` and an `accessibilityLabel` (or visible text), and images that convey meaning have labels.
- **BP-18 Touch targets.** Touch targets are at least 44 by 44 points.
- **BP-19 Text scaling and contrast.** Layouts work with system font scaling up to 200 percent, and text meets WCAG 2.2 AA contrast (4.5:1 for normal text).
- **BP-20 Screen readers.** New screens are usable with VoiceOver (iOS) and TalkBack (Android) in a logical reading order.

## 5. State, data and networking
- **BP-21 Server data.** Fetch server data in one place per resource (a hook or service), not scattered through components. Cache and retry sensibly.
- **BP-22 Validate responses.** Treat API responses and stored data as untrusted. Validate their shape (for example with a schema library) before use.
- **BP-23 Timeouts and errors.** Every network call has a timeout and shows the user a clear, non-technical error message.

## 6. Security
- **BP-24 No secrets in the app.** Never put secrets in code, `app.json`, `app.config.ts`, `eas.json` or `EXPO_PUBLIC_*` environment variables. Everything in the app bundle can be read by anyone who downloads the app. Secrets belong on a server.
- **BP-25 Secure storage.** Store tokens and other sensitive values only with `expo-secure-store`. Never store them in AsyncStorage, plain files or logs.
- **BP-26 HTTPS only.** All network traffic uses HTTPS with normal certificate checks. No cleartext-traffic or App Transport Security exceptions without an approved brief.
- **BP-27 Deep links.** Validate every deep-link and route parameter before using it. Never navigate to, open or load a URL taken directly from a link without checking it against an allow list.
- **BP-28 WebViews.** Avoid `react-native-webview` for untrusted content. If used, restrict `originWhitelist`, disable JavaScript unless needed, and never inject user data into scripts.
- **BP-29 Authentication.** Use `expo-auth-session` with PKCE for OAuth. Enforce authorization on the server, never only in the app.
- **BP-30 No sensitive logging.** Never log tokens, passwords or personal data, including in crash reporting and analytics.
- **BP-31 Least permissions.** Request only permissions the feature needs, at the moment it needs them, with a clear usage description, and handle denial gracefully.
- **BP-32 Dependency audit.** `npm audit --audit-level=high` must be clean, or each remaining finding must be documented with a reason in the pull request.
- **BP-33 Signing and credentials.** EAS manages signing credentials. No agent reads or handles keystores, certificates, provisioning profiles or store credentials.

## 7. Testing
- **BP-34 Acceptance coverage.** Every acceptance criterion in a brief has at least one automated test, unless the brief marks it "[manual]".
- **BP-35 Test tools.** Use Jest with the `jest-expo` preset and React Native Testing Library. Query elements the way users find them (role, label, text).
- **BP-36 Case types.** Tests cover normal, edge, failure and regression cases.
- **BP-37 Deterministic tests.** Mock network calls, timers and native modules. Tests never depend on real servers, the current date or test order.
- **BP-38 Green before done.** `npm test`, and `npm run typecheck` and `npm run lint` when present, pass before any task is complete.

## 8. Performance
- **BP-39 Avoid needless renders.** Use `React.memo`, `useMemo` and `useCallback` where profiling or list rendering shows a need, not everywhere by default.
- **BP-40 Keep the JS thread free.** Run animations with `react-native-reanimated` or the native driver; move heavy work off the render path.

## 9. Git, review and release
- **BP-41 One brief, one branch.** Each brief is built on its own branch named `feature/<brief-name>`.
- **BP-42 Pull requests.** Each pull request links its brief, lists how each requirement was met, and summarizes the test, security and compliance results.
- **BP-43 Protected main.** No direct pushes to `main`. Only the owner merges.
- **BP-44 Releases through CI.** Builds, store submissions and over-the-air updates run only in CI, after the owner approves. Over-the-air updates are only for JavaScript and asset changes with an unchanged runtime version.

## 10. Design and visual content (applies to everyone)
This section applies to **everybody** who works on the project: every agent (the manager, project-manager, prompt-generator, developer, tester, reviewers, wiki-keeper, deployer, usage-compliance) and every person. It covers the app's interface, icons, illustrations, store screenshots and graphics, README and documentation images, diagrams, GIFs, release notes and listing text.

- **BP-45 No basic emojis; original designs only.** The owner's rule, word for word: "don't use any basic emojis. Create your own designs."
  - Do not use emoji characters (for example faces, hands, ticks, crosses, stars, rockets, warning signs, scales) anywhere: not in app screens, buttons, icons, notifications, store listings, release notes, documentation, diagrams or images.
  - Create original visuals instead: custom-designed icons and illustrations (for example SVG files or drawn assets) that follow the project's design system: its colours, line weights, corner radii and spacing.
  - Status and meaning are shown with designed elements (shapes, colours, labels, drawn icons) or plain words, such as a drawn checkmark or the text tag **[Legal review]**, not with emoji.
  - Generic icon-font symbols used as stand-ins for a real design count as basic emojis too. A third-party icon set is allowed only when the brief approves it and it is restyled to match the design system.
  - Reviewers treat any emoji in a change as a finding to fix before the change can pass.
- **BP-46 Minimalist design by default.** The owner's rule, word for word: "keep the design minimalist unless a descriptive design details is provided."
  - Unless a brief or the owner gives detailed design direction, every visual is minimalist: app screens, icons, illustrations, store screenshots and graphics, and README and documentation images, diagrams and GIFs.
  - Minimalist means: a neutral base with one accent colour; colour used only where it carries meaning (for example errors, warnings, passes, or the owner's decisions); plenty of space; flat shapes with consistent line weights; no decorative gradients, shadows, textures, ornaments or imitation window chrome; short labels.
  - Each element must earn its place: if removing it loses no information, remove it.
  - When detailed design direction is provided, follow it exactly, and keep BP-45 (no basic emojis).

