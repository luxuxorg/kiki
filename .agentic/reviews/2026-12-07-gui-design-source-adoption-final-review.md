# Review: GUI Skill and Design-Source Adoption — FINAL integrated-diff review (main)

**Reviewed state:** main checkout `/home/lutz/lprojekte/kiki`, HEAD `769768e` (`769768e8d45edd6ee4afa3f8a9bb31170e5581e3`), uncommitted working tree. No commits exist for this change.

sha256 (prefixes) of the integrated artifacts: `src/cli/config.ts 80d275d7cdef…`, `dist/cli/gui-skill.js 779916ba279e…`, `dist/cli/config.js acb3c16b7cf3…`, `dist/cli/opencode-config.js 3b1315e76f7d…`, `dist/cli/doctor-skills.js 3a8fb8f33b46…`, `README.md f9c7691e46e4…`, `CHANGELOG.md baf6654e6194…`. The four non-merged source/fixture paths carry the same sha256 as in the prior review: `gui-skill.ts f8d39306…`, `opencode-config.ts 9c58002b…`, `doctor-skills.ts 7a444db6…`, `tests/cli/doctor-skills.test.ts 5c5c94dd…`.

**Compared against:** approved spec `docs/superpowers/specs/2026-12-07-gui-design-source-adoption-design.md`, approved plan `docs/superpowers/plans/2026-12-07-gui-design-source-adoption-plan.md` (Tasks 1–6), `.agentic/kiki/alignment.json` (read fresh in main for this round), the accepted prior review `.agentic/reviews/2026-12-07-gui-design-source-adoption-source-review-tasks-1-4.md` (PASS_WITH_NOTES on Tasks 1–4), the plan review, and the surrounding code (`prompt-refresh.ts`, `commands/install.ts`, `commands/update.ts`, `tsconfig.json`, `package.json`).

**Round:** second and final source review round (not a fix round). Read-only: nothing was built, installed, executed, probed, linted or changed; no source, plan, spec or registry edit; no subagent. Shell use was limited to read-only inspection (`git status/diff`, `sha256sum`, `cmp`, `stat`, `grep`, `sed`, `diff`, `wc`).

## Verdict: PASS_WITH_NOTES

**Basis:**
- **Integration is exact.** Four of the five source/fixture paths (`src/cli/gui-skill.ts`, `src/cli/opencode-config.ts`, `src/cli/doctor-skills.ts`, `tests/cli/doctor-skills.test.ts`) are byte-identical to the state reviewed in the prior round (`cmp` against the worktree and matching sha256), so that verdict's Basis applies unchanged. `src/cli/config.ts` is the exact union of the two tasks' deltas: its diff grew from 19 to 27 changed lines against HEAD (the concurrent task's 19 plus four two-line trigger insertions); all six hunks of `agent-verification-boundaries` are present verbatim against the dirty-main diff captured in the prior round; the Reviewer-area hunks of both tasks merged into one with no lost, duplicated or reordered text.
- **Integrated Reviewer prompt.** `src/cli/config.ts:715–727`: item 6 carries the concurrent task's rewrite (“Write the required review document … save it before returning a verdict …”), the Reviewer skill trigger follows it as its own paragraph, and `## Review Contract` follows with the concurrent task's added sentence (“A verdict without its saved `.agentic/reviews/*` report is not a completed review”). This is the spec's anchor (after `## Instructions`, before `## Review Contract`, spec L114–118) and both tasks' semantics are intact. The other three triggers sit at the spec's anchors (`config.ts:603, 635, 696`).
- **Emitted artifacts (Task 5).** The skill document inside `dist/cli/gui-skill.js:10–40` is **identical to the spec's fenced block (spec L54–83), 4353 bytes**, confirmed by read-only comparison. `dist/cli/gui-skill.js` imports the existing `yaml` dependency; `dist/cli/opencode-config.js:9` and `dist/cli/doctor-skills.js:6` import `./gui-skill.js` by relative `.js` path. The emitted `opencode-config.js` and `doctor-skills.js` diffs mirror their sources hunk for hunk (shape guard, snapshot, plan, pending line, enqueue, revalidation, readback; required list, guidance, version exclusion). `dist/cli/gui-skill.d.ts` declares the planned interface; `dist/cli/doctor-skills.d.ts` changes only the `REQUIRED_SKILLS` tuple type and comment.
- **`dist/cli/config.js`.** It carries **both** tasks: exactly four `kiki-gui-skill` trigger occurrences (lines 517, 548, 607, 630), the Reviewer trigger between the rewritten item 6 and `## Review Contract`, and each of nine probed `agent-verification-boundaries` strings exactly once, matching their counts in the merged source.
- **Generated-file inventory.** Changed dist paths correspond one-to-one to the four changed sources plus the new module: `gui-skill.{js,js.map,d.ts,d.ts.map}` new; `config.{js,js.map,d.ts.map}`, `opencode-config.{js,js.map,d.ts.map}`, `doctor-skills.{js,js.map,d.ts,d.ts.map}` refreshed. No unrelated dist churn. Source maps reference `../../src/cli/<name>.ts`. All emitted files are about 10 seconds newer than every source file, consistent with one build after the last source write.
- **Documentation (Task 6).** `README.md` and `CHANGELOG.md` only. Every lifecycle claim traced against the code is accurate:
  - Path `<global OpenCode config>/skills/kiki-gui-skill/SKILL.md`, created by `kiki install`, reconciled by `kiki update`, no project copy, reload caveat with no live-load guarantee.
  - Ownership and custom placement: “before that section or under a later `##` heading”, with an explicit warning that text under a later `#` or Setext heading is inside the replaced span — the exact boundary wording the prior review routed to this task.
  - Keep/pending policy with all seven fixed reasons the code emits (`gui-skill.ts:156,160,163,166,170,173,176`), no force overwrite, `--overwrite-prompts` does not apply.
  - Unsafe node abort: symlink or other unexpected node at `skills/`, `kiki-gui-skill/` or `SKILL.md` aborts before any write.
  - Backup location and manifest, restore on failure, empty skill directories after a rolled-back fresh install.
  - Kept or custom prompts may lack the trigger; doctor checks disk presence only, gives `run kiki update`, is excluded from Superpowers version inference, and does not audit managed content or confirm live loading.
  - The CHANGELOG has one Unreleased entry under `### Added` that summarizes without duplicating the canonical rules; release instructions are untouched.
- **Scope and alignment.** No change beyond the plan's file map; no dependency, permission, command, flag, config entry, state file or project copy. `.agentic/kiki/alignment.json` (read fresh) holds the three baseline guardrails, with OWASP Top 10 / SOC 2 Type II as context only; the diff adds no secret, database access or API response. No conflict between the fixed block and the file. No certification claim is made or implied.

**Limits of this verdict (runtime assurance): none.**
- The emission build (`npm run build`, `tsc`) is recorded by the orchestrator/builder as **one run in main, exit 0**. I did not rerun it. It is corroborated statically (emitted content mirrors the merged source; module inventory and imports resolve; timestamps follow the last source write), which shows the output is consistent, not that it was produced by a passing run.
- Tests, lint, security audit, packaging, live `kiki install`/`kiki update` and live discovery were **not run** (owner decision; spec L148, plan L19). Nothing here claims the skill is installed, discovered or loaded by OpenCode on any machine, or that the reconcile, conflict, rollback or readback paths behave as read at runtime.
- `git diff --check` exit 0 is the builder's record, not rerun. My own read-only inspection with a tab-aware pattern found no trailing space or tab on added lines in any in-scope diff or new file, and no CR bytes.

## Accepted notes — reference only

The eleven notes of `.agentic/reviews/2026-12-07-gui-design-source-adoption-source-review-tasks-1-4.md` remain accepted as written; none is reopened and none needs a follow-up. The items that were routed to Task 6 are now documented: the exact `##` boundary and `#`/Setext consequence (note 1), the unsafe-node abort (note 2), the backup location (note 7), the competing-title conflict reason and remedies (notes 8, 11), the pending-versus-success wording and empty directories after rollback (note 11). Notes 3–6 and 10 are optional hardening or unrun-check records and stay with the source as reviewed.

## Notes (new in this round; all minor, no follow-up round required)

1. **“Update prints `[pending] …`” understates the trigger.** README says update prints the pending line; `opencode-config.ts:1233–1235` prints it on plain `kiki install` as well, and a plain install also refreshes a stale section. The behaviour is safe and the statement is not false, only narrower than the code. *Attribution: docs (editorial).*
2. **Two plan items are documented in effect rather than literally.** Plan L141 names “backup/readback/rollback scope”: the README documents backup and restore-on-failure; the post-write readback is covered only through “A failed transaction restores the file”. Plan L142 names name-drift/duplicate observations “without cleanup”: the Diagnostics bullet calls them warnings/info in a section that already states doctor executes nothing, but never says literally that duplicates are not deleted or rewritten. Both are accurate as written. *Attribution: docs (editorial).*
3. **The CHANGELOG entry ends with a process sentence.** “Source Tasks 1–4 received PASS_WITH_NOTES and the emission build exited 0, but tests, lint, audit, packaging, live install/update and live discovery were not run.” is accurate and is the disclosure the plan asks for (plan L149), but it uses internal task numbering in user-facing release notes and will read as a snapshot of an intermediate round. *Attribution: docs (editorial; owner's or Historian's call whether release notes carry verification status).*
4. **Build location differs from the plan's letter.** Plan L124 says “In the implementation worktree only … Do not … build in dirty main”; the recorded run happened in main after integration. The plan's protective intent (plan L125: single `tsc` emission, no hand-assembly, no overwrite of the concurrent task's generated deltas) is met: the emitted `dist/cli/config.js` contains that task's deltas and this change's, so source and output agree on main. Recorded for transparency as an orchestration decision. *Attribution: orchestration.*

## Scope attribution

**This change (reviewed):**
- Source and fixture: `src/cli/gui-skill.ts` (new), `src/cli/doctor-skills.ts`, `src/cli/opencode-config.ts`, `tests/cli/doctor-skills.test.ts`, and the four trigger hunks in `src/cli/config.ts` (`@@ -591`, `@@ -621`, `@@ -680`, and the trigger lines inside `@@ -700`).
- Generated: `dist/cli/gui-skill.{js,js.map,d.ts,d.ts.map}` (new) and the refreshed `config`, `opencode-config`, `doctor-skills` outputs. `dist/cli/config.*` is shared with the concurrent task by construction, because one build emits the merged source.
- Documentation: `README.md` (install paragraph, new “Bundled GUI design skill” subsection, Diagnostics bullet, agents table) and `CHANGELOG.md` (Unreleased, Added).

**Not this change (present in the working tree, preserved, not reviewed here):**
- The `agent-verification-boundaries` deltas: six hunks in `src/cli/config.ts` (implementer preflight and check-recording paragraphs, two blocking paragraphs, routing-review-verdicts paragraph, Reviewer item 6 and Review Contract rewrites, reviewer-report paragraph, “Who Runs Checks” paragraph) and their emitted text in `dist/cli/config.js`.
- `tests/cli/config-v4-boundaries.test.ts`, `tests/cli/loop-controls.test.ts`, `tests/cli/update.test.ts` (none references `kiki-gui-skill`).
- `.agentic/kiki/TASK_REGISTRY.json` (orchestrator-owned; contains entries for several tasks).
- Untracked `opencode.jsonc`, `docs/superpowers/**`, `.agentic/reviews/**`.

No unrelated dirty file shows a change attributable to this work.

## Checks status

| Check | Status | Evidence |
|---|---|---|
| Emission build `npm run build` (`tsc`) | Recorded: one run in main, exit 0; not rerun | Orchestrator/builder record; static corroboration above |
| Emitted skill equals spec (4353 bytes) | Confirmed independently (read-only comparison) | This review |
| Four triggers in source and emitted `config.js` at the spec anchors | Confirmed independently | This review |
| Concurrent task's deltas preserved in merged source and emitted output | Confirmed (six hunks; nine strings, once each) | This review |
| Relative `.js` imports for the new module | Confirmed | This review |
| `git diff --check` | Recorded exit 0; not rerun; tab-aware inspection found no trailing whitespace or CR | Builder record + read-only inspection |
| Tests, lint, security audit, packaging, live install/update, live discovery | **Not run** (owner decision) | Recorded as not run; this review makes no claim about them |

## Declined to judge

- Live installation, discovery or loading of the skill — not run, not claimed.
- Runtime behaviour of reconcile, conflict, rollback and readback — not executed.
- The concurrent task's content and tests — reviewed only as preserved deltas and an integration constraint.
- Registry state and task bookkeeping — orchestrator-owned.
- Whether release notes should carry verification status — owner's or Historian's editorial choice (note 3).

## Routing

PASS_WITH_NOTES on the integrated state identified above. No fix round. The accepted notes of the prior review stay referenced, with no follow-up. Notes 1–3 are editorial and can be folded into any later documentation touch or left as written; note 4 is a record for the orchestrator. Delivery of the source, generated outputs and documentation for this change is complete at the working-tree level as reviewed; nothing is committed, and runtime verification remains unverified by owner decision.
