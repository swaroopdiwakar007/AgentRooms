// Tests for tools/install/install-agentrooms.js, run with Node's built-in
// test runner (`npm run test:tools`). Each test installs AgentRooms into a
// temporary folder that stands in for a new or existing project.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { plan, apply, START, END } = require('../install-agentrooms');

function tempProject(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentrooms-install-'));
  for (const [rel, content] of Object.entries(files)) {
    const file = path.join(dir, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content, null, 2));
  }
  return dir;
}
const read = (dir, rel) => fs.readFileSync(path.join(dir, rel), 'utf8');
const json = (dir, rel) => JSON.parse(read(dir, rel));
const exists = (dir, rel) => fs.existsSync(path.join(dir, rel));
const install = (dir, opts) => { const r = plan(dir, opts); apply(r); return r; };

test('new empty project: full kit, Expo defaults, valid settings', () => {
  const dir = tempProject();
  const r = install(dir);
  assert.strictEqual(r.mode, 'new');
  for (const rel of ['.claude/agents/project-manager.md', '.claude/agents/developer.md', '.claude/commands/review-project.md', '.claude/hooks/require-brief.js', 'docs/PROJECT_PROFILE.md', 'docs/BACKLOG.md', 'docs/STATUS.md', 'store/metadata/en-US/listing.json', 'tools/store/check-store-assets.js', '.github/workflows/gates.yml', '.nvmrc', 'package.json']) {
    assert.ok(exists(dir, rel), `${rel} should exist`);
  }
  const settings = json(dir, '.claude/settings.json');
  assert.ok(settings.hooks.PreToolUse.length >= 2);
  assert.ok(settings.statusLine);
  const cfg = json(dir, '.claude/agentrooms.json');
  assert.strictEqual(cfg.project.stack, 'expo');
  assert.strictEqual(cfg.agentrooms.mode, 'new');
  const claude = read(dir, 'CLAUDE.md');
  assert.ok(claude.includes(START) && claude.includes(END));
  assert.ok(!claude.includes('This repository is **AgentRooms** itself'), 'source-only header must not be copied');
});

test('existing project: own files kept, settings merged, conflicts written beside', () => {
  const dir = tempProject({
    'package.json': { name: 'shop', scripts: { test: 'jest', lint: 'eslint .', 'release:prod': 'fastlane release' }, dependencies: { expo: '58.0.0', react: '19.0.0' } },
    'CLAUDE.md': '# Shop app\n\nAlways use pnpm-free npm.\n',
    '.claude/settings.json': { permissions: { allow: ['Bash(npm test)'] }, hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'echo mine' }] }] } },
    '.claude/agents/developer.md': '---\nname: developer\n---\nOur own developer agent.\n',
    'docs/BEST_PRACTICES.md': '# Our practices\n',
    '.gitignore': 'node_modules/\n',
  });
  const r = install(dir);
  assert.strictEqual(r.mode, 'existing');
  assert.strictEqual(r.detected.stack, 'expo');
  assert.strictEqual(r.detected.testCommand, 'npm test');

  const claude = read(dir, 'CLAUDE.md');
  assert.ok(claude.startsWith('# Shop app\n\nAlways use pnpm-free npm.'), 'project text kept at the top');
  assert.ok(claude.includes(START));

  assert.strictEqual(read(dir, '.claude/agents/developer.md'), '---\nname: developer\n---\nOur own developer agent.\n');
  assert.ok(exists(dir, '.claude/agents/developer.md.agentrooms-new'));
  assert.ok(r.warnings.some((w) => /Conflict: .claude\/agents\/developer.md/.test(w)));
  assert.strictEqual(read(dir, 'docs/BEST_PRACTICES.md'), '# Our practices\n');

  const settings = json(dir, '.claude/settings.json');
  assert.deepStrictEqual(settings.permissions.allow, ['Bash(npm test)']);
  assert.ok(settings.permissions.ask.includes('Bash(git push *)'));
  assert.ok(settings.permissions.ask.includes('Bash(npm run release:prod)'), 'project deploy script is gated');
  assert.ok(settings.hooks.PreToolUse.some((g) => g.matcher === 'Bash'), 'own hook kept');
  assert.ok(settings.hooks.PreToolUse.some((g) => g.matcher === 'Agent'), 'AgentRooms hook added');

  const pkg = json(dir, 'package.json');
  assert.strictEqual(pkg.scripts.test, 'jest', 'test script never changed');
  assert.ok(pkg.scripts['store:check']);
  assert.ok(read(dir, '.gitignore').includes('.claude/state/'));
  assert.match(read(dir, 'docs/PROJECT_PROFILE.md'), /run `\/review-project`/);
});

test('reinstall: updates untouched files, keeps edited ones, no duplicate hooks', () => {
  const dir = tempProject({ 'README.md': '# Existing\n' });
  install(dir);
  // The owner edits one AgentRooms file; another stays untouched.
  fs.writeFileSync(path.join(dir, '.claude/agents/tester.md'), 'customized tester\n');
  fs.writeFileSync(path.join(dir, '.claude/agents/wiki-keeper.md'), 'old version from an earlier install\n');
  const cfg = json(dir, '.claude/agentrooms.json');
  cfg.agentrooms.installedFiles['.claude/agents/wiki-keeper.md'] = require('crypto').createHash('sha256').update('old version from an earlier install\n').digest('hex');
  fs.writeFileSync(path.join(dir, '.claude/agentrooms.json'), JSON.stringify(cfg));

  const r = install(dir);
  assert.strictEqual(read(dir, '.claude/agents/tester.md'), 'customized tester\n');
  assert.ok(exists(dir, '.claude/agents/tester.md.agentrooms-new'));
  assert.notStrictEqual(read(dir, '.claude/agents/wiki-keeper.md'), 'old version from an earlier install\n');
  assert.ok(r.ops.some((o) => o.action === 'update' && o.rel === '.claude/agents/wiki-keeper.md'));

  const settings = json(dir, '.claude/settings.json');
  const agentHooks = settings.hooks.PreToolUse.filter((g) => g.matcher === 'Agent');
  assert.strictEqual(agentHooks.length, 1, 'hooks are not duplicated');
  const claude = read(dir, 'CLAUDE.md');
  assert.strictEqual(claude.split(START).length, 2, 'only one AgentRooms block');
});

test('dry run writes nothing', () => {
  const dir = tempProject({ 'README.md': '# Existing\n' });
  plan(dir);
  assert.deepStrictEqual(fs.readdirSync(dir), ['README.md']);
});

test('python project: detected, no store tools, CI warning', () => {
  const dir = tempProject({ 'pyproject.toml': '[project]\nname = "api"\n' });
  const r = install(dir);
  assert.strictEqual(r.detected.stack, 'python');
  assert.strictEqual(json(dir, '.claude/agentrooms.json').project.testCommand, 'pytest');
  assert.ok(!exists(dir, 'tools/store/check-store-assets.js'));
  assert.ok(r.warnings.some((w) => /gates.yml runs npm commands/.test(w)));
});

test('project with its own status line keeps it and gets a warning', () => {
  const dir = tempProject({ '.claude/settings.json': { statusLine: { type: 'command', command: 'my-status' } } });
  const r = install(dir, { mode: 'existing' });
  assert.strictEqual(json(dir, '.claude/settings.json').statusLine.command, 'my-status');
  assert.ok(r.warnings.some((w) => /already has a status line/.test(w)));
});

test('reinstall of a new Expo project keeps its recorded mode, stack and store tools', () => {
  const dir = tempProject();
  install(dir);
  fs.writeFileSync(path.join(dir, 'app.ts'), '// the app now has code\n');
  const r = install(dir);
  assert.strictEqual(r.mode, 'new');
  assert.strictEqual(r.detected.stack, 'expo');
  assert.strictEqual(r.includeStore, true);
  assert.ok(!r.ops.some((o) => o.action === 'conflict'), 'nothing conflicts on a plain reinstall');
});
