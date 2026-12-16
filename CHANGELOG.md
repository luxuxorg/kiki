# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [Unreleased]

## [4.2.0] — 2026-12-16

### Added

- **Health-log rotation:** `health.logMaxBytes` (positive integer, default
  `5242880` / 5 MiB) bounds the watchdog health log to the active file plus at
  most one rotated copy. Before appending, a regular active file whose size plus
  the next full JSONL line would exceed the limit is renamed with `.1` inserted
  before its extension (`.agentic/kiki/health_log.jsonl` →
  `.agentic/kiki/health_log.1.jsonl`; extensionless names get `.1` appended),
  replacing any older copy, and the full new line starts a fresh active file. A
  line reaching the limit exactly is appended; no line is truncated or
  discarded. For one writer on regular files with successful rotation and fitting
  records, each file stays within the limit and the total is at most twice the
  limit (exactly double allowed). Two documented exceptions apply: a single
  record larger than the limit is written intact into a fresh active file, and a
  pre-existing oversized legacy log is adopted byte-for-byte as the archive until
  the next rotation replaces it. Concurrent sessions can overshoot between check
  and append or replace an archive earlier; symlinks/non-regular paths are not
  rotated and inspection/rename failure never blocks the append or reaches the
  watchdog. `.gitignore` adds `.agentic/kiki/health_log.1.jsonl`; projects with a
  custom `health.logPath` must ignore their active and rotated paths themselves
  so the working tree stays clean for release `--apply`.
- **Optional diagnostics plugin:** the usage diagnostics and summary moved to a
  repo-local plugin under `tools/diagnostics/` with `npm run build:diagnostics`,
  `npm run test:diagnostics` and `npm run stats -- [path]`. The plugin reports id
  `kiki-diagnostics`, is registered manually by absolute package directory in the
  global `plugins` list, and remains inactive without the explicit
  `diagnostics.enabled: true` opt-in in `.agentic/kiki/config.json` (no hooks, no
  writes, no ledger). The ledger stays fixed at
  `.agentic/kiki/run_ledger.jsonl`, append-only and not configurable. `stats`
  reads existing ledgers regardless of the current collection setting and now
  reads the rotated health log first, then the active file, reporting
  `healthLogStatus` as `ok`, `missing`, `unreadable` or `rotated-copy-only`,
  listing the files read, and printing unknown rather than zero incident counts
  when missing or unreadable. The orchestrator prompt's dispatch-label and
  comparison-marker rules apply only when the project sets `diagnostics.enabled`
  to `true` (read from the project config, no command); the plugin still needs
  registration to collect, and users should remove the key when the plugin is not
  registered.
- **Maintainer release tool:** release preparation and validation now live under
  `tools/release/` and run as `npm run release -- [--apply] [--bump ...]
  [--since <ref>] [--security-exception <reason>]`, with `npm run test:release`
  for the tool's test suite. The tool remains validation-only and never commits,
  tags, pushes or publishes.

### Changed

- **Penpot local MCP rule in bundled `kiki-gui-skill`:** the managed skill adds a
  conditional "Penpot local MCP" paragraph. When a project uses Penpot as a design
  source, the implementer owns installing and starting the local Penpot MCP; before
  installing it, ask the user whether to install the local MCP or use the official
  Penpot MCP; if the local MCP is already installed, always start it before Penpot
  work; and use a start attempt (`penpot-local-mcp`) as the simplest availability
  test. `kiki update` refreshes the managed section of existing installations. The
  implementer prompt is unchanged and does not load the skill. Focused affected
  tests (5 files, 92 tests), build and lint passed; the full suite was not green
  because six tests require the missing `OPENCODE_TEST_BINARY` and one
  `lint-config` timeout passed in isolation. No live-load check is claimed.

- **Release apply and generated `dist/`:** `--apply` still snapshots, writes and
  verifies the four version/changelog source files with rollback, but no longer
  copies, collision-checks or backs up `dist/`. After the source transaction
  succeeds it clears the checkout `dist/` (without following a symlink outside
  the checkout), runs `npm run build`, and verifies exactly one anchored
  `KIKI_VERSION` export in the emitted `dist/cli/config.js` matching the next
  version. Cleanup, build or emitted-version failure is a post-write failure: the
  verified source files stay written, generated `dist/` is never rolled back or
  copied back, and the command rejects without success. `--apply` requires a
  clean working tree including untracked files.

- **`dist/` is no longer versioned:** the package build output and the tools'
  build outputs are generated and Git-ignored. `package.json` gains `pretest`
  and `prepack` hooks running `npm run build`; the package still ships only
  `dist/`. Because the global `kiki` launcher and a checkout-based plugin
  registration execute the checkout's `dist/`, run `npm run build` after a pull,
  merge or clean that removes it.

- **Diagnostics separated from the core:** `src/` no longer parses,
  defaults, validates or scaffolds a `diagnostics` config field and no longer
  dispatches `stats`; an existing project `diagnostics` entry is preserved and
  read only by the optional plugin. Watchdog evaluation and the routing-log
  entry format `{ timestamp, agent, model }` are unchanged, and opted-in records
  keep their previous metadata-only shape. The orchestrator prompt's dispatch
  label and comparison-marker rules are conditional on the project opt-in as
  described above; `kiki update` shows the prompt diff through normal prompt
  refresh.

- **Compact historical permission catalog:** the large literal rule sequence
  table in `src/cli/permission-consolidation.ts` is represented as grouped
  entries per role, preserving per-role membership and generated/custom
  classification; `LAST_V3_TERRITORIES` remains separate.

- **Current README and metadata:** `README.md` is now a current operator guide
  with dated snapshots, stale version/static-routing claims, duplicated rule
  text and eval links removed; it points to the generated workflow and prompts
  as normative rules and links the release and diagnostics tool READMEs and
  `docs/README.md` recovery instructions. `package.json` description and
  keywords now describe OpenCode 2 agent orchestration, native agents, the
  structured workflow, role permissions and the `/kiki` model menu without
  former static-routing/parallel-execution or `ai`/`routing` claims.

### Removed

- `kiki release` and `kiki stats` are no longer core CLI commands; use
  `npm run release -- ...` and `npm run stats -- [path]` instead.
- Earlier project history (specifications, plans, reviews, migrations,
  research, tasks and eval artifacts) was archived in the local annotated tag
  `archive/pre-simplification-2026-12-14` and removed from the active tree;
  recovery is described in `docs/README.md`. Active
  `docs/superpowers/specs/`, `docs/superpowers/plans/` and `.agentic/reviews/`
  remain with `.gitkeep` files.
- Dead project artifacts (the obsolete project agent-update script and the
  static workflow doc under `.opencode/docs/`), plus the obsolete `.gitignore`
  entry for `.agentic/kiki/migration.json`.

## [4.1.0] — 2026-12-14

### Added

- **Bundled `kiki-gui-skill`:** global `kiki install` creates and `kiki update`
  reconciles `<global OpenCode config>/skills/kiki-gui-skill/SKILL.md`; project
  install and project configuration receive no copy. The brainstormer, planner,
  GUI designer and reviewer prompts load the skill for UI work, where its
  canonical rules take precedence over conflicting skill instructions: use
  available local/MCP design sources, actually reuse existing tokens/components/
  approved screens, surface unresolved contradictions, require source-first
  design and explicit approval only for wholly reference-free new screens/states
  when a source exists, and do not allow autonomous shared-design-system changes.
  Kiki owns only the `## Kiki managed design-system rules (v1)` section; custom
  additions are supported before it or under a later literal `##` heading, while
  text inside the section or under a later `#`/Setext heading is refreshed with
  it. Update preserves all other bytes, treats a current file as a no-op, and
  keeps unrecognized same-name content with a `[pending]` fixed-reason report
  instead of overwriting it; `--overwrite-prompts` does not apply. Symlinked or
  otherwise non-regular `skills/`, `kiki-gui-skill/` or `SKILL.md` nodes abort
  install/update before any write rather than being followed, deleted or
  replaced. Updated bytes enter the existing `kiki/backups/<uuid>/` transaction,
  whose rollback can leave empty skill directories. Doctor adds disk-presence
  discovery with `run kiki update` guidance, excludes the skill from Superpowers
  version inference, and does not audit managed-content currency or confirm live
  loading. Kept or custom prompts may lack the new triggers until replaced, and
  discovery follows the normal reload path with no live-load claim. Source
  Tasks 1–4 received PASS_WITH_NOTES and the emission build exited 0, but tests,
  lint, audit, packaging, live install/update and live discovery were not run.

### Changed

- **Task handover, spec review and in-place spec reduction in generated
  prompts:** the orchestrator now hands over the user's task statement and later
  instructions in the user's own words, labels any added context as orchestrator
  context, and adds no requirements, mechanisms or tests in its own name. Before
  each request for spec approval it dispatches a `kiki-reviewer` spec review of
  the current draft unless the user explicitly declines, with the report saved
  to `.agentic/reviews/*` in the main checkout under the existing verdict and
  Reason routing. Approval is requested on the draft itself with every element
  beyond the user's request named, never on a summary that omits checks or
  mechanisms. A narrowing user instruction replaces the affected earlier
  requirements and authorizes cutting the spec; the brainstormer edits the
  current draft in place, removing cut requirements, mechanisms and acceptance
  criteria with no retained history or change notes while preserving untouched
  requirements, security boundaries and version history. The reviewer's
  necessity check now also covers spec reviews, using the handed-over task
  wording as the baseline for a not-yet-approved draft and checking each added
  element against the null/reuse alternative and the smallest sufficient
  change; approval settles goals, not the necessity of technical means, which
  remain checked at plan review. No phase, registry field or counter, schema,
  permission rule, CLI command or dependency changed; the focused tests are
  static wording checks, not a runtime-obedience claim.

- **Role/Location preflight in generated prompts:** the orchestrator now
  determines each artifact's owner and native Location before dispatch, creates
  task worktrees natively, moves its own session there and waits for the
  effective boundary before dispatch. The canonical `.agentic/kiki/TASK_REGISTRY.json`
  stays the single main-owned source and is never copied into a worktree: the
  orchestrator switches its native effective Location back to main before a
  registry write, writes there, and returns to the task worktree before further
  worktree dispatch. Before a reviewer or escalation report, it returns natively
  to main and has the reviewer or escalation — not the orchestrator — inspect
  the target diff read-only and save the report there. Reviewer and escalation
  reports are main-owned even when the reviewed diff is in a task worktree; an
  absolute path, shell `cd` or a path named in the prompt is not a Location, and
  copied config, extra rights or another route do not define one. When native
  worktree creation and the session move are reachable only through Code Mode,
  the only Code Mode exception is exactly one intended native call per Code Mode
  action: first `tools.opencode.worktree_create`, then a separate
  `tools.opencode.session.move` for the orchestrator's own session, with the
  effective boundary awaited before dispatch. Arbitrary JavaScript, search,
  other tools and general Code Mode remain forbidden. No native permissions,
  secret policy or dependencies changed.

- **Verification boundaries in generated prompts and workflow:** the shared
  implementer/GUI-designer handoff and the generated workflow now require a
  builder to preflight the impacted checks and their prerequisites, prefer the
  project's existing checks, and report every check's safe command or tool plus
  a reason — policy denial, missing environment, or not attempted. A blocked or
  not-run check is never presented as success, and a browser-based RED check
  needs equivalent post-fix browser evidence or the work stays incomplete unless
  the user explicitly waives it. Missing safe test configuration is an
  environment `BLOCKED` that names the missing setting and the safe owner action
  only, with no reading, copying, sourcing or printing of env files and no
  ambient database fallback; a user-resolved blocker resumes only on explicit
  user instruction. The reviewer saves its `.agentic/reviews/*` report before
  returning a verdict, and a denied save reports `PERMISSION_BLOCKED: <command>`
  with the intended path and keeps the verdict explicitly provisional instead of
  switching tools or working around it. The orchestrator accepts a verdict only
  with its saved report: a missing report means no completion, no
  `documentation.status` resolution, no historian dispatch and no report
  backfill or synthesis. The same rules are mirrored in the generated workflow.
  No permission rule, secret policy or worktree Location behavior changes.
  Focused tests and the CLI suite passed and the build matched `src` to `dist`;
  the full `npm test` run was not green because six integration tests require an
  unset `OPENCODE_TEST_BINARY`, and no live install, update or rollout was
  performed. Prompt-level wording is tested, not live model obedience.

### Fixed

- **Bounded permission-block recovery:** a `PERMISSION_BLOCKED` report now
  carries the role, effective Location, target and denied call without secret
  content and stops the affected step. An evidenced wrong role or wrong Location
  gets at most one automatic corrective dispatch to the proper existing owner at
  its native Location, without asking the user and without widening rights; a
  real rejection, explicit policy denial, native rejection, or denial in the
  correct role and Location is not automatically rerouted. A user's explicit
  lift of a concrete non-secret block is a new bounded authorization through the
  original native route, not a rules override or duplicate chat confirmation;
  secret protections remain absolute and not user-liftable. The generated
  defaults reach existing installations only through the existing `kiki update`
  prompt refresh, which preserves kept or custom prompt bodies; no live update
  was performed. The final build exited 0; no runtime verification, tests, lint
  or audit was run.
- The orchestrator can dispatch paid comparison runs when the user explicitly
  approves charges for that run.
- The reviewer can use Code Mode for read-only checks, including inspecting
  Penpot designs.

## [4.0.0] — 2026-12-07

### Changed

- **Dependencies:** Node 22 or newer is required. The OpenCode SDK is pinned for
  development and type checking; Kiki no longer installs its dependency tree at
  runtime. Development dependency resolutions use patched versions of
  `cross-spawn`, `tar`, and `ws`.
- **Release validation:** the full test gate has a ten-minute deadline so the
  real OpenCode integration suite can finish under load.

- **`kiki update` refreshes agent prompt bodies:** update now compares all eight
  installed global agent prompt bodies with the current generated default. In a
  TTY it prints a unified diff with three lines of context and asks per
  differing agent to overwrite, keep, or overwrite this and all remaining
  diffs; a transient non-blocking read error is retried after a fixed 10 ms
  wait, and only end of input ends the questions. Without a TTY it prints only
  the file and status, keeps the existing prompt text but still reconciles the
  managed safety sections, and reports the file as pending. The new
  `--overwrite-prompts` flag replaces every differing body without asking in
  both modes, with status-only output. Prompt bodies are global; project paths
  and commands remain in `.agentic/kiki/config.json` and models and permissions
  in OpenCode project config. Permission preflight, backup, verification and
  rollback are unchanged; no version pins or extra state were added. Existing
  installations receive the refreshed prompts on their next `kiki update`.
- **Managed prompt sections update in place:** a single installed managed
  baseline-behavior or permission-request section that differs from the
  generator is now replaced with the current generated section, preserving the
  surrounding custom prompt text. Duplicate managed headings still fail closed.
  This removes the per-change legacy migration requirement for prompt tuning.
- **Web/MCP role scope:** the six technical roles (brainstormer, planner,
  implementer, gui-designer, reviewer, escalation) may use web research and MCP;
  the gui-designer may also use Code Mode for MCP-only tools such as Penpot. The
  orchestrator and historian remain without web, MCP and Code Mode; the
  orchestrator's restrictions bind only the orchestrator, not dispatched roles.
  These are prompt-level behavioral rules; no permission rules are added.
- **Role and outbound permissions:** Kiki roles retain their owned file paths
  and share `/tmp/opencode/**` for scratch. Native outbound asks cover direct
  pushes, `lftp` and selected remote commands. In installer-managed arrays the
  asks follow custom global role rules. The top-level asks also affect
  non-Kiki agents. Automations remain enabled and human-managed.
- **Project worktrees:** project setup defaults native worktrees to `.worktrees`
  and ignores that path when needed, without changing global defaults or moving
  existing worktrees.

### Removed

- **`kiki permissions` CLI:** upgrades withdraw its generated prompt section and
  old generated grants. Previously written project-local grants remain until
  removed from the project's configuration; they are not saved OpenCode approvals.

## [3.2.0] — 2026-11-23

### Added

- **Managed global push ask and secret policy block:** install/update maintains
  one marked top-level `permissions` entry — `ask shell git push *` — and one
  marked top-level `policies` block of 14 statements denying `read` and `edit`
  for `.env*`, `**/.env*`, `**/*secret*`, `**/*credential*`, `**/*.pem`,
  `**/*.key` and `**/id_rsa*`. Both fragments are appended after existing user
  entries; user rules and policy objects are preserved, Kiki's entries are
  recognized on every update, and a changed, duplicated, reordered or partially
  removed fragment stops the update before writes with file, location and
  expected/observed evidence. Policies are checked after all permission rules
  and saved grants and can never allow, so the secret denies bind every agent,
  including against later hand-written grants.
- **Worktree and tool lines in generated prompts:** every generated role prompt
  carries `Die Regeln aus Main gelten auch im Worktree.` and one behavioral tool
  line. The brainstormer and planner may use web research; the orchestrator's
  line forbids web, MCP and Code Mode while limiting delegation to the seven Kiki
  roles; every other role gets no web, MCP, delegation or Code Mode. The binding
  publishing consent line now names `publishing/Deploy-route approval` and
  carries a `Behavioral rule:` prefix. Only the exact previously generated
  consent line is replaced; a user-edited consent paragraph keeps its wording
  and the canonical line is added alongside it.
- **German/English Kiki TUI copy and scoped status footers:** all visible `/kiki`
  menu, dialog, toast and error text now comes from a typed German/English
  dictionary. The language is resolved once at startup from the first non-empty
  `LC_ALL`, `LC_MESSAGES` or `LANG`; `de`/`de_*`/`de-*` selects German, and
  everything else — including unset, `C` and `POSIX` — selects English. There is
  no manual setting or live switching; restart OpenCode to change the locale.
  Agent rows show at most one bare, scope-specific footer at the right:
  `Project` in English or `Projekt` in German for a global assignment that a
  project-local override replaces, and `Global` in both languages for a project
  assignment that inherits the global model, marking the value as inherited from
  the global scope. The footer never stacks, carries no parentheses or
  exclamation mark, and a global row without a project override has none. CLI
  and server logs, identifiers and error names are unchanged.
- **Managed project permission requests (`kiki permissions`):** `list` and
  `check` are read-only and metadata-only — scope, file, agent, index, action,
  resource and effect — with no file writes and no provider/model/prompt
  disclosure; `check` reports duplicate agent keys, legacy baseline mirrors and
  unsafe surviving asks and exits non-zero on conflict. `add` and `remove`
  preview by default and write only with explicit `--apply`, project scope only.
  `add` accepts one literal resource with `--agent` and `--action read|edit`,
  refuses secret, boundary, publishing, redundant and ineffective grants, and
  reuses the existing backup → patch → verify → rollback transaction with
  exact-byte preconditions, JSONC preservation and concurrent-change refusal.
  `remove` deletes only the explicitly selected zero-based `--entry` plus its
  exact action/resource/effect tuple, including user-handwritten project
  entries, recomputes protective masks and secret denials for survivors, keeps
  unrelated rules in order, and refuses stale/changed entries, inherited
  entries and entries still required as mandatory protection. No project
  provenance ledger, consent token or runtime hook is added.
- **Managed permission command rules and role request exception:** all eight
  roles, orchestrator included, get `ask shell kiki permissions add *` and
  `ask shell kiki permissions remove *` after the `shell *` allow. Only the
  literal space wildcard is named; there is no prefix glob. `list` and `check`
  need no own rule because they run under the allowed shell. Every generated
  role prompt ends with one `## Kiki managed permission requests (v1)` fragment
  permitting only an own-role file/directory request through the canonical
  native-ask CLI; it grants no general command rights and retains
  no-self-authorization, no-global/raw-config-edit, no-wrapper and
  terminal-rejection rules. The fragment is delivered by the reviewed generator
  and normal backed-up `kiki update`; the CLI never edits prompts or Markdown.

### Changed

- **Lean 74-entry permission baseline:** the 569-rule, eight-role catalog is
  replaced by 59 per-role lines — `allow shell *`; `ask shell kiki permissions
  add *` and `remove *`; `deny edit *`; the role's own edit territory; a final
  `ask shell git push *` — plus one managed top-level push ask and 14 policy
  statements, 74 entries total. The 18 publishing asks, five force-push denies,
  79 alternate-route rules, eight per-role read allows, worktree mirror rules and
  per-role secret edit tails are retired rather than relocated. Only `git push`
  asks among publishing commands; `git push --force` and other force forms are
  asks, not hard denies. Publishing beyond push, tool routes, Web/MCP/delegation/Code Mode
  and access outside the project are prompt-governed behavioral rules, and the
  worktree probe passed without `.worktrees/**` fallback rules. Existing
  installations receive the lean baseline and prompt lines on the next ordinary
  `kiki update`; no live update or rollout was performed.
- **Single-source global permissions:** install/update persists the lean role
  baselines in global `agents.<id>.permissions`, maintains the two managed
  top-level fragments, verifies everything before stripping Markdown permission
  fields, and preserves existing prompts and models. Known generated defaults —
  recorded history or the fresh baseline — are replaced by exact
  `(action, resource, effect)` identity, even when interleaved with customs;
  the tracked history pins the full 569-generation so retiring defaults disappear
  even from custom-mixed arrays. Unknown custom rules keep allow, ask and deny
  effects in stable encounter order. Comments inside a permissions array that
  would be lost still halt before writing. Init writes project metadata only.
  Kiki-managed project permission additions are bounded file/folder grants with
  protective masks, not shell grants or baseline mirrors; manually edited native
  overrides are not runtime-policed.
- **Removed global permission ownership state:** the ownership module, hash-only
  `kiki/state.json` evidence and drift gate are gone rather than replaced.
  Install/update neither reads, writes nor deletes an existing state file.
  Config backup, re-read verification and rollback remain.
- **Grouped two-line TUI agent rows with full agent IDs:** the scope, agent and
  model selection dialogs use the host's default width (60), subject to the
  terminal's size clamp. Full agent IDs, including the `kiki-` prefix, appear in
  the agent-list headers, dialog titles and toasts; stored IDs and configuration
  keys are unchanged. Each agent is a non-selectable category header whose second
  line shows the current model or the localized OpenCode default, with the
  scope-specific bare footer at the right; only the model line is highlighted and
  a blank line separates the groups. The agent list uses OpenCode's built-in fuzzy
  search over agent name and model, while the model and scope dialogs keep their
  existing search behavior; the project-scope delete-all entry stays an ordinary,
  ungrouped action. Long model names may still clip; no wrapping is provided.

### Removed

- **OC1/V1 migration removed (breaking):** `kiki migrate`, its implementation,
  tests and built artifacts are gone, and V1 configurations are no longer
  imported. `kiki migrate` is no longer a command. Status, doctor and argument
  messages that referenced it now point to manual `agents.<id>.model`
  configuration. No migration marker is written.
- **OC1 legacy residue removed (breaking):** the retired-notice `kiki routing`
  command and the routing.json data layer are gone, including the public exports
  `loadRoutingTable` and the `StaticRoutingTable` type from the package's `.`
  entrypoint. The OC1 marker guard, the singular-agent install/upgrade shim, V1
  permission-map translation and validation, V1 artifact cleanup paths, reset-time
  V1 cleanup, legacy `routing.json` detection in `status`/`doctor`, and the
  `.agentic/config.json` V1 project fallback are removed. The
  `oc1-permission-templates.json` fixture is gone, with its custom config inlined
  into the permission tests. External consumers of the removed exports and users
  of `kiki routing` must adapt; the command now prints usage with exit 1. The
  synthetic-OC1 isolation test was rewritten as a general XDG-default-location
  isolation test with sentinels.

### Fixed

- **Empty watchdog content is not loop evidence:** content-loop detection now
  ignores empty or whitespace-only text and reasoning parts, and a replacement
  with no text clears that part's earlier ring evidence instead of leaving a
  stale hash. Repeated nonempty content is still detected; thresholds, grace
  behavior and permissions are unchanged.

### Security

- **Managed permission write boundary and accepted limits:** the CLI writes only
  project configuration and never global policy, prompts or Markdown. The
  native permission ask is human consent; the CLI validates rule shape only,
  stores no approval and cannot verify visual consent. Managed writes are not
  tamperproofness. Arbitrary manual native edits remain outside
  the guarantee; symlink-target enforcement and wrapper hardening are not
  implemented or claimed, and no native visual-consent or bypass-proof claim is
  made. Accepted residual risks: inherited ASK tuples hand-placed in a project
  tier are accepted wherever they appear (unlike denies), and hand edits can
  still change permission-rule outcomes under last-match, which `check` does not
  report in every case. The managed policy block is stronger: a hand-written
  allow cannot open a secret path, although rewriting the managed block itself
  disables it and makes the next update stop with drift evidence. After a Kiki
  `add`, removing the only grant is refused because it would orphan the trailing
  protective suffix, and recovery from a manually orphaned suffix requires a
  manual edit outside the guarantee; the `add` surface is intentionally limited
  to `read|edit` (other validator-supported forms remain hand-addable); user text
  appended after the managed prompt fragment halts the next update safely, and a
  v1→v2 transition story remains future work. The global update path keeps its
  pre-existing post-write verification without adding an exact pre-write byte
  precondition for concurrent external edits.
- **Verification evidence (2026-11-23):** build and lint exited 0 and
  `git diff --check` was clean. After the migration removal, the native full
  suite ran 916 passed, 2 env-gated opt-in skips
  (`KIKI_RELEASE_TEST_REAL_TSC` and `KIKI_RELEASE_TEST_OC2_REHEARSAL`) and zero
  failures; the worktree probe and policy battery passed at the final generator
  state on OpenCode 2.4.1 (re-verified at release on 2026-11-23). No broader
  full-green claim is made. The matcher/child
  spike remains prior OpenCode 2.3.2 evidence (2/2 tests, 160 role decisions, one
  real implementer child reject/once-approval), not native visual-consent,
  wrapper-hardening, argv-parser or other-child-role proof. `list`/`check`
  zero-write is covered at CLI-test level.
- **Verification evidence (2026-11-23, OC1 residue removal):** build and lint
  exited 0 and `git diff --check` was clean. The native full suite ran 884
  passed, 2 env-gated opt-in skips (`KIKI_RELEASE_TEST_REAL_TSC` and
  `KIKI_RELEASE_TEST_OC2_REHEARSAL`) and zero failures; the change from 916
  reconciles exactly with the 32 removed OC1/V1 residue tests. No broader
  full-green claim is made.
- **Verification evidence (2026-11-23, release re-verification on OpenCode
  2.4.1):** build and lint exited 0 and `git diff --check` was clean. The native
  full suite ran 884 passed, 2 env-gated opt-in skips
  (`KIKI_RELEASE_TEST_REAL_TSC` and `KIKI_RELEASE_TEST_OC2_REHEARSAL`) and zero
  failures against the installed OpenCode 2.4.1, and the policy battery and
  baseline worktree probe passed at the final generator state on 2.4.1. Two
  expectations that pinned 2.3.2 runtime behavior were re-measured before being
  updated: the version pin, and the malformed-command scanner cases, which 2.4.1
  refuses through the headless permission ask (auto-rejected) instead of the
  scanner error path while still executing nothing. The frozen OC2 rehearsal
  stays an env-gated skip. No broader full-green claim is made.

## [3.1.1] — 2026-11-17

### Changed

- **Proportional generated workflow:** generated prompts and the workflow
  template now choose only the configured checks the change actually affects and
  report each check's exact command, scope, exit status and relevant results,
  with failure output in full and a short success summary. Status is stated
  honestly as failed, passed, skipped or not run, and an earlier PASS is cited
  only as an earlier PASS at the named work state, never as fresh evidence.
  Small, low-risk local tasks may run without persistent spec/plan files, a
  separate architect gate or a separate PASS report; normal code diffs and
  semantically relevant prompt diffs get a risk-appropriate final review, while
  pure editorial changes need no separate agent run. Plan re-review, the
  necessity catalog and parallelization checks apply only to substantial
  revisions, additions (dependency, persistence, abstraction or scope growth)
  and actual parallel work; the historian runs only for genuinely stale
  documentation. Pre-change inventory, user-file protection, permission and
  publishing boundaries, loop caps and escalation rules are unchanged. Existing
  installations receive the regenerated prompt bodies on the next ordinary
  `kiki update`; no live update or rollout was performed.
- **Five-gate Kiki release candidate:** the separate `typecheck` gate is removed
  because the build runs the same candidate-owned TypeScript compiler with the
  same `tsconfig.json` and already typechecks the files it emits; tests remain
  excluded. This equivalence is specific to Kiki's configuration. `build`,
  `test`, `lint`, `security` and `invariants` remain, and apply validation, byte
  verification and rollback are unchanged. A prior dry run is an optional
  preview; `--apply` creates and validates its own fresh candidate.

### Removed

- **Mandatory four-check/full-output contract and documentation gate:** the
  generated builder no longer requires all four configured checks with complete
  output, and there is no separate mandatory documentation completion step. The
  release gate type and execution no longer include `typecheck`.

## [3.1.0] — 2026-11-17

### Added

- **Necessity criteria in generated prompts and workflow:** a private
  `NECESSITY_CRITERIA` block is interpolated exactly once into the brainstormer,
  reviewer and workflow generators under both default and custom path configs,
  and the planner prompt gains in-boundary technical-ownership guidance.
  Proportionally to the change, reviewers judge existing capabilities and
  sources with bounded, observed probes for negative claims, the
  do-nothing/reuse alternative, the real tradeoff for duplicate persistence,
  dependencies or abstractions, unique value and coupling cost from existing
  spec/plan/code substance — no mandatory Necessity section, record, per-field
  catalog, waiver format or extra review phase. Scrutiny is cumulative: plan
  review reassesses the spec with the plan's new evidence, and code review
  rechecks plan and spec adequacy in light of implementation evidence, reusing
  evidence rather than repeating the analysis. A `FAIL`'s Reason follows the
  flaw's root cause through the existing `spec`/`plan`/`implementation` routing,
  caps and downgrade rule. The reviewer may reject a technically implementable
  but concretely evidenced unnecessary, duplicative, insecure or
  disproportionately complex choice despite a written rationale or prior
  approval; product goals, informed explicit user decisions, existing
  severity/downgrade rules and the no-taste-veto limit still apply.
  Orchestrator, implementer, gui-designer, escalation and historian prompts,
  permission arrays, frontmatter, exported types, the workflow registry schema
  and Superpowers remain unchanged. Static prompt and
  install/update delivery tests cover the wording; prompt-level guidance does
  not prove live model obedience, and no measured quality, savings or
  equivalence is claimed. Existing installations receive the regenerated
  prompt bodies on the next ordinary `kiki update`; no live install, update or
  rollout was performed with this change.
- **Opt-in lightweight usage diagnostics:** one metadata-only ledger
  (`.agentic/kiki/run_ledger.jsonl`, off by default) records declared dispatch
  task/kind/optional comparison group and observed child-session status,
  durations, retries and five token counters; `kiki stats [path]` summarizes
  declared invocations, observed sessions, watchdog incidents joined by session
  ID and current registry reference paths without a model call. No prompts,
  diffs, source or transcripts are stored. Declared counts and observed session
  tokens stay unjoined because no verified dispatch-to-child binding exists, so
  task/comparison token attribution is unknown. The ledger is append-only and
  has no rotation. Manual comparisons remain an explicitly requested
  orchestrator-delegated workflow in fresh separate worktrees at one starting
  revision under ordinary permissions; worktrees are not sandboxes and no
  quality, savings or equivalence is claimed. No measured savings are claimed.
- **Bounded loop controls and review governance in generated agent prompts:**
  the reviewer reports exactly one of `PASS`, `PASS_WITH_NOTES` or `FAIL`, with
  `Reason` (`implementation` | `plan` | `spec` | `user-decision` |
  `environment/permission`), `Severity` (`critical` | `major` | `minor`) and
  `Evidence` per blocking item; minor or incomplete-evidence items downgrade to
  non-blocking notes, which go to the review document and phase prose rather
  than `reviewNotes`. An implementation FAIL earns one fix round, a plan FAIL
  returns to the planner and must re-pass review, spec and user-decision FAILs
  stop for the user, and environment/permission FAILs are terminal. A second
  failure is classified user-only versus technical before escalation, which is
  limited to one technical-deadlock diagnosis per task with five possible
  recommendations (Fix with guidance, Rewrite plan, Rewrite spec, Split,
  Stop-needs-user). Prompt-level caps are one dispatch retry, two review rounds,
  one escalation, and stop on the same failure twice; retries and fix rounds
  increment the existing `failures` field, review rounds stay in phase prose,
  and the watchdog remains the wall-clock backstop. The token/wall-clock budget
  engine remains deferred.
- **Fixed guardrail block in all eight generated agent prompts:** the three
  default guardrails plus their stop-and-report rule appear verbatim exactly
  once per prompt; the reviewer reads the active project's
  `.agentic/kiki/alignment.json` fresh in every review to catch custom rules,
  and a violation is critical (implementation, or spec when demanded). The
  block is a constant, not per-project generation; dynamic injection is
  deferred.
- **Builder evidence handoff and explicit blocking:** implementer and
  gui-designer run the configured build/test/lint/security commands, record
  exact command output, and report `BLOCKED` with `Blocker:`, `Tried:` and
  `Need:` instead of silently retrying or working around a blocker. The
  reviewer judges the diff and recorded evidence without rerunning checks, and
  the orchestrator runs no project checks.
- **Loop-control and delivery regression tests:** static assertions cover
  verdict/report fields, routing, caps, escalation, builder handoff, guardrails,
  alignment checks and plan ownership (R1–R13, R15, R16); sandbox install/update
  tests assert the delivered prompt bodies and preserved native settings.
- **Publishing-gated generated agent permissions:** all eight roles, including
  the orchestrator, get `allow shell *` first so routine local work runs without
  prompts. After it come 18 `ask` rules for publishing and remote-changing
  commands — `git push*`, `gh pr merge*`, `gh release*`, `gh workflow run*`,
  `scalingo *deploy*`, `railway up*`, `railway deploy*`, `ssh*`, `sftp*`, `scp*`,
  `rsync*`, `lftp*`, `ftp*`, `curl*`, `wget*`, `npm publish*`, `yarn publish*`
  and `pnpm publish*` — and five force-push `deny` rules last. Obsolete legacy
  exact shell allows were removed as subsumed by the wildcard; configured
  build/test/lint/security values are no longer separate grants. Force-push
  matching is unit-tested only; runtime matching is not probed by that coverage.
  The corrected scope was approved and applied on 2026-11-13, replacing an
  earlier blanket ask-first draft that made routine local work impractical. The
  user-authorized local migration applied V2 permissions to `opencode.jsonc` and
  removed temporary exact-path edit grants while preserving the permanent SDD
  workspace grants; `kiki update` refreshed the active global prompts.
- **Alternate-route rules for all eight roles:** Code Mode `execute` denied for
  every role including the orchestrator, `webfetch`/`websearch` allowed only for
  the brainstormer and planner, `skill` allowed, delegation denied except the
  orchestrator's seven named Kiki subagents, and arbitrary MCP server tools
  closed with a generic `*_*` action deny. No blanket external-directory
  re-allow is added: only the four roles with pre-existing narrow `/tmp/**` and
  `tmp/**` grants keep them after that deny, and the other four stay denied.
  Applied to the live project configuration with the V2 permission migration.
- **Blocked-operation and watchdog behavior:** every generated prompt instructs
  agents not to circumvent publishing-route approval via scripts, wrappers,
  alternate tools, APIs or delegation, to request approval for the intended
  publishing operation, and — if approval is rejected — to report
  `PERMISSION_BLOCKED: <command>` and stop instead of retrying or working around
  it; the watchdog tracks pending permission requests per child and pauses stuck
  evaluation while an approval is pending. Covered by fake-clock tests. Real TUI
  long waits (300,000 ms / 3,600,000 ms), reconnect/reload pending state and
  model obedience remain PENDING.
- **Doctor advisories and approval reminders:** `kiki doctor` now warns
  (advisory, non-failing) about wildcard or compound configured command shapes
  and about npm default commands in a non-Node project, and prints informational
  approval reminders: answer `once` for remote-changing operations, `Always`
  saves a grant that later runs without asking, auto-accept answers every
  pending request, and these notices are not a sandbox. Wildcard/compound
  configured values, network-client or interpreter heads, and values containing
  shell metacharacters remain doctor warning targets, but they no longer control
  execution: `allow shell *` covers routine local commands, and only the 18
  publishing patterns ask. Doctor never executes a configured command or scans
  the approval database.

### Changed

- **Reviewer, orchestrator, escalation and workflow prompt contracts
  replaced:** binary `PASS`/`FAIL` became the three-verdict report above;
  unconditional twice-failed escalation became reason-based routing with a
  user-only checkpoint; escalation now receives both review reports, the diff
  and recorded evidence, may reproduce in the tree or a `/tmp/opencode` scratch
  copy, and writes only one report plus an optional unapplied patch under
  `.agentic/reviews/*`, with no source edits, publishing, remote writes or
  permission changes (prompt-level restrictions). Plans remain machine-owned
  only within an unchanged user-approved spec.
- **Agent prompt bodies changed for existing installations:** the new prompts
  and guardrail block ship in the generated templates and are picked up by the
  next `kiki update`. No commit, global install, real `kiki update`, or rollout
  was performed with this change.
- **Verification and enforcement limits:** enforcement is prompt-level, not a
  sandbox; the permission arrays and watchdog remain the mechanical backstops.
  Static tests prove the prompt wording is present, not that a model obeys it,
  and the behavioral outcomes remain observe-in-use. In this change's final
  verification run, with `OPENCODE_TEST_BINARY` set, the serial full suite
  reported 46 files passed and 2 skipped, 682 tests passed, 2 skipped and 0
  failed; `npm run build`, `npm run lint` and `npx tsc --noEmit` all exited 0,
  and the 2 skips are by-design opt-in release tests. The four integration
  failures seen in an earlier run occur only when that prerequisite is unset
  and are unrelated to this change. `npm audit` reported 32 pre-existing
  moderate findings with no dependency changes.
- **Corrected shell scope (2026-11-13):** the earlier blanket `shell *` → `ask`
  generated policy was too broad and made routine local work impractical. It was
  replaced by `allow shell *` plus 18 publishing/remote-changing asks and five
  force-push denies, together with the no-circumvention prompt line. Read/file
  denies, edit scopes and execute/MCP/webfetch/websearch/skill/subagent/
  external-directory rules are unchanged. The live `opencode.jsonc` was updated
  to the corrected scope and `kiki update` refreshed all eight active global
  prompts. The command gates protect known publishing routes only; they are not
  an adversarial sandbox, and allowed local scripts can still perform network
  actions.
- **Runtime state is local-only (repository maintenance):**
  `.agentic/kiki/routing_log.jsonl`, `.agentic/kiki/health_log.jsonl` and
  `.agentic/kiki/migration.json` are Git-ignored. The previously tracked routing
  log is removed from the index while the existing local file is kept. No
  runtime format, retention or behavior changed.
- **Project watchdog threshold:** this repository's `.agentic/kiki/config.json`
  sets `health.stuckThresholdMs` to 600000 ms (10 minutes) for all child
  sessions in the project. This is project configuration only; the generated
  default remains 5 minutes.

### Security

- **Local V2 policy applied and corrected:** following user approval, the live
  project `opencode.jsonc` uses native V2 permission arrays with the corrected
  shell scope (routine local allow, 18 publishing asks, five force-push denies).
  Earlier, under the ask-first draft, the user confirmed a root-visible
  permission prompt for an orchestrator-dispatched implementer's harmless
  `printf` command; it returned the expected output and the selected approval
  option was not recorded. That historical observation is manual evidence of the
  subagent ask path, not a complete live-policy certification. Direct
  orchestrator gate verification, TUI rejection/Always/auto-accept and remaining
  wait/reconnect checks are pending. Focused permission/migration/install/doctor
  tests passed 62/62 and the full suite with real OpenCode 2.2.7 passed 659,
  skipped 2, failed 0; build/tsc/lint were clean.
- **Approval is conditional, not a boundary:** saved `Always` grants
  (project-scoped command prefixes) and auto-accept bypass later asks. Kiki does
  not detect or enforce around them; this is mistake protection, not a sandbox,
  and approving a publish means "make it live", not that the code is safe.
  Automated evidence is on OpenCode 2.2.7 only. TUI `Always`/auto-accept, real
  long waits (300,000 ms / 3,600,000 ms) and saved-grant inventory remain
  PENDING. Alternate-route enforcement was measured in Task 3; the task registry
  subsequently records a passing route suite after final `external_directory`
  narrowing on OpenCode 2.2.7.

## [3.0.1] — 2026-11-11

### Fixed
- **Standard OpenCode config directory:** OpenCode 1 and OpenCode 2 both use
  `~/.config/opencode`, so Kiki no longer treats the presence of
  `opencode.json(c)` there as proof of a V1 Kiki installation. The guard now
  keys only on V1-specific Kiki files (`plugins/kiki.*`, `kiki/tui.js`,
  `kiki/prompts/`); a generic `tui.json(c)` is no longer a marker.
  `kiki install`/`update` may back up and remove stale artifacts in the
  standard directory. No wrapper or XDG overrides are required.
- **No OpenCode binary version gate:** `kiki doctor` no longer probes
  `opencode --version` or warns when the installed OpenCode is newer than
  `2.2.6`. Kiki targets OpenCode V2; `2.2.6` remains the validated baseline,
  not a runtime requirement.

## [3.0.0] — 2026-11-10

### Added
- **Kiki 3.0.0 OC2-only port:** support for OpenCode exactly 2.2.6 with the exact runtime dependency `@opencode/plugin@2.2.6`; package exports `./server`, `./tui` and `.`.
- **Native OC2 agent files:** eight Kiki agent Markdown definitions with `mode`, ordered `permissions` rules and package-style server/TUI registration. `experimental.subagent_depth` remains `1` in the isolated machine configuration.
- **Fail-closed OC1 migration:** `kiki migrate [--from <sanitized-dir>] [--project <path>] [--force]` translates OC1 models/permissions into native `agents.<id>.model` objects and ordered rule arrays. The source is read-only; credential-bearing sources are refused; per-agent rejections are reported; successful runs write a marker and `--force` creates a fresh backup.
- **Parallel OC1/OC2 runbook and acceptance evidence:** user-operated wrapper/root isolation, rollback guidance, and separate ACTUAL_V3_VALIDATION, RELEASE_REHEARSAL and FUTURE_RELEASE_AUTHORIZATION status reporting.
- **Task 13 final acceptance evidence:** actual final-snapshot tarball `952be150…` (input manifest `74bccc17…`, dist `f0da220c…`, pack manifest `14005d97…`), 24/24 required real-binary tests with zero skips, 632-pass/2-by-design-skip full suite, fresh audit 0 high/critical/32 moderate with no exception, and a PASS synthetic 2.4.0→3.0.0 release rehearsal with no apply.

### Changed
- **Configuration format:** V2 native `agents.<id>.model` objects, ordered `permissions` arrays, and `plugins` lists replace V1 `agent`/`permission`/`plugin` shapes. Kiki never writes top-level `permissions`.
- **Install/update ownership:** `kiki install`/`kiki update` write Kiki-owned native agent Markdown files and back up existing targets before writing. User models and existing frontmatter permissions are preserved. Regenerating the Kiki-owned prompt body is the V1-equivalent baseline; preserving user edits to those global bodies would be a separate post-switch ownership change, not a migration blocker.
- **Routing:** `kiki routing` is retired and prints a read-only migration notice; models are configured only in native OpenCode configuration.
- **Parallel wrappers:** the isolated OC2 wrapper sets `OPENCODE_CONFIG_DIR` plus all four XDG roots; `opencode` targets OC2 and `opencode-v1` targets the retained OC1 binary. The frozen V1 TUI loader target stays detached from the moving development checkout.

### Removed
- **OC1 plugin runtime:** the generated V1 plugin source, OC1 compatibility adapter and `globalThis` dedup shim are retired for the OC2 package plugin.
- **V1 config keys and model seeding:** fresh setup writes no model values and does not use `.agentic/kiki/config.json` as a model source.

### Security
- **Fresh audit completed:** the 2026-11-04 exception for the retired `@opencode-ai/plugin@1.18.35` graph does not apply to Kiki 3.0.0. The final audit of the actual `@opencode/plugin@2.2.6` graph reported 0 high, 0 critical, 32 moderate, 0 low and 0 info across 454 dependencies, with no exception supplied. The moderate findings are non-blocking under the existing gate policy. The user accepted 3.0.0 and authorized commit, release and push on 2026-11-10.
- Credential handling remains metadata-only; Kiki does not read, copy or print `.env`, `auth.json` or provider credentials. Provider login is user-owned.

## [2.4.0] — 2026-11-09
### Added
- support role-scoped permissions in project worktrees

## [2.3.0] — 2026-11-04

### Added
- **Release security exception:** `kiki release --security-exception <reason>` requires a non-empty reason and changes only the high/critical block decision when the audit produced complete evidence. The audit still runs and all counts are still reported; low/moderate behavior and no-flag output remain unchanged. INCOMPLETE audits (unavailable, malformed or subprocess failure) still fail closed and can never be excepted. An excepted result reports `security: passed with approved exception (N high, M critical; reason: …)`, never a clean pass, with the reason in the gate line, report header and manual-next-steps block. Motivated by 4 high advisories in the `@opencode-ai/plugin` type-only import graph (accepted 2026-11-04).
- **Safe local release preparation (`kiki release`):** dry-run by default, with `--apply`, `--bump auto|major|minor|patch`, `--since <ref>` and help. A tracked-only candidate is built outside the checkout with byte-copied dependencies; build, Vitest, source typecheck, source lint, full-tree `npm audit` and release invariants run only in that candidate. Includes deterministic changelog generation and validation, exact-version baseline discovery with `--since` fallback, dist collision refusal, backup/rollback and full post-apply byte verification. It never commits, tags, pushes, publishes or runs remote release actions.
- **Doctor skill observations:** required skills are discovered across project, user, XDG config and the nested superpowers package-cache layout. Missing skills, name drift and duplicate copies are reported; the observed superpowers version is compared with the tested `7.0.1` observation without a support floor. All skill findings are warnings/info and never change the exit code; doctor states that it verifies disk presence only.
- **Source-only lint foundation:** `npm run lint` runs flat-config ESLint on `src/**/*.ts`; source typecheck remains a separate `tsc --noEmit` gate, and tests remain covered by Vitest. Development/lint requires Node `^20.19.0 || ^22.13.0 || >=24` (minimum 20.19.0, Node 21/23 excluded) due to the transitive graph; runtime `engines.node` remains `>=18.0.0`.

### Changed
- **Model-slot retirement:** init asks no model questions and no Kiki path seeds model values; fresh installs inherit OpenCode defaults. Existing agent model values and permissions remain preserved by install/update/migrate. Legacy `models` sections are tolerated, ignored on load, never rewritten and reported informationally by doctor; install/update print the `/kiki` model-selection hint.
- **Doctor model reporting:** agent model presence is informational, showing the resolved model or inherited OpenCode default (set via `/kiki`); a fresh install with no configured models no longer fails.

## [2.2.0] — 2026-11-03

### Changed
- **Global-only installation:** Kiki agents now use native OpenCode JSON configuration with global prompt files and one global plugin. `kiki update` refreshes the global installation while preserving approved permissions, model choices, unrelated OpenCode settings and all project files. Project init creates metadata and JSON agent settings instead of local runtime copies.
- **Native model selection:** configure `agent.<name>.model` in global/project OpenCode configuration. `kiki routing` now prints a read-only retirement notice; doctor/status use native JSON configuration.

### Added
- **Native `/kiki` menu:** select global model changes (default) or project-specific changes, choose a Kiki agent, then search OpenCode's available models in a native dialog. Saves only the chosen model in OpenCode JSON/JSONC, preserving permissions and comments; reports existing project overrides. Installed globally through a separate TUI loader, with real OpenCode 1.18.35 terminal integration coverage.
- **Local model reset via `/kiki`:** in the project scope, an agent with a local override offers "Globales Modell (<model>) verwenden" to delete just that local `model` key, and the agent list offers "Alle lokalen Modell-Zuordnungen löschen" (with confirmation) to remove all local Kiki model overrides across every project config tier; global models apply again after an OpenCode restart. No delete is offered in the global scope.
- **No implicit local model values:** `kiki init --project` writes local `agent.<name>.model` keys only for explicit non-default choices, and `.agentic/kiki/config.json` now persists only non-default model preferences, so built-in default changes cannot leak into project configs later. Local model values added via `/kiki` or file edits are always preserved by init/update/migrate.
- `kiki migrate --project <path>` extracts old agent permissions/models, imports legacy routing selections, backs up originals and removes redundant local agents/plugins. Global updates similarly migrate old global Markdown agents.
- `kiki reset --project <path>` resets Kiki agent overrides to global defaults while preserving unrelated configuration, tasks, reviews and project metadata.
- Global/project configuration edits preserve JSONC comments; help and invalid installation/update arguments do not write files. Integration coverage verifies global prompts with local rights/models against OpenCode using an isolated home directory.

- Subagent watchdog in the generated OpenCode plugin: automatically detects hung subagent sessions (no message parts or token growth for `health.stuckThresholdMs`, default 5 min), output/tool loops (3 identical repetitions), and sessions exceeding `health.absoluteMaxMs` (default 60 min), then aborts them so the orchestrator's retry/escalation flow resumes without manual intervention. Incidents are logged to `.agentic/kiki/health_log.jsonl`. Configurable via the new `health` section in `.agentic/kiki/config.json`.
- **Plugin deduplication fallback:** dedup-aware copies share ownership through `globalThis[Symbol.for('kiki.plugin')]` keyed by project root. First-loaded wins; later copies yield and diagnose version differences. Pre-dedup copies must be removed using project migration; normal operation now uses one global plugin.
- **Release checklist:** `KIKI_VERSION` in `src/cli/config.ts` (baked into the generated plugin as `KIKI_PLUGIN_VERSION`) must be updated alongside `package.json` on every release. A unit test asserts they match at test time.

## [2.1.0] — 2026-06-23

### Added
- **Security command** (`commands.security`) — default `npm audit`, configurable per project, validated by `kiki doctor`
- **Rollback safety** in implementer template — records pre-implementation state and safely reverts tracked changes and newly created untracked files without touching existing user files
- **Implementation Summary** in implementer template — short handoff summary for reviewer and historian
- **Reviewer verdict format** — `PASS/FAIL` with numbered blockers instead of verbose prose reviews

### Changed
- **Reduced token consumption** — agent prompts streamlined by removing redundant footers and compressing instructions (approx. 21% fewer characters in agent templates)
- **Init wizard** now asks for security command alongside build, test, and lint
- **Doctor** validates `commands.lint` and `commands.security`

## [2.0.0] — 2026-06-18

### Added
- **Interactive setup wizard** (`kiki init`) — asks about paths, models, changelog, decisions, knowledge base, build commands
- **Config-driven scaffolding** — all agent templates are generated from `.agentic/config.json` paths and models
- **Paths configuration** — `source`, `tests`, `docs`, `superpowers`, `changelog`, `readme`, `decisions`, `knowledge`, `taskRegistry`
- **Models configuration** — `standard` and `critical` model settings
- **`kiki doctor`** — validates config, paths, models, routing, agent files, and orchestrator safety
- **Explicit read/write permissions** for all subagents (brainstormer, planner, implementer, reviewer, historian)
- **Parallel task execution** with wave-based dispatch
- **Per-task metadata** — `risk`, `parallel`, `depends_on` fields in planner templates
- **Reviewer parallelization validation** — checks circular dependencies, file conflicts, dependency chains
- **Auto-build on install** — `prepare` script runs `tsc` during `npm install`

### Changed
- **Installation** — now works directly from GitHub: `npm install -g github:luxuxorg/kiki`
- **Agent templates** — regenerated from config instead of hardcoded strings
- **Historian** — now manages decisions and knowledge base if configured
- **Orchestrator** — no `permission:` blocks (OpenCode crash prevention for `mode: primary`)
- **Reviewer bash permissions** — restricted to `git diff*`/`git log*` only
- **Plugin** — self-contained with zero external dependencies

### Removed
- **prepublishOnly** script — was causing race conditions during GitHub install
- **dist/ from git tracking** — built automatically on install via `prepare`
- **Benchmark-cache and pricing modules** — simplified to static routing only

## [1.0.0] — 2026-06-12

### Added
- Initial release with 7 subagents (orchestrator, brainstormer, planner, implementer, reviewer, escalation, historian)
- Static routing table with skill+domain+risk model selection
- Smart-merge update command
- Verification command for TBDs/TODOs
- Self-contained OpenCode plugin
