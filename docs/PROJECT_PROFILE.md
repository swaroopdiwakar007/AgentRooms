# Project profile

The single source of truth about **this** project for every AgentRooms agent. The `project-manager` agent keeps it current. Commands here override the defaults named in `CLAUDE.md` and in the agents' instructions.

Last updated: 2026-12-04 by the initial setup

## 1. What this project is
| Item | Value |
|---|---|
| Name | AgentRooms |
| Purpose | A reusable multi-agent workflow for Claude Code: a manager session, specialist subagents, quality gates, usage limits and store-release preparation. Installed into new and existing projects. |
| Type | Developer tooling: Claude Code configuration, Node.js hook scripts, documentation templates and an installer |
| Platforms | Any project Claude Code runs in. New apps built with it default to Expo (iOS, Android, web). |
| Stage | In development |
| Owner | The repository owner |

## 2. Stack
| Item | Value |
|---|---|
| Language | JavaScript (Node.js scripts, no dependencies), Markdown, JSON, YAML |
| Runtime | Node.js 26 LTS (`.nvmrc`) |
| Tests | Node's built-in test runner (`node --test`) |
| Default stack for apps built with AgentRooms | Expo SDK 58, React Native, React, TypeScript, Expo Router, Jest with `jest-expo` |

## 3. Commands
| Purpose | Command |
|---|---|
| Install | `npm ci` (no dependencies yet) |
| Test everything | `npm test` |
| Test hooks only | `npm run test:hooks` |
| Test tools only | `npm run test:tools` |
| Check store assets | `npm run store:check` |
| Install AgentRooms into a project | `npm run agentrooms:install -- <path-to-project>` (add `--dry-run` to preview) |
| Dependency audit | `npm audit --audit-level=high` |

## 4. Structure
| Path | Contents |
|---|---|
| `CLAUDE.md` | This project's header plus the AgentRooms block (manager rules), which the installer copies into projects |
| `.claude/agents/` | The nine agent definitions |
| `.claude/commands/` | Slash commands: `/idea`, `/review-project`, `/checkpoint-tasks`, `/resume-tasks` |
| `.claude/hooks/` | Hook and status line scripts, with tests in `.claude/hooks/tests/` |
| `.claude/settings.json` | Environment, permissions, hooks and status line |
| `.claude/agentrooms.json` | AgentRooms settings for this project (test command, deploy commands) |
| `docs/` | Rules, policies, status, backlog, decisions, specs, reviews and release guides |
| `kit/templates/` | Fresh copies of per-project files the installer creates |
| `tools/install/` | The installer, with tests |
| `tools/store/` | The store-readiness checker, with tests |
| `tools/readme/` | Script that generates the README images |
| `store/` | Store asset folders and listing text template |
| `.github/` | CI gates and Dependabot |

## 5. Conventions
- Scripts use only Node's standard library, so they work in any project without installing packages.
- Every hook and tool has tests; `npm test` must pass.
- Files inside the AgentRooms markers in `CLAUDE.md` are generic: no project-specific content.

## 6. Current state
The workflow, agents, hooks, installer, store checker and documentation are in place. No Expo app lives in this repository; apps are separate projects with AgentRooms installed.

## 7. Open questions for the owner
- Should AgentRooms be published as a template repository or an npm package, or stay a local folder?

## 8. Change history
| Date | Change |
|---|---|
| 2026-12-04 | Profile created; AgentRooms restructured to install into new and existing projects |
