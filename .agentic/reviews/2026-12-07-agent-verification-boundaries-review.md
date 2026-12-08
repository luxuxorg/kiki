# Final diff review — `agent-verification-boundaries` (round 1)

**Reviewer:** kiki-reviewer · **Date:** 2026-12-07 · **Checkout:** main, `769768e8d45edd6ee4afa3f8a9bb31170e5581e3`, uncommitted working tree
**Comparison targets:** the owner-approved narrow intent (as handed to the reviewer), `.agentic/kiki/alignment.json` (read fresh), and the builder's recorded evidence.
**Review type:** read-only; no build, test, lint or audit was rerun. Only `git diff`/`grep`/file reads were used to inspect the diff and to corroborate recorded evidence.

## Verdict: PASS_WITH_NOTES

### Basis

**Reviewed state (sha256 prefixes):** `src/cli/config.ts` `80d275d7cdef…`, `tests/cli/loop-controls.test.ts` `a3b4b9c35ee6…`, `tests/cli/update.test.ts` `666ab8219138…`, `tests/cli/config-v4-boundaries.test.ts` `0efa720adb26…`, `dist/cli/config.js` `acb3c16b7cf3…`, `dist/cli/config.js.map` `aaf17213bb77…`, `dist/cli/config.d.ts.map` `096731da3a45…`.

**Diff accounting.** The seven scoped files change by 258 insertions / 8 deletions, fully accounted for:
- `src/cli/config.ts` 24+/3−. Six hunks (16+/3−) belong to this task: builder handoff (`config.ts:428`, `:430`), two blocking paragraphs (`:442`, `:444`), orchestrator "Routing Review Verdicts" (`:518`), Reviewer item 6 and Review Contract (`:718`, `:723`), and the two workflow paragraphs (`:849`, `:886`). The remaining 8 insertions are four `kiki-gui-skill` trigger paragraphs (`:603`, `:635`, `:696`, `:720`) owned by `gui-design-source-adoption` (see Declined to judge).
- Tests: +172 (`loop-controls`), +20 (`update`), +16 (`config-v4-boundaries`) = 8 new tests, no existing test modified or removed.
- `dist/cli/config.js` mirrors the source (24+/3−); the two `.map` files change by one line each; `dist/cli/config.d.ts` is unchanged, as expected for a string-literal-only change.

**Intent coverage.** Every required behavior is present in the generator source, pinned by a test, and emitted in `dist`:

| Required behavior | Source | Pin test |
|---|---|---|
| Reviewer saves report before verdict | `config.ts:718`, `:723` | `loop-controls` "reviewer_saves_report_before_verdict…" |
| Denied save → `PERMISSION_BLOCKED` + intended path + provisional verdict, no tool switch | `config.ts:718` | same |
| Orchestrator does not accept a verdict without a saved report; no completion, documentation resolution, historian dispatch or backfill | `config.ts:518` | "orchestrator_does_not_accept_missing_report_or_backfill" |
| Implementer and GUI designer preflight, prefer existing checks, native scratch files from the outset | `config.ts:428` (shared `buildBuilderHandoffPrompt`, used by both roles at `:654`, `:678`) | "builders_preflight_checks_and_use_native_scratch_files" (both roles × both configs) |
| No workaround of an actual denial | `config.ts:428` | same |
| Resume only on explicit user instruction | `config.ts:444` | same |
| Safe tool and reason per check; blocked/unrun never presented as success | `config.ts:430` | "builders_report_safe_tool_and_reason…" |
| Equivalent post-fix browser evidence after a browser RED, or incomplete unless the user waives | `config.ts:430` | same |
| Missing safe test configuration → environment `BLOCKED`, naming setting and safe owner action only; no env-file reads/copies; no ambient database | `config.ts:442` | "builders_treat_missing_safe_test_config_as_environment_blocked" |
| Workflow restates the same rules | `config.ts:849`, `:886` | "workflow_mirrors_report_persistence_and_builder_preflight" |
| Delivery into installed agent files | `src/cli/opencode-config.ts` (existing write path) | `update.test.ts` "delivers report persistence and verification preflight guidance to installed prompts" |

I read each pinned string against the source; all 47 `toContain` targets of the new tests exist at the cited lines. A read-only probe of 23 new phrases found identical occurrence counts in `src/cli/config.ts` and `dist/cli/config.js`, and `dist/cli/config.js` (mtime 20:37:06) is newer than the last source edit (20:36:56), consistent with the recorded build after the final edit.

**Negative constraints (owner's "no" list).**
- No permissions change: every `config.ts` hunk lies inside template literals (lines ≥ 428); `generateAgentPermissions`, `SECRET_GLOBS`, `TMP_GRANTS` and the Location/worktree rules are untouched. The new pin test asserts the reviewer's edit grants are exactly `['.agentic/reviews/**', '/tmp/opencode/**']`, which matches `leanRoleRules(REVIEW_EDIT_GLOBS)` at `config.ts:178`, `:243`.
- No secret-policy change and no v4 Location mechanics in the diff.
- No dependency change: `package.json` and lockfiles are not in the diff.
- No live action: the delivery test stubs `XDG_CONFIG_HOME` to a `mkdtemp` directory and removes it afterwards (`update.test.ts:13-18`).

**Alignment.** `.agentic/kiki/alignment.json` holds the three baseline guardrails and no custom rules. The diff contains no secrets, no database access and no API response path. The new builder text strengthens secret handling (no reading, copying, sourcing or printing env files). No violation.

**Necessity.** The change adds no dependency, persistence or abstraction: it edits the existing prompt generators (the single source of truth), existing test files, and the tracked build output. A search of `src/` for a mechanical review-report presence check found none beyond the prompt text itself, so prompt text is the only available lever and no existing capability is bypassed. This is the smallest sufficient change.

**Recorded evidence, judged as reported.**
- Focused tests 47/47, exit 0, expected RED observed first — passed. The count reconciles with the three files (36 + 6 + 5 `it` blocks).
- CLI suite 644/644, exit 0 — passed.
- Build, including an idempotent second build, exit 0 — passed; corroborated by the src/dist probe above. `git diff --check` on the scoped files also exits 0.
- Lint and diff check, exit 0 — passed.
- `npm test` — **failed** (full suite not green). Six failures are attributable to the unset `OPENCODE_TEST_BINARY`: `tests/integration/oc2-security-boundaries.test.ts` is the only integration file that calls `requireOC2Binary()` without a `skipIf` gate, and exactly six of its seven tests call the throwing `gate()` (`:570`, `:631`, `:818`, `:859`, `:901`, `:1073`; the helper throws "must point at an absolute OpenCode 2.x binary" at `tests/helpers/oc2-fixture.ts:97-98`). Those tests measure real-binary permission decisions, which this prompt-text delta does not touch; the builder reported the failure honestly. Per the checklist this is a note, not a blocker. A further first-run failure that did not reproduce is noted below (Note 5).
- `npm audit` — not run; no dependency change, so concretely irrelevant.
- No broader integration claim was derived from an exit status.

### Notes (non-blocking)

1. **"An approved launcher" is undefined** (`config.ts:442`, `:886`). This is the one sentence in the diff not traceable to the stated narrow intent. It usefully prevents a contradiction with "prefer the project's existing checks" (a project's own test command may load its configuration), but nothing says who approves a launcher, and shell-based sourcing of an env file is not mechanically blocked. Suggested wording: "a launcher the project's configured commands already provide". Wording decision: owner.
2. **The orchestrator rule states prohibitions but no next step** (`config.ts:518`). For a verdict without a saved report and without a `PERMISSION_BLOCKED`, the orchestrator is not told whether to treat the result as a failed dispatch (one retry under the existing "Handling Empty or Failed Subagent Results" rule, `:535-544`) or to stop. Nor is it told to confirm that the named file exists, which its read access would allow. The two cases are separable by inference; stating the route explicitly would remove the guess.
3. **Overlap between "environment `BLOCKED`" and "not run — missing environment"** (`config.ts:430` vs `:442`). Nothing distinguishes a prerequisite a builder must rely on from an optional one. For example `OPENCODE_TEST_BINARY` gates opt-in suites (`README.md:897-898`). A builder could either stop a task for an optional suite or under-report a required one. A clause such as "required for a check you intend to rely on" would settle it.
4. **No explicit environment route in the orchestrator's BLOCKED routing** (`config.ts:547-553`). A missing test setting reaches the user only by analogy with "missing credential". Naming environment blockers would avoid a misroute to "missing context → supply it".
5. **Full-suite evidence.** The additional first-run failure is not named in the material given to this reviewer, so it cannot be assessed. The handoff should name the test and its rerun result. The six environment failures can be closed only by the owner, by supplying an absolute OpenCode 2.x binary path in `OPENCODE_TEST_BINARY` and rerunning.
6. **Delivery sequence.** The fix takes effect only after the installed prompts are replaced and a new session starts. Without a TTY, `kiki update` keeps differing agent prompts unless `--overwrite-prompts` is given, while `kiki/agentic-workflow.md` is rewritten whenever its content differs (`src/cli/opencode-config.ts:1268-1272`). A plain non-TTY update therefore installs the new workflow paragraphs together with the old agent prompts until the prompts are overwritten.
7. **Workflow delivery coverage.** The delivery test checks the four agent files; the two new workflow paragraphs are covered at generator level only. The write path emits the generator output verbatim, so the gap is small.
8. **Permission pin is exact-string** (`config-v4-boundaries.test.ts:50-51`). It would not detect a broad allow such as `*`; the broad edit deny and the separate secret policies cover that case elsewhere. The pin is order-dependent and will need updating when the reviewer's grants legitimately change.
9. **Shared-file commit hygiene.** `src/cli/config.ts` and the three `dist/cli/config.*` outputs carry both this task's and the GUI task's hunks, and the single-line `.map` files cannot be split by hunk. Whole-file staging would put the GUI triggers into this task's commit. Either land both tasks together or rebuild `dist` at the intermediate state.
10. **Documentation is stale** (builder's statement confirmed). `README.md` L509 "Reviewer report", L524 "Routing" and L553 "Check ownership" lack the new rules; `CHANGELOG.md` has no entry. Historian after acceptance, as the owner intends.

### Observation outside this diff (no registry edit grant)

The task's registry entry already reads `status: "completed"`, `phase: "complete"` with `documentation.status: "pending"` while its own progress text records that no review verdict has been accepted. That is the state the new orchestrator paragraph and the existing key rule at `config.ts:580` ("Never set a task to `completed` while `documentation.status` is `pending`") both forbid. It is live evidence that these loop controls remain prompt-level guidance, as the workflow document itself states. The orchestrator should correct the entry to the review phase until this report is accepted.

### Declined to judge

- The four `kiki-gui-skill` trigger paragraphs (`config.ts:603`, `:635`, `:696`, `:720`): owned by `gui-design-source-adoption`, whose final review describes `config.ts` as the union of both tasks; excluded by the owner's instruction.
- Whether a reviewer running in a worktree can write to the main checkout under the relative `.agentic/reviews/**` grant ("in the active project" at `:718` versus "in the main checkout" at `:311`): v4 Location mechanics, explicitly excluded by the owner; this diff handles the denial path as intended.
- Save-denial handling for escalation reports (escalation also writes to `.agentic/reviews/*`, `config.ts:769`): outside the stated intent.
- `README.md` L646 ("existing installations receive the new prompt bodies on the next `kiki update`") against the non-TTY keep behavior: pre-existing documentation question for the historian.
- Registry state, the GUI plan and all other dirty files: outside the assigned scope.

### Assessment

Ready to merge: **with notes**. The implementation matches the approved narrow intent sentence for sentence, adds nothing beyond it except one clarifying sentence flagged above, changes no permissions, secret policy, Location rules or dependencies, and is covered by focused, suite, build, lint and delivery evidence. The full suite is not green for an environment reason that is verifiable from the test sources and unrelated to this delta. No critical or major finding with complete evidence remains.
