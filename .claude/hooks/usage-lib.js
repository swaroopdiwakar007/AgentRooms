/**
 * usage-lib.js: shared helpers for the usage-limit checkpoint system.
 *
 * Where the numbers come from
 *   Claude Code sends rate-limit data only to the status line command, not to
 *   hooks. usage-statusline.js saves that data to .claude/state/usage.json each
 *   time the status line refreshes. The hooks (usage-guard.js and
 *   usage-notice.js) read the saved file through this module.
 *
 *   The data exists only for claude.ai Pro, Max and Ultra subscribers (or a
 *   gateway with a spend limit), and only after the first API response of a
 *   session. When it is missing, everything here reports "unknown" and nothing
 *   is blocked.
 *
 * Threshold
 *   AGENTROOMS_USAGE_PAUSE_PERCENT (set in .claude/settings.json "env"),
 *   default 95. Usage at or above it in any window means "pause".
 */
'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULT_THRESHOLD = 95;
const WINDOWS = ['five_hour', 'seven_day', 'spend_limit'];
const WINDOW_NAMES = { five_hour: '5-hour', seven_day: '7-day', spend_limit: 'spend' };

function projectDir(fallback) {
  return process.env.CLAUDE_PROJECT_DIR || fallback || process.cwd();
}

function threshold() {
  const n = Number(process.env.AGENTROOMS_USAGE_PAUSE_PERCENT);
  return Number.isFinite(n) && n > 0 && n <= 100 ? n : DEFAULT_THRESHOLD;
}

function stateFile(dir) {
  return path.join(dir, '.claude', 'state', 'usage.json');
}

function checkpointFile(dir) {
  return path.join(dir, 'docs', 'CHECKPOINT.md');
}

/** Save the status line's rate_limits object, with the time it was seen. */
function saveUsage(dir, rateLimits) {
  const file = stateFile(dir);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const data = { updated_at: Math.floor(Date.now() / 1000) };
  for (const w of WINDOWS) {
    const v = rateLimits && rateLimits[w];
    if (v && typeof v.used_percentage === 'number') {
      data[w] = { used_percentage: v.used_percentage, resets_at: v.resets_at || null };
    }
  }
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

/**
 * Read the saved usage and decide whether work must pause.
 * Windows whose reset time has passed are ignored, because their usage is
 * back to zero even if the status line has not refreshed yet.
 * Returns { known, over, percent, window, windowName, resetsAt, threshold }.
 */
function readUsage(dir, nowSeconds) {
  const now = nowSeconds || Math.floor(Date.now() / 1000);
  const limit = threshold();
  const result = { known: false, over: false, percent: null, window: null, windowName: null, resetsAt: null, threshold: limit };
  let data;
  try {
    data = JSON.parse(fs.readFileSync(stateFile(dir), 'utf8'));
  } catch (e) {
    return result; // No data yet: unknown, never block.
  }
  for (const w of WINDOWS) {
    const v = data[w];
    if (!v || typeof v.used_percentage !== 'number') continue;
    if (v.resets_at && v.resets_at <= now) continue; // Window already reset.
    result.known = true;
    if (result.percent === null || v.used_percentage > result.percent) {
      result.percent = v.used_percentage;
      result.window = w;
      result.windowName = WINDOW_NAMES[w];
      result.resetsAt = v.resets_at || null;
    }
  }
  // If one or more windows are over the limit, work can resume only after the
  // latest of their resets, so report that time.
  let latestOverReset = null;
  for (const w of WINDOWS) {
    const v = data[w];
    if (!v || typeof v.used_percentage !== 'number') continue;
    if (v.resets_at && v.resets_at <= now) continue;
    if (v.used_percentage >= limit) {
      result.over = true;
      if (v.resets_at && (latestOverReset === null || v.resets_at > latestOverReset)) latestOverReset = v.resets_at;
    }
  }
  if (result.over) result.resetsAt = latestOverReset;
  return result;
}

function formatTime(epochSeconds) {
  if (!epochSeconds) return 'unknown';
  return new Date(epochSeconds * 1000).toLocaleString();
}

/** True when docs/CHECKPOINT.md says work is paused and waiting to resume. */
function checkpointPaused(dir) {
  try {
    return /^Status:\s*PAUSED\b/m.test(fs.readFileSync(checkpointFile(dir), 'utf8'));
  } catch (e) {
    return false;
  }
}

function readStdin(callback) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => { raw += c; });
  process.stdin.on('end', () => {
    let input = {};
    try { input = JSON.parse(raw); } catch (e) { input = {}; }
    callback(input);
  });
}

module.exports = {
  DEFAULT_THRESHOLD, projectDir, threshold, stateFile, checkpointFile,
  saveUsage, readUsage, formatTime, checkpointPaused, readStdin,
};
