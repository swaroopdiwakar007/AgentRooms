---
description: "Review this project end to end with the project-manager agent: stack, structure, commands, tests, security and compliance first pass, store readiness, and a prioritized backlog. Run first after installing AgentRooms into an existing project."
argument-hint: "[optional focus, for example: security, store release, upgrade to Expo SDK 58]"
---
Review this project. Focus, if any: $ARGUMENTS

Follow the "Starting on a project: new or existing" section of CLAUDE.md:
1. Give the review a task ID and add it to the task board in `docs/STATUS.md`.
2. Send the `project-manager` agent (reuse an idle instance if one exists) to review the project, as described in its instructions under "Reviewing a project". Ask it to write `docs/PROJECT_PROFILE.md`, `docs/reviews/PROJECT_REVIEW-<today>.md`, the `project` commands in `.claude/agentrooms.json`, and proposed items in `docs/BACKLOG.md`.
3. Update `docs/STATUS.md` when it finishes.
4. Show me: the review's path, the scorecard, the most important findings, questions only I can answer, whether it recommends deep security or compliance reviews, and the proposed backlog in priority order.
5. Stop and wait. Nothing from the review is built until I approve backlog items; each approved item then goes through `/idea`.
