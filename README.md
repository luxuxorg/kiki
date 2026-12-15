# Kiki — OpenCode 2 Agent Orchestration

Kiki is the OpenCode 2 (OC2) integration for a structured agent workflow:
Intake → Brainstorm → Plan → Architect Review → Implement → Review → Document →
Complete. It installs native OC2 agent definitions and a package-style server/TUI
plugin for that workflow. Small, low-risk local tasks may use the shorter intake →
implement → risk-appropriate review → complete path without persistent spec/plan
files or a separate architect gate. Project configuration is kept separate from
Kiki updates.

Kiki targets OpenCode V2 only; OpenCode 1 is deprecated and there is no parallel V1/V2 setup.

## Who Kiki is for

Kiki is for people who own the product but not every implementation detail —
product owners, designers, and solo builders. You decide what gets built and
approve the result; a structured team of agents plans, implements, reviews, and
documents it. If you're comfortable with OpenCode, you will be comfortable with
Kiki.

## Requirements

- Runtime Node `>=22.0.0`; OpenCode V2 for the server and TUI entrypoints
  (newer V2 releases are not gated by `kiki doctor`).
- The build pins `@opencode/plugin@2.2.6` for SDK types. Server/TUI plugins run
  against the OpenCode host without loading a second SDK copy. The package
  exports `./server`, `./tui` and `.` and ships `dist/`.
- `experimental.subagent_depth: 1` and `update: "disable"` in the global
  OpenCode configuration.
- Standard global paths are shared (`~/.config/opencode`,
  `~/.local/share/opencode`, `~/.cache/opencode`, `~/.local/state/opencode`).
  Kiki needs no wrapper or environment overrides: run `opencode` directly.
  `OPENCODE_CONFIG_DIR` and XDG variables remain supported for deliberate
  separate roots; `OPENCODE_CONFIG_DIR` overrides only the config root, while
  data, cache and state follow the XDG roots.

## Installation and updates

From a built checkout:

```bash
npm ci
npm run build
node dist/cli/index.js install
```

Run `kiki` normally afterwards. `kiki install` writes to the standard global
OpenCode config directory (`~/.config/opencode`) and needs no wrapper or
environment overrides. It installs the eight native agent Markdown files, the
workflow reference at `<global OpenCode config>/kiki/agentic-workflow.md`, the
package registrations and the bundled `kiki-gui-skill` document, backs up
existing Kiki-owned targets, and asks for an OpenCode restart. Kiki is OC2-only
and has no OpenCode 1 import step.

`dist/` is generated and not versioned. The global `kiki` launcher and a
checkout-based OpenCode plugin registration run from this checkout's `dist/`.
After a `git pull`, merge or any clean that removes `dist/` (including
`git clean -fdx`), run `npm run build` again before using `kiki` or OpenCode;
otherwise the CLI and server plugin cannot start. Use the checkout form only
for a checkout or local package you have built and reviewed. `opencode plugin
add kiki@<version>` is valid only for an available validated candidate package
when a release has been separately authorized.

To refresh a global installation:

```bash
kiki update
# equivalent: kiki update --global
# kiki update --overwrite-prompts  # replace differing prompts without asking
# OpenCode reloads configuration changes; use /reload to force a refresh.
```

`update` changes only the global installation and never project files. It writes
canonical role permissions to global `agents.<id>.permissions`, keeps one marked
top-level `permissions` ask (`git push *`) and a marked top-level `policies`
block with 14 secret read/edit denies, verifies them, then removes permission
fields from native agent Markdown. Kiki appends fragments after existing entries
and preserves user rules and other frontmatter/config models. Each exact
`(action, resource, effect)` tuple matching known generated defaults is retired
and fresh defaults written; unknown customs keep their effects in stable
encounter order. Comments in a permissions array that would be lost stop the
update before writing. A changed, duplicated, reordered or partially removed
managed fragment stops the update before any write; `kiki install --force` does
not bypass this. Failed write or verification restores the original files;
incomplete restoration reports failures and the backup directory. No persistent
ownership hash or `kiki/state.json` is used; any existing one is ignored.

**Prompt refresh:** on `kiki update`, all eight installed global prompt bodies
are compared with the current generated default. In a TTY, each differing agent
shows a unified diff and asks whether to overwrite, keep, or apply one answer to
all remaining agents. Without a TTY — and with `--overwrite-prompts`, which
replaces every differing body without asking — output is status-only: file and
status, never prompt content. Targets are snapshotted before consent and
revalidated before backup/writes; a change aborts with no changes applied.
Managed baseline-behavior and permission-request sections are generator-owned
and replaced while surrounding custom text is preserved; duplicate managed
headings stop the update. A managed section extends to the next `##` heading.
Prompt bodies are global; project-specific paths/commands stay in
`.agentic/kiki/config.json`, and models/permissions stay in the OpenCode project
config. A project override such as `.opencode/agents/kiki-reviewer.md` replaces
the global prompt only for that project and receives no later global updates.

### Bundled GUI design skill

Kiki installs one bundled UI skill, `kiki-gui-skill`, at
`<global OpenCode config>/skills/kiki-gui-skill/SKILL.md`
(`~/.config/opencode/...` by default). `kiki install` creates it and `kiki update`
reconciles it; project install/configuration never receives a copy. Use the
normal OpenCode reload path to make it available to a running session; no
live-load guarantee is made.

The brainstormer, planner, GUI designer and reviewer prompts load this skill
for UI work. Its rules take precedence over conflicting skill instructions:
reuse existing tokens, components and approved screens from available local or
MCP sources; surface unresolved material contradictions; require source-first
design and explicit approval only for wholly reference-free new screens/states
when a source exists; and keep completion checks to affected screens/shared
elements. An explicit decision in the briefing governs the design decision it
addresses, no vendor or platform is required, and no role may change or delete
the shared design system. For projects using Penpot as a design source, a
conditional rule assigns the implementer to install/start the local Penpot MCP
(after asking whether to use the local or official MCP), always start an
already-installed local MCP, and use `penpot-local-mcp` as the availability
test; that wrapper is a user-local prerequisite Kiki does not ship.

Kiki owns only the single `## Kiki managed design-system rules (v1)` section.
Custom additions belong before that section or under a later `##` heading; text
inside it or under a later `#`/Setext heading is Kiki-owned and replaced when the
canonical section changes. `kiki update` replaces only that span and preserves
every other byte; a current file is a no-op. Previous bytes are backed up under
`<global OpenCode config>/kiki/backups/<uuid>/`; a failed transaction restores
the file, and a rolled-back fresh install can leave empty
`skills/kiki-gui-skill/` directories.

Unrecognized same-name content is kept, never overwritten: update prints
`[pending] <path>: <reason>; skill kept.` with a fixed reason (for example
invalid UTF-8, malformed frontmatter, different `name`, missing/duplicated
managed heading or unsafe boundary). Repair and rerun update; there is no force
overwrite, and `--overwrite-prompts` does not affect this skill. If `skills/`,
`kiki-gui-skill/` or `SKILL.md` is a symlink or other non-regular node,
install/update aborts before writing. Prompt triggers arrive only when differing
prompt bodies are overwritten; doctor checks only skill-file disk presence
(missing guidance: `run kiki update`), not content currency or live loading.

## Using Kiki in OpenCode

Select **kiki-orchestrator** as the main agent and describe your task. It
coordinates design, planning, implementation, review and documentation.

To change a Kiki agent's model, use the native terminal menu:

```text
/kiki
  → Modell ändern — global / Change model — global   (default)
    → Select the agent
      → Search and select a model
        → Saved; restart OpenCode
```

Choose **Modell ändern — dieses Projekt** / **Change model — this project**
instead for a project-specific model. The menu uses the locale resolved when
OpenCode loads the Kiki TUI plugin (first non-empty `LC_ALL`, `LC_MESSAGES` or
`LANG`: German for `de`/`de_*`/`de-*`, otherwise English); restart after a
locale change. The picker uses OpenCode's native searchable dialog and
provider/model data; it sends no LLM request and does not change the chat model.

Only the selected `agents.<name>.model` object is saved; permissions, prompts,
other settings and JSONC comments stay intact. A global change keeps project
overrides and reports when one takes precedence. Escape cancels before saving;
selecting the inherited model already in effect is a no-op. To remove a local
override, open **Modell ändern — dieses Projekt** / **Change model — this
project**, pick an agent, and choose **Globales Modell (<model>) verwenden** /
**Use global model (<model>)**; the project agent list also ends with **Alle
lokalen Modell-Zuordnungen löschen** / **Delete all local model assignments**.
Both delete only the local `model` key, with no delete globally.

The menu is registered globally through the OC2 `cli.json` plugin list by
`kiki install`/`kiki update` and requires a restart; the server plugin is separate.

## Project setup

```bash
kiki init .
# Equivalent: kiki install --project .
```

The wizard asks for project paths and build/test/lint/security commands and
creates `.agentic/kiki/config.json` (paths, commands, watchdog settings),
`.agentic/kiki/alignment.json` (project guardrails) and
`.agentic/kiki/TASK_REGISTRY.json` (workflow state). Initialization writes no
OpenCode project config and no baseline permission mirrors; it validates
existing project permissions without rewriting them. The wizard asks no model
questions and fresh setup writes no `model` keys. Agents inherit the OpenCode
default unless a model is chosen explicitly with `/kiki` or native
configuration; existing local model values are preserved by init and update. A
legacy `models` section in `.agentic/kiki/config.json` is tolerated and ignored,
never rewritten or used to seed agents.

It creates no local plugin or agent copies. Reinitialization preserves existing
metadata, task state, permissions and models. Global agents read project paths
and commands from `.agentic/kiki/config.json`. Init configures the native
`.worktrees` default in a Git project, keeping existing settings and adding a
project ignore rule for that default; existing worktrees are not relocated.

## Models and permissions

OpenCode merges global and project `agents` settings. Models are objects, and Kiki
permissions are ordered rule arrays. The complete role baselines live only in
the global config; agent Markdown carries no permission fields. For example, a
project `opencode.jsonc` can select a reviewer model:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "kiki-reviewer": {
      "model": { "providerID": "openai", "model": "gpt-6.1-sol" }
    }
  }
}
```

Kiki maintains two marked top-level fragments in global configuration: native
outbound `permissions` and a `policies` block with 14 secret read/edit denies.
User entries stay untouched and Kiki's fragments follow them; Kiki recognizes
its own entries on every update and stops with file, location and
expected/observed evidence if a managed fragment changed. Rules are evaluated in
order and later matches win, so manual edits can override a baseline. Policies
are evaluated after all rules and saved grants, can never allow, and bind every
agent. Kiki validates its own writes, not arbitrary external edits; no runtime
enforcement hook is installed. File-tool restrictions are not a shell sandbox.

### Previous project permission grants

The `kiki permissions` command has been removed; rules it wrote remain in a
project's `agents.<id>.permissions` until removed there. OpenCode's
`/api/permission/saved` manages native saved approvals, not configuration rules.
Model selection has one source: native OpenCode configuration; no frontmatter
sync or setup-time model slot. Use `AGENTS.md` for general project instructions.
For an intentionally different prompt, create `.opencode/agents/kiki-reviewer.md`
(or another Kiki agent); it replaces the global prompt only for that project,
receives no later global updates, and its local frontmatter settings take
precedence where OpenCode merges fields.

## Security boundaries and approvals

The normative rules are the generated workflow file
(`<global OpenCode config>/kiki/agentic-workflow.md`) and the generated agent
prompts; this is a user-facing overview. Every role has read/write scratch
access under `/tmp/opencode/**`; file-tool writes are otherwise scoped to the
role's territory. Reporters save reports under `.agentic/reviews/*` in the main
checkout, and the orchestrator coordinates through native Locations and
`.agentic/kiki/TASK_REGISTRY.json`. Every role starts with `allow shell *` while
role prompts restrict behavior by instruction; the orchestrator is
coordination-only by prompt, not by native shell deny.

The managed `policies` block denies `read` and `edit` for `.env*`, `**/.env*`,
`**/*secret*`, `**/*credential*`, `**/*.pem`, `**/*.key` and `**/id_rsa*` (14
statements). Policies are evaluated after all permission rules and saved grants
and can never allow, so no territory or hand-written allow opens these paths;
rewriting the block disables it and makes the next update stop with drift
evidence. Selected outbound commands ask natively: direct `git push` (including
listed `-C`/`-c` forms), `lftp`, SSH transfers and selected publishing or GitHub
mutations; read-only commands such as `gh pr view` do not. Kiki's outbound asks
follow custom global role rules, and top-level copies can affect non-Kiki agents.

Answer `once` for remote-changing operations. `Always` saves a project-scoped
command-prefix grant, and auto-accept answers every pending request including
the `git push` ask; do not use `--auto` when approval is required. File-tool
boundaries and command patterns are not a shell or network sandbox: the scanner
may miss outbound actions in scripts, aliases or unlisted forms. Automations
remain human-managed. Prompts come from OpenCode's UI; a subagent reporting no
prompt is not evidence approval was bypassed.

Web, MCP, delegation and Code Mode are prompt-governed, not containment. The
orchestrator is COORDINATION-ONLY and uses Code Mode only for the single
intended native worktree-create and session-move calls where needed. Generated
prompts carry a behavioral rule not to circumvent publishing/Deploy-route
approval via scripts, wrappers, alternate tools, APIs or delegation; to request
approval for the intended operation; and on rejection to report
`PERMISSION_BLOCKED: <command>` with role, effective Location, target and the
denied call — never secret content — and stop that step without retry or
workaround. The orchestrator owns recovery: a provable wrong-role or
wrong-Location block earns at most one corrected dispatch without wider rights;
a real rejection, policy denial or correct-role/Location denial is not
automatically rerouted. An explicit user lift of a concrete non-secret operation
authorizes a fresh attempt on the intended native route; secret protections stay absolute.

Managed writes are not tamperproofness: manual edits remain possible, `kiki
update` preserves unknown customs, project overrides can change last-match
outcomes, and symlink-target enforcement or wrapper hardening is not implemented
or claimed. Native ask is human consent; the CLI cannot verify visual consent.

## Loop controls and review governance

The generated workflow and prompts carry the bounded dispatch/review loop and
evidence-based review contract; the full text is normative. The orchestrator
coordinates Intake → Brainstorm → Plan → Architect Review → Implement → Review →
Document → Complete; small low-risk local tasks may use intake → implement →
risk-appropriate review → complete without persistent spec/plan files. It hands
over the user's task statement and later instructions in the user's own words,
labels added context as orchestrator context, and adds no requirements,
mechanisms or tests in its own name.

The reviewer saves its report under `.agentic/reviews/*` in the main checkout
and returns that main path with its verdict; a verdict without its saved report
is not a completed review. Reports are main-owned even when the reviewed diff is
in a task worktree. A denied save reports `PERMISSION_BLOCKED` with the intended
main path, stops that step, and keeps the verdict provisional. Each review has
one verdict: `PASS`, `PASS_WITH_NOTES` or `FAIL`. A `FAIL` item carries `Reason`
(`implementation`, `plan`, `spec`, `user-decision` or `environment/permission`),
`Severity` (`critical`, `major` or `minor`) and `Evidence`. Critical and major
block; minor or incomplete-evidence items are notes, kept in the review
document and not duplicated in the task registry.

`FAIL` + `implementation` earns one fix round with the original builder and a
re-review. `FAIL` + `plan` returns the plan to the planner with no fix round;
substantial revisions are reviewed again. `FAIL` + `spec` or `user-decision`
stops and asks the user. `FAIL` + `environment/permission` stops that operation
without retry or workaround. Only a technical deadlock dispatches escalation, at
most once per task; escalation recommends Fix with guidance, Rewrite plan,
Rewrite spec, Split, or Stop-needs-user without editing source or changing
rights.

The user approves specs; plans stay machine-owned only while requirements,
scope, security intent and acceptance criteria are unchanged. A narrowing user
instruction replaces affected requirements in place. Before each spec approval
request the orchestrator dispatches a spec review unless the user declines.
Builders choose affected checks and report exact commands, scope and results
honestly; the reviewer judges the diff and recorded evidence without rerunning
checks, and the orchestrator runs no project checks. The necessity check looks
for scope creep and unjustified dependencies, persistence or abstractions.
Documentation is updated only when existing docs are stale.

Caps: at most one dispatch retry, one wrong-role/Location corrected dispatch per
blocked handoff, one implementation fix round between review rounds, two review
rounds per task, and one escalation per task; the same failure twice stops
automatic work. The 30-minute dispatch timeout and watchdog thresholds remain the
wall-clock backstop.

## Reset a project's agent customizations

```bash
kiki reset --project .
# Restart OpenCode to use the global agent defaults.
```

Reset backs up and removes Kiki agent entries from project OpenCode
configuration and local Kiki Markdown agents. Other agents, provider settings,
task registries, reviews and documentation remain; project path/command
metadata, alignment and health settings also remain. Reset restores global agent
models, permissions and prompts, not all project data, and does not repair a
running or stuck OpenCode session.

## Diagnostics

Current CLI commands: `kiki install`, `kiki init`, `kiki update`, `kiki reset`,
`kiki status [path]`, `kiki verify <file>` and `kiki doctor [path]`.
`kiki status` shows the global OC2 installation, effective `agents.<id>.model`
values and project overrides; `kiki verify` checks Markdown for unfinished
markers or checklist items. `kiki doctor` checks the OC2 root layout, native
agent files/modes, prompt files, one server plugin registration, one `cli.json`
TUI registration, project commands/paths and skills. Configured command shapes
are advisory and never change the exit code; doctor never executes configured
commands or scans approval data. Model presence is informational, credential
status is presence/metadata only, and skill checks are warnings/info; doctor
does not audit bundled skill content or confirm live plugin registration.

### Health log rotation

The server watchdog writes incidents to the project health log configured by
`health.logPath` (default `.agentic/kiki/health_log.jsonl`). `health.logMaxBytes`
sets a positive-integer size limit; default `5242880` (5 MiB). There is no off
switch; raise the limit to keep more history.

The log keeps the active file plus at most one rotated copy. Before appending,
if the active log is a regular file and its current size plus the byte length of
the next full JSONL line would exceed `health.logMaxBytes`, the active file is
renamed to the sibling with `.1` inserted before its extension
(`health_log.jsonl` → `health_log.1.jsonl`; an extensionless path gets `.1`
appended), replacing any older copy. The complete new line then starts a fresh
active file. A line that brings the file exactly to the limit is still appended.
No line is truncated or discarded. Missing files, symlinks and other non-regular
paths are not rotated and still receive the append; inspection or rename
failure never blocks the append and never reaches the watchdog.

For one writer on regular files with successful rotation and every record at
most `logMaxBytes`, each file stays within `logMaxBytes` and after the first
rotation the total is at most twice `logMaxBytes` — exactly double is allowed.
Two documented exceptions: a single record larger than the limit is written
intact into a fresh active file and may exceed the limit (the next write rotates
it; each file then holds at most that record), and a pre-existing oversized log
is adopted byte-for-byte as the archive on the first write until the next
rotation replaces it (this initial over-limit state is allowed and does not
grow further). Multiple sessions can still overshoot between check and append or
replace an archive earlier during concurrent rotation; only diagnostic data is
affected and no active line is lost.

The repository `.gitignore` ignores both `.agentic/kiki/health_log.jsonl` and
`.agentic/kiki/health_log.1.jsonl`. A project with a custom `health.logPath`
must ignore its own active and rotated paths itself; the release tool's
`--apply` requires a clean working tree.

### Usage diagnostics (opt-in)

The optional, repo-local diagnostics plugin and `stats` summary live under
[`tools/diagnostics/`](tools/diagnostics/README.md). Collection is off by default;
a project opts in with `{"diagnostics":{"enabled":true}}` in
`.agentic/kiki/config.json`. Without opt-in the plugin registers no hooks, writes
nothing and creates no ledger. Build, registration, `stats` usage, health-log
reading and prompt-gate details are in that README.

## Agents

| Agent | Role |
|---|---|
| `kiki-orchestrator` | Coordinates the workflow and task registry |
| `kiki-brainstormer` | Explores requirements and writes design specs |
| `kiki-planner` | Writes implementation plans |
| `kiki-implementer` | Implements code and tests |
| `kiki-gui-designer` | Implements UI/UX work |
| `kiki-reviewer` | Reviews draft specs, plans, code and security |
| `kiki-escalation` | Diagnoses failures |
| `kiki-historian` | Updates project documentation |

The eight agents load Superpowers skills for brainstorming, planning,
implementation, TDD and review; the brainstormer, planner, GUI designer and
reviewer also load the bundled `kiki-gui-skill` for UI work (see
[Bundled GUI design skill](#bundled-gui-design-skill)). Role baselines live only
in global `agents.<id>.permissions`; the shared `git push` ask and 14 secret
policy denials live in managed top-level fragments. Agent Markdown has no
permission fields; project configs contain validated additions, not baseline copies.

## Plugin

The `kiki` package provides two OC2 entrypoints:

- `./server`: logs `kiki-*` task dispatches to `.agentic/kiki/routing_log.jsonl`
  and runs the configurable subagent watchdog, recording incidents in the
  configured health log (default `.agentic/kiki/health_log.jsonl`) with rotation
  as described in [Health log rotation](#health-log-rotation). It observes
  dispatches; OpenCode selects configured models. The routing entry format is
  `{ timestamp, agent, model }`, with `model: "unknown"` when none is passed.
  Setup owns its subscriptions/intervals and returns a cleanup function awaited
  on unload/reload; `doctor` diagnoses duplicate server registrations.
- `./tui`: the native `/kiki` menu.

`.agentic/kiki/routing_log.jsonl`, `.agentic/kiki/health_log.jsonl` and the
rotated `.agentic/kiki/health_log.1.jsonl` are Git-ignored local project state;
existing copies are retained and they are not part of the package or tracked
history. Server registration is `plugins` in global
`opencode.json`/`opencode.jsonc`; TUI registration is `plugins` in global
`cli.json`/`cli.jsonc`. A development checkout registers its absolute package
directory; a release uses the package name once a candidate is available.

## Development

Runtime use requires Node `>=22.0.0` (`package.json` `engines.node`); development
and lint require Node **`^20.19.0 || ^22.13.0 || >=24`** (Node 21 and 23 are
excluded) because of the development-only lint dependency graph.

```bash
npm test
npm run lint
npm run build
# Optional standalone source typecheck; `npm run build` already typechecks the
# files it emits (tsconfig excludes tests):
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json
# Optional integration tests against an installed OpenCode 2.x binary
# (the opt-in real-binary suites require OPENCODE_TEST_BINARY):
OPENCODE_TEST_BINARY=/absolute/path/to/opencode npm test
```

`npm test` builds first through `pretest`; `npm pack` builds through `prepack`.
`npm run lint` covers `src/` and `tools/*/src/`; `npm run build` compiles `src/`
with the project `tsconfig.json`. Remember to run `npm run build` after a pull or
merge in a checkout used by the global launcher or local plugin: they execute
`dist/`, and `dist/` is not versioned.

Tooling is separate from the core `npm test` run.
[`tools/release/`](tools/release/README.md) provides `npm run release -- [--apply] ...`
to validate a local release candidate and requires `npm run test:release` after
changes to the tool, dependencies or repository layout.
[`tools/diagnostics/`](tools/diagnostics/README.md) provides
`npm run build:diagnostics`, `npm run test:diagnostics` and `npm run stats -- [path]`
for the optional diagnostics plugin and summary and requires its test script
after tool/dependency/layout changes.

Optional native tests use disposable HOME, all XDG roots and an explicit
`OPENCODE_CONFIG_DIR`; child processes get a whitelisted environment and never
inherit live auth/provider/config values. The fixture accepts any OpenCode 2.x
binary and records its observed version, rejecting V1, malformed and future-major
binaries. The `/kiki` integration test also requires Python 3 and a POSIX pty.

Keep `KIKI_VERSION` in `src/cli/config.ts` synchronized with `package.json` on
release. Earlier specs, plans, reviews, migrations, research, tasks and eval
artifacts are recoverable from the local annotated tag
`archive/pre-simplification-2026-12-14`; see [`docs/README.md`](docs/README.md).

License: MIT.
