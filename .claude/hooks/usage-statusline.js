#!/usr/bin/env node
/**
 * usage-statusline.js: Claude Code status line command.
 *
 * Claude Code runs this after assistant messages and passes session data as
 * JSON on stdin. For Pro, Max and Ultra subscribers that data includes
 * rate_limits.five_hour and rate_limits.seven_day (used_percentage, resets_at).
 *
 * This script:
 *   1. saves rate_limits to .claude/state/usage.json, so the usage hooks can
 *      read it (hooks do not receive rate-limit data themselves);
 *   2. prints one status line, for example:
 *        AgentRooms | usage 5h 41% 7d 63% | paused: checkpoint
 *
 * It never fails loudly: a status line error must not disturb the session.
 */
'use strict';
const lib = require('./usage-lib');

lib.readStdin((input) => {
  const dir = (input.workspace && input.workspace.project_dir) || lib.projectDir(input.cwd);
  try {
    if (input.rate_limits) lib.saveUsage(dir, input.rate_limits);
  } catch (e) {
    // Ignore write errors; the status line still prints.
  }

  const parts = ['AgentRooms'];
  const rl = input.rate_limits || {};
  const usage = [];
  if (rl.five_hour && typeof rl.five_hour.used_percentage === 'number') usage.push(`5h ${Math.round(rl.five_hour.used_percentage)}%`);
  if (rl.seven_day && typeof rl.seven_day.used_percentage === 'number') usage.push(`7d ${Math.round(rl.seven_day.used_percentage)}%`);
  parts.push(usage.length ? `usage ${usage.join(' ')}` : 'usage n/a');

  const state = lib.readUsage(dir);
  if (state.over) parts.push(`PAUSE at ${state.threshold}%: resets ${lib.formatTime(state.resetsAt)}`);
  else if (lib.checkpointPaused(dir)) parts.push('paused tasks waiting: /resume-tasks');

  process.stdout.write(parts.join(' | ') + '\n');
});
