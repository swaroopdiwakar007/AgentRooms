#!/usr/bin/env node
/**
 * run-tests.js: Claude Code TaskCompleted hook.
 *
 * Purpose
 *   Stops a task from being marked complete while the project's tests fail.
 *
 * Which command runs
 *   `project.testCommand` from .claude/agentrooms.json, so each project uses
 *   its own test command (for example `npm test`, `pytest`, `go test ./...`).
 *   - If the setting is missing, `npm test` is used when package.json exists.
 *   - If it is null, or there is no way to run tests yet, the hook allows
 *     completion and prints a reminder, because a missing test setup should be
 *     fixed through the project review, not by blocking every task.
 *   The command comes from a file in the repository that only the owner and
 *   the project manager edit, never from hook input.
 *
 * Exit codes
 *   0  tests passed, or no test command is configured.
 *   2  tests failed; completion is blocked and the last 40 lines of output are
 *      printed to stderr so Claude can see what to fix.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

// Claude Code sends the hook input as JSON on stdin. This hook does not need
// it, but reading it lets the sender finish writing cleanly.
process.stdin.resume();
process.stdin.on('end', () => {});

const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();

function testCommand() {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(cwd, '.claude', 'agentrooms.json'), 'utf8'));
    if (cfg.project && Object.prototype.hasOwnProperty.call(cfg.project, 'testCommand')) return cfg.project.testCommand;
  } catch (e) {
    // No or unreadable settings: fall through to the default.
  }
  return fs.existsSync(path.join(cwd, 'package.json')) ? 'npm test' : null;
}

const command = testCommand();
if (!command) {
  process.stderr.write('run-tests: no test command configured (project.testCommand in .claude/agentrooms.json). Completion allowed; set one up through /review-project.\n');
  process.exit(0);
}

// `shell: true` lets Windows resolve npm.cmd and similar wrappers.
const result = spawnSync(command, { cwd, shell: true, encoding: 'utf8' });

if (result.status !== 0) {
  const output = `${result.stdout || ''}\n${result.stderr || ''}`
    .trim()
    .split('\n')
    .slice(-40)
    .join('\n');
  process.stderr.write(
    `Tests failed (${command} exited with ${result.status}). ` +
    'Fix the failures before completing the task.\n' + output + '\n'
  );
  process.exit(2);
}
process.exit(0);
