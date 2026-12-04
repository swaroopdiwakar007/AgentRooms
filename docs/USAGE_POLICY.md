# Usage policy for agents

> **DRAFT: needs owner review.** These limits were set on 2026-12-04 as cautious defaults. Raise them if work feels slow, or lower them if you hit usage limits. Remove this banner once reviewed.

Every subagent starts with no memory of the conversation and uses part of the owner's usage allowance to read files and rebuild context. This policy keeps the number of agents low while still letting independent work run in parallel. The `usage-compliance` agent applies it and writes the plan to `docs/ALLOCATION.md`; the manager follows that plan.

## 1. Core rules
- **U-1 One agent per task.** A task is worked on by exactly one agent instance, from start to finish. Two agents never share, split or duplicate a task.
- **U-2 One agent, many tasks.** One agent instance may handle several tasks of its type, one after another. For example, one developer can implement several approved briefs in turn.
- **U-3 Reuse first.** Continue an existing idle agent of the right type (SendMessage) before spawning a new one.
- **U-4 Spawn only with a plan.** The manager spawns a new agent instance only when `docs/ALLOCATION.md` lists it. The first `prompt-generator` run for a new idea is the only exception, so a brief can be written without waiting.
- **U-5 Parallel only when independent.** Tasks run in parallel only when they do not depend on each other and do not edit the same files or branch.

## 2. Limits

| Limit | Default |
|---|---|
| Maximum subagents running at the same time | 3 |
| Maximum instances per agent type at the same time | 1, except `developer`: 2 |
| Maximum new spawns per feature before asking the owner | 6 |
| `usage-compliance` consultations | One per batch of ready tasks, reusing the same instance where possible |

## 3. Model per agent type
The Agent call's `model` setting overrides an agent's default. Cheaper models are used where the work is mechanical; careful models where mistakes are expensive.

| Agent | Model | Reason |
|---|---|---|
| `usage-compliance` | haiku | Planning from tables and rules. |
| `wiki-keeper` | haiku | Documentation from an approved brief and reports. |
| `prompt-generator` | inherit (session model) | Brief quality drives everything downstream. |
| `developer` | inherit | Code quality. |
| `tester` | inherit | Independent, careful verification. |
| `security-reviewer` | inherit | Missed security issues are costly. |
| `compliance-reviewer` | inherit | Missed compliance issues are costly. |
| `deployer` | inherit | Release accuracy. |

## 4. Efficiency practices
- **U-6 Batch reviews.** One security-reviewer run can cover several small features, as separate tasks with separate verdicts. The same applies to the compliance reviewer and the wiki-keeper.
- **U-7 Lean prompts.** Give agents file paths (the brief, the changed files) rather than pasting large content into prompts.
- **U-8 Fresh context when needed.** Spawn a new instance instead of reusing one when the old one's context is nearly full or full of an unrelated feature, and note why in the plan.
- **U-9 Fix rounds reuse the same developer.** Findings from a FAIL or BLOCK go back to the developer instance that built the feature, so it does not need to relearn the code.
- **U-10 Pause at 95 percent.** When 5-hour or 7-day usage reaches the pause threshold (95 percent by default, `AGENTROOMS_USAGE_PAUSE_PERCENT` in `.claude/settings.json`), all agent work stops at a safe point. `usage-compliance` writes down the state of every task in `docs/CHECKPOINT.md`. Nothing restarts until the limit resets; then each task continues from that record with the same owner (`CLAUDE.md` section "Usage checkpoint"). The remaining 5 percent is reserved for this checkpoint.
- **U-11 No pause, no new work.** While `docs/CHECKPOINT.md` says `Status: PAUSED`, no new tasks start until every paused task has resumed.

## 5. Parallel developers
Two developer instances working at the same time must each run in their own git worktree (`isolation: "worktree"`), because each works on its own `feature/<name>` branch. A tester for a feature works on that feature's branch only after its developer has reported done.
