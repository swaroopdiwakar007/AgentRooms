#!/usr/bin/env node
/**
 * usage-notice.js: Claude Code SessionStart and UserPromptSubmit hook.
 *
 * Purpose
 *   Keeps the manager aware of the usage checkpoint state. Text printed to
 *   stdout by these two hook events is added to Claude's context.
 *     - Usage at or above the pause threshold: tells the manager to run the
 *       checkpoint procedure (CLAUDE.md section "Usage checkpoint") before doing anything else.
 *     - Usage below the threshold (or the window has reset) and
 *       docs/CHECKPOINT.md says "Status: PAUSED": tells the manager to resume
 *       the paused tasks with /resume-tasks.
 *     - Otherwise prints nothing.
 *   Always exits 0: it informs, it never blocks the owner's prompt.
 */
'use strict';
const lib = require('./usage-lib');

lib.readStdin((input) => {
  const dir = lib.projectDir(input.cwd);
  const usage = lib.readUsage(dir);
  const paused = lib.checkpointPaused(dir);

  if (usage.over) {
    const already = paused
      ? 'docs/CHECKPOINT.md already records the paused tasks; do not start or continue agent work.'
      : 'Run the usage checkpoint procedure in CLAUDE.md section "Usage checkpoint" now, before any other agent work.';
    process.stdout.write(
      `[usage-guard] ${usage.windowName} usage is at ${usage.percent}% (pause threshold ${usage.threshold}%). ` +
      `It resets ${lib.formatTime(usage.resetsAt)}. ${already}\n`
    );
  } else if (paused) {
    const level = usage.known ? `Usage is now ${usage.percent}%, below the ${usage.threshold}% threshold.` : 'Current usage is unknown.';
    process.stdout.write(
      `[usage-guard] docs/CHECKPOINT.md has tasks paused for the usage limit. ${level} ` +
      'Resume them with the /resume-tasks procedure (CLAUDE.md section "Usage checkpoint") before starting new work.\n'
    );
  }
  process.exit(0);
});
