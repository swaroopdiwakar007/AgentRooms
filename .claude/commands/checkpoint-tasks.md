---
description: "Pause all agent work now and record exactly where every task stopped in docs/CHECKPOINT.md (the usage checkpoint procedure)"
argument-hint: "[optional reason, for example: usage at 95%]"
---
Run the usage checkpoint procedure in CLAUDE.md section "Usage checkpoint" now. Reason: $ARGUMENTS

Do not start or continue any task work. Stop every running agent at a safe point, have `usage-compliance` write `docs/CHECKPOINT.md` with Status: PAUSED, update `docs/STATUS.md`, then tell me what was paused and when usage resets.
