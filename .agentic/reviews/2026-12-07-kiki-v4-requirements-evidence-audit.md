# Audit: Kiki v4 — Requirements and Evidence after the Noema worktree incident

- **Audited artifact:** Kiki v4 at `main` `769768e` (`origin/main` identical), release tag
  `v4.0.0` → `88dfee0` (annotated tag, verified with `git rev-parse v4.0.0^{commit}`).
  Range `88dfee0..HEAD` = two commits (`f65cc55`, `769768e`, 13 files).
- **Comparison targets:** local approved spec
  `docs/superpowers/specs/2026-12-04-kiki-v4-boundaries-and-oc2-alignment-design.md`
  (Rev. 4, FREIGEGEBEN) and Plan A `docs/superpowers/plans/2026-12-04-kiki-v4-boundaries.md`
  (both untracked in `main`, see N3); Noema postmortem
  `/home/lutz/lprojekte/noema/docs/operations/2026-12-07-kiki-worktree-permissions-postmortem.md`.
- **Type:** independent, read-only requirements/evidence audit. Not a review of a proposed
  implementation diff.
- **Not done:** no build/test/lint rerun; no live configuration change; no publishing; no
  exploit or bypass reproduction; no agent dispatch; no edits to plan, spec or registry.
- **Disclosures (read-only accesses beyond the Kiki checkout):**
  1. Metadata query on OpenCode's local session registry
     (`~/.local/share/opencode/opencode.db`, table `session_v2`: id, parent_id, agent,
     directory, timestamps only; no titles, messages or content) to establish in which
     Location the Noema sessions were rooted.
  2. Structural parse of `~/.config/opencode/opencode.jsonc` (rule counts and patterns per
     Kiki agent only; no credentials read or printed).
  3. The builder's isolated probe outputs under `/tmp/opencode/kiki-PYN07G/`
     (`report.json`, `report2.json`, `matrix.out`, `matrix2.out`) were read, not re-run.
- **Alignment:** `.agentic/kiki/alignment.json` read fresh (3 guardrails: no hardcoded
  secrets, parameterized queries, no stack traces in API responses). Kiki v4 touches none of
  them; no guardrail violation. OWASP/SOC 2 are project context only.

## Verdict: FAIL

**Basis:** Spec Rev. 4 and Plan A were compared against the delivered code, tests, README,
CHANGELOG, the live global installation, the Noema project state, the real Noema session
metadata, the builder's isolated probes on OpenCode 2.4.5 and the OpenCode documentation.
Two items with complete evidence block:

- the spec defines native Locations and handoffs only for builders and for the review
  report; it leaves the historian (and planner/brainstormer/escalation) without a Location
  rule and gives the sentence „Die Regeln aus Main gelten auch im Worktree.“ no mechanical
  meaning. This is the direct cause of the Noema incident (B1);
- Plan A proves the worktree Location for the implementer only; reviewer and historian are
  tested from the main Location only, so the spec's own acceptance criterion 7 and Review
  Focus 3 are only partly evidenced — and the uncovered case is exactly the incident (B2).

What is **not** claimed: v4's role arrays, outbound asks, prompt refresh and the
`kiki init` worktree default are not broken. They are implemented and covered as far as the
tests show (details in §2). Plans B/C and the spec's explicit non-goals are not gaps.

### B1 — Reason `spec`, Severity `major`: no Location/handoff model for non-builder roles; the worktree sentence has no mechanical basis

- **Faulty passages (spec):**
  - L93–97: „**Worktrees liegen im Projekt.** … Worktrees behalten die Rollengrenzen des
    Hauptprojekts; es gibt keine pauschale `.worktrees/**`-Freigabe.“
  - L98–100: „**Worktrees werden nativ angelegt** (`opencode run --worktree`,
    `tools.opencode.worktree_create`).“
  - L101–103: „**Review findet im Haupt-Checkout statt.** … So landet der Bericht in
    `.agentic/reviews/**` des Projekts, nicht in einem Worktree.“
  - The role table L84–89 lists file territories only. Nowhere does the spec say in which
    Location the historian, planner, brainstormer or escalation run when the implementation
    lives in a worktree, nor how a dispatched child gets into the worktree Location.
- **Faulty passage (prompt):** `src/cli/config.ts:286`
  `WORKTREE_BEHAVIOR_SENTENCE = 'Die Regeln aus Main gelten auch im Worktree.'` and L311
  `'Create worktrees through OpenCode. Write project review reports in the main checkout.'`
  — emitted into every role (`baselineBehaviorSection`, L304–313). The historian template
  (L773–795) carries no Location guidance of its own. README L334–336 calls the sentence
  „a behavioral reminder“, i.e. it has no mechanical definition.
- **Why no implementation can satisfy it:** mechanically, a session loads global rules plus
  the project files of **its own directory chain**, and a dispatched child inherits the
  parent's Location. Evidence:
  - Builder probes (OpenCode 2.4.5, isolated fixtures): `S3.config-sources-by-location` —
    main loads `<main>/opencode.jsonc`, the worktree loads `<worktree>/opencode.jsonc`;
    `S3.worktree-config-on-create`: `hasDesignAllow: false, mainHasDesignAllow: true`;
    `S5.session-created-events` / `S5.dispatched-child`: child
    `location.directory = <project>` (parent's Location), edit of the worktree file →
    `{"type":"permission.rejected","message":"Permission denied: edit"}`;
    `S5b.dispatched-child.relative`: relative edit lands in main
    (`mainDesign: "child-relative-main"`, worktree unchanged).
  - OpenCode config documentation: „OpenCode searches from the current directory to the
    filesystem root.“; permissions documentation: `read` = „Location-relative internal path
    or canonical absolute external path“, patterns „match the entire normalized path“.
  - Real Noema sessions (session registry, metadata only): the three `kiki-historian` child
    sessions of orchestrator `ses_dd46af308ffe4x…` (created 11:23:11Z, 12:14:57Z, 12:18:25Z,
    matching Noema's `run_ledger.jsonl` dispatch records for `public_access_web_migration`)
    all have `directory = /home/lutz/lprojekte/noema`. The `kiki-gui-designer` child
    (10:56:12Z) has `directory = …/worktree/f69f59/public-access-screens-migration`.
- **Consequence:** a historian dispatched from the main checkout cannot edit any file of a
  native worktree with the file tools — not with the base territory, not with a grant in the
  worktree's `opencode.json` (not in its config chain), not with a relative pattern (cannot
  match the absolute path). This is the unresolved point D of the postmortem (L70–83) and
  its open questions 1–3 (L123–128). The spec review U4 asked the Location question only for
  the reviewer; neither plan review raised it for other roles.

### B2 — Reason `plan`, Severity `major`: worktree-Location evidence covers the implementer only

- **Plan passages:** L25 „Roles keep their file scopes from the main checkout and from a
  native worktree (Tasks 1–3).“; L81 „… test the Implementer from both main-checkout and
  worktree Locations. … Check that the Reviewer writes to `.agentic/reviews/` in the main
  checkout.“; L52 „Native sessions already rooted in the worktree use ordinary
  project-relative rules.“
- **Spec criterion 7 (L291):** „Arbeit in einem Worktree unter `.worktrees` gelingt ohne
  Grant.“ — stated for work, not for one role.
- **Delivered tests:**
  - `tests/integration/oc2-baseline-worktree.test.ts:86–135` and `142–215`: only
    `generateAgentPermissions()['kiki-implementer']` (L108) is exercised from a worktree-rooted
    session and from the main checkout.
  - `tests/integration/oc2-security-boundaries.test.ts:875–892`: `kiki-implementer`,
    `kiki-reviewer` and `kiki-historian` are exercised with paths relative to
    `fixture.project` — the main Location only. No reviewer, historian, planner or
    brainstormer case exists from a worktree Location; no root-level document such as
    Noema's `DESIGN.md` is in any historian case.
- **Why it blocks:** the plan's own Review Focus 3 and the spec's criterion 7 are claimed
  for roles but evidenced for one. The missing case is the one that failed in Noema.
  A test run is not repeated here; the gap is the absence of the case, visible in the
  test source.

## 1. Incident reconstruction (Noema, task `public_access_web_migration`)

| # | Finding | Status | Evidence |
|---|---|---|---|
| F1 | Noema is not upgraded to v4 worktree placement. `opencode.json` has no `worktree` key at `HEAD` `e74b79b` and in the working copy (top-level keys `$schema`, `agents`; working copy adds `mcp`). Native worktrees therefore go to the default `~/.local/share/opencode/worktree/f69f59/…` | Verified | `git show HEAD:opencode.json` / structural parse; OpenCode config docs: „Without this setting, creation uses the server's data directory under `worktree/<first-six-project-ID-characters>`“; `git worktree list` in Noema: 2 native external, 5 in-project |
| F2 | The live global config carries the v4 arrays for all eight roles (`deny edit *` at index 1, `/tmp/opencode/**` grants, 15 outbound asks last, no `kiki permissions` asks; historian `docs/**`, `README*`, `CHANGELOG*`, deny `docs/superpowers/**`) | Verified | `~/.config/opencode/opencode.jsonc` (mtime 2026-12-07 11:28), structural parse; matches `src/cli/config.ts:205–250` |
| F3 | The historian's base territory does not include a root-level `DESIGN.md` (postmortem cause A) | Verified | `src/cli/config.ts:245–248`; postmortem line references `231–242`, `245–248`, `286` match `main` `769768e` |
| F4 | Hand-added project grants existed only uncommitted in the main checkout (postmortem cause A) | Verified | Noema main `git diff -- opencode.json`: historian +5 (`AGENTS.md`, `.worktree/voice-concierge/docs/**`, two absolute paths of `public-penpot-ui-revision`, `DESIGN.md`), implementer +3 (`cron.json`, `.agentic/reviews/2026-11-25-guardian-evaluate-latency-measurement.md`, absolute `…/public-penpot-ui-revision/**`), plus `mcp.servers.penpot` |
| F5 | All three historian sessions ran in the main Location; only the GUI designer's child ran in the worktree Location; reviewers, planner, brainstormer ran in main | Verified | Session registry metadata (see B1); Noema `run_ledger.jsonl` |
| F6 | From the main Location a worktree file cannot be edited by the file tools; a relative edit lands in main; the worktree's own config is not loaded there | Verified (isolated probes) | Builder probes `S1`, `S1b`, `S5`, `S5b`, `S3` in `/tmp/opencode/kiki-PYN07G/` |
| F7 | In the target Location the relative edit succeeds once the grant is part of the worktree's own config (fresh process) | Verified (isolated probes) | Builder probes `S2`, `S3.target-location.relative.worktree-config-with-allow`; limit: each probe used a fresh `opencode run --standalone` process |
| D | Postmortem point D („Ablehnung nach dem Eintrag der Freigabe“) | **Resolved by F5/F6** | The step-6 grants went into the worktree's `opencode.json`; the step-7 historian session was rooted in main, so that file was not in its config chain and the relative pattern `DESIGN.md` could not match the absolute worktree path. Hypothesis „globale Regel `edit *` überschreibt“ is contradicted by the documented order (project agent rules are appended after global rules; OpenCode permissions docs „Agent rules are appended after global rules“; Dec 4 review Q11). Hypothesis „Konfiguration wird je Location zwischengespeichert“ is not needed to explain the denial and stays untested for long-lived servers (builder note: „Long-lived reload not tested“) |

Postmortem questions 4 and 5 (L129–133) remain open by design gap, not by misunderstanding:

- **Owner orders an operation the role's territory denies:** the orchestrator prompt has no
  branch for this. `src/cli/config.ts:538–544` routes „Another role owns the artifact →
  route to that role“ and „Native approval pending → let OpenCode present and resolve it“;
  nothing covers a territory `deny` that the owner wants lifted, and nothing states whether
  the orchestrator may edit `opencode.json` (its file territory is the registry and
  `.superpowers/sdd/**`, L238). In the incident it changed the config and wrote both
  documents itself (postmortem L106–111), which its prompt forbids (`config.ts:568`) and
  its file territory denies; the only mechanically open route is the shell, which the spec
  explicitly does not cover (spec L56–58) — inferred from the arrays, not observed.
- **Read-only determination of effective rights:** not available to agents. `kiki status`
  prints models and local Markdown overrides only (`src/cli/commands/status.ts:20–42`);
  `src/cli/commands/doctor.ts` contains no worktree, uncommitted-config or permission-append
  check; `kiki permissions` was removed (CHANGELOG L63–65). OpenCode's model-free rule
  evaluation (`POST /api/session/{id}/permission` with `agent`) is listed in the spec „für
  Tests nutzen“ (L185) and is not exposed to agents.

## 2. Topic matrix

Status legend — **Verified**: evidence exists (test source, live state, probe output);
**Missing**: demonstrably absent in spec/plan/code/tests/docs; **Unverified**: no evidence
either way; **By design**: Plan B/C, spec non-goal or explicit deferral — not a gap.

| Topic | Status | Evidence |
|---|---|---|
| **Locations/handoffs: review report in main** | Verified (design and practice) | Spec L101–103; `config.ts:311`; plan L81. Noema: five reviewer sessions rooted in main; review files exist in Noema main `.agentic/reviews/2026-12-07-public-access-screens-migration-*.md`; the worktree has none |
| **Locations/handoffs: implementer/GUI designer in worktree** | Verified (test source, not re-run) | `oc2-baseline-worktree.test.ts:86–135, 142–215`; builder probe `S4` (`.worktrees` honoured) |
| **Locations/handoffs: reviewer, historian, planner, brainstormer, escalation in a worktree Location** | Missing (tests) / Unverified (behaviour) | `oc2-security-boundaries.test.ts:875–892` main Location only; no historian-from-worktree case; see B2 |
| **Locations/handoffs: historian in the target worktree** | Missing (spec, plan, prompt) | Spec L84–103 silent; historian template `config.ts:773–795` silent; see B1. Real outcome: three main-rooted historian sessions, denied |
| **Mechanism that placed the GUI designer's child in the worktree Location** | Unverified | Session registry shows `directory` = worktree with the orchestrator as parent; Kiki prompts do not name a mechanism (`config.ts:487` only notes „there is no invented subagent working-directory argument“) |
| **Global and project-local effective rights (merge order)** | Verified (documentation; not re-measured) | OpenCode permissions docs; Dec 4 review Q8/Q11; config-layering cases `oc2-security-boundaries.test.ts:641–658` |
| **Committed-vs-local configuration lifecycle** | Missing (spec, plan, README) | No statement that project-local `agents.<id>.permissions` reach a worktree only through the worktree's own directory chain; README L235–257 and L263–266 describe merging and leftovers only; probes `S3` |
| **Existing project: v4 worktree default** | Implemented; not applied in Noema | `src/cli/commands/init.ts:187` → `installProjectConfig`; `src/cli/opencode-config.ts:1322–1348`; `tests/cli/project-worktree-directory.test.ts:19–47`; Noema F1 |
| **Tool approvals: outbound shell, root and child sessions** | Verified (test source, not re-run) | `oc2-security-boundaries.test.ts:817–856` (`git push`, `git status && git push`, `git -C … push`, `git -c … push`, `lftp` → ask-rejected; wrapper `sh -c 'lftp'` logged as scanner limit); `oc2-permission-request-matcher.test.ts:81–245` (real child, `git push`/`lftp`, reject/once/reject) |
| **Tool approvals: release evidence on the installed OpenCode 2.4.5** | Unverified | Spec/plan pin 2.4.4 (plan L19); installed `opencode v2.4.5`; commit subjects `d3673f6`, `ab28a66` indicate verification, no recorded output in the repository; README „Release validation“ has no 4.0.0 record |
| **Tool approvals: automation runtime (spec Phase 0 / Q12)** | Unverified — result not recorded | Spec L268–271, L303; plan L33–38 require recording „in the Plan A implementation handoff“; no result found in `docs/`, README, CHANGELOG, `.agentic/reviews`, `.superpowers/sdd`, registry; only prompt-text tests mention automations |
| **Tool approvals: Web, MCP, Code Mode (`execute`), `subagent`, `external_directory`** | By design open | README L314–326; test asserts „no route rules“ (`oc2-security-boundaries.test.ts:803–807`). A native `execute` deny exists („a deny removes Code Mode“) and is unused; the orchestrator/historian „kein Code Mode“ and the reviewer's read-only Code Mode are prompt-only |
| **Tool approvals: remote-mutating MCP tools** | By design open (acknowledged) | Spec `2026-12-02-web-mcp-role-matrix-design.md` L40 „MCP-Tools können Nebenwirkungen haben … eine spätere Einschränkung pro Server bleibt möglich“; Noema configures a remote Penpot server project-locally (uncommitted) |
| **Reload semantics (spec criterion 9)** | Unverified; documented only | Spec L293–295; plan L96 „documented rather than observed“; README L268–269; builder: long-lived reload not tested |
| **Prompt refresh: global** | Verified (live state) | Installed files `~/.config/opencode/agents/kiki-*.md` (mtime 2026-12-07 11:28:24) contain the HEAD lines (`kiki-reviewer.md:58`, `kiki-orchestrator.md:22`) |
| **Prompt refresh: project prompt overrides** | By design | README L138–140, L273–278: `.opencode/agents/*.md` replaces the global prompt and receives no later global updates |
| **Existing project: upgrade guidance** | Missing (coherent section) / contradictory | README L87 (`update` never touches projects), L219–220 vs L298–302; see N2 |
| **Paid comparison with explicit consent** | Prompt-only; Unverified in practice; no review record | `config.ts:488`; `f65cc55` changed only prompt text and prompt-text assertions (`tests/cli/loop-controls.test.ts`); registry `reviewer-route-injection-v2`: „no trials started“; see N4 |
| **Reviewer read-only Code Mode** | Prompt-only; By design not mechanical | `config.ts:298–300`; spec `2026-12-02` L10 vs L41 inconsistent; see N4 |
| **General prompt overwrite, project override backups** | By design — Plan B | Plan A L95, L102 |
| **Watchdog removal with `steps`, legacy catalog/ledger retirement** | By design — Plan C | Plan A L11 („Keep the existing watchdog running until Plan C“), L102; health/routing logs are therefore still written |
| **Shell sandbox, network egress, read restriction outside the project, `/goal`** | By design — spec non-goals | Spec L53–63, L213–228 |

## 3. Notes (non-blocking)

- **N1 — README asserts an unverified auto-reload.** README L84 „OpenCode reloads
  configuration changes; use /reload to force a refresh.“ contradicts spec criterion 9
  (L293–295, reload required, pending approvals discarded) and README L268–269. The Dec 4
  review (Q5) already flagged this sentence as a project claim without OpenCode evidence.
- **N2 — README contradicts itself on `kiki init`.** L219–220 „Initialization writes no
  OpenCode project config“ vs L298–300 „Run `kiki init <project>` to configure the native
  `.worktrees` default“; the code writes the project config (`init.ts:187`,
  `opencode-config.ts:1322–1348`). The upgrade path for existing projects is a single
  bullet inside „Security boundaries“, not part of „Project setup“ or „Installation and
  updates“.
- **N3 — The release's requirements are not in git.** Spec, Plan A and the three v4 review
  documents are untracked in `main` (`git status`: `?? docs/superpowers/plans/2026-12-04-…`,
  `?? docs/superpowers/specs/2026-12-04-…`, `?? .agentic/reviews/2026-12-04-kiki-v4-*`). A
  worktree created from `HEAD` does not contain them — the same committed-vs-local class as
  the incident.
- **N4 — Post-release behavioural change shipped under version 4.0.0 without a record.**
  `f65cc55`/`769768e` (30 minutes after the release commit) allow paid comparison runs with
  explicit consent and reviewer Code Mode. They are in CHANGELOG `[Unreleased]`
  (L7–14), `package.json` stays `4.0.0`, the tag `v4.0.0` contains the old lines, no registry
  task and no review document exist for them, and the `2026-12-02` spec was edited
  retroactively but keeps „die Ausnahme gilt bewusst nur für den GUI-Designer“ (L41)
  beside the new reviewer grant (L10, L19, L30–31). The live installation already runs the
  HEAD prompts.
- **N5 — Plan A Task 0 (Q12) has no recorded result** (see matrix). Spec L303 makes Phase 0
  a precondition of Phase 1.
- **N6 — No release-validation record for 4.0.0** in README „Release validation“ (only
  3.0.0); the only evidence for 2.4.5 are commit subjects.
- **N7 — Noema's task registry is currently invalid JSON.**
  `.agentic/kiki/TASK_REGISTRY.json` in the Noema main checkout fails to parse since
  2026-12-07T12:20:02Z (raw double quotes inside a string at line 282:
  `NOEMA_SILENT_PREV={"prefix":"","len":0,"source":"none"}`); `HEAD` and the worktree copy
  parse. The registry is the orchestrator's only direct file edit; `kiki doctor` does not
  validate it. Not repaired by this audit (read-only, owner's project file).
- **N8 — Kiki's own repository shows the same lifecycle hazards.** Untracked
  `opencode.jsonc` with project-local implementer grants (`scripts/update-agents.sh`,
  `/tmp/opencode/**`, secret denies; known as owner housekeeping since 2026-11-23 per
  registry `release-3.2.0`); no `worktree.directory`; four prunable worktree registrations
  `/tmp/opencode/kiki-cmp-*` at `8fc0141` outside the project.
- **N9 — Noema's committed project grants widen roles beyond the v4 baseline** (implementer:
  `.worktree/**/docs/**`, `.worktrees/**/docs/**`, `.worktrees/**/next.config.ts`,
  `.worktrees/**/.superpowers/**`; historian: `.worktrees/**/.superpowers/**`). They remain
  effective by design (spec L235–238, README L263–266) until a person removes them; the
  uncommitted additions add an implementer grant for a review file. No review of these
  overrides is part of any upgrade step.
- **N10 — Orchestrator boundaries are prompt-only.** Every role, including the
  orchestrator, has `allow shell *` (README L285–290); the incident shows the route that
  remains open by design.
- **N11 — Registry evidence trail.** The Kiki registry holds 16 uncommitted task entries
  and no entry for the v4 implementation, the 4.0.0 release or `f65cc55`.
- **N12 — Session handoff into a worktree is possible but undocumented.** The GUI
  designer's child session was rooted in the worktree; Kiki's prompts do not say how a
  builder is expected to get there.

## 4. Declined to judge

Set aside as outside this audit; nothing below was silently dropped:

- Whether the orchestrator used the shell to change the config and write the documents —
  inferred from the permission arrays; no transcript was read.
- Long-lived server reload behaviour — not tested by anyone (builder's note); only the
  documented behaviour is cited.
- The exact native mechanism that moved the GUI designer's child into the worktree
  Location — not determinable from metadata.
- Model obedience to behavioural rules (no Code Mode for orchestrator/historian, read-only
  reviewer Code Mode, consent before paid runs) — no measurement exists.
- Whether tag `v4.0.0` was pushed or a package published — no network query made.
- Content and adequacy of Plans B and C — not authorized for implementation (plan L102).
- Noema's own alignment rules, code and migration content — not under review.

## 5. Prioritized next steps

1. **Owner decision — spec change (routes from B1):** define the Location and handoff model
   for every role in worktree-based tasks: where historian, planner and brainstormer run;
   how a child is placed in the target Location (native session move or dispatch from the
   worktree Location); what „Regeln aus Main gelten auch im Worktree“ means mechanically
   (global rules plus the project rules present in the worktree's own directory chain).
2. **Plan (routes from B2):** add real-binary cases for reviewer and historian — and a
   root-level document such as `DESIGN.md` — from a worktree-rooted Location; keep the
   main-Location reviewer case.
3. **Documentation, small:** correct README L84 and L219–220; add an „Upgrading an existing
   project“ sequence: `kiki init <project>` (sets `.worktrees`), commit intended
   project-local `agents.*.permissions` appends, review/remove legacy grants, then reload
   or restart; explain the per-Location config chain in one paragraph.
4. **Tooling, small, reusing native capabilities:** extend `kiki doctor` with read-only
   checks — missing `worktree.directory` in a Git project, uncommitted project
   `opencode.json(c)` agent-rule changes, registry JSON validity. A read-only
   „may role X edit path Y“ view can reuse OpenCode's model-free permission evaluation;
   add it only if the owner wants it (it creates a session request).
5. **Owner, Noema:** repair the registry JSON (N7); decide the historian grants
   (`DESIGN.md`, `AGENTS.md`) as a reviewed, committed project override or extend the
   Kiki document paths; run `kiki init` in Noema; decide the future of the two external
   native worktrees; keep `opencode.json` out of the migration commit or commit it
   deliberately.
6. **Process:** record the Plan A Task 0 (Q12) result and the 4.0.0 release evidence on
   OpenCode 2.4.5; commit the v4 spec, plan and reviews (N3); add a task and review record
   for `f65cc55` and either bump the version or keep it visibly unreleased; fix the
   `2026-12-02` spec L41 contradiction.
7. **Unchanged deferrals:** Plans B and C, shell sandbox, network egress and `/goal`
   remain separately authorized work.

## 6. Evidence sources

- Kiki: `git rev-parse`, `git status --short`, `git log`, `git diff 88dfee0..HEAD`,
  `git worktree list`; `src/cli/config.ts`, `src/cli/commands/{init,status,doctor}.ts`,
  `src/cli/opencode-config.ts:1322–1348`; `tests/integration/{oc2-security-boundaries,
  oc2-baseline-worktree,oc2-permission-request-matcher}.test.ts`;
  `tests/cli/project-worktree-directory.test.ts`; README, CHANGELOG; spec and Plan A;
  `.agentic/reviews/2026-12-04-kiki-v4-{oc2-alignment-review,plan-review,
  plan-review-round-2}.md`; `.agentic/kiki/TASK_REGISTRY.json` (working copy).
- Live installation: `~/.config/opencode/opencode.jsonc` (structure only),
  `~/.config/opencode/agents/kiki-*.md` (grep of managed lines), `opencode --version`
  → `v2.4.5`, `npm ls -g` → `kiki@4.0.0` linked to the checkout.
- Noema: `git --no-optional-locks status/worktree list/show/diff` in the main checkout and
  the worktree; `opencode.json` (HEAD and working copy, structural parse),
  `.gitignore`, `.agentic/kiki/{config,alignment}.json`, `run_ledger.jsonl`
  (dispatch records), `.agentic/kiki/TASK_REGISTRY.json` (parse check),
  `.agentic/reviews/` listing; the postmortem.
- OpenCode session registry: `~/.local/share/opencode/opencode.db`, table `session_v2`,
  opened read-only; columns id, parent_id, agent, directory, time_created.
- Builder probes: `/tmp/opencode/kiki-PYN07G/{report.json,report2.json,matrix.out,matrix2.out}`
  (S1–S5b), registry task `v4-worktree-audit`.
- OpenCode documentation (fetched read-only): `https://opencode.ai/docs/permissions/`,
  `https://opencode.ai/docs/config/` (sections Locations, Worktrees, Experimental →
  Location idle timeout).
