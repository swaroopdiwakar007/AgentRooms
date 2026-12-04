# Project review: AgentRooms, 2026-12-04

Task T-01, by project-manager #1. No special focus. First pass only for security and compliance.

## Summary
AgentRooms is a reusable multi-agent workflow kit for Claude Code. It has nine agents, four slash commands, six hook scripts, a zero-dependency installer, a store-readiness checker, templates and a detailed README. No app lives here. The code is small, well commented and uses only the Node standard library. All 42 tests pass, `npm audit` is clean, and no secrets were found. The weak points are in the guardrails rather than the code. Some gates are weaker than the docs suggest: the test-on-completion hook may never fire for AgentRooms tasks, an agent can rewrite the command that hook runs, and the brief hook checks that a brief exists, not that it was approved. The CI gates exist but have never run: the only commit went straight to `main`, and the gates run only on pull requests.

**Top three risks**
1. The guardrails can be bypassed or may not fire (F-2, F-3, F-5). This matters most because AgentRooms promises gates "that cannot be skipped".
2. CI and branch protection have not been exercised (F-1). The first commit was pushed directly to `main` during this review.
3. Store rules shipped to every app project include unverified Apple values (F-9), and the rules documents are still unreviewed drafts (F-8).

**Note on the starting context:** the task said the repository had no commits and no remote. That was true at the start of the review. At 17:58 IST, during the review, commit `07b8897` ("Add AgentRooms multi-agent workflow for Claude Code", 76 files) was made on `main` and `origin` (GitHub) was added. This review describes the state at 17:59, when the working tree matched `origin/main`.

## Scorecard
| Area | Rating | Evidence |
|---|---|---|
| Code quality and structure | Good | Small, commented CommonJS modules. The largest is `tools/install/install-agentrooms.js` at 391 lines. Standard library only, consistent hook contract (stdin JSON, exit 0 or 2). |
| Testing | Needs work | `npm test`: 42 of 42 pass (22 hooks, 20 tools). `run-tests.js`, the gate hook, has no tests (F-6). |
| Security (first pass) | Needs work | No secrets in files or history, audit clean. But hook config is agent-editable (F-3), and the credential deny rules cover only the Read tool (F-4). |
| Privacy and compliance (first pass) | Needs work | Handles no personal data. No LICENSE (F-14). The three rules documents are unreviewed drafts (F-8). |
| Accessibility | Good | All nine README images have descriptive alt text. No UI. |
| Performance | Good | Not a concern. The hooks are short scripts; `run-tests.js` has no timeout (F-6). |
| Dependencies and upgrades | Good | Zero dependencies, `npm audit` reports 0 vulnerabilities. The lockfile `engines` is stale (F-10). |
| CI and release | At risk | The gates have never run, because they trigger only on pull requests and the only commit went directly to `main`. Branch protection is unknown. Actions are not pinned (F-1, F-11). |
| Documentation | Good | Thorough README with a "Limits and known gaps" section. Some wording in shipped files is wrong (F-7). Version and changelog are inconsistent (F-10). |
| AgentRooms fit | Needs work | The test gate may not fire (F-2). The brief gate checks existence, not approval (F-5). CI and Dependabot are app-oriented (F-12). `store:check` fails by design here (F-16). |

## Findings

### F-1 CI gates and branch protection never exercised
- **Area:** CI and release. **Severity:** high.
- **Evidence:** `git log --all`: one commit `07b8897`, made on `main` at 17:58 and pushed to `origin/main` (`git status`: "up to date with 'origin/main'"). `.github/workflows/gates.yml` line 7 triggers only `on: pull_request`. No pull request has been opened, so Gitleaks, Semgrep and the test job have never run. Branch protection could not be checked locally.
- **Impact:** Nobody knows whether the three required checks work: the Semgrep container, the Gitleaks licence needs, and `npm ci` with an empty lockfile. Until branch protection is on, agents or people can push straight to `main`. That contradicts BP-43 and decision D-2.
- **Recommendation:** The owner turns on branch protection for `main` with the checks `secrets (Gitleaks)`, `semgrep` and `test (tests + dependency audit)`. Then the next change goes through a pull request so all three gates run once. Consider adding `push: branches: [main]` so `main` itself is scanned.

### F-2 The test-on-completion gate may never fire for AgentRooms tasks
- **Area:** AgentRooms fit / testing. **Severity:** medium (high if confirmed).
- **Evidence:** `.claude/settings.json` lines 69-78 attach `run-tests.js` to the `TaskCompleted` event. AgentRooms tracks its tasks (T-01, T-02, ...) as rows in `docs/STATUS.md`, not with Claude Code's built-in task tools. `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` is `"0"` (settings line 4). From the repository alone it cannot be confirmed that `TaskCompleted` fires when a subagent finishes or when the manager marks a STATUS.md row done.
- **Impact:** The CLAUDE.md guardrail "Tests on task completion ... blocks completion if the tests fail" may be inactive. In that case, only the tester's report and CI stand between a broken change and a pull request.
- **Recommendation:** Verify against current Claude Code hook documentation and with a manual trial. If the event does not fire in this workflow, also attach the hook to `SubagentStop` (for `developer` and `tester`), or document the limit in README section 15. Either fix needs a brief.

### F-3 Agents can change what the gates run, or the gates themselves
- **Area:** Security. **Severity:** medium.
- **Evidence:** `run-tests.js` lines 36-38 read `project.testCommand` from `.claude/agentrooms.json` and run it with `spawnSync(command, { shell: true })` (line 52). The comment on lines 15-16 says only the owner and project manager edit that file, but nothing enforces it. `developer` and `tester` have Edit, Write and Bash. `settings.json` has no deny rule for `Edit`/`Write` on `.claude/agentrooms.json`, `.claude/settings.json` or `.claude/hooks/**`.
- **Impact:** An agent could, by mistake or through a prompt injection in project content, change the test command to `true`, or edit a hook, and silently disable a gate. It could also run an arbitrary shell command the next time a task completes.
- **Recommendation:** Add permission deny rules for `Edit(...)` and `Write(...)` on `.claude/settings.json`, `.claude/agentrooms.json` and `.claude/hooks/**`. Changes to these files would then be made by the owner, or through a brief with an explicit permission prompt. Ask `security-reviewer` to confirm the approach (see deep reviews).

### F-4 Credential deny rules cover the Read tool only
- **Area:** Security. **Severity:** medium.
- **Evidence:** `.claude/settings.json` lines 33-45 deny `Read(./.env)`, `Read(./**/*.p8)` and similar. Nothing denies `Bash(cat .env*)` and the like. README section 15 already admits "A shell command could still read a denied file."
- **Impact:** For app projects this is the main safeguard around signing keys and `.env` files. Today it depends on instructions only.
- **Recommendation:** Evaluate Claude Code's sandboxing or file-read restrictions for Bash, or add Bash deny patterns for common readers (`cat`, `type`, `Get-Content`, `head`, `less`) on these paths. Keep the README limitation accurate. This needs a brief and a security review.

### F-5 The brief hook checks that a brief exists, not that it was approved
- **Area:** AgentRooms fit / security. **Severity:** medium.
- **Evidence:** `require-brief.js` lines 76-83 allow the call if any file named in the prompt exists in `docs/specs/`. Briefs record no approval state, and the hook reads none.
- **Impact:** A brief that was drafted but not yet approved, or rejected, still unlocks `developer` and `tester`. The README calls this a gate that "cannot be skipped", but the approval step depends on instructions only.
- **Recommendation:** Add an approval marker to briefs, for example a line `Status: APPROVED (owner, <date>)` that prompt-generator writes as `DRAFT` and the manager sets only after the owner approves. Have the hook require it. Add tests.

### F-6 The gate hook `run-tests.js` has no tests and no timeout
- **Area:** Testing. **Severity:** medium.
- **Evidence:** `grep run-tests` finds no match in `.claude/hooks/tests/` or `tools/*/tests/`. Profile convention 5 says every hook has tests. `spawnSync` (line 52) has no `timeout`.
- **Impact:** Regressions in the null-command, missing-config, failure-output and Windows `shell` paths would go unnoticed. A hanging test suite would hang the hook until Claude Code's own hook timeout.
- **Recommendation:** Add tests for: pass, fail (exit 2 with the last 40 lines), `testCommand: null`, missing config with and without `package.json`, and unreadable JSON. Add an explicit timeout with a clear message.

### F-7 Shipped files say "AgentRooms" where they mean the user's app
- **Area:** Documentation / AgentRooms fit. **Severity:** low.
- **Evidence:** `docs/BEST_PRACTICES.md` line 1 "Best practices for AgentRooms", `docs/COMPLIANCE.md` line 1 "Compliance checklist for AgentRooms", and `tools/store/check-store-assets.js` line 3 "checks that AgentRooms is ready for App Store and Google Play submission". The installer copies all three into other projects (`OWNER_FILES`, `managedFiles`).
- **Impact:** Installed projects get titles and a store-checker description that name the wrong product. This looks like a find-and-replace that went too far.
- **Recommendation:** Use generic wording ("for this project", "checks that the app is ready").

### F-8 Rules documents still DRAFT; usage policy lacks a project-manager model
- **Area:** Compliance / AgentRooms fit. **Severity:** low.
- **Evidence:** DRAFT banners on line 3 of `docs/BEST_PRACTICES.md`, `docs/COMPLIANCE.md` and `docs/USAGE_POLICY.md`. The `docs/USAGE_POLICY.md` section 3 table lists eight agents and has no `project-manager` row. `docs/ALLOCATION.md` line 28 notes the gap.
- **Impact:** Agents apply rules the owner has not confirmed, and `usage-compliance` has to guess the project-manager model.
- **Recommendation:** The owner reviews the three documents. A brief adds the `project-manager` row, `inherit` unless the owner chooses otherwise. Changes to these files go through a brief, not this agent.

### F-9 Apple store values unverified
- **Area:** CI and release (downstream). **Severity:** medium.
- **Evidence:** `docs/release/STORE_REQUIREMENTS.md` line 7 says Apple values come from a summary and items marked "(verify)" must be confirmed. There are seven such markers (lines 23, 32, 40, 52, 54, 124). `tools/store/check-store-assets.js` encodes screenshot sizes from these values and is shipped to every app project.
- **Impact:** A wrong size or rule makes `store:check` pass or fail wrongly for every app that uses AgentRooms.
- **Recommendation:** Confirm each value on Apple's live App Store Connect pages. Then update the document, the checker's `RULES` and its "last checked" date, and remove the markers. This needs someone with web access; agents here cannot browse.

### F-10 Version and lockfile inconsistencies; no changelog
- **Area:** Dependencies / documentation. **Severity:** low.
- **Evidence:** `package.json` has `"version": "0.1.0"` and `engines` `>=26`. `package-lock.json` line 11 still has `engines` `>=20`. `tools/install/install-agentrooms.js` line 41 has `VERSION = '1.0.0'`, as does `.claude/agentrooms.json`. There is no `CHANGELOG.md`.
- **Impact:** Projects record an AgentRooms version that does not match the source. The stale lockfile can confuse `npm ci` users and Dependabot. Without a changelog, updating projects cannot see what changed.
- **Recommendation:** Pick one version source; the installer could read `package.json`. Regenerate the lockfile and add `CHANGELOG.md`.

### F-11 CI supply chain not pinned; no local scanners
- **Area:** CI and release / security. **Severity:** low.
- **Evidence:** `gates.yml` uses `actions/checkout@v4`, `actions/setup-node@v4` and `gitleaks/gitleaks-action@v2` (major tags), and the container image `semgrep/semgrep` with no tag or digest. `which semgrep gitleaks` finds neither locally.
- **Impact:** A compromised or breaking upstream release changes the gates without review. Developers cannot run the scans before opening a pull request.
- **Recommendation:** Pin actions to commit SHAs and the Semgrep image to a version or digest; Dependabot's `github-actions` entry keeps them current. Optionally document how to run Gitleaks and Semgrep locally. Installing them is an owner decision.

### F-12 No lint step; CI and Dependabot are app-oriented here
- **Area:** AgentRooms fit / code quality. **Severity:** low.
- **Evidence:** No `lint` or `typecheck` script. `gates.yml` lines 71-77 run an `expo-doctor` step that is always skipped here. Semgrep loads `p/typescript` and `p/react` configs for a plain JavaScript repository. `dependabot.yml` lines 13-36 group Expo packages in a repository with no npm dependencies. `make_images.py` is not checked by CI.
- **Impact:** Little direct harm, but syntax errors in rarely run code paths and Python script breakage go unnoticed, and the config is confusing to read.
- **Recommendation:** Keep the shipped `gates.yml` generic, because projects copy it. In this repository, add a zero-dependency check such as `node --check` over all `.js` files plus `python -m py_compile tools/readme/make_images.py`, as `npm run lint`.

### F-13 No `.gitattributes`; installer hashes are line-ending sensitive
- **Area:** Code quality / AgentRooms fit. **Severity:** low.
- **Evidence:** No `.gitattributes`. `git config core.autocrlf` is `true` on this machine. The installer compares raw SHA-256 hashes of file bytes (`install-agentrooms.js` lines 164-178).
- **Impact:** Suppose AgentRooms is cloned with LF line endings and installed into a project checked out with CRLF, or the other way round. On reinstall, every untouched file looks "changed" and gets an `.agentrooms-new` conflict copy.
- **Recommendation:** Add `.gitattributes` with `* text=auto eol=lf` (binary for images). Consider normalizing line endings before hashing, with a test.

### F-14 No LICENSE
- **Area:** Compliance. **Severity:** medium if distributed, low while private.
- **Evidence:** No `LICENSE` file in the repository root. The README does not mention a license. `make_images.py` lines 43-48 render text with system fonts (Consolas and Segoe UI on Windows) into committed images.
- **Impact:** Without a license, others have no legal right to use a kit meant to be installed into their projects. Font licenses for rendered images are usually permissive, but the question is unchecked (C-25).
- **Recommendation:** The owner picks a license, a legal question if unsure. Then a compliance review of C-23 to C-25 for this repository.

### F-15 README images depend on an unpinned local Python setup
- **Area:** Documentation. **Severity:** low.
- **Evidence:** `make_images.py` needs Pillow (installed locally: 13.0.0, Python 3.12). There is no `requirements.txt`. The output depends on which system fonts exist (lines 37-41). No check detects images that have drifted from what the scripts print.
- **Impact:** Images marked "real output" can go stale after script changes, and regenerating them on another OS changes their look.
- **Recommendation:** Add `tools/readme/requirements.txt` (`Pillow>=13,<14`) and a note in section 16 to regenerate after changing the installer, hooks or store checker. The wiki-keeper can list it as a step when those files change.

### F-16 `store:check` fails by design in this repository; `deploy` text is app-specific
- **Area:** AgentRooms fit. **Severity:** low.
- **Evidence:** `npm run store:check` exits 1 with 14 errors, because `store/` holds only the empty kit layout. The `package.json` `deploy` script mentions "CI (EAS)", but this repository is never deployed.
- **Impact:** An agent following the generic workflow, such as the deployer, may report a false failure. The deploy message is misleading here.
- **Recommendation:** Recorded in the profile (section 3). Optionally move the template `store/` into `kit/templates/store/` so the source repository has no store folder, and reword the deploy placeholder.

## Needs the owner
1. **License:** which license, or keep it private and unlicensed? Get legal advice if the kit will be sold or offered commercially.
2. **Distribution:** template repository, npm package, or local folder? This decides versioning (F-10) and whether a changelog and release flow are needed.
3. **GitHub:** is the repository public or private, and owned by a user or an organization (organizations need `GITLEAKS_LICENSE`)? Is branch protection on `main` enabled with the three checks (F-1)?
4. **Direct push:** was commit `07b8897` on `main` intended as the one-off initial commit? All later work should go through pull requests.
5. **project-manager model** for `docs/USAGE_POLICY.md` section 3: `inherit` (current practice) or another model (F-8)?
6. **Drafts:** review and un-draft `BEST_PRACTICES.md`, `COMPLIANCE.md` and `USAGE_POLICY.md`.
7. **Version:** is AgentRooms at 0.1.0 or 1.0.0?
8. **Bash and secrets (F-4):** accept the documented limitation, or invest in sandboxing or Bash deny rules?
9. **Apple values (F-9):** who confirms them on Apple's live pages? An agent cannot browse.

Needs legal advice: the license choice (F-14), and font and asset licensing for the generated images (C-25).

## Recommended deep reviews
- **security-reviewer: recommended, scoped.** Review `.claude/hooks/`, `.claude/settings.json` and `tools/install/install-agentrooms.js`. These are the enforcement layer every project relies on. They run shell commands (`run-tests.js` with `shell: true`) and write into other repositories (the installer merges `settings.json`, `CLAUDE.md`, `package.json` and `.gitignore`). Focus on F-2 to F-5: bypasses, editable configuration, permission rule coverage, and installer behaviour with hostile or unusual target folders.
- **compliance-reviewer: not now.** There is no personal data, no payments and no children's content. Run a short licensing review (C-23 to C-25) once the owner chooses a license (F-14).

## AgentRooms adaptation
Proposals for briefs. This agent changes none of these files.
1. **`.claude/agentrooms.json`:** correct as is (`stack: node`, `testCommand: npm test`, lint, typecheck and build `null`, deploy placeholder). No change made. Set `lintCommand` to `npm run lint` once F-12's check exists.
2. **Test gate:** attach `run-tests.js` to `SubagentStop` as well, or instead, if `TaskCompleted` does not fire in this workflow (F-2).
3. **Permissions:** deny agent edits to the gate configuration and hooks (F-3).
4. **Brief hook:** require an approval marker (F-5).
5. **CI for this repository:** run on `push` to `main` as well as pull requests. Pin actions. Add the `node --check` and `py_compile` lint. Leave the generic shipped `gates.yml` behaviour as it is (F-1, F-11, F-12).
6. **Reviewer guidance:** the profile now lists which BEST_PRACTICES and COMPLIANCE items apply to this repository (profile section 5). Reviewers should skip app-only items and say so.
