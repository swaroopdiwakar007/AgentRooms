# Usage checkpoint

Written by the `usage-compliance` agent when usage reaches the pause threshold (95 percent by default, set by `AGENTROOMS_USAGE_PAUSE_PERCENT` in `.claude/settings.json`). It records exactly where every task stopped, so work can continue after the usage limit resets without redoing or losing anything. The procedure is in `CLAUDE.md` section "Usage checkpoint".

The first line below is read by the hooks. `PAUSED` means tasks are waiting to resume; `NONE` means nothing is paused.

Status: NONE

## Pause details
No checkpoint has been taken yet.

## Paused tasks
None.

## Resume order
None.

## History
| Paused at | Usage | Resets at | Tasks paused | Resumed at |
|---|---|---|---|---|
