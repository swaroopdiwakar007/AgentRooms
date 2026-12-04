#!/usr/bin/env node
/**
 * install-agentrooms.js: installs or updates AgentRooms in a project.
 *
 * Usage (from the AgentRooms folder):
 *   npm run agentrooms:install -- <path-to-project> [--dry-run] [--mode new|existing]
 *   node tools/install/install-agentrooms.js <path-to-project> [--dry-run]
 *
 * Works for a brand-new (empty) project and for an existing codebase. It never
 * overwrites the project's own work:
 *
 *   AgentRooms-owned files (agents, commands, hooks, tools, release guides)
 *     Copied if missing. Updated on reinstall only if the project has not
 *     changed them since the last install (tracked by SHA-256 hash in
 *     .claude/agentrooms.json). If the project has its own version, the new
 *     one is written next to it as <file>.agentrooms-new for a person to merge.
 *   Owner-customizable files (best practices, compliance, usage policy, CI)
 *     Copied only if missing. Never replaced.
 *   Per-project records (status, backlog, decisions, profile, checkpoint)
 *     Created from kit/templates/ only if missing.
 *   Merged files
 *     .claude/settings.json: env keys, permission rules, hooks and the status
 *       line are added; nothing existing is removed or changed.
 *     CLAUDE.md: the AgentRooms block (between AGENTROOMS:START and END
 *       markers) is added at the end, or replaced if it is already there. The
 *       project's own text is kept.
 *     .gitignore: AgentRooms runtime paths are added if missing.
 *     package.json: AgentRooms scripts are added if missing; "test" is never changed.
 *
 * It detects the project's stack and test command (npm, yarn, pnpm, Expo,
 * Python, Go, Rust, Java/Kotlin, Flutter, .NET) and writes them to
 * .claude/agentrooms.json. The project-manager's /review-project then checks
 * and completes them. Nothing is committed, pushed or deployed.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SOURCE = path.resolve(__dirname, '..', '..');
const VERSION = '1.0.0';
const START = '<!-- AGENTROOMS:START -->';
const END = '<!-- AGENTROOMS:END -->';

// ---------- File lists ----------

function listFiles(dir, filter) {
  const abs = path.join(SOURCE, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs).filter((f) => fs.statSync(path.join(abs, f)).isFile() && (!filter || filter(f))).map((f) => `${dir}/${f}`);
}

/** Files AgentRooms owns and may update on reinstall. */
function managedFiles(includeStore) {
  const files = [
    ...listFiles('.claude/agents', (f) => f.endsWith('.md')),
    ...listFiles('.claude/commands', (f) => f.endsWith('.md')),
    ...listFiles('.claude/hooks', (f) => f.endsWith('.js')),
    ...listFiles('.claude/hooks/tests', (f) => f.endsWith('.js')),
  ];
  if (includeStore) {
    files.push(
      ...listFiles('tools/store', (f) => f.endsWith('.js')),
      ...listFiles('tools/store/tests', (f) => f.endsWith('.js')),
      'docs/release/STORE_REQUIREMENTS.md',
      'docs/release/RELEASE_CHECKLIST.md',
      'store/README.md',
    );
  }
  return files;
}

/** Files the owner is expected to customize: copied only when missing. */
const OWNER_FILES = ['docs/BEST_PRACTICES.md', 'docs/COMPLIANCE.md', 'docs/USAGE_POLICY.md', '.github/workflows/gates.yml', '.github/dependabot.yml'];

/** Per-project records created from kit/templates/docs when missing. */
const TEMPLATE_DOCS = ['STATUS.md', 'CHECKPOINT.md', 'ALLOCATION.md', 'BACKLOG.md', 'DECISIONS.md', 'PROJECT_PROFILE.md'];

const STORE_DIRS = ['ios/screenshots/iphone-6.9', 'ios/screenshots/iphone-6.5', 'ios/screenshots/iphone-6.3', 'ios/screenshots/ipad-13', 'ios/previews', 'android/screenshots/phone', 'android/screenshots/large-screen', 'android/icon', 'android/feature-graphic'];

const GITIGNORE_LINES = ['.claude/state/', '.claude/settings.local.json'];

// ---------- Helpers ----------

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readText = (file) => fs.readFileSync(file, 'utf8');
function readJson(file) { try { return JSON.parse(readText(file)); } catch (e) { return null; } }

// ---------- Stack detection ----------

function detectStack(target) {
  const has = (f) => fs.existsSync(path.join(target, f));
  const pkg = readJson(path.join(target, 'package.json'));
  const result = { stack: 'unknown', isExpo: false, testCommand: null, lintCommand: null, typecheckCommand: null, deployCommands: [], notes: [] };

  if (pkg) {
    const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    const runner = has('pnpm-lock.yaml') ? 'pnpm' : has('yarn.lock') ? 'yarn' : 'npm';
    const run = (s) => (runner === 'npm' ? `npm run ${s}` : `${runner} ${s}`);
    const scripts = pkg.scripts || {};
    result.isExpo = Boolean(deps.expo) || has('app.json') && Boolean((readJson(path.join(target, 'app.json')) || {}).expo);
    result.stack = result.isExpo ? 'expo' : deps['react-native'] ? 'react-native' : deps.next ? 'nextjs' : deps.react ? 'react' : 'node';
    const realTest = scripts.test && !/no test specified/.test(scripts.test);
    result.testCommand = realTest ? (runner === 'npm' ? 'npm test' : `${runner} test`) : null;
    if (!realTest) result.notes.push('package.json has no real "test" script; set project.testCommand after /review-project.');
    if (scripts.lint) result.lintCommand = run('lint');
    if (scripts.typecheck) result.typecheckCommand = run('typecheck');
    for (const name of Object.keys(scripts)) {
      if (/deploy|release|publish|submit/i.test(name)) result.deployCommands.push(run(name));
    }
    return result;
  }
  const others = [
    [['pyproject.toml', 'requirements.txt', 'setup.py'], 'python', 'pytest'],
    [['go.mod'], 'go', 'go test ./...'],
    [['Cargo.toml'], 'rust', 'cargo test'],
    [['pubspec.yaml'], 'flutter', 'flutter test'],
    [['pom.xml'], 'java-maven', 'mvn test'],
    [['build.gradle', 'build.gradle.kts'], 'gradle', has('gradlew') ? './gradlew test' : 'gradle test'],
  ];
  for (const [markers, stack, test] of others) {
    if (markers.some(has)) { result.stack = stack; result.testCommand = test; result.notes.push(`Detected ${stack}; test command "${test}" is a guess. Confirm it with /review-project.`); return result; }
  }
  if (fs.existsSync(target) && fs.readdirSync(target).some((f) => /\.(sln|csproj)$/.test(f))) {
    result.stack = 'dotnet'; result.testCommand = 'dotnet test'; return result;
  }
  return result;
}

function isEmptyProject(target) {
  if (!fs.existsSync(target)) return true;
  return fs.readdirSync(target).filter((f) => !['.git', '.DS_Store'].includes(f)).length === 0;
}

// ---------- Planning ----------

function plan(target, options = {}) {
  const ops = [];
  const warnings = [];
  const cfgPath = path.join(target, '.claude', 'agentrooms.json');
  const existingCfg = readJson(cfgPath);
  // On a reinstall, keep the mode and stack recorded at the first install (and
  // since corrected by /review-project) instead of detecting them again.
  const recordedMode = existingCfg && existingCfg.agentrooms && existingCfg.agentrooms.mode;
  const mode = options.mode || (recordedMode === 'new' || recordedMode === 'existing' ? recordedMode : (isEmptyProject(target) ? 'new' : 'existing'));
  let detected;
  if (existingCfg && existingCfg.project) {
    const p = existingCfg.project;
    detected = { stack: p.stack || 'unknown', isExpo: p.stack === 'expo', testCommand: p.testCommand, lintCommand: p.lintCommand, typecheckCommand: p.typecheckCommand, deployCommands: p.deployCommands || [], notes: [] };
  } else if (mode === 'new') {
    detected = { stack: 'expo', isExpo: true, testCommand: 'npm test', lintCommand: 'npm run lint', typecheckCommand: 'npm run typecheck', deployCommands: ['npm run deploy'], notes: [] };
  } else {
    detected = detectStack(target);
  }
  const hadStore = fs.existsSync(path.join(target, 'tools', 'store', 'check-store-assets.js'));
  const includeStore = mode === 'new' || detected.isExpo || hadStore || options.store === true;
  const recorded = (existingCfg && existingCfg.agentrooms && existingCfg.agentrooms.installedFiles) || {};
  const installedFiles = { ...recorded };

  // AgentRooms-owned files.
  for (const rel of managedFiles(includeStore)) {
    const src = fs.readFileSync(path.join(SOURCE, rel));
    const dest = path.join(target, rel);
    const srcHash = sha(src);
    if (!fs.existsSync(dest)) {
      ops.push({ action: 'create', rel, content: src });
      installedFiles[rel] = srcHash;
      continue;
    }
    const destHash = sha(fs.readFileSync(dest));
    if (destHash === srcHash) { installedFiles[rel] = srcHash; ops.push({ action: 'unchanged', rel }); continue; }
    if (recorded[rel] && recorded[rel] === destHash) {
      ops.push({ action: 'update', rel, content: src });
      installedFiles[rel] = srcHash;
    } else {
      ops.push({ action: 'conflict', rel: `${rel}.agentrooms-new`, content: src, note: `${rel} exists and differs from AgentRooms' version; the new version was written next to it for you to merge.` });
      warnings.push(`Conflict: ${rel} is the project's own file. Compare it with ${rel}.agentrooms-new and merge by hand.`);
    }
  }

  // Owner-customizable files.
  for (const rel of OWNER_FILES) {
    const dest = path.join(target, rel);
    if (fs.existsSync(dest)) { ops.push({ action: 'keep', rel }); continue; }
    ops.push({ action: 'create', rel, content: fs.readFileSync(path.join(SOURCE, rel)) });
    if (rel.endsWith('gates.yml') && !['expo', 'react-native', 'react', 'nextjs', 'node'].includes(detected.stack)) {
      warnings.push(`.github/workflows/gates.yml runs npm commands, but this project looks like "${detected.stack}". Adapt its test job through a brief after /review-project.`);
    }
  }
  // gates.yml reads the Node version from .nvmrc, so add one when the workflow is added.
  const addingGates = ops.some((o) => o.action === 'create' && o.rel === '.github/workflows/gates.yml');
  if ((mode === 'new' || addingGates) && !fs.existsSync(path.join(target, '.nvmrc'))) {
    ops.push({ action: 'create', rel: '.nvmrc', content: fs.readFileSync(path.join(SOURCE, '.nvmrc')) });
    if (mode === 'existing') warnings.push('Added .nvmrc (Node.js 26) because the new CI workflow reads it. Change it if the project needs another Node version.');
  }

  // Per-project records.
  for (const name of TEMPLATE_DOCS) {
    const rel = `docs/${name}`;
    if (fs.existsSync(path.join(target, rel))) { ops.push({ action: 'keep', rel }); continue; }
    let content = readText(path.join(SOURCE, 'kit', 'templates', 'docs', name));
    if (name === 'PROJECT_PROFILE.md' && mode === 'existing') {
      content = content.replace('Last updated: <YYYY-MM-DD> by project-manager', 'Last updated: not yet. **This is an existing project: run `/review-project` so the project-manager replaces the defaults below with the real stack and commands.**');
    }
    ops.push({ action: 'create', rel, content: Buffer.from(content) });
  }
  for (const rel of ['docs/specs/.gitkeep', 'docs/reviews/.gitkeep']) {
    if (!fs.existsSync(path.join(target, rel)) && !fs.existsSync(path.dirname(path.join(target, rel)))) ops.push({ action: 'create', rel, content: Buffer.alloc(0) });
  }
  if (includeStore) {
    const listing = 'store/metadata/en-US/listing.json';
    if (!fs.existsSync(path.join(target, listing))) ops.push({ action: 'create', rel: listing, content: fs.readFileSync(path.join(SOURCE, listing)) });
    for (const d of STORE_DIRS) {
      const rel = `store/${d}/.gitkeep`;
      if (!fs.existsSync(path.join(target, 'store', d))) ops.push({ action: 'create', rel, content: Buffer.alloc(0) });
    }
  }

  // .claude/agentrooms.json
  const today = new Date().toISOString().slice(0, 10);
  const template = readJson(path.join(SOURCE, 'kit', 'templates', 'agentrooms.json'));
  const cfg = existingCfg || template;
  cfg.agentrooms = { version: VERSION, installedAt: today, mode: (existingCfg && existingCfg.agentrooms && existingCfg.agentrooms.mode) || mode, installedFiles };
  if (!existingCfg) {
    cfg.project = {
      name: path.basename(path.resolve(target)),
      stack: detected.stack,
      testCommand: detected.testCommand,
      lintCommand: detected.lintCommand,
      typecheckCommand: detected.typecheckCommand,
      buildCommand: null,
      deployCommands: detected.deployCommands,
    };
  }
  ops.push({ action: existingCfg ? 'merge' : 'create', rel: '.claude/agentrooms.json', content: Buffer.from(JSON.stringify(cfg, null, 2) + '\n') });

  // .claude/settings.json
  const settingsRel = '.claude/settings.json';
  const merged = mergeSettings(readJson(path.join(SOURCE, settingsRel)), readJson(path.join(target, settingsRel)), cfg.project.deployCommands || [], warnings);
  ops.push({ action: fs.existsSync(path.join(target, settingsRel)) ? 'merge' : 'create', rel: settingsRel, content: Buffer.from(JSON.stringify(merged, null, 2) + '\n') });

  // CLAUDE.md
  ops.push(mergeClaudeMd(target));

  // .gitignore
  const giPath = path.join(target, '.gitignore');
  const gi = fs.existsSync(giPath) ? readText(giPath) : '';
  const missing = GITIGNORE_LINES.filter((l) => !gi.split(/\r?\n/).includes(l));
  if (missing.length) {
    const add = `${gi && !gi.endsWith('\n') ? '\n' : ''}${gi ? '\n' : ''}# AgentRooms runtime files (machine-specific; never commit)\n${missing.join('\n')}\n`;
    ops.push({ action: gi ? 'merge' : 'create', rel: '.gitignore', content: Buffer.from(gi + add) });
  }
  if (!/^\.env$/m.test(gi)) warnings.push('.gitignore does not ignore .env files. Consider adding ".env" and ".env.*" so secrets are never committed.');

  // package.json scripts
  const pkgPath = path.join(target, 'package.json');
  const pkg = readJson(pkgPath);
  const wantedScripts = { 'test:agentrooms': 'node --test ".claude/hooks/tests/*.test.js"' + (includeStore ? ' "tools/store/tests/*.test.js"' : '') };
  if (includeStore) wantedScripts['store:check'] = 'node tools/store/check-store-assets.js';
  if (pkg) {
    pkg.scripts = pkg.scripts || {};
    const added = Object.keys(wantedScripts).filter((k) => !pkg.scripts[k]);
    for (const k of added) pkg.scripts[k] = wantedScripts[k];
    if (added.length) ops.push({ action: 'merge', rel: 'package.json', content: Buffer.from(JSON.stringify(pkg, null, 2) + '\n'), note: `added scripts: ${added.join(', ')}` });
  } else if (mode === 'new') {
    const fresh = { name: path.basename(path.resolve(target)).toLowerCase().replace(/[^a-z0-9-]/g, '-'), version: '0.1.0', private: true, engines: { node: '>=26' }, scripts: { test: 'npm run test:agentrooms', ...wantedScripts, deploy: 'echo "PLACEHOLDER: deploys run only through CI after the owner approves." && exit 1' } };
    ops.push({ action: 'create', rel: 'package.json', content: Buffer.from(JSON.stringify(fresh, null, 2) + '\n') });
  }

  warnings.push(...detected.notes);
  return { target, mode, detected, includeStore, ops, warnings };
}

function mergeSettings(source, existing, deployCommands, warnings) {
  const out = existing ? JSON.parse(JSON.stringify(existing)) : { $schema: source.$schema };
  out.env = out.env || {};
  for (const [k, v] of Object.entries(source.env || {})) {
    if (!(k in out.env)) out.env[k] = v;
    else if (out.env[k] !== v) warnings.push(`settings.json env ${k} is "${out.env[k]}" in the project; AgentRooms expects "${v}". Left unchanged.`);
  }
  if (!out.statusLine) out.statusLine = source.statusLine;
  else if (JSON.stringify(out.statusLine) !== JSON.stringify(source.statusLine)) warnings.push('The project already has a status line, so the AgentRooms usage status line was not installed. Without it the 95% usage pause cannot see usage. See README "Usage limits".');
  out.permissions = out.permissions || {};
  for (const kind of ['ask', 'deny']) {
    const list = out.permissions[kind] || [];
    const extra = kind === 'ask' ? deployCommands.map((c) => `Bash(${c})`).concat(deployCommands.map((c) => `Bash(${c} *)`)) : [];
    for (const rule of [...(source.permissions[kind] || []), ...extra]) if (!list.includes(rule)) list.push(rule);
    out.permissions[kind] = list;
  }
  const allow = out.permissions.allow || [];
  const conflicts = allow.filter((r) => (out.permissions.ask || []).includes(r) || (out.permissions.deny || []).includes(r));
  if (conflicts.length) warnings.push(`settings.json allows rules AgentRooms wants to ask about or deny: ${conflicts.join(', ')}. Review them.`);
  out.hooks = out.hooks || {};
  for (const [event, groups] of Object.entries(source.hooks || {})) {
    out.hooks[event] = out.hooks[event] || [];
    for (const group of groups) {
      const exists = out.hooks[event].some((g) => (g.matcher || '') === (group.matcher || '') && JSON.stringify(g.hooks) === JSON.stringify(group.hooks));
      if (!exists) out.hooks[event].push(JSON.parse(JSON.stringify(group)));
    }
  }
  return out;
}

function sourceBlock() {
  const text = readText(path.join(SOURCE, 'CLAUDE.md'));
  const a = text.indexOf(START);
  const b = text.indexOf(END);
  if (a < 0 || b < 0) throw new Error('AgentRooms CLAUDE.md has no AGENTROOMS markers.');
  return text.slice(a, b + END.length);
}

function mergeClaudeMd(target) {
  const rel = 'CLAUDE.md';
  const file = path.join(target, rel);
  const block = sourceBlock();
  if (!fs.existsSync(file)) {
    const header = '# CLAUDE.md\n\nThis file is read by Claude Code at the start of every session in this repository.\n\n## This project\nThe project\'s details (what it is, stack, exact commands, conventions, current state) are in **`docs/PROJECT_PROFILE.md`**. Read it before anything else.\n\nProject-specific instructions go above the AgentRooms start marker or below its end marker. The block between the markers is installed and updated by AgentRooms.\n\n';
    return { action: 'create', rel, content: Buffer.from(header + block + '\n') };
  }
  const text = readText(file);
  const a = text.indexOf(START);
  const b = text.indexOf(END);
  if (a >= 0 && b > a) {
    const updated = text.slice(0, a) + block + text.slice(b + END.length);
    return updated === text ? { action: 'unchanged', rel } : { action: 'update', rel, content: Buffer.from(updated), note: 'AgentRooms block replaced; the rest kept' };
  }
  const pointer = '\n\n## AgentRooms\nAgentRooms is installed. Its rules follow. The project\'s stack and commands are in `docs/PROJECT_PROFILE.md`.\n\n';
  return { action: 'merge', rel, content: Buffer.from(text.replace(/\s*$/, '') + pointer + block + '\n'), note: 'AgentRooms block appended; existing content kept' };
}

// ---------- Apply and report ----------

function apply(result) {
  for (const op of result.ops) {
    if (!op.content) continue;
    const dest = path.join(result.target, op.rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, op.content);
  }
}

function report(result, dryRun) {
  const lines = [];
  lines.push(`AgentRooms ${VERSION} ${dryRun ? 'DRY RUN (nothing written)' : 'installed'} into ${result.target}`);
  lines.push(`Mode: ${result.mode}   Detected stack: ${result.detected.stack}   Test command: ${result.detected.testCommand || 'none'}   Store tools: ${result.includeStore ? 'yes' : 'no'}`);
  lines.push('');
  const groups = {};
  for (const op of result.ops) (groups[op.action] = groups[op.action] || []).push(op);
  const labels = { create: 'Created', update: 'Updated', merge: 'Merged', conflict: 'Conflicts (written as .agentrooms-new)', keep: 'Kept (project already has its own)', unchanged: 'Already up to date' };
  for (const action of ['create', 'update', 'merge', 'conflict', 'keep', 'unchanged']) {
    const ops = groups[action];
    if (!ops) continue;
    lines.push(`${labels[action]} (${ops.length}):`);
    for (const op of ops) lines.push(`  ${op.rel}${op.note ? `  (${op.note})` : ''}`);
  }
  if (result.warnings.length) {
    lines.push('', 'Warnings:');
    for (const w of result.warnings) lines.push(`  ! ${w}`);
  }
  lines.push('', 'Next steps:');
  lines.push('  1. Open the project in Claude Code (restart it if it was open) so it loads the agents, hooks and settings.');
  if (result.mode === 'existing') lines.push('  2. Run /review-project. The project-manager reviews the codebase, fills in docs/PROJECT_PROFILE.md and proposes a backlog.');
  else lines.push('  2. Run /idea Scaffold the Expo app with Expo Router and TypeScript.');
  lines.push('  3. Review the drafts docs/BEST_PRACTICES.md, docs/COMPLIANCE.md and docs/USAGE_POLICY.md.');
  lines.push('  Nothing was committed. Review the changes with git status before committing.');
  return lines.join('\n') + '\n';
}

function main(argv) {
  const args = argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const modeIdx = args.indexOf('--mode');
  const mode = modeIdx > -1 ? args[modeIdx + 1] : undefined;
  const store = args.includes('--store') ? true : undefined;
  const targetArg = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--mode');
  if (!targetArg) {
    process.stderr.write('Usage: node tools/install/install-agentrooms.js <path-to-project> [--dry-run] [--mode new|existing] [--store]\n');
    return 1;
  }
  const target = path.resolve(targetArg);
  if (target === SOURCE) { process.stderr.write('The target is the AgentRooms folder itself. Give the path of another project.\n'); return 1; }
  if (mode && !['new', 'existing'].includes(mode)) { process.stderr.write('--mode must be "new" or "existing".\n'); return 1; }
  if (fs.existsSync(target) && !fs.statSync(target).isDirectory()) { process.stderr.write(`${target} is not a folder.\n`); return 1; }
  const result = plan(target, { mode, store });
  if (!dryRun) apply(result);
  process.stdout.write(report(result, dryRun));
  return 0;
}

if (require.main === module) process.exit(main(process.argv));
module.exports = { plan, apply, detectStack, mergeSettings, main, START, END };
