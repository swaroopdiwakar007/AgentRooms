# Backlog

The prioritized list of work for this project, kept by the `project-manager` agent. Only the owner approves items. Approved items are started with `/idea`, in priority order.

**Priorities:** P0 urgent (security hole, broken production, legal risk) · P1 next · P2 soon · P3 someday.
**States:** `proposed` → `approved` (owner) → `briefed` → `in progress` → `in review` → `done`; or `rejected`, `deferred`.
**Effort:** S (hours), M (a day or two), L (several days).

| ID | Title | Type | Priority | Value | Effort | Depends on | Source | State | Brief |
|---|---|---|---|---|---|---|---|---|---|
| B-01 | Turn on branch protection for `main` and run the CI gates once through a pull request | release | P1 | High: proves the three gates work and stops direct pushes to `main` | S | none | F-1 (review 2026-12-04) | proposed | |
| B-02 | Verify the `TaskCompleted` test gate fires; add a `SubagentStop` gate or document the limit | fix | P1 | High: a headline guardrail may be inactive | M | none | F-2 | proposed | |
| B-03 | Deny agent edits to `.claude/settings.json`, `.claude/agentrooms.json` and `.claude/hooks/**` | security | P1 | High: stops agents disabling gates or injecting the test command | S | none (B-09 reviews it afterwards) | F-3 | proposed | |
| B-04 | Require an owner-approval marker in briefs before `developer` or `tester` may start | security | P2 | Medium: makes "approve the brief first" enforced, not just instructed | S | none | F-5 | proposed | |
| B-05 | Add tests and a timeout to `run-tests.js` | tech debt | P2 | Medium: the gate hook itself is untested | S | B-02 | F-6 | proposed | |
| B-06 | Verify the Apple "(verify)" values on Apple's live pages and update the store checker rules | release | P2 | Medium: wrong values affect every app using AgentRooms | S | owner names who checks Apple pages | F-9 | proposed | |
| B-07 | Owner review of the three DRAFT rules documents; add a `project-manager` row to the usage policy | docs | P2 | Medium: agents follow confirmed rules; allocation stops guessing | S | owner | F-8 | proposed | |
| B-08 | Choose and add a LICENSE, then a short licensing review (C-23 to C-25) | compliance | P2 | Medium, high if distributed: legal right to use the kit | S | owner decision; legal advice if unsure | F-14 | proposed | |
| B-09 | Scoped deep security review of the hooks, settings and installer | security | P2 | Medium: the enforcement layer every project relies on | M | none | F-2 to F-5 | proposed | |
| B-10 | Harden secret protection against Bash reads (sandbox or Bash deny rules) | security | P2 | Medium: protects `.env` and signing files in app projects | M | B-09 | F-4 | proposed | |
| B-11 | Fix "for AgentRooms" wording in shipped files | docs | P3 | Low: correct titles in installed projects | S | none | F-7 | proposed | |
| B-12 | Single version source, regenerate lockfile, add CHANGELOG.md | tech debt | P3 | Low: consistent versions for updating projects | S | owner picks the version and distribution model | F-10 | proposed | |
| B-13 | Pin CI actions and the Semgrep image; run gates on push to `main` | security | P3 | Low: supply-chain hardening | S | B-01 | F-11 | proposed | |
| B-14 | Add a zero-dependency lint (`node --check`, `py_compile`) as `npm run lint` | tech debt | P3 | Low: catches syntax errors in rarely run code | S | none | F-12 | proposed | |
| B-15 | Add `.gitattributes` (LF) and line-ending-safe installer hashing | fix | P3 | Low: avoids false conflicts on reinstall across operating systems | S | none | F-13 | proposed | |
| B-16 | Pin README image tooling (`requirements.txt`) and document when to regenerate | docs | P3 | Low: keeps "real output" images accurate | S | none | F-15 | proposed | |
| B-17 | Move the template `store/` into `kit/templates/` and reword the deploy placeholder | tech debt | P3 | Low: no false store-check failures in this repository | S | none | F-16 | proposed | |

**Priority reasons (proposed 2026-12-04, review T-01):**
- B-01: P1, because the CI gates have never run and `main` may be unprotected.
- B-02: P1, because a documented guardrail may not work at all.
- B-03: P1, because a gate an agent can turn off is not a gate. It is small and independent; the B-09 review checks it afterwards.
- B-04: P2, a real but narrower gap; owner approval is still visible in the conversation.
- B-05: P2, protects the fix in B-02.
- B-06: P2, affects downstream app releases, not this repository.
- B-07: P2, an owner task that removes guesswork for all agents.
- B-08: P2, low urgency while the repository is private; P1 if it is public.
- B-09: P2, informs B-03 and B-10.
- B-10: P2, already documented as a known gap; needs design work.
- B-11 to B-17: P3, cleanup with low risk.
