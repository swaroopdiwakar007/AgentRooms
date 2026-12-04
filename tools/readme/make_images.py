"""
make_images.py: generates the screenshots and GIFs used in README.md.

Run from the AgentRooms folder (needs Python 3 and Pillow):
    python tools/readme/make_images.py

Two kinds of images are produced, and README.md labels them accordingly:
  * Real output: the script runs AgentRooms' own scripts (the installer, the
    brief hook, the usage guard and the store checker) in temporary folders
    and draws exactly what they print.
  * Illustrations: Claude Code sessions (for example /idea and /review-project)
    are scripted to show the flow. They show what the manager does, but they
    are not recordings, and wording in a real session will differ.

Output goes to docs/images/. Re-run after changing the scripts so the
pictures stay accurate.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import textwrap
import time

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "docs", "images")
NODE = shutil.which("node") or "node"

# ---------- Fonts and colours ----------

def font(names, size):
    for name in names:
        for folder in ("C:/Windows/Fonts", "/usr/share/fonts/truetype/dejavu", "/Library/Fonts", "/System/Library/Fonts"):
            path = os.path.join(folder, name)
            if os.path.exists(path):
                return ImageFont.truetype(path, size)
    return ImageFont.load_default()

MONO = font(["consola.ttf", "DejaVuSansMono.ttf", "Menlo.ttc"], 17)
MONO_B = font(["consolab.ttf", "DejaVuSansMono-Bold.ttf", "Menlo.ttc"], 17)
SANS = font(["segoeui.ttf", "DejaVuSans.ttf", "Helvetica.ttc"], 19)
SANS_B = font(["seguisb.ttf", "segoeuib.ttf", "DejaVuSans-Bold.ttf", "Helvetica.ttc"], 19)
SANS_SMALL = font(["segoeui.ttf", "DejaVuSans.ttf", "Helvetica.ttc"], 15)
TITLE = font(["seguisb.ttf", "segoeuib.ttf", "DejaVuSans-Bold.ttf", "Helvetica.ttc"], 26)

# Light mode: a white base, dark text, and accents dark enough to read on white.
BG = (255, 255, 255)
BAR = (243, 244, 247)
FG = (28, 32, 42)
DIM = (104, 112, 128)
GREEN = (26, 127, 55)
RED = (196, 43, 52)
YELLOW = (154, 103, 0)
BLUE = (31, 99, 209)
PURPLE = (116, 66, 196)
ORANGE = (176, 84, 16)
# Neutral surfaces for diagrams.
SURFACE = (248, 249, 251)
EDGE = (208, 212, 221)
ACTIVE = (225, 236, 253)
COLORS = {"fg": FG, "dim": DIM, "green": GREEN, "red": RED, "yellow": YELLOW, "blue": BLUE, "purple": PURPLE, "orange": ORANGE}

CHAR_W = MONO.getbbox("M")[2]
LINE_H = 24
COLS = 96

# ---------- Running the real scripts ----------

def run(cmd, cwd=ROOT, stdin=None, env=None):
    e = dict(os.environ)
    if env:
        e.update(env)
    p = subprocess.run(cmd, cwd=cwd, input=stdin, capture_output=True, text=True, env=e, encoding="utf-8")
    return p.stdout + p.stderr

def write(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content if isinstance(content, str) else json.dumps(content, indent=2))

# ---------- Terminal rendering ----------

def classify(line):
    """Pick a colour for a line of real output."""
    s = line.strip()
    if s.startswith(("x ", "Blocked", "ERRORS")):
        return "red"
    if s.startswith(("! ", "WARNINGS", "Warnings")):
        return "yellow"
    if s.startswith(("ok ", "PASSED", "Created", "Merged", "Updated")):
        return "green"
    if s.startswith(("$", ">")):
        return "blue"
    if s.startswith(("Next steps", "Mode:", "AgentRooms", "Store readiness")):
        return "purple"
    return "fg"

def wrap(lines, cols=COLS):
    """lines: list of (text, colour). Long lines wrap with a hanging indent."""
    out = []
    for text, color in lines:
        if len(text) <= cols:
            out.append((text, color))
            continue
        indent = len(text) - len(text.lstrip()) + 2
        parts = textwrap.wrap(text, cols, subsequent_indent=" " * indent, break_long_words=True)
        out.extend((p, color) for p in parts)
    return out

def terminal(lines, title, rows=None, caption=None, cursor=False):
    lines = wrap(lines)
    rows = rows or len(lines)
    width = CHAR_W * COLS + 48
    height = 44 + rows * LINE_H + 28 + (34 if caption else 0)
    img = Image.new("RGB", (width, height), BG)
    d = ImageDraw.Draw(img)
    # Minimalist (BP-46): a flat title strip, no imitation window controls.
    d.rectangle([0, 0, width, 36], fill=BAR)
    d.text((24, 9), title, font=SANS_SMALL, fill=DIM)
    y = 52
    for text, color in lines[-rows:]:
        bold = color in ("blue", "purple")
        x = 24
        stripped = text.lstrip(" ")
        indent = len(text) - len(stripped)
        if stripped.startswith("* "):
            # Original bullet: a small diamond with a darker core.
            cx, cy = x + indent * CHAR_W + CHAR_W / 2, y + 11
            d.polygon([(cx, cy - 5), (cx + 5, cy), (cx, cy + 5), (cx - 5, cy)], fill=COLORS[color])
            text = " " * (indent + 2) + stripped[2:]
        elif stripped.startswith("- "):
            # Original connector: a rounded elbow from the line above.
            ex = x + indent * CHAR_W + 4
            d.line([(ex, y - 6), (ex, y + 8)], fill=DIM, width=2)
            d.arc([ex, y - 2, ex + 20, y + 18], 90, 180, fill=DIM, width=2)
            d.line([(ex + 10, y + 18), (ex + 16, y + 18)], fill=DIM, width=2)
            text = " " * (indent + 3) + stripped[2:]
        d.text((x, y), text, font=MONO_B if bold else MONO, fill=COLORS[color])
        y += LINE_H
    if cursor:
        last = lines[-1][0] if lines else ""
        x = 24 + CHAR_W * len(last)
        d.rectangle([x + 2, y - LINE_H + 3, x + CHAR_W, y - 3], fill=FG)
    if caption:
        d.rectangle([0, height - 34, width, height], fill=BAR)
        d.text((16, height - 28), caption, font=SANS_SMALL, fill=YELLOW)
    return img

def save_gif(frames, durations, name):
    pal = [f.convert("RGB").quantize(colors=96, method=Image.Quantize.MEDIANCUT) for f in frames]
    pal[0].save(os.path.join(OUT, name), save_all=True, append_images=pal[1:], duration=durations, loop=0, optimize=True)

def typed_frames(prefix_lines, prompt, title, rows, caption, step=3):
    frames, durations = [], []
    for i in range(0, len(prompt) + 1, step):
        frames.append(terminal(prefix_lines + [("> " + prompt[:i], "blue")], title, rows, caption, cursor=True))
        durations.append(60)
    durations[-1] = 500
    return frames, durations

def scene(script, title, rows, caption, name):
    """script: list of ('type', prompt) or ('show', [(text, colour), ...], ms)."""
    lines, frames, durations = [], [], []
    for item in script:
        if item[0] == "type":
            f, d = typed_frames(lines, item[1], title, rows, caption)
            frames += f
            durations += d
            lines = lines + [("> " + item[1], "blue")]
        else:
            for text_color in item[1]:
                lines = lines + [text_color]
                frames.append(terminal(lines, title, rows, caption))
                durations.append(item[2])
    durations[-1] = 3500
    save_gif(frames, durations, name)

# ---------- Diagrams ----------

def box(d, xy, text, fill, outline, text_fill=FG, font_=SANS_B, sub=None):
    d.rounded_rectangle(xy, radius=14, fill=fill, outline=outline, width=3)
    x0, y0, x1, y1 = xy
    tw = d.textlength(text, font=font_)
    ty = (y0 + y1) / 2 - (20 if sub else 12)
    d.text(((x0 + x1 - tw) / 2, ty), text, font=font_, fill=text_fill)
    if sub:
        sw = d.textlength(sub, font=SANS_SMALL)
        d.text(((x0 + x1 - sw) / 2, ty + 28), sub, font=SANS_SMALL, fill=DIM)

def arrow(d, a, b, color=DIM):
    d.line([a, b], fill=color, width=3)
    import math
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    for side in (-0.45, 0.45):
        d.line([b, (b[0] - 14 * math.cos(ang + side), b[1] - 14 * math.sin(ang + side))], fill=color, width=3)

WORKFLOW = [
    ("Idea", "/idea", "owner"),
    ("Brief", "prompt-generator", "agent"),
    ("Approval", "owner approves", "owner"),
    ("Plan", "usage-compliance", "agent"),
    ("Build", "developer", "agent"),
    ("Test", "tester", "agent"),
    ("Security", "security-reviewer", "agent"),
    ("Compliance", "compliance-reviewer", "agent"),
    ("Docs", "wiki-keeper", "agent"),
    ("Pull request", "manager opens", "manager"),
    ("Merge", "owner only", "owner"),
    ("Release", "deployer + CI", "agent"),
]

def workflow_frame(active):
    W, H = 1240, 560
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.text((40, 26), "AgentRooms workflow: every change, however small", font=TITLE, fill=FG)
    d.text((40, 64), "Outlined in colour: your decisions.   Build and Test run in parallel, and so do Security and Compliance.", font=SANS_SMALL, fill=DIM)
    # Layout: 2 rows of 6; Build/Test and Security/Compliance run in parallel.
    pos = {}
    xs = [40, 240, 440, 640, 840, 1040]
    for i, (name, sub, kind) in enumerate(WORKFLOW):
        row, col = divmod(i, 6)
        pos[i] = (xs[col], 120 + row * 220)
    NEUTRAL = SURFACE
    for i in range(len(WORKFLOW) - 1):
        (x0, y0), (x1, y1) = pos[i], pos[i + 1]
        if y0 == y1:
            arrow(d, (x0 + 170, y0 + 50), (x1 - 6, y1 + 50), BLUE if i < active else EDGE)
        else:
            c = BLUE if i < active else EDGE
            mid = (y0 + 100 + y1) / 2
            d.line([(x0 + 85, y0 + 100), (x0 + 85, mid), (x1 + 85, mid)], fill=c, width=3)
            arrow(d, (x1 + 85, mid), (x1 + 85, y1 - 6), c)
    for i, (name, sub, kind) in enumerate(WORKFLOW):
        x, y = pos[i]
        on = i == active
        done = i < active
        fill = ACTIVE if on else NEUTRAL
        outline = BLUE if on else (PURPLE if kind == "owner" else EDGE)
        box(d, (x, y, x + 170, y + 100), name, fill, outline, text_fill=FG if (on or not done) else DIM, sub=sub)
    d.text((40, 490), "A FAIL or BLOCK goes back to the developer, for at most 3 rounds.", font=SANS_SMALL, fill=DIM)
    return img

def hierarchy_png():
    W, H = 1100, 640
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.text((40, 26), "Escalation chain: problems go up one level at a time", font=TITLE, fill=FG)
    levels = [
        ("Level 4: Owner (you)", "decides: permissions, scope, money, credentials, legal", SURFACE, PURPLE),
        ("Level 3: Manager (main Claude session)", "resolves within the rules; consults prompt-generator, security, compliance", SURFACE, EDGE),
        ("Level 2: project-manager (one per project)", "settles what earlier decisions and project knowledge can", SURFACE, EDGE),
        ("Level 1: Specialist agent that is blocked", "developer, tester, reviewers, wiki-keeper, deployer, ...", SURFACE, EDGE),
    ]
    y = 100
    for i, (name, sub, fill, outline) in enumerate(levels):
        box(d, (180, y, 920, y + 96), name, fill, outline, sub=sub)
        if i < len(levels) - 1:
            arrow(d, (550, y + 96 + 34), (550, y + 102), DIM)
            d.text((570, y + 104), "escalation report with options", font=SANS_SMALL, fill=DIM)
        y += 130
    d.text((180, 600), "Answers travel back down. The project-manager records owner decisions in docs/DECISIONS.md.", font=SANS_SMALL, fill=DIM)
    img.save(os.path.join(OUT, "escalation-chain.png"))

# ---------- Real-output images ----------

def condense_install(text, keep=3):
    out, group_left = [], 0
    for line in text.splitlines():
        if line.endswith("):") and not line.startswith(" "):
            out.append(line)
            group_left = keep
            continue
        if line.startswith("  ") and not line.strip().startswith(("!", "1.", "2.", "3.", "Nothing")) and group_left is not None:
            if group_left > 0:
                out.append(line)
            elif group_left == 0:
                out.append("  ...")
            group_left -= 1
            continue
        group_left = None if not line.startswith("  ") else group_left
        out.append(line)
    return out

def real_images(tmp):
    # 1. Installer into an example existing Expo project.
    existing = os.path.join(tmp, "my-shop-app")
    write(os.path.join(existing, "package.json"), {"name": "my-shop-app", "scripts": {"test": "jest", "lint": "expo lint"}, "dependencies": {"expo": "~58.0.0", "react": "19.2.0", "react-native": "0.84.0"}})
    write(os.path.join(existing, "CLAUDE.md"), "# My shop app\n")
    write(os.path.join(existing, ".gitignore"), "node_modules/\n.env\n")
    out = run([NODE, "tools/install/install-agentrooms.js", existing])
    out = out.replace(tmp + os.sep, "~/projects/").replace(tmp, "~/projects")
    lines = [("$ npm run agentrooms:install -- ~/projects/my-shop-app", "blue")] + [(l, classify(l)) for l in condense_install(out)]
    terminal(lines, "Terminal: installing AgentRooms into an existing project (real output)").save(os.path.join(OUT, "install-existing.png"))

    # 2. Brief hook blocking a developer without a brief.
    hook_in = json.dumps({"tool_name": "Agent", "tool_input": {"subagent_type": "developer", "prompt": "Add a dark mode toggle"}})
    blocked = run([NODE, ".claude/hooks/require-brief.js"], stdin=hook_in, env={"CLAUDE_PROJECT_DIR": existing})
    ok_in = json.dumps({"tool_name": "Agent", "tool_input": {"subagent_type": "developer", "prompt": "T-02: implement docs/specs/dark-mode.md"}})
    write(os.path.join(existing, "docs", "specs", "dark-mode.md"), "# Brief: Dark mode\n")
    allowed = run([NODE, ".claude/hooks/require-brief.js"], stdin=ok_in, env={"CLAUDE_PROJECT_DIR": existing})
    lines = [
        ("# The manager tries to start the developer without a brief:", "dim"),
        ("Agent(developer): \"Add a dark mode toggle\"", "blue"),
    ] + [(l, "red") for l in blocked.strip().splitlines()] + [
        ("", "fg"),
        ("# With an approved brief path in the prompt, the hook allows it:", "dim"),
        ("Agent(developer): \"T-02: implement docs/specs/dark-mode.md\"", "blue"),
        ("allowed (exit code 0)" if allowed.strip() == "" else allowed.strip(), "green"),
    ]
    terminal(lines, "PreToolUse hook: require-brief.js (real output)").save(os.path.join(OUT, "brief-hook.png"))

    # 3. Store readiness check on a new project.
    new = os.path.join(tmp, "new-app")
    os.makedirs(new)
    run([NODE, "tools/install/install-agentrooms.js", new])
    out = run([NODE, "tools/store/check-store-assets.js", "--root", new])
    lines = [("$ npm run store:check", "blue")] + [(l, classify(l)) for l in out.splitlines()]
    terminal(lines, "Terminal: store readiness check before any assets exist (real output)").save(os.path.join(OUT, "store-check.png"))

    # 4. Usage guard at 96 percent.
    state = os.path.join(new, ".claude", "state", "usage.json")
    write(state, {"updated_at": int(time.time()), "five_hour": {"used_percentage": 96, "resets_at": int(time.time()) + 5400}})
    guard_in = json.dumps({"tool_name": "Agent", "tool_input": {"subagent_type": "developer", "prompt": "T-04: docs/specs/x.md"}})
    guard = run([NODE, ".claude/hooks/usage-guard.js"], stdin=guard_in, env={"CLAUDE_PROJECT_DIR": new})
    status = run([NODE, ".claude/hooks/usage-statusline.js"], stdin=json.dumps({"workspace": {"project_dir": new}, "rate_limits": {"five_hour": {"used_percentage": 96, "resets_at": int(time.time()) + 5400}, "seven_day": {"used_percentage": 58, "resets_at": int(time.time()) + 300000}}}))
    return guard.strip(), status.strip()

# ---------- Illustrated sessions ----------

ILLUSTRATION = "Illustration: scripted to show the flow, not a recording. Real wording will differ."

def idea_gif():
    scene([
        ("type", "/idea Add a dark mode toggle in Settings"),
        ("show", [
            ("", "fg"),
            ("* Task T-01 (brief) added to docs/STATUS.md", "dim"),
            ("* prompt-generator: writing docs/specs/dark-mode.md ...", "purple"),
            ("  - Read docs/PROJECT_PROFILE.md, docs/BEST_PRACTICES.md, app/settings.tsx", "dim"),
            ("  - Wrote docs/specs/dark-mode.md", "green"),
            ("", "fg"),
            ("Brief ready: docs/specs/dark-mode.md", "fg"),
            ("  Goal: users can switch light, dark or system theme in Settings.", "fg"),
            ("  Requirements R1-R4, Acceptance criteria AC1-AC6 (1 manual)", "fg"),
            ("  Open question: remember the choice per device or per account?", "yellow"),
            ("", "fg"),
            ("Waiting for your approval before starting developer and tester.", "orange"),
        ], 380),
        ("type", "Approved. Per device."),
        ("show", [
            ("", "fg"),
            ("* usage-compliance: plan: developer#1 owns T-02, tester#1 owns T-03", "purple"),
            ("* developer#1 (T-02) and tester#1 (T-03) started in parallel", "purple"),
            ("  - developer#1: branch feature/dark-mode, 6 files changed, npm test passed", "green"),
            ("  - tester#1: 9 tests from AC1-AC6, T-03 RESULT: PASS", "green"),
            ("* security-reviewer (T-04) and compliance-reviewer (T-05) in parallel: PASS, PASS", "green"),
            ("* wiki-keeper (T-06): README and CHANGELOG updated", "green"),
            ("Ready to push feature/dark-mode and open a pull request. OK to push?", "orange"),
        ], 450),
    ], "Claude Code: from idea to pull request", 22, ILLUSTRATION, "idea-to-pr.gif")

def review_gif():
    scene([
        ("type", "/review-project"),
        ("show", [
            ("", "fg"),
            ("* project-manager: reviewing my-shop-app ...", "purple"),
            ("  - Stack: Expo SDK 55, React Native, TypeScript, npm, Jest (41 tests)", "dim"),
            ("  - Ran npm test: 39 passed, 2 failed, npx expo-doctor: 3 warnings", "dim"),
            ("  - Wrote docs/PROJECT_PROFILE.md, docs/reviews/PROJECT_REVIEW-2026-12-04.md", "green"),
            ("", "fg"),
            ("Scorecard", "fg"),
            ("  Code quality  Good       Testing      Needs work   Security   At risk", "fg"),
            ("  Dependencies  Needs work CI/release   At risk      Docs       Needs work", "fg"),
            ("", "fg"),
            ("Top findings", "fg"),
            ("  F-1 high    Auth token stored in AsyncStorage (lib/auth.ts:22)", "red"),
            ("  F-2 high    No CI checks on pull requests", "red"),
            ("  F-3 medium  Expo SDK 55 is 3 versions behind", "yellow"),
            ("", "fg"),
            ("Proposed backlog: B-01 P0 secure token storage, B-02 P1 CI gates", "fg"),
            ("                  B-03 P1 fix 2 failing tests, B-04 P2 upgrade to SDK 58", "fg"),
            ("Recommends a full security-reviewer pass. Which items do you approve?", "orange"),
        ], 330),
    ], "Claude Code: reviewing an existing project", 23, ILLUSTRATION, "review-project.gif")

def usage_gif(guard, status):
    title = "Claude Code: usage checkpoint at 95%"
    base = [("* developer#1 (T-07) working on feature/offline-sync ...", "purple"), ("* tester#2 (T-09) writing tests for docs/specs/search.md ...", "purple"), ("", "fg")]
    frames, durations = [], []
    for pct in (88, 91, 93, 95, 96):
        line = f"AgentRooms | usage 5h {pct}% 7d 58%" + (" | PAUSE at 95%" if pct >= 95 else "")
        frames.append(terminal(base + [(line, "red" if pct >= 95 else "dim")], title, 24, ILLUSTRATION))
        durations.append(700)
    steps = [
        ("", "fg"),
        ("[usage-guard] 5-hour usage is at 96% (pause threshold 95%). Run the checkpoint.", "yellow"),
        ("* SendMessage developer#1, tester#2: \"CHECKPOINT: stop at a safe point and report\"", "purple"),
        ("  - developer#1: committed WIP T-07, CHECKPOINT REPORT (3 of 5 steps done)", "green"),
        ("  - tester#2: committed WIP T-09, CHECKPOINT REPORT (6 of 9 tests written)", "green"),
        ("* usage-compliance: wrote docs/CHECKPOINT.md (Status: PAUSED, 2 tasks)", "purple"),
        ("Paused 2 tasks until the 5-hour reset. /resume-tasks scheduled for 5 minutes after it.", "orange"),
        ("", "fg"),
        ("# Any other agent call is blocked until the reset (real hook message):", "dim"),
    ] + [(l, "red") for l in textwrap.wrap(guard, COLS)]
    lines = base + [(f"AgentRooms | usage 5h 96% 7d 58% | PAUSE at 95%", "red")]
    for s in steps:
        lines = lines + [s]
        frames.append(terminal(lines, title, 24, ILLUSTRATION))
        durations.append(650)
    durations[-1] = 4000
    save_gif(frames, durations, "usage-checkpoint.gif")

def workflow_gif():
    frames = [workflow_frame(i) for i in range(len(WORKFLOW) + 1)]
    durations = [900] * len(WORKFLOW) + [3000]
    save_gif(frames, durations, "workflow.gif")


# ---------- Team image: original icons drawn from shapes ----------

def icon(d, kind, cx, cy, color):
    w = 4
    if kind == "manager":  # a hub coordinating four nodes
        for dx, dy in ((-22, -18), (22, -18), (-22, 18), (22, 18)):
            d.line([(cx, cy), (cx + dx, cy + dy)], fill=color, width=w)
            d.ellipse([cx + dx - 7, cy + dy - 7, cx + dx + 7, cy + dy + 7], outline=color, width=w)
        d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=color)
    elif kind == "brief":  # a page with a folded corner and text lines
        d.polygon([(cx - 18, cy - 26), (cx + 8, cy - 26), (cx + 18, cy - 16), (cx + 18, cy + 26), (cx - 18, cy + 26)], outline=color, width=w)
        d.line([(cx + 8, cy - 26), (cx + 8, cy - 16), (cx + 18, cy - 16)], fill=color, width=w)
        for i, ln in enumerate((22, 26, 18, 24)):
            d.line([(cx - 10, cy - 6 + i * 9), (cx - 10 + ln, cy - 6 + i * 9)], fill=color, width=3)
    elif kind == "board":  # a planning board with three columns of cards
        d.rounded_rectangle([cx - 28, cy - 24, cx + 28, cy + 24], radius=6, outline=color, width=w)
        for i, n in enumerate((3, 2, 1)):
            x0 = cx - 22 + i * 16
            for j in range(n):
                d.rounded_rectangle([x0, cy - 16 + j * 12, x0 + 11, cy - 8 + j * 12], radius=2, fill=color)
    elif kind == "code":  # angle brackets and a slash
        d.line([(cx - 12, cy - 20), (cx - 28, cy), (cx - 12, cy + 20)], fill=color, width=w + 1, joint="curve")
        d.line([(cx + 12, cy - 20), (cx + 28, cy), (cx + 12, cy + 20)], fill=color, width=w + 1, joint="curve")
        d.line([(cx + 6, cy - 22), (cx - 6, cy + 22)], fill=color, width=w)
    elif kind == "test":  # a flask with a drawn check inside
        d.polygon([(cx - 8, cy - 26), (cx + 8, cy - 26), (cx + 8, cy - 8), (cx + 24, cy + 24), (cx - 24, cy + 24), (cx - 8, cy - 8)], outline=color, width=w)
        d.line([(cx - 12, cy + 10), (cx - 4, cy + 17), (cx + 12, cy + 2)], fill=color, width=w)
    elif kind == "shield":  # a shield with a keyhole
        d.polygon([(cx, cy - 28), (cx + 24, cy - 18), (cx + 20, cy + 10), (cx, cy + 28), (cx - 20, cy + 10), (cx - 24, cy - 18)], outline=color, width=w)
        d.ellipse([cx - 6, cy - 10, cx + 6, cy + 2], fill=color)
        d.polygon([(cx - 4, cy), (cx + 4, cy), (cx + 6, cy + 14), (cx - 6, cy + 14)], fill=color)
    elif kind == "scales":  # balance scales drawn from lines and arcs
        d.line([(cx, cy - 26), (cx, cy + 22)], fill=color, width=w)
        d.line([(cx - 14, cy + 24), (cx + 14, cy + 24)], fill=color, width=w)
        d.line([(cx - 26, cy - 18), (cx + 26, cy - 18)], fill=color, width=w)
        for sx in (-22, 22):
            d.line([(cx + sx, cy - 18), (cx + sx - 8, cy + 2)], fill=color, width=2)
            d.line([(cx + sx, cy - 18), (cx + sx + 8, cy + 2)], fill=color, width=2)
            d.chord([cx + sx - 12, cy - 6, cx + sx + 12, cy + 12], 0, 180, fill=color)
    elif kind == "book":  # an open book
        d.polygon([(cx, cy - 16), (cx - 28, cy - 22), (cx - 28, cy + 20), (cx, cy + 26)], outline=color, width=w)
        d.polygon([(cx, cy - 16), (cx + 28, cy - 22), (cx + 28, cy + 20), (cx, cy + 26)], outline=color, width=w)
        for i in range(3):
            d.line([(cx - 22, cy - 10 + i * 9), (cx - 6, cy - 7 + i * 9)], fill=color, width=2)
            d.line([(cx + 6, cy - 7 + i * 9), (cx + 22, cy - 10 + i * 9)], fill=color, width=2)
    elif kind == "release":  # a package with an upward arrow
        d.rounded_rectangle([cx - 22, cy - 2, cx + 22, cy + 26], radius=4, outline=color, width=w)
        d.line([(cx - 22, cy + 8), (cx + 22, cy + 8)], fill=color, width=2)
        d.line([(cx, cy + 2), (cx, cy - 26)], fill=color, width=w)
        d.line([(cx - 12, cy - 14), (cx, cy - 27), (cx + 12, cy - 14)], fill=color, width=w)
    elif kind == "gauge":  # a usage gauge with its needle near the limit
        d.arc([cx - 28, cy - 22, cx + 28, cy + 34], 180, 360, fill=color, width=w + 1)
        d.line([(cx, cy + 6), (cx + 18, cy - 10)], fill=color, width=w)
        d.ellipse([cx - 5, cy + 1, cx + 5, cy + 11], fill=color)

TEAM = [
    ("manager", "Manager", "Your main session. Coordinates, never codes.", GREEN),
    ("brief", "prompt-generator", "Turns ideas into testable briefs.", PURPLE),
    ("board", "project-manager", "Reviews, profile, backlog, decisions.", PURPLE),
    ("code", "developer", "Builds exactly what the brief says.", BLUE),
    ("test", "tester", "Tests from the brief, before the code.", BLUE),
    ("shield", "security-reviewer", "Secrets, auth, injection, storage.", ORANGE),
    ("scales", "compliance-reviewer", "Privacy, store rules, licences.", ORANGE),
    ("book", "wiki-keeper", "Keeps documentation accurate.", YELLOW),
    ("release", "deployer", "Store prep and release notes via CI.", YELLOW),
    ("gauge", "usage-compliance", "Staffing plans and the 95% pause.", YELLOW),
]

def team_png():
    cols, card_w, card_h, gap = 5, 236, 210, 20
    W = cols * card_w + (cols + 1) * gap
    H = 110 + 2 * card_h + 3 * gap
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.text((gap, 26), "The AgentRooms team", font=TITLE, fill=FG)
    d.text((gap, 64), "Original icons, drawn from simple shapes.", font=SANS_SMALL, fill=DIM)
    for i, (kind, name, desc, color) in enumerate(TEAM):
        r, c = divmod(i, cols)
        x = gap + c * (card_w + gap)
        y = 100 + r * (card_h + gap)
        d.rounded_rectangle([x, y, x + card_w, y + card_h], radius=16, outline=EDGE, width=1)
        icon(d, kind, x + card_w / 2, y + 62, BLUE)
        tw = d.textlength(name, font=SANS_B)
        d.text((x + (card_w - tw) / 2, y + 120), name, font=SANS_B, fill=FG)
        lines = textwrap.wrap(desc, 26)
        for j, ln in enumerate(lines):
            lw = d.textlength(ln, font=SANS_SMALL)
            d.text((x + (card_w - lw) / 2, y + 152 + j * 20), ln, font=SANS_SMALL, fill=DIM)
    img.save(os.path.join(OUT, "team.png"))

def main():
    os.makedirs(OUT, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="agentrooms-readme-")
    try:
        guard, status = real_images(tmp)
        workflow_gif()
        hierarchy_png()
        team_png()
        idea_gif()
        review_gif()
        usage_gif(guard, status)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    for f in sorted(os.listdir(OUT)):
        size = os.path.getsize(os.path.join(OUT, f))
        print(f"{f:28} {size // 1024:5} KB")

if __name__ == "__main__":
    main()
