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
| none | | | | | | | |

## Task board

| Task | Feature | Type | Owner agent (instance ID) | State | Result |
|---|---|---|---|---|---|
| none | | | | | |

## Agent roster

| Instance ID | Agent type | Model | Tasks owned | State | Spawned |
|---|---|---|---|---|---|
| none | | | | | |

## Log

| Date | Feature | Step | Result | Round | Notes |
|---|---|---|---|---|---|
