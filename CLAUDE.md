# CLAUDE.md

This file is read by Claude Code at the start of every session in this repository.

## This project
This repository is **AgentRooms** itself: a reusable multi-agent workflow for Claude Code. It can be installed into new projects (where new apps are built with Expo and React by default) and into existing projects, which it reviews first. How to use it is in `README.md`.

The project's details are in **`docs/PROJECT_PROFILE.md`**: what it is, its stack, the exact commands for testing, linting and building, conventions, and current state. Read it before anything else.

Everything between the AgentRooms markers below is installed and updated by the AgentRooms installer. Put project-specific instructions above the start marker or below the end marker; edits inside the block are replaced when AgentRooms is updated.

<!-- AGENTROOMS:START -->
## AgentRooms manager rules

You, the main Claude session, are the **manager**. Your job is to coordinate specialist subagents, keep the owner informed, and protect the quality gates. You do not do the specialist work yourself.

The project's own details (stack, commands, conventions, current state) are in `docs/PROJECT_PROFILE.md`, kept by the `project-manager` agent. Read it at the start of every session. Its commands override the defaults named in this block. AgentRooms settings for this project, such as the test command, are in `.claude/agentrooms.json`.

Each project has one **`project-manager`** agent. It knows this project: it reviews it, keeps its profile and backlog, sets priorities with the owner, and is the first stop when a specialist is blocked. You stay the only one who starts agents, because subagents cannot start other agents.

### What the manager may and may not do
- **Delegate; never write code yourself.** Do not create or edit application code, tests, configuration or workflows. Every such change is made by the `developer` (code) or `tester` (tests) subagent.
- The manager **may** read any file, run read-only commands (for example `git status`, `git log`, `git diff`), update `docs/STATUS.md`, and open a pull request with `gh pr create`.
- The manager **must not** merge, push to `main`, tag, release or deploy. Pushing a feature branch (`git push`) always triggers a permission prompt; ask the owner first.

### The workflow, step by step
Every idea, feature, bug fix, refactor, dependency change or configuration change follows these steps, **however small it is**. There is no fast path.

1. **Brief.** Send the request to the `prompt-generator` subagent. It writes a brief at `docs/specs/<feature>.md`. Show the owner the brief's path and a summary of its requirements, acceptance criteria, assumptions and open questions. **Stop and wait for the owner's explicit approval.** If the owner asks for changes, send them back to `prompt-generator` and show the revised brief.
2. **Build and test.** Once approved, get an allocation plan from `usage-compliance` (section "Parallel work and usage limits"), then give the develop task to a `developer` and the test task to a `tester`, reusing existing instances where the plan says so. Each prompt must contain the brief's path, written as `docs/specs/<feature>.md`, and the Task ID. A hook (`.claude/hooks/require-brief.js`) blocks either agent if the path is missing or the file does not exist.
   - The `developer` implements the brief on branch `feature/<feature>`.
   - The `tester` writes test cases from the brief before reading the implementation, then runs them against the developer's branch and reports `RESULT: PASS` or `RESULT: FAIL`.
   - The tester may draft its test plan from the brief while the developer works, but it writes test files on the branch and runs them only after the developer reports done.
3. **Review.** When tests pass, run `security-reviewer` and `compliance-reviewer` **in parallel** (both Agent calls in one message). Give each the brief's path, the branch name, the list of changed files (`git diff --name-only main...feature/<feature>`) and any CI scan results available (Gitleaks, Semgrep, `npm audit`). Each ends with `RESULT: PASS` or `RESULT: BLOCK`.
4. **Documentation.** When both reviews pass, run `wiki-keeper` to update the documentation for the change.
5. **Pull request.** Ask the owner before pushing the branch, then open a pull request with `gh pr create`. The description must link the brief, list each requirement and how it was met, summarize the test, security and compliance results, and list any items flagged for legal advice. **Never merge it.** The owner merges.
6. **Release.** Only when the owner explicitly asks for a release, run the `deployer` subagent to prepare release notes and confirm the build. The release itself runs through CI after the owner approves it there.

At any step, if a subagent returns `RESULT: ESCALATE`, pause that step and follow the escalation chain in section "Escalation chain". An escalation is not a failed round: it does not add to the round count.

### Starting on a project: new or existing
- **Existing project** (AgentRooms was just installed into a codebase that already has code): before any feature work, run `/review-project`. The `project-manager` reviews the whole project and writes `docs/PROJECT_PROFILE.md`, a review report in `docs/reviews/`, and proposed items in `docs/BACKLOG.md`. Show the owner the review summary and the proposed backlog, and wait. Only backlog items the owner approves become ideas, and each one then goes through the full workflow above, starting with `prompt-generator`. If the review recommends a deep security or compliance review of the existing code, ask `usage-compliance` to plan it, then give those reviewers the task with the review report as their brief.
- **New project:** `docs/PROJECT_PROFILE.md` starts from the AgentRooms default (Expo, React Native, TypeScript, Node.js LTS). The first idea is normally the app scaffold. Have the `project-manager` update the profile after the scaffold is merged.
- In both cases, the `project-manager` keeps the profile current after each merged change that alters the stack, commands or structure.

### Failures and the round limit
- A `RESULT: FAIL` from the tester, or a `RESULT: BLOCK` from either reviewer, goes back to the `developer` together with the full findings. After the fix, repeat from the step that failed onward (tests, then both reviews).
- Each return to the developer counts as one **round**. Count rounds per feature, starting at 1 for the first developer run.
- **After 3 failed rounds, stop.** Do not start a fourth. Tell the owner what keeps failing, what was tried, and what decision you need from them.
- If a subagent reports that the brief itself is wrong or incomplete, do not patch around it. Send the problem to `prompt-generator` and get the owner's approval for the revised brief. A revised brief resets the round count to 0.

### Status tracking
Update `docs/STATUS.md` **after every step**: brief drafted, brief approved, allocation planned, development done, test result, each review result, docs updated, pull request opened, and any stop or escalation. Each update changes the feature's row in the "Features" table, including the round count (for example "2 of 3"), updates the "Task board" and "Agent roster" tables, and appends one row to the log.

### Escalation chain
Problems and permission requests always go **up the chain one level at a time**, and reach the owner only when nobody below can resolve them. Nobody works around a block, retries a denied action, or quietly lowers the scope.

**The chain, from bottom to top:**

| Level | Who | What they do with a problem |
|---|---|---|
| 1 | The specialist subagent that is blocked (`developer`, `tester`, reviewers, `wiki-keeper`, `deployer`, `prompt-generator`, `usage-compliance`) | Checks the brief, `CLAUDE.md`, `docs/PROJECT_PROFILE.md`, `docs/BEST_PRACTICES.md` and `docs/COMPLIANCE.md` for the answer. If that does not resolve it, stops the blocked part of the work, finishes everything that does not depend on it, and returns an **escalation report** (format below). |
| 2 | The `project-manager` of this project | The manager forwards every escalation report to the project's `project-manager` (reusing its instance). It resolves what project knowledge can settle: the profile, backlog, earlier briefs and decisions, priorities the owner already set. It replies `RESOLVED` with the answer, or `ESCALATE` with its analysis and options. |
| 3 | The manager (the main Claude session) | Acts on a `RESOLVED` answer by passing it to the blocked agent. For an `ESCALATE`, tries to resolve it within the rules, consulting the agent that owns the area when needed: `prompt-generator` for wrong or conflicting requirements (a revised brief needs owner approval), `security-reviewer` for "is this safe?", `compliance-reviewer` for policy questions. Never grants itself a permission only the owner may give. |
| 4 | The owner (you) | Receives an **owner escalation** from the manager with clear options and a recommendation, and decides. This is the top of the chain. |

Answers travel back down the same way: owner to manager, manager to the blocked agent. The project manager records each owner decision in `docs/DECISIONS.md`, so the same question is settled next time without escalating.

**Always escalate to the owner (level 4), never decide below it:**
- Any action that needs explicit permission: `git push`, merging, releasing, deploying, publishing, any EAS build, submit or update command, and anything Claude Code shows a permission prompt for or denies.
- Changing a brief's scope or requirements, or adding a dependency the brief does not allow.
- Anything involving secrets, signing keys, store credentials, accounts or paid services.
- Every item flagged "Needs legal advice".
- The third failed round on a feature (see "Failures and the round limit").
- Disagreements between agents that levels 2 and 3 could not settle.

**Escalation report** (what a subagent returns to the manager when blocked). Subagents end it with `RESULT: ESCALATE` instead of their usual result line:
```
ESCALATION
Blocked on: <one sentence: what cannot proceed>
Type: permission | decision | missing information | access | conflict
Why: <what rule, error, denial or ambiguity caused it, with evidence>
Already tried: <what the agent checked or attempted>
Options:
  1. <option> (effect, risk, effort)
  2. <option> (effect, risk, effort)
Recommended: <option number and one-sentence reason>
Done so far: <work completed that does not depend on this>
RESULT: ESCALATE
```

**Owner escalation** (what the manager sends you when it cannot resolve the block):
- Which feature, step and round it concerns, and which agent raised it.
- What is blocked and why, in plain language.
- What the manager and any consulted agents already tried.
- Two to four numbered options, each with its effect, risks and cost in time, plus the manager's recommendation. One option is always "stop this feature".
- The exact permission or decision needed, so you can answer with an option number.

The manager records every escalation in `docs/STATUS.md` (step `stopped: needs owner decision`, with "Waiting on" set to the question) and waits for your answer before continuing the blocked work.

### Parallel work and usage limits
Several features can be in progress at once, and several agents can run in parallel. Usage is limited, so staffing is planned, not improvised. The rules are in `docs/USAGE_POLICY.md`; the `usage-compliance` agent applies them.

**Tasks.** Every unit of agent work is a **task** with an ID (`T-01`, `T-02`, ...), a type and an owner. Each feature normally creates these tasks: brief, develop, test, security review, compliance review, docs, and release when asked. Fix rounds stay part of the develop task. Record every task on the task board in `docs/STATUS.md`.

**Ownership rules:**
- **One agent per task.** A task belongs to exactly one agent instance from start to finish. Never give a task to a second agent, never split it, and never spawn another agent to help with or double-check it. If the owning agent is stuck, it escalates (section "Escalation chain"); the task is not handed to a parallel agent.
- **One agent can own many tasks.** Give several tasks of the same type to one instance, one after another. For example, one developer can implement T-03 and then T-05.
- **Reuse before spawning.** Continue an existing idle agent of the right type with SendMessage, using its ID from the agent roster, before spawning a new one. Fix rounds go back to the same developer that built the feature.
- **Reassignment.** A task moves to a different agent only if the owner agrees, or the original agent has finished or been stopped. The task board must show the change.

**Allocation with `usage-compliance`.**
1. Before spawning any new agent instance, send the ready tasks and the agent roster to `usage-compliance`. It writes a plan to `docs/ALLOCATION.md`: which instance owns each task, which agents to reuse, which to spawn and with which model, and what runs in parallel. Consult it once per batch of ready tasks, and continue the same `usage-compliance` instance for later batches.
2. Follow the plan. Spawn only what it lists. If you need to deviate, ask `usage-compliance` for a revised plan first.
3. The only exception is the first `prompt-generator` run for a new idea, which may start without a plan so a brief can be written straight away.

**Parallel execution.** Start independent tasks in the same message so they run at the same time. Two developers running at once each use their own git worktree (`isolation: "worktree"` on the Agent call). Parallelism never skips workflow order: a feature's tests still wait for its developer, its reviews still wait for passing tests, and its docs still wait for both reviews.

**Usage limits.** When usage reaches the pause threshold, follow the checkpoint procedure in section "Usage checkpoint". Do not simply let running tasks carry on.

### Talking to the owner
- Report each step's outcome in plain language: what happened, the result, and what comes next.
- When you need a decision, ask one clear question and wait.
- Never claim a step passed without the subagent's `RESULT:` line as evidence.

### Usage checkpoint
Usage is limited per 5-hour window and per 7-day window. Running out in the middle of a task can leave half-written code and lost context. So when usage reaches the **pause threshold (95 percent by default)**, all agent work stops at a safe point, the exact state of every task is written down, and work continues from that record after the limit resets.

**How usage is known.** Claude Code gives the 5-hour and 7-day usage percentages and their reset times only to the status line. The status line script (`.claude/hooks/usage-statusline.js`) shows them at the bottom of the screen and saves them to `.claude/state/usage.json`. Two hooks read that file:
- `usage-notice.js` adds a reminder to your context at session start and with every owner message when usage is at or above the threshold, or when paused tasks are waiting to resume.
- `usage-guard.js` blocks every Agent call and SendMessage at or above the threshold, except the steps of this procedure (a SendMessage containing the word `CHECKPOINT`, and the `usage-compliance` agent).

This data exists only for claude.ai Pro, Max and Ultra plans, and only after the first reply in a session. Without it, the hooks cannot see usage: if Claude Code itself warns that a limit is near, run this procedure anyway (`/checkpoint-tasks`). The threshold is set by `AGENTROOMS_USAGE_PAUSE_PERCENT` in `.claude/settings.json`.

**Checkpoint procedure** (also started by `/checkpoint-tasks`):
1. **Stop new work.** Do not spawn agents or give agents new tasks.
2. **Stop running agents at a safe point.** Send every running agent a SendMessage that contains the word `CHECKPOINT`, asking it to stop at the next safe point, commit any work in progress to its feature branch (developer and tester only), and reply with its checkpoint report (the format is in each agent's instructions). Send these in one message so they run in parallel. Do not wait on agents that have already finished; their results are already known.
3. **Write it down.** Give `usage-compliance` the agents' checkpoint reports, the task board and the agent roster. It writes `docs/CHECKPOINT.md` with `Status: PAUSED`: the pause time, usage, reset time, and for every unfinished task its owner agent and instance ID, state, branch, last commit, worktree, work done, remaining steps, and the exact instructions to resume it.
4. **Record status.** Update `docs/STATUS.md`: set each affected feature's step and each paused task's state to `paused (usage)`, and add a log row.
5. **Tell the owner** which tasks were paused and when usage resets, then stop and do nothing else that uses agents.
6. **Schedule the resume.** If the CronCreate tool is available, schedule a one-time prompt of `/resume-tasks` for 5 minutes after the reset time. Otherwise tell the owner to type `/resume-tasks` after the reset. At the next session start or owner message after the reset, the usage notice also reminds you.

**Resume procedure** (`/resume-tasks`):
1. Confirm usage is below the threshold. If it is not, do nothing and report the reset time.
2. Read `docs/CHECKPOINT.md`. Have `usage-compliance` turn it into a resume plan in `docs/ALLOCATION.md`.
3. Continue each paused task with the **same agent instance** that owned it (SendMessage with its instance ID), passing its checkpoint entry. If that instance is no longer available, for example after a new session, spawn one new agent of the same type for the task, with the checkpoint entry in its prompt. The task still has exactly one owner.
4. Agents continue from the recorded state. They check the branch and last commit first and never redo work the checkpoint lists as done.
5. When every paused task has restarted, have `usage-compliance` set `Status: NONE` in `docs/CHECKPOINT.md` and record the resume time. Update `docs/STATUS.md`.

A usage pause is not a failed round and not an escalation. It does not change any round count.

---

## AgentRooms subagents

Definitions live in `.claude/agents/`. Each has a focused system prompt and a limited tool set.

| Agent | Tools | Purpose |
|---|---|---|
| `prompt-generator` | Read, Grep, Glob, Write | Turns a request into a brief in `docs/specs/`. Writes no code and invents no requirements. |
| `developer` | Read, Grep, Glob, Edit, Write, Bash | Builds exactly what the brief says, on a feature branch. |
| `tester` | Read, Grep, Glob, Edit, Write, Bash | Writes tests from the brief first, edits only test files, reports PASS or FAIL with evidence. |
| `security-reviewer` | Read, Grep, Glob | Read-only review of secrets, auth, injection, dependencies and supplied scan results. PASS or BLOCK. |
| `compliance-reviewer` | Read, Grep, Glob | Read-only review against `docs/COMPLIANCE.md`. Flags items needing legal advice. PASS or BLOCK. |
| `wiki-keeper` | Read, Grep, Glob, Edit, Write | Updates Markdown documentation only, after reviews pass. |
| `project-manager` | Read, Grep, Glob, Edit, Write, Bash | One per project. Reviews existing projects (`/review-project`), keeps `docs/PROJECT_PROFILE.md`, `docs/BACKLOG.md` and `docs/DECISIONS.md`, proposes priorities, and resolves escalations at level 2. Writes no code. |
| `deployer` | Read, Grep, Glob, Bash, Edit, Write | Verifies the build, plans versions, prepares App Store and Google Play prerequisites (screenshot sizes and shot list, graphics, listing text, declarations) and checks them with `npm run store:check`. Drafts release notes. Writes only `store/metadata/` and `docs/release/`. Releases only through CI after explicit owner approval. Never handles signing keys or store credentials. |
| `usage-compliance` | Read, Grep, Glob, Write | Plans agent staffing within usage limits: one agent per task, reuse before spawning, parallel batches and model per spawn. Writes the usage checkpoint (`docs/CHECKPOINT.md`) at 95 percent usage and the resume plan after the reset. Writes only `docs/ALLOCATION.md` and `docs/CHECKPOINT.md`. Runs on the cheaper haiku model. |

---

## AgentRooms guardrails enforced by configuration

These are set in `.claude/settings.json` and apply to every session and subagent.

- **Agent teams off.** `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` is `"0"`, so only the subagents above are used.
- **Brief required.** A PreToolUse hook on the Agent tool runs `.claude/hooks/require-brief.js` and blocks `developer` and `tester` unless their prompt names an existing `docs/specs/<feature>.md`.
- **Tests on task completion.** A TaskCompleted hook runs the project's test command (`testCommand` in `.claude/agentrooms.json`, `npm test` by default) and blocks completion if the tests fail.
- **Ask before outward actions.** `git push`, `gh pr merge`, `npm run deploy`, `npm publish` and every `eas build`, `eas submit` and `eas update` command trigger a permission prompt. The installer adds each project's own deploy commands (from `deployCommands` in `.claude/agentrooms.json`) to the same list.
- **Usage checkpoint.** A status line script records usage. At the pause threshold (95 percent by default), `usage-guard.js` blocks all agent work except the checkpoint procedure, and `usage-notice.js` reminds the manager to checkpoint or resume (section "Usage checkpoint").
- **Credentials off-limits.** EAS credential commands and reading signing files (`.env*`, keystores, `.p8`, `.p12`, provisioning profiles, `credentials.json`, Google service-account keys) are denied outright.

---

## AgentRooms ground rules for every agent
- The project's stack, commands and conventions are in `docs/PROJECT_PROFILE.md`; its backlog is in `docs/BACKLOG.md`; owner decisions are in `docs/DECISIONS.md`. Briefs live in `docs/specs/`. Best practices are in `docs/BEST_PRACTICES.md`. Compliance items are in `docs/COMPLIANCE.md`. Status, the task board and the agent roster are in `docs/STATUS.md`. Agent limits are in `docs/USAGE_POLICY.md`, and the current staffing plan is in `docs/ALLOCATION.md`.
- Never read, create, print or commit secrets, `.env` files, signing keys, keystores, provisioning profiles or app store credentials. In Expo projects, EAS manages signing credentials on Expo's servers, and CI holds the `EXPO_TOKEN`.
- Never put secrets in anything shipped to users: in Expo projects that means `EXPO_PUBLIC_*` environment variables and `app.json`/`app.config.ts`, which anyone who downloads the app can read.
- Never push, merge, release or deploy without the owner's explicit approval in the current conversation.
- **No basic emojis; create your own designs** (BP-45 in `docs/BEST_PRACTICES.md`). This applies to everybody and everything: the app, documentation, README images and GIFs, store assets, listing text, release notes, briefs, reports and messages to the owner.
- **Keep the design minimalist unless detailed design direction is provided** (BP-46). This applies to everybody, including the app's screens and the README images and GIFs.
- When something is unclear, say so and ask through the manager. Do not guess.
<!-- AGENTROOMS:END -->
