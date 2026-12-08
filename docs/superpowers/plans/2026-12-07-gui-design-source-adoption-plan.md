# Kiki GUI Skill and Design-Source Adoption Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Follow Kiki's role boundaries and the orchestrator's routing; this plan is not authorization to delegate, execute, or release.

**Goal:** Ship `kiki-gui-skill` as part of Kiki, deliver it safely through the existing global lifecycle, and have the four relevant role defaults invoke its canonical UI rules.

**Architecture:** Compile the exact skill document with the CLI and reconcile one explicitly owned section of the native global skill file. Use the existing global write inventory, drift guard, backup and rollback, and the existing doctor disk discovery; prompt refresh stays independent of skill refresh.

**Tech Stack:** TypeScript/NodeNext, Node filesystem and `Buffer`, existing `yaml` dependency, native OpenCode Markdown skills, npm `dist/` package.

**Spec:** [2026-12-07-gui-design-source-adoption-design.md](../specs/2026-12-07-gui-design-source-adoption-design.md), revised 149-line shared-skill draft. The owner approved planning against this revision, not implementation. The prior draft's `PASS_WITH_NOTES` is not approval for this revision.

## Global Constraints

- The only new installed document is `<global-opencode-config>/skills/kiki-gui-skill/SKILL.md`. No project copy, registry, ownership hash, state file, new schema, config entry, external asset/download, vendor requirement, or live-load guarantee.
- No dependency or package/build-system change, permission grant, new command or overwrite flag, change to `--overwrite-prompts`, automation, or publishing/Deploy-route change. Do not run live install/update or alter live configuration as part of this handoff.
- No hardcoded secrets in source code; all database queries must use parameterized statements; API responses must not leak internal stack traces (`.agentic/kiki/alignment.json`). No database or API change is needed.
- Preserve existing dirty main and unrelated custom files. Implement only after the revised-plan architect gate and authorization through the orchestrator; isolate implementation via the existing OpenCode worktree flow. Do not reset/stash/clean main, update registry files as part of this artifact, or commit/push from this planning handoff.
- Source/diff/document inspection only for verification in this change: the owner declined additional tests, test execution, probes and full reruns. The ordinary build is needed for tracked delivery output (Task 5), not as a separate verification run. Do not run pack, release, live discovery, lint or security checks for this handoff. Do not treat production readback in the code as observed verification of this change.
- If a requirement, security boundary, allowed behavior, or acceptance criterion needs to change, stop for explicit owner approval. Do not resolve such a conflict by altering the spec or weakening a guardrail.

## File Map

| Artifact | Owner / responsibility |
|---|---|
| `src/cli/gui-skill.ts` (new) | Implementer: canonical text and pure managed-section reconciliation. |
| `src/cli/config.ts` | Implementer: exactly four generated prompt additions. |
| `src/cli/opencode-config.ts` | Implementer: global skill path safety and transaction integration. |
| `src/cli/doctor-skills.ts` | Implementer: required disk observation, guidance and version exclusion. |
| `tests/cli/doctor-skills.test.ts` | Implementer: maintenance of the already-existing exact required-list assertion only; no new tests or execution. |
| `dist/cli/gui-skill.*`, `dist/cli/{config,opencode-config,doctor-skills}.*` | Implementer: new tracked compiler outputs for the canonical module and generated deltas from changed CLI sources. |
| `README.md`, `CHANGELOG.md` | Historian: install/update/doctor behavior and Unreleased entry. |

`package.json`, `tsconfig.json`, CLI command entrypoints, `prompt-refresh.ts`, permission generators, project setup, workflows, and external skills are unchanged.

## Review Focus

1. A custom file with a missing/wrong/ambiguous name or heading stays pending even if prompts are overwritten; report reason and path, never custom content (Tasks 1 and 3).
2. A stale owned section in a file with custom frontmatter, CRLF or text around the span changes only that span; a current section does not cause a skill backup (Tasks 1 and 3).
3. Creation, deletion, byte or mode drift during the prompt chooser aborts before backup/writes; unsafe nodes are not followed; a caught write or readback failure restores file state (Task 3).
4. An existing kept prompt does not gain a trigger by force, and an external design-system recommendation never outranks the canonical rules when the trigger is present (Tasks 2 and 6).
5. A project duplicate remains untouched and visible as a disk observation; a Kiki skill cannot supply Superpowers version evidence merely by having an associated package root (Tasks 4 and 6).

---

### Task 1: Compile one canonical skill and plan its byte-preserving refresh

**Metadata:**
- risk: medium
- parallel: false
- depends_on: []

**Files:** Create `src/cli/gui-skill.ts`.

**Interfaces:** Export `GUI_SKILL_NAME` (`'kiki-gui-skill'`), `GUI_SKILL_DOCUMENT: string`, and `planGuiSkill(current: Buffer | undefined): GuiSkillPlan`. `GuiSkillPlan` is a discriminated union: `kind: 'write'` with `content: Buffer`; `kind: 'current'`; or `kind: 'conflict'` with `reason: string`. No filesystem access in this module.

- [ ] Encode the fenced document from spec **Canonical skill document** verbatim, without the outer example fence, using LF and a final newline. Derive the replacement span from the same canonical text, with the exact heading `## Kiki managed design-system rules (v1)`; do not maintain a second copy or add a frontmatter version. Read back the source literal and check frontmatter, heading, all seven subsections and the final line against the spec. In particular retain “when available” local/MCP adoption and access-failure distinction, actual reuse, briefing precedence and unresolved-contradiction handling, proportional states, conditional novelty/approval, temporary-to-production reassessment, bounded integrity/no autonomous edits, and independent read-only review using existing evidence.
- [ ] Implement the ownership decision. `undefined` yields a write of the canonical document. For an existing file, require leading YAML frontmatter (accept BOM and LF/CRLF as in doctor), parsed using the existing `yaml` dependency with unique keys, and an unambiguous exact string `name: kiki-gui-skill`. Malformed/missing frontmatter, missing name, and a different name give distinct fixed reasons; do not echo user-supplied values. Doctor's permissive discovery parser is not authorization to write.
- [ ] Locate one exact standalone managed heading in the body and its span from heading start up to, but not including, the next top-level ATX `##` heading line or EOF. Account for LF/CRLF and distinguish actual headings from heading-looking lines inside fenced code or comments; subheadings (`###`) do not end the span. Missing, duplicate, or ambiguous managed headings/boundaries (including competing apparent versions or an unclosed fence/comment that makes the span unsafe) return conflict, not a guessed replacement. No other version is recognized for automatic migration. Only the exact v1 heading establishes ownership; text in that section is machine-owned.
- [ ] Compare the owned span to the canonical span, ignoring LF/CRLF and trailing blank separator lines for the comparison only. Return `current` without rewriting on a match. Otherwise render the canonical owned span with the managed heading's newline convention, and include a blank separator before a following heading. Splice it between untouched buffer prefix/suffix at the original offsets; preserve all bytes outside the slice, including BOM, custom frontmatter and custom paragraphs or following sections. Do not trim or reserialize the whole document. Inspect the outcomes against all four rows in spec **Missing, current, stale, and custom documents**.

**Why this shape:** `package.json:19–21,40–45` and `tsconfig.json:3–8,21–22` put an imported module under `dist/cli/` with no copy step. The explicit heading doubles as the ownership convention described in the spec; the cost is strict recognition and a keep/report outcome if ownership cannot be shown. Byte offsets and a buffer splice avoid accidental normalization; existing prompt helpers in `config.ts:323–332` normalize the edges and are unsuitable for this contract. No generic reconciler or Markdown dependency is needed.

### Task 2: Add only the four mandatory generated role triggers

**Metadata:**
- risk: low
- parallel: false
- depends_on: ['Task 1']

**Files:** Modify `src/cli/config.ts:578–645,671–735`.

**Interfaces:** Existing role generator signatures and `generateAllTemplates` output shape remain unchanged. Consume the approved trigger copy from spec **Four concise prompt additions**.

- [ ] Insert the Brainstormer paragraph after the proportional-spec paragraph before `## Necessity`, and the Planner paragraph after `## Ownership` before `## Necessity`. Copy them verbatim into generated Markdown (escape template backticks in TypeScript).
- [ ] Insert the GUI designer paragraph after `## Rules` before the shared `buildBuilderHandoffPrompt` interpolation (which emits `## Verification and Handoff`); insert the Reviewer paragraph at the end of `## Instructions` before `## Review Contract`. Retain the existing GUI designer skill list and reviewer restrictions. The new GUI paragraph explicitly resolves the earlier “follow all four exactly” text in favor of `kiki-gui-skill` for conflicts, especially generating/persisting a parallel design system.
- [ ] Compare the four generator diffs with the approved paragraphs and named anchors. Do not duplicate the design rules in the role bodies, append triggers to other roles, or add a managed prompt migration. `nativeAgentContent` uses the new default for missing agent files; existing files still follow current reconciliation and update consent. In particular a keep/EOF/non-TTY decision can leave a role without the new trigger, and project prompt overrides are unaffected (Task 6 documents this).

### Task 3: Integrate the skill with the existing global install/update transaction

**Metadata:**
- risk: high
- parallel: false
- depends_on: ['Task 1', 'Task 2']

**Files:** Modify `src/cli/opencode-config.ts`, especially `writeAtomic` and `installGlobalFiles`.

**Interfaces:** Consume `GUI_SKILL_NAME` and `planGuiSkill` from Task 1. Broaden private `writeAtomic(file: string, content: string | Buffer): void` and the existing `writes` entry `content` type; existing string callers stay unchanged. `installGlobalFiles(directory?, update?, overwritePrompts?)` is unchanged for callers.

- [ ] Compute `join(directory, 'skills', GUI_SKILL_NAME, 'SKILL.md')` via the existing global directory. Before capturing the skill snapshot, use `lstat` on `skills/`, its named child and `SKILL.md` beneath the chosen config root. Treat only `ENOENT` as missing; existing ancestors must be directories and an existing target a regular file. Reject symlinks at those three components (including dangling ones), other node types, and access errors with a path-specific preflight error; do not follow, replace or remove them. This guards the new target, not the configured OpenCode root or unrelated existing writers.
- [ ] Include the skill in `reviewedTargets` alongside current update targets before questions; on plain install capture the skill alone without changing how other install targets are reviewed. Plan from the skill snapshot's exact bytes, not a separate read after the chooser. Keep both existing update drift checks and revalidate the skill's node shape and reviewed state just before no-change return or backup/write (`installGlobalFiles` current final recheck). Presence/bytes/recorded mode drift aborts without applying changes. This is a preflight check, not a race-free filesystem lock.
- [ ] For `write`, append the skill path and buffer once to `writes`; this already feeds `needsChange` and `touched`. For `current`, do not enqueue, touch, or back up the skill. For `conflict`, emit one `[pending] <escaped path>: <fixed reason>; skill kept.` from the existing CLI flow before the no-change return, then allow unrelated valid work to proceed. No skill body/diff or replacement prompt; no dependency on TTY or `overwritePrompts`. Creation touches only `SKILL.md` and necessary parents; leave sibling files, other locations and project duplicates alone.
- [ ] Retain the existing backup location, manifest, restrictive backup modes, atomic temp/rename writer and snapshots. A stale existing skill joins the existing-file backup and snapshot; a missing skill enters the snapshot as absent. After `writes` is applied, read back a written skill as bytes inside the same `try` and compare against its planned buffer, covering both canonical rules and preserved custom bytes. On mismatch throw a path-specific verification error. Caught write or readback failure uses the existing restoration: unlink newly created skill, restore prior bytes and recorded mode for existing skill, and retain the incomplete-rollback backup diagnostic if restoration fails. Do not add directory cleanup, new transaction state or claims of multi-file atomicity.
- [ ] Inspect both entrypoint call paths (`commands/install.ts:22–37`, `commands/update.ts:25–32`) and the transaction's no-op, preflight-error, backup, readback and catch branches. Confirm no skill write can bypass the existing inventory/rollback and that project install and all prompt-choice semantics remain unchanged.

**Why this shape:** `writeAtomic`, `backup`, `snapshotFiles` and `restoreFiles` in `opencode-config.ts` already provide restrictive file handling and rollback; a separate skill writer would split failure handling. The existing target guard uses `existsSync`/`statSync` and does not distinguish symlink shape, so the narrow new preflight prevents accidental writes into linked custom/project locations without changing other targets.

### Task 4: Add doctor observation and maintain the existing required-list assertion

**Metadata:**
- risk: low
- parallel: false
- depends_on: ['Task 1', 'Task 3']

**Files:** Modify `src/cli/doctor-skills.ts:8–22,213–272` and maintain the existing list/count expectation in `tests/cli/doctor-skills.test.ts:33–36,105–109`.

**Interfaces:** Consume `GUI_SKILL_NAME`. Keep `discoverSkills(project, env?)`, `observeSkills(discovery)`, `SkillDiscovery`, `SkillObservation` and `TESTED_SUPERPOWERS_VERSION` behavior except for the additional required observation.

- [ ] Append `GUI_SKILL_NAME` after the existing eight entries, update the list comment, and emit the Kiki-specific missing warning `not found on disk; run kiki update` for that name. Keep the existing observation ordering and directory/frontmatter matching, drift and duplicate logic, searched roots and realpath dedupe. An identically named project copy can satisfy the disk-presence observation; this does not assert the global file is current or that OpenCode loaded it.
- [ ] Exclude the new skill alongside `ui-ux-pro-max` from the package-root collection for Superpowers version inference; do not parse `v1` or expose a Kiki skill version. Leave external guidance, tested version and the existing unknown-version path untouched. The doctor command already integrates these observations and prints a disk-only caveat, so no change to `commands/doctor.ts` or exit behavior.
- [ ] Adjust only the existing list fixture and exact-count assertion/title from eight to nine, preserving prior order. This avoids leaving an assertion that is statically incompatible with the required-list change; it is maintenance, not a new test case or a verification run. Inspect the version/guidance branches and existing assertions read-only after the diff, without executing any of them.

### Task 5: Generate the existing distribution artifacts

**Metadata:**
- risk: medium
- parallel: false
- depends_on: ['Task 1', 'Task 2', 'Task 3', 'Task 4']

**Files:** Generate `dist/cli/gui-skill.js`, `dist/cli/gui-skill.js.map`, `dist/cli/gui-skill.d.ts`, `dist/cli/gui-skill.d.ts.map`. Refresh changed `.js`, `.js.map`, `.d.ts` and `.d.ts.map` outputs for `dist/cli/config`, `dist/cli/opencode-config` and `dist/cli/doctor-skills` as emitted; unchanged files are not edits.

**Interfaces:** Consume Tasks 1–4 source changes; preserve the current `bin`, package `exports` and `files` declarations.

- [ ] In the implementation worktree only, use the existing `npm run build` script once for delivery emission. Do not hand-assemble JavaScript or maps, build in dirty main, or substitute a release/package operation. Stop and report unavailable or failed emission; do not claim a deliverable exists without it.
- [ ] Inspect emitted files read-only: confirm `dist/cli/gui-skill.js` contains the exact skill document, the install/update and doctor paths resolve it by relative `.js` import, and the four trigger deltas appear in emitted `dist/cli/config.js`. Compare generated-file inventory to the scoped source edits. Do not include unrelated output churn or overwrite unrelated current main changes (`src/cli/config.ts` and its generated artifacts had concurrent edits during planning). No npm tarball or live load claim.

**Why tracked output is in scope:** Git already tracks the affected `dist/cli/` files; `f65cc55` updates generated config artifacts alongside source. The npm payload ships `dist/` and release candidates take tracked inputs only (`README.md:711–723`). Source-only delivery would leave the checked-in CLI stale, while manually patching emitted files would add a second source of truth. This is artifact generation through the existing build, not an extra test, probe, or release gate.

### Task 6: Review handoff and Historian documentation

**Metadata:**
- risk: low
- parallel: false
- depends_on: ['Task 5']

**Files:** Historian modifies `README.md` (**Installation and updates**, **Diagnostics**) and `CHANGELOG.md` (**Unreleased**).

**Interfaces:** Consume the final implementation file list, precise lifecycle behavior and verification status from Tasks 1–5; use the existing handoff and documentation workflow.

- [ ] Hand off the final code/generated files, spec/plan references, and a concise static evidence summary to the final reviewer. The reviewer reads the diff and evidence without reruns; keep its existing verdict, reason, severity, evidence and downgrade rules. If the required review path cannot accept the unrun checks, report the gap to the orchestrator/owner and stop rather than claiming success or running disallowed verification. Following accepted review, pass the same handoff to the Historian through the orchestrator.
- [ ] In **Installation and updates**, document the shipped skill, exact path under the resolved global root, fresh install/update delivery, restart/reload caveat, and no project copy. Document exactly where custom additions are preserved (before the managed section or under a later `##` heading), the safe keep/pending policy, and backup/readback/rollback scope. Explain that `--overwrite-prompts` never affects the skill, and that existing prompts kept or overridden locally may lack the trigger; do not promise automatic adoption by all installed roles.
- [ ] In **Diagnostics**, document disk presence, `kiki update` guidance when missing, existing name drift/duplicate observations without cleanup, no Superpowers inference from the Kiki skill, and no live registration or managed-content audit. Add one Unreleased entry summarizing the bundled skill, lifecycle and four role defaults; do not duplicate the canonical rules or change version/release instructions.
- [ ] Hand back the documentation file list and status in the existing workflow; do not mark delivery complete while documentation is pending.

## Existing evidence and limits

- Static evidence for discoverability and package layout: native scan in `doctor-skills.ts:167–205,443–500`, shared root resolution in `oc2-paths.ts:16–27`, `package.json:19–21,37–45`, `tsconfig.json:3–8,21–22`. This shows how the file is intended to be shipped/discovered, not that a package was built or OpenCode loaded the new skill.
- Existing source evidence for transaction and consent: `tests/cli/install-transaction.test.ts` describes backup, rollback and readback scenarios; `tests/cli/prompt-refresh.test.ts` describes non-TTY, EOF, overwrite and drift behavior; `tests/cli/doctor-skills.test.ts` describes disk roots, duplicates and versions. These are inspected expectations for the existing behavior, not executed results or coverage of the new skill lifecycle. The earlier spec review was read-only against an older draft, not product verification.
- At planning, build, tests, lint, security, packaging, live install/update and discovery were **not run**. In the implementation handoff, record the ordinary emission build's actual scope and result separately; record tests, lint, security, packaging, live install/update and discovery as **not run**. Runtime filesystem edge cases, new skill rollback, packed npm contents and live role skill loading remain unverified. Only the architect can clear the revised-plan gate; it does not establish runtime verification.
