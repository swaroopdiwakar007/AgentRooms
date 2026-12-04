# Project profile

The single source of truth about **this** project for every AgentRooms agent. The `project-manager` agent keeps it current. Commands here override the defaults named in `CLAUDE.md` and in the agents' instructions.

Last updated: 2026-12-04 by project-manager (T-01, project review; see `docs/reviews/PROJECT_REVIEW-2026-12-04.md`)

## 1. What this project is
| Item | Value |
|---|---|
| Name | AgentRooms |
| Purpose | A reusable multi-agent workflow kit for Claude Code: a manager session, nine specialist subagents, hooks that enforce quality and usage gates, slash commands, an installer for new and existing projects, a store-readiness checker, templates and documentation. |
| Type | Developer tooling: Claude Code configuration (agents, commands, settings), Node.js hook and tool scripts, Markdown templates and docs, one Python script for README images |
| Platforms | Any project Claude Code runs in (Windows, macOS, Linux). Apps built with it default to Expo (iOS, Android, web). No app lives in this repository. |
| Stage | In development. Version 0.1.0 in `package.json`; the installer and `.claude/agentrooms.json` say 1.0.0 (see review F-10). |
| Owner | The repository owner |
| Repository | Git, branch `main`, remote `origin` on GitHub. One commit (`07b8897`, 2026-12-04), made directly on `main`. Whether the repository is public or private, and whether branch protection is on: Unknown, ask the owner. |
| License | None. No LICENSE file (review F-14). Unknown: ask the owner which license, if any. |

## 2. Stack
| Item | Value |
|---|---|
| Language | JavaScript (CommonJS, Node.js standard library only), Markdown, JSON, YAML; Python 3 for `tools/readme/make_images.py` |
| Runtime | Node.js 26 LTS (`.nvmrc` = `26`, `package.json` engines `>=26`); verified locally with Node 26.14.0, npm 11.21.3 |
| Package manager | npm, `package-lock.json` (lockfile v3, no dependencies; its `engines` field is stale at `>=20`, see F-10) |
| Dependencies | None (runtime or dev) |
| Tests | Node's built-in test runner (`node --test`); 42 tests (22 hooks, 20 tools) |
| Lint and type check | None configured |
| Python tooling | Python 3 with Pillow, only for regenerating README images (verified locally: Pillow 13.0.0). No requirements file. |
| CI | GitHub Actions `.github/workflows/gates.yml` on pull requests: Gitleaks, Semgrep, tests plus `npm audit`. Dependabot for npm and GitHub Actions. |
| Default stack for apps built with AgentRooms | Expo SDK 58, React Native, React, TypeScript, Expo Router, Jest with `jest-expo` (decision D-1) |

## 3. Commands
These match `project` in `.claude/agentrooms.json`.

| Purpose | Command | Notes |
|---|---|---|
| Install | `npm ci` | Installs nothing (no dependencies). |
| Test everything | `npm test` | Runs `test:hooks` then `test:tools`. Passed 42 of 42 on 2026-12-04. |
| Test hooks only | `npm run test:hooks` | |
| Test tools only | `npm run test:tools` | Installer and store checker. |
| Lint | none | No linter configured (F-12). |
| Type-check | none | Plain JavaScript. |
| Build | none | Nothing to build. |
| Dependency audit | `npm audit --audit-level=high` | 0 vulnerabilities on 2026-12-04. |
| Check store assets | `npm run store:check` | **Fails by design in this repository** (exit 1, 14 errors), because this repository has no app and its `store/` folder holds only the empty kit layout. Use it in app projects, or against a test folder with `--root`. |
| Install AgentRooms into a project | `npm run agentrooms:install -- <path-to-project>` | Add `--dry-run` to preview, `--mode new|existing`, `--store`. Refuses to target this folder. |
| Regenerate README images | `python tools/readme/make_images.py` | Needs Python 3 and Pillow. Writes `docs/images/`. |
| Deploy | `npm run deploy` | Placeholder that always exits 1. AgentRooms itself is not deployed or published. |
| Secret and code scans | CI only (Gitleaks, Semgrep) | Neither is installed locally. |

## 4. Structure
| Path | Contents |
|---|---|
| `CLAUDE.md` | This project's header plus the AgentRooms block between `AGENTROOMS:START` and `AGENTROOMS:END`, which the installer copies into projects |
| `.claude/agents/` | The nine agent definitions (all `inherit` model except `usage-compliance`: haiku) |
| `.claude/commands/` | Slash commands: `/idea`, `/review-project`, `/checkpoint-tasks`, `/resume-tasks` |
| `.claude/hooks/` | `require-brief.js` (PreToolUse Agent), `usage-guard.js` (PreToolUse Agent and SendMessage), `run-tests.js` (TaskCompleted), `usage-notice.js` (SessionStart, UserPromptSubmit), `usage-statusline.js` (status line), `usage-lib.js` (shared). Tests in `.claude/hooks/tests/` (no test for `run-tests.js` yet, F-6). |
| `.claude/settings.json` | Environment, permission ask and deny rules, hooks and status line |
| `.claude/agentrooms.json` | AgentRooms settings for this project (mode `source`, test and deploy commands) |
| `docs/` | Rules (`BEST_PRACTICES.md`, `COMPLIANCE.md`, `USAGE_POLICY.md`, all still DRAFT), records (`STATUS.md`, `BACKLOG.md`, `DECISIONS.md`, `ALLOCATION.md`, `CHECKPOINT.md`, this profile), `specs/`, `reviews/`, `release/`, `images/` |
| `kit/templates/` | Fresh copies of per-project records and `agentrooms.json` that the installer creates in target projects |
| `tools/install/` | The installer (`install-agentrooms.js`), with tests |
| `tools/store/` | The store-readiness checker, with tests |
| `tools/readme/` | `make_images.py`, which generates the README images and GIFs |
| `store/` | Empty store asset folders and the blank listing text template, copied into app projects |
| `.github/` | CI gates workflow and Dependabot |

Entry points: the installer (`tools/install/install-agentrooms.js`, exports `plan`, `apply`, `detectStack`, `mergeSettings`, `main`), each hook script (run by Claude Code with JSON on stdin), and the store checker.

## 5. Conventions
- Scripts use only Node's standard library, so they work in any project without installing packages. Adding any npm dependency needs owner approval.
- Every hook and tool has tests; `npm test` must pass.
- Files inside the AgentRooms markers in `CLAUDE.md`, and every file the installer copies (agents, commands, hooks, `docs/BEST_PRACTICES.md`, `docs/COMPLIANCE.md`, `docs/USAGE_POLICY.md`, `docs/release/`, `store/`, `kit/templates/`, `.github/`), are generic: no content specific to this repository or to one app.
- Hooks read JSON on stdin, exit 0 to allow and 2 to block, and explain any block on stderr.
- Applying the rules documents in this repository: `docs/BEST_PRACTICES.md` and `docs/COMPLIANCE.md` are written for Expo apps. Here, apply only the items that fit a Node.js tooling repository: BP-1, BP-3, BP-4 (as "no dependencies"), BP-11, BP-32, BP-34, BP-36 to BP-38, BP-41 to BP-46, and C-23 to C-25. Skip app-only items (UI, React Native, Expo, store) and say so in reports.
- Branches: `feature/<brief-name>`. Pull requests link their brief. Only the owner merges or pushes `main`.
- No emojis anywhere (BP-45); minimalist design for images (BP-46).

## 6. Current state
- The workflow, nine agents, four commands, six hook scripts, the installer, the store checker, templates, release guides and README (with generated images) are in place.
- `npm test`: 42 of 42 pass. `npm audit`: 0 vulnerabilities. No dependencies.
- Git: one commit on `main`, pushed to GitHub `origin` on 2026-12-04 at 17:58 (during the T-01 review). The CI gates run only on pull requests, so they have not run yet.
- `docs/BEST_PRACTICES.md`, `docs/COMPLIANCE.md` and `docs/USAGE_POLICY.md` still carry DRAFT banners. Apple values in `docs/release/STORE_REQUIREMENTS.md` are marked "(verify)".
- Known gaps: see `docs/reviews/PROJECT_REVIEW-2026-12-04.md` and the proposed items in `docs/BACKLOG.md`.

## 7. Open questions for the owner
- Should AgentRooms be published as a template repository or an npm package, or stay a local folder?
- Which license, if any? Is the GitHub repository public or private, and is it owned by a user or an organization (affects `GITLEAKS_LICENSE`)?
- Is branch protection on `main` set up with the three required checks?
- Which model should `project-manager` use (missing from `docs/USAGE_POLICY.md` section 3)?
- Is the real version 0.1.0 or 1.0.0?

## 8. Change history
| Date | Change |
|---|---|
| 2026-12-04 | Profile created; AgentRooms restructured to install into new and existing projects |
| 2026-12-04 | Verified against the repository in review T-01: added repository, license, Python tooling, lint and build rows; documented that `store:check` fails by design here and that `deploy` is a placeholder; corrected the hooks and agents description; added the rule-applicability convention; recorded test, audit and git state |
