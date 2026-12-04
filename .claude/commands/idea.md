---
description: "Start a new idea, feature, fix or change through the full manager workflow (brief first, then allocation, build, test, review, docs, pull request)"
argument-hint: "<describe the idea, feature, fix or change in plain words>"
---
New idea: $ARGUMENTS. Follow the manager rules in CLAUDE.md, starting with prompt-generator.

Specifically:
1. Give this idea a brief task with the next free Task ID and add it to the task board in `docs/STATUS.md`.
2. Send the idea to `prompt-generator` (reusing an idle instance from the agent roster if there is one) and have it write a brief at `docs/specs/<feature>.md`.
3. Update `docs/STATUS.md`: add the feature with step "awaiting brief approval" and round 0 of 3.
4. Show me the brief's path and summarize its goal, requirements, acceptance criteria, assumptions and open questions.
5. Stop and wait for my explicit approval. After approval, consult `usage-compliance` for the allocation plan before starting the developer or tester.
