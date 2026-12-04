#!/usr/bin/env node
/**
 * require-brief.js: Claude Code PreToolUse hook for the "Agent" tool.
 *
 * Purpose
 *   Enforces the manager rule that no code or tests are written without an
 *   approved brief. Before the `developer` or `tester` subagent starts, this
 *   hook checks that the prompt given to it names a brief file that really
 *   exists at docs/specs/<name>.md inside the project.
 *
 * How Claude Code calls it (configured in .claude/settings.json)
 *   - Claude Code writes a JSON object to stdin, for example:
 *       { "tool_name": "Agent",
 *         "tool_input": { "subagent_type": "developer", "prompt": "..." },
 *         "cwd": "..." }
 *   - Exit code 0 lets the Agent call go ahead.
 *   - Exit code 2 blocks the call. Whatever is printed to stderr is shown to
 *     Claude as the reason, so the message explains how to fix the problem.
 *
 * Rules
 *   - Only `developer` and `tester` are gated. Every other agent type passes.
 *   - The prompt must contain docs/specs/<name>.md (forward or back slashes).
 *     <name> may use only letters, digits, dots, hyphens and underscores, so a
 *     path such as docs/specs/../secret.md can never satisfy the check.
 *   - The path is resolved against CLAUDE_PROJECT_DIR (set by Claude Code),
 *     falling back to the hook input's cwd, then the process's cwd.
 *   - At least one named brief must exist as a regular file directly inside
 *     docs/specs/.
 *   - Input that cannot be parsed is blocked, because we cannot tell whether
 *     it was a gated agent.
 */
'use strict';
const fs = require('fs');
const path = require('path');

/** Subagent types that must be given an existing brief. */
const GATED = new Set(['developer', 'tester']);

/** Matches docs/specs/<name>.md with forward or back slashes; captures <name>.md. */
const BRIEF_RE = /docs[\\/]+specs[\\/]+([A-Za-z0-9._-]+\.md)\b/g;

/** Print the reason for Claude to read, then block the tool call. */
function block(reason) {
  process.stderr.write(reason + '\n');
  process.exit(2);
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => { raw += chunk; });
process.stdin.on('end', () => {
  let input;
  try {
    input = JSON.parse(raw);
  } catch (e) {
    block('require-brief: could not parse the hook input JSON, so the Agent call was blocked to be safe.');
  }

  const toolInput = (input && input.tool_input) || {};
  const agentType = String(toolInput.subagent_type || '');
  if (!GATED.has(agentType)) process.exit(0); // Not a gated agent: allow.

  const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const specsDir = path.resolve(projectDir, 'docs', 'specs');
  const prompt = String(toolInput.prompt || '');
  const names = [...prompt.matchAll(BRIEF_RE)].map((m) => m[1]);

  if (names.length === 0) {
    block(
      `Blocked: the ${agentType} agent needs an approved brief. ` +
      'Include its path, written as docs/specs/<feature>.md, in the agent prompt. ' +
      'If no brief exists yet, run prompt-generator first and get the owner\'s approval.'
    );
  }

  for (const name of names) {
    if (name.includes('..')) continue; // Defence in depth against traversal.
    const file = path.resolve(specsDir, name);
    const insideSpecs = path.dirname(file) === specsDir;
    if (insideSpecs && fs.existsSync(file) && fs.statSync(file).isFile()) {
      process.exit(0); // Found an existing brief: allow.
    }
  }

  block(
    `Blocked: brief not found: ${names.map((n) => 'docs/specs/' + n).join(', ')}. ` +
    'Check the file name, or run prompt-generator to write the brief and get the owner\'s approval first.'
  );
});
