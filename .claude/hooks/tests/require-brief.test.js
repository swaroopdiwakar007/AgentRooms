// Tests for .claude/hooks/require-brief.js, run with Node's built-in test
// runner (`npm run test:hooks`). Each test feeds the hook a sample of the JSON
// Claude Code sends on stdin and checks the exit code: 0 allows the Agent call,
// 2 blocks it. A temporary project folder with docs/specs/login.md stands in
// for the real project, via CLAUDE_PROJECT_DIR.
// Jest must not pick these up: the Jest config ignores /.claude/.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const HOOK = path.join(__dirname, '..', 'require-brief.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'brief-hook-'));
fs.mkdirSync(path.join(dir, 'docs', 'specs'), { recursive: true });
fs.writeFileSync(path.join(dir, 'docs', 'specs', 'login.md'), '# Login\n');

function run(toolInput) {
  const input = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_input: toolInput });
  return spawnSync(process.execPath, [HOOK], {
    input, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
  });
}

test('developer with no brief path is blocked', () => {
  const r = run({ subagent_type: 'developer', prompt: 'Build the login page' });
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /needs an approved brief/);
});

test('tester with a missing brief file is blocked', () => {
  const r = run({ subagent_type: 'tester', prompt: 'Test docs/specs/nope.md' });
  assert.strictEqual(r.status, 2);
  assert.match(r.stderr, /brief not found/);
});

test('developer with a valid brief is allowed', () => {
  const r = run({ subagent_type: 'developer', prompt: 'Implement docs/specs/login.md on a branch' });
  assert.strictEqual(r.status, 0, r.stderr);
});

test('Windows-style brief path is allowed', () => {
  const r = run({ subagent_type: 'tester', prompt: 'Brief: docs\\specs\\login.md' });
  assert.strictEqual(r.status, 0, r.stderr);
});

test('other agent types are not gated', () => {
  const r = run({ subagent_type: 'security-reviewer', prompt: 'Review the branch' });
  assert.strictEqual(r.status, 0, r.stderr);
});

test('path traversal does not satisfy the check', () => {
  fs.writeFileSync(path.join(dir, 'docs', 'outside.md'), 'x');
  const r = run({ subagent_type: 'developer', prompt: 'docs/specs/../outside.md' });
  assert.strictEqual(r.status, 2);
});

test('malformed input is blocked', () => {
  const r = spawnSync(process.execPath, [HOOK], { input: 'not json', encoding: 'utf8' });
  assert.strictEqual(r.status, 2);
});
