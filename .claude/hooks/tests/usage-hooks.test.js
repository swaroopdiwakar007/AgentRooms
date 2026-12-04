// Tests for the usage checkpoint scripts: usage-guard.js (PreToolUse),
// usage-notice.js (SessionStart / UserPromptSubmit) and usage-statusline.js.
// Each test builds a temporary project folder with a saved usage file
// (.claude/state/usage.json) and, where needed, docs/CHECKPOINT.md, then runs
// the script with sample hook input on stdin, as Claude Code would.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const HOOKS = path.join(__dirname, '..');
const NOW = Math.floor(Date.now() / 1000);
const HOUR = 3600;

/** Make a temp project. usage: object written as usage.json, or null for none. */
function project({ usage = null, checkpoint = null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'usage-hooks-'));
  if (usage) {
    fs.mkdirSync(path.join(dir, '.claude', 'state'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.claude', 'state', 'usage.json'), JSON.stringify(usage));
  }
  if (checkpoint) {
    fs.mkdirSync(path.join(dir, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'docs', 'CHECKPOINT.md'), `# Usage checkpoint\n\nStatus: ${checkpoint}\n`);
  }
  return dir;
}

function run(script, dir, input, extraEnv = {}) {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: dir, ...extraEnv };
  delete env.AGENTROOMS_USAGE_PAUSE_PERCENT;
  Object.assign(env, extraEnv);
  return spawnSync(process.execPath, [path.join(HOOKS, script)], {
    input: JSON.stringify(input), encoding: 'utf8', env,
  });
}

const agentCall = (type) => ({ tool_name: 'Agent', tool_input: { subagent_type: type, prompt: 'Work on T-01' } });
const sendMessage = (message) => ({ tool_name: 'SendMessage', tool_input: { to: 'abc123', message } });
const over = { five_hour: { used_percentage: 96, resets_at: NOW + HOUR }, seven_day: { used_percentage: 40, resets_at: NOW + 100 * HOUR } };
const under = { five_hour: { used_percentage: 50, resets_at: NOW + HOUR } };

// usage-guard.js

test('guard: allows agent work when usage is below the threshold', () => {
  const r = run('usage-guard.js', project({ usage: under }), agentCall('developer'));
  assert.strictEqual(r.status, 0, r.stderr);
});

test('guard: allows everything when no usage data exists', () => {
  const r = run('usage-guard.js', project(), agentCall('developer'));
  assert.strictEqual(r.status, 0, r.stderr);
});

test('guard: blocks a developer spawn at 96 percent and explains the procedure', () => {
  const r = run('usage-guard.js', project({ usage: over }), agentCall('developer'));
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /5-hour limit is at 96%/);
  assert.match(r.stderr, /Usage checkpoint/);
});

test('guard: blocks at exactly the threshold', () => {
  const usage = { seven_day: { used_percentage: 95, resets_at: NOW + HOUR } };
  const r = run('usage-guard.js', project({ usage }), agentCall('tester'));
  assert.strictEqual(r.status, 2);
});

test('guard: allows usage-compliance so it can write the checkpoint', () => {
  const r = run('usage-guard.js', project({ usage: over }), agentCall('usage-compliance'));
  assert.strictEqual(r.status, 0, r.stderr);
});

test('guard: allows a SendMessage containing CHECKPOINT', () => {
  const r = run('usage-guard.js', project({ usage: over }), sendMessage('CHECKPOINT: stop at a safe point and report.'));
  assert.strictEqual(r.status, 0, r.stderr);
});

test('guard: blocks an ordinary SendMessage over the threshold', () => {
  const r = run('usage-guard.js', project({ usage: over }), sendMessage('Please continue with T-03.'));
  assert.strictEqual(r.status, 2);
});

test('guard: ignores a window whose reset time has passed', () => {
  const usage = { five_hour: { used_percentage: 99, resets_at: NOW - 60 } };
  const r = run('usage-guard.js', project({ usage }), agentCall('developer'));
  assert.strictEqual(r.status, 0, r.stderr);
});

test('guard: respects a custom threshold from the environment', () => {
  const r = run('usage-guard.js', project({ usage: under }), agentCall('developer'), { AGENTROOMS_USAGE_PAUSE_PERCENT: '50' });
  assert.strictEqual(r.status, 2);
});

// usage-notice.js

test('notice: tells the manager to checkpoint when over the threshold', () => {
  const r = run('usage-notice.js', project({ usage: over }), { hook_event_name: 'UserPromptSubmit' });
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, /Run the usage checkpoint procedure/);
});

test('notice: tells the manager to resume when paused and usage has reset', () => {
  const r = run('usage-notice.js', project({ usage: under, checkpoint: 'PAUSED' }), { hook_event_name: 'SessionStart' });
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, /resume-tasks/);
});

test('notice: says nothing when below the threshold and nothing is paused', () => {
  const r = run('usage-notice.js', project({ usage: under, checkpoint: 'NONE' }), { hook_event_name: 'UserPromptSubmit' });
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stdout, '');
});

// usage-statusline.js

test('status line: saves rate limits and prints usage', () => {
  const dir = project();
  const input = { workspace: { project_dir: dir }, rate_limits: { five_hour: { used_percentage: 41.2, resets_at: NOW + HOUR }, seven_day: { used_percentage: 63, resets_at: NOW + 50 * HOUR } } };
  const r = run('usage-statusline.js', dir, input);
  assert.strictEqual(r.status, 0, r.stderr);
  assert.match(r.stdout, /usage 5h 41% 7d 63%/);
  const saved = JSON.parse(fs.readFileSync(path.join(dir, '.claude', 'state', 'usage.json'), 'utf8'));
  assert.strictEqual(saved.five_hour.used_percentage, 41.2);
});

test('status line: shows the pause warning over the threshold', () => {
  const dir = project();
  const input = { workspace: { project_dir: dir }, rate_limits: { five_hour: { used_percentage: 97, resets_at: NOW + HOUR } } };
  const r = run('usage-statusline.js', dir, input);
  assert.match(r.stdout, /PAUSE at 95%/);
});

test('status line: works without rate limit data', () => {
  const dir = project();
  const r = run('usage-statusline.js', dir, { workspace: { project_dir: dir } });
  assert.strictEqual(r.status, 0, r.stderr);
  assert.match(r.stdout, /usage n\/a/);
});
