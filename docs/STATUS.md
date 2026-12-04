# Status

This file is the single place to see where work stands. The **manager** (the main Claude session) updates it after every step of the workflow described in `CLAUDE.md`, and no other agent edits it. Several features can be in progress at once.

## How to read this file
- **Features** has one row per feature in progress or recently finished.
- **Step** is one of: `brief drafted`, `awaiting brief approval`, `brief approved`, `allocation planned`, `developing`, `testing`, `security review`, `compliance review`, `docs update`, `PR opened`, `awaiting owner`, `escalated to manager`, `paused (usage)`, `stopped: needs owner decision`, `done`.
- **Round** counts how many times the developer has worked on the feature, starting at 1. A FAIL from the tester or a BLOCK from a reviewer sends the work back to the developer and adds a round. After round 3 fails, the manager stops and asks the owner. Escalations do not add a round.
- **Task board** lists every task. Each task has exactly **one** owning agent instance (rule U-1 in `docs/USAGE_POLICY.md`). Task states: `waiting`, `assigned`, `in progress`, `paused (usage)`, `done`, `failed`, `blocked`, `escalated`. Tasks paused at the usage limit are described in detail in `docs/CHECKPOINT.md`.
- **Agent roster** lists every agent instance spawned in this session, so idle agents can be reused instead of spawning new ones. Agent states: `running`, `idle (reusable)`, `stopped`.
- **Log** keeps one row per step, newest at the bottom, and is never rewritten.

## Features

| Feature | Brief | Step | Round | Branch | Pull request | Waiting on | Last updated |
|---|---|---|---|---|---|---|---|
| project review | none (review task) | awaiting owner | 0 of 3 | none | none | owner: approve backlog items, answer review questions | 2026-12-04 |

## Task board

| Task | Feature | Type | Owner agent (instance ID) | State | Result |
|---|---|---|---|---|---|
| T-01 | project review | review | project-manager #1 | done | PASS: docs/reviews/PROJECT_REVIEW-2026-12-04.md, 17 backlog items proposed |

## Agent roster

| Instance ID | Agent type | Model | Tasks owned | State | Spawned |
|---|---|---|---|---|---|
| usage-compliance #1 | usage-compliance | haiku | allocation plan 1 | idle (reusable) | 2026-12-04 |
| project-manager #1 | project-manager | inherit | T-01 | idle (reusable) | 2026-12-04 |

## Log

| Date | Feature | Step | Result | Round | Notes |
|---|---|---|---|---|---|
| 2026-12-04 | setup | Multi-agent workflow installed | done | 0 | Initial setup |
| 2026-12-04 | setup | Workflow updated for Expo SDK 58, React Native and Node.js 26 LTS; docs made more detailed | done | 0 | Expo app not scaffolded yet; first feature should be the scaffold |
| 2026-12-04 | setup | Escalation chain added | done | 0 | Agents escalate to the manager, then specialists, then the owner |
| 2026-12-04 | setup | Parallel work and usage-compliance agent added | done | 0 | One agent per task; reuse before spawning; limits in docs/USAGE_POLICY.md |
| 2026-12-04 | project review | T-01 created by /review-project | assigned | 0 | Allocation requested from usage-compliance |
| 2026-12-04 | project review | Allocation plan 1 written; project-manager #1 started on T-01 | in progress | 0 | 1 new spawn, peak 1 of 3 |
| 2026-12-04 | project review | T-01 finished: review, profile and 17 proposed backlog items written | PASS | 0 | Waiting for owner to approve backlog items |
