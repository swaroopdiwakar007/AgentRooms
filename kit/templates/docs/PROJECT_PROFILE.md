# Project profile

The single source of truth about **this** project for every AgentRooms agent: what it is, how it is built, and the exact commands to use. The `project-manager` agent keeps it current. Commands here override the defaults named in `CLAUDE.md` and in the agents' instructions.

> For a **new** project this starts with the AgentRooms defaults (an Expo app). For an **existing** project, run `/review-project` and the project manager fills in every section from the real codebase. "Unknown" entries are questions for the owner.

Last updated: <YYYY-MM-DD> by project-manager

## 1. What this project is
| Item | Value |
|---|---|
| Name | <project name> |
| Purpose | <one or two sentences: what it does and for whom> |
| Type | <mobile app / web app / API / library / other> |
| Platforms | <iOS, Android, web> |
| Stage | <new / in development / in production> |
| Owner | <who decides> |

## 2. Stack
| Item | Value |
|---|---|
| Language | TypeScript (strict) |
| Framework | Expo SDK (latest stable) with React and React Native |
| Navigation | Expo Router |
| Runtime for tooling | Node.js LTS (see `.nvmrc`) |
| Package manager | npm |
| Tests | Jest with `jest-expo` and React Native Testing Library |
| Builds and releases | EAS Build, Submit and Update, from CI after owner approval |
| Backend and services | <none yet / list> |

## 3. Commands
These must match `project` in `.claude/agentrooms.json`.

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Run locally | `npx expo start` |
| Test | `npm test` |
| Lint | `npm run lint` |
| Type-check | `npm run typecheck` |
| Dependency audit | `npm audit --audit-level=high` |
| Project health | `npx expo-doctor` |
| Store readiness | `npm run store:check` |
| Build, submit, update | CI only, after owner approval |

## 4. Structure
| Path | Contents |
|---|---|
| `app/` | Screens (Expo Router) |
| `components/` | Shared components |
| `hooks/` | Custom hooks |
| `lib/` or `services/` | API and data access |
| `constants/` | Theme and constants |
| `assets/` | Images, fonts, icons |

## 5. Conventions
- Follow `docs/BEST_PRACTICES.md`. Project-specific differences: <none yet>.
- Branches: `feature/<brief-name>`. Pull requests link their brief.

## 6. Current state
<What exists, what works, what is in progress, known problems.>

## 7. Open questions for the owner
- <none>

## 8. Change history
| Date | Change |
|---|---|
| <YYYY-MM-DD> | Profile created |
