# Agent allocation plan

Written and overwritten by the `usage-compliance` agent. The manager follows it when spawning or reusing agents. See `docs/USAGE_POLICY.md` for the rules.

Updated: 2026-12-04   Plan number: 1

## Assignments

| Task | Type | Brief | Agent instance | New or reuse | Model | Isolation | Starts when |
|---|---|---|---|---|---|---|---|
| T-01 | project review (/review-project) | none (review task) | project-manager, instance 1 | new | inherit (session model) | none (no parallel developers; the repository is not a git repository) | now |

## Parallel batches
Batch 1 (now): T-01 (project-manager, instance 1).

Batch 2: none.

## Usage summary
New spawns: 1   Continuations of existing agents: 0   Peak concurrent agents: 1 of 3

## Policy checks
- One agent per task: OK (T-01 has one owner instance)
- Concurrency limit: OK (1 running of 3)
- Instances per type: OK (1 project-manager of 1)
- Workflow order: OK (no dependencies; T-01 is a review task and needs no brief)

## Notes and risks
- The model table in `docs/USAGE_POLICY.md` (section 3) does not list `project-manager`. This plan uses `inherit` (session model), the policy's default for careful, non-mechanical work. The owner should add a row for `project-manager` to the table and remove the DRAFT banner if a different model is wanted.
- T-01 writes several documents (`docs/PROJECT_PROFILE.md`, the project review, `.claude/agentrooms.json`, `docs/BACKLOG.md`). Only this one instance edits them, so there is no conflict. Other agents should not write these files while T-01 runs.
- If the project-manager's context grows large during the review, the manager may ask for a fresh instance (U-8); this plan does not pre-approve a second instance.
