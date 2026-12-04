---
description: "Resume the tasks paused in docs/CHECKPOINT.md after the usage limit has reset, continuing each one from where it stopped"
---
Resume the paused tasks using the resume procedure in CLAUDE.md section "Usage checkpoint".

1. Check that usage is below the pause threshold (the status line or the usage notice shows it). If it is still at or above the threshold, do not resume: tell me the reset time and stop.
2. Read `docs/CHECKPOINT.md`. Have `usage-compliance` turn its paused tasks into a resume plan in `docs/ALLOCATION.md`, keeping one agent per task.
3. Continue each task from its recorded state, following the plan's resume order. Give each agent its task's checkpoint entry so it does not redo finished work.
4. When every paused task has restarted, have `usage-compliance` set `Status: NONE` in `docs/CHECKPOINT.md` and fill in "Resumed at". Update `docs/STATUS.md`.
5. Tell me which tasks resumed and with which agents.
