#!/usr/bin/env node
/**
 * usage-guard.js: Claude Code PreToolUse hook, matcher "Agent|SendMessage".
 *
 * Purpose
 *   When saved usage (see usage-lib.js) is at or above the pause threshold
 *   (default 95%), stop new agent work so the session does not run out of
 *   usage in the middle of a task. Only the checkpoint procedure may continue:
 *     - an Agent call for `usage-compliance` (it writes docs/CHECKPOINT.md);
 *     - a SendMessage whose message contains the word CHECKPOINT (the manager
 *       telling running agents to stop at a safe point and report progress).
 *   Everything else is blocked with exit code 2 and an explanation on stderr.
 *
 *   When usage is below the threshold, or unknown, every call is allowed.
 */
'use strict';
const lib = require('./usage-lib');

lib.readStdin((input) => {
  const dir = lib.projectDir(input.cwd);
  const usage = lib.readUsage(dir);
  if (!usage.over) process.exit(0);

  const tool = String(input.tool_name || '');
  const ti = input.tool_input || {};

  if (tool === 'Agent' && String(ti.subagent_type || '') === 'usage-compliance') process.exit(0);
  if (tool === 'SendMessage') {
    const text = typeof ti.message === 'string' ? ti.message : JSON.stringify(ti.message || '');
    if (/\bCHECKPOINT\b/.test(text)) process.exit(0);
  }

  process.stderr.write(
    `Blocked: ${usage.windowName || 'usage'} limit is at ${usage.percent}% ` +
    `(pause threshold ${usage.threshold}%), resetting ${lib.formatTime(usage.resetsAt)}. ` +
    'No new agent work may start. Follow the usage checkpoint procedure in CLAUDE.md section "Usage checkpoint": ' +
    'send each running agent a SendMessage containing "CHECKPOINT" asking it to stop at a safe point and report progress, ' +
    'then have usage-compliance write docs/CHECKPOINT.md, then stop and tell the owner when usage resets. ' +
    'After the reset, run /resume-tasks.\n'
  );
  process.exit(2);
});
