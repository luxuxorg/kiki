# Final diff review — `worktree-creation-block`: `worktree_create` added to the orchestrator's Code Mode exception

**Reviewer:** kiki-reviewer · **Date:** 2026-12-10 · **Checkout:** main, `ebc367b`, uncommitted working tree
**Comparison targets:** the owner approval as relayed by the orchestrator, `.agentic/kiki/alignment.json` (read fresh), and the builder's recorded evidence. The approval is known to this review only through that relay: add native `tools.opencode.worktree_create` to the existing sole `session.move` Code Mode exception; exactly one intended native call per execute action; creation first, then a separate move; wait for the effective boundary before dispatch; no arbitrary JavaScript, search, other tools or general Code Mode; secret and native approval stops preserved; no broader policies, permission arrays or dependency changes.
**Review type:** read-only. No build, test, lint, audit or probe was run, and no subagent was used. Only `git diff`, `git status`, `git diff --check`, grep, file reads and read-only text comparisons (including a decode of the existing source map) were used. Prompt wording is judged; runtime behavior is not claimed.

## Verdict: PASS_WITH_NOTES

### Basis

**Reviewed state (sha256 prefixes).** `src/cli/config.ts` `0b80941e498c`, `dist/cli/config.js` `8743fd11a35f`, `dist/cli/config.js.map` `f6fcfaaca0f5`, `tests/cli/permission-baseline-simplification.test.ts` `3940d8c4c4c6`; historian's output read for factual accuracy: `README.md` `eb6b0766c80d`, `CHANGELOG.md` `6d14a1824e77`. The hashes were the same at the start and the end of the review.

**Diff accounting.** Six files, +22/−16:

| File | Change |
|---|---|
| `src/cli/config.ts` | +3/−3: lines `:294`, `:501`, `:891`; no other line differs from `HEAD` |
| `tests/cli/permission-baseline-simplification.test.ts` | +1/−1: the orchestrator literal at `:36`; `it` count 11 → 11 |
| `dist/cli/config.js` | +3/−3: lines `:219`, `:414`, `:798` |
| `dist/cli/config.js.map` | only the `mappings` value |
| `README.md` | one hunk, `:376-381` |
| `CHANGELOG.md` | one hunk, `:51-58` (Unreleased → Changed) |

**Approved scope against the source.**

| Approved item | Source (`src/cli/config.ts`) | Result |
|---|---|---|
| `worktree_create` added to the exception | `:294`, `:501`, `:891` | Present. Each sentence names `tools.opencode.worktree_create` once and `tools.opencode.session.move` once. No other role's line changed (`:296-305`). |
| Exactly one intended native call per execute action | `:294` ("pro Code-Mode-Execute-Aktion genau ein beabsichtigter nativer Aufruf"); `:501`, `:891` ("two separate execute actions with exactly one intended native call each") | Present. |
| Creation first, then a separate move of the orchestrator's own session | all three | Present ("first …, then a separate … for your own session"). |
| Wait for the effective boundary before dispatch | all three | Present. |
| No arbitrary JavaScript, search, other tools or general Code Mode | all three | Present. `worktree_list` and `worktree_remove` are not named and stay excluded by "andere Tools" / "other tools". |
| Secret and native approval stops preserved | outside the diff | Unchanged: `PERMISSION_BLOCK_PROMPT` `:275`, `generateSecretPolicies` `:262-267`, `generateAgentPermissions` `:221-250` and the secret and approval paragraphs of the orchestrator template. The Location fail-stop at the end of `:501` and `:891` is kept and now also covers a denied creation. |
| No policy, permission-array or dependency change | `git status`, diff | `package.json` and `package-lock.json` are identical to `HEAD`. The three changed lines lie inside prompt strings. |

**Exact wording delta.**
- `:294` (German tool line): the first 105 characters ("Verhaltensregel: … Ausnahme: ") and the final period are kept; the rest is replaced. Length 267 → 485 characters.
- `:501` (orchestrator preflight): the sentence from "the session-move operation is exposed only through Code Mode" to "cannot be confirmed at the effective boundary" is replaced. The fail-stop tail ("report the exact Location blocker and dispatch nothing …") is unchanged. The words "at the effective boundary" no longer stand in the stop clause; the wait is now stated in the sentence before it.
- `:891` (workflow "Role and Location"): the sentence from "the session move is exposed only through Code Mode" to "An unavailable, denied or unconfirmed" is replaced. The tail is unchanged.

**Generated output.** `dist/cli/config.js:414` and `:798` are byte-equal to `src/cli/config.ts:501` and `:891`. `dist/cli/config.js:219` equals `:294` except for leading indentation, which is normal compiler output. The decoded source map points `:219` → `:294`, `:414` → `:501` and `:798` → `:891`. Between `HEAD` and the working tree only the mapping of generated line 219 differs: its closing segments moved from columns 284/285 to 502/503, which is exactly the 218-character growth of the German line. The number of generated lines is unchanged (907), and `dist/cli/config.d.ts` is not modified. `dist` (12:20:45) is newer than the last source edit (12:20:03).

**Tests: static check only, nothing executed.**
- The changed expectation at `tests/cli/permission-baseline-simplification.test.ts:36` is byte-equal to the `:294` literal (485 characters). `behaviorToolLine` is emitted once per template through the managed section (`:312`), so the "once" assertion at `:53` holds by construction.
- Every quoted string literal of eight or more characters under `tests/` (10,441 literals in 75 files) was compared with the three old and three new sentences. Of the 107 that overlap, 105 occur in both the old and the new text, so their status does not change. `tests/integration/opencode-global-agents.test.ts:137` (`.worktree`) is a `mkdirSync` path, not an assertion. The remaining one is the updated literal at `:36`.
- No test contains the removed wording ("ein einzelner nativer", "general Code Mode", "one Code Mode exception", "effective boundary", "Location blocker", "Code Mode exception").
- The negated assertions in the files that read generated prompts target other text. `/Kein Web/` and `/kein MCP/` (`tests/cli/oc2-permissions.test.ts:378-379`) still match the retained prefix.
- Limit: this method covers quoted literals. Assertions built by concatenation or by regular expressions were checked only by reading the negated assertions.

**Documentation.** `README.md:374-381` and `CHANGELOG.md:51-58` describe the new exception as the source now reads it, including the sentence that no native permissions, secret policy or dependencies changed. The only other places that still state the previous single-call exception are the unapproved draft spec (note 3) and historical review reports.

**Alignment.** `.agentic/kiki/alignment.json` holds the three baseline guardrails and no custom rules. The delta is prompt text, one test literal, generated output and documentation. It contains no secrets, no database access and no API response path. No violation. The compliance entries are project context and are not assessed.

**Necessity.**
- *Existing sources.* The approved v4 boundaries already name `tools.opencode.worktree_create` as a native way to create worktrees and reject shell `git worktree add` (`docs/superpowers/specs/2026-12-04-kiki-v4-boundaries-and-oc2-alignment-design.md:98-100`). The shared baseline line says "Create worktrees through OpenCode." (`src/cli/config.ts:315`). Before this change the orchestrator was allowed a Code Mode call only for `session.move` (`HEAD:src/cli/config.ts:294`, `:501`, `:891`), so it had no permitted route to a creation call that is exposed only through Code Mode. That matches the registry entry `worktree-creation-block` ("Diagnose latest Noema orchestrator refusal to create a native worktree").
- *Evidence that the call is Code Mode only.* In this reviewer's session, `tools.opencode.worktree_create` and `tools.opencode.session.move` are listed as Code Mode tools, and the direct tool list has no worktree tool. This is evidence for the reviewer's session on the current OpenCode build only. The orchestrator's session and the live installation were not inspected.
- *Null alternative.* With no change, an obedient orchestrator either refuses again or uses a route the prompt forbids.
- *Additions and coupling.* The change adds no dependency, persistence, abstraction or permission rule. Its coupling cost is that the prompt now names a second OpenCode tool whose exposure can change between versions; the wording is conditional on each call being reachable only through Code Mode, as before.
- *Migration.* The German line is inside the managed `## Kiki baseline behavior (v1)` section, which `withBaselineBehaviorPrompt` replaces as a whole when it differs (`src/cli/config.ts:357-368`). An installed orchestrator prompt therefore refreshes on the next `kiki update` without a new legacy constant. The two English paragraphs are outside the managed section and reach an installed prompt only through the normal overwrite path, as before.

**Recorded evidence, judged as reported.**
- `npm run build` (`tsc`): exit 0, as relayed through the orchestrator. Accepted and corroborated by the static comparison of `src` and `dist` above. Only the exit status was recorded, not the build output.
- Tests (`vitest run`): **not run**. See note 1.
- Lint (`eslint "src/**/*.ts"`): **not run**. The source delta is string content only, so the check has low relevance for this delta.
- Security audit: **not run**; no dependency changed.
- Probes, live update, install: none, and none claimed.

### Notes (non-blocking)

1. **No test was executed for this state.** The pass or fail of `tests/cli/permission-baseline-simplification.test.ts` and of the other prompt-reading files is evidenced only by the static comparison above. The registry entry for this task does not record whether the owner accepted that no test runs. A focused run of `tests/cli/permission-baseline-simplification.test.ts`, `tests/cli/oc2-permissions.test.ts` and `tests/cli/loop-controls.test.ts` would close this note if tests are allowed.
2. **A standalone session move is no longer named explicitly (`:501`, `:891`).** The previous text made "the single native `tools.opencode.session.move` call for your own session" the exception whenever the move is Code Mode only. The new text describes the exception as "two separate execute actions … first `tools.opencode.worktree_create`, then a separate `tools.opencode.session.move`". The same paragraphs still require moves that follow no creation (back to main for a registry write or a reviewer dispatch, and the return to the worktree). The German line supports the per-call reading ("pro Code-Mode-Execute-Aktion genau ein … Aufruf", "jeweils"), and an orchestrator that reads the English text as a one-time pair would stop and report a blocker rather than act outside the rule. The effect at runtime was not tested. A clarifying half-sentence (each of the two calls may be used on its own, one per action) would remove the ambiguity.
3. **The condition differs between the three sentences.** `:501` says "worktree creation **and** the session move are exposed only through Code Mode"; `:891` says "creation **or** the session move"; `:294` applies the condition to each call ("jeweils"). If only one of the two calls were Code Mode only, `:501` would grant no exception in a mixed setup. All three hold in the setup this change targets, where both calls are Code Mode only.
4. **The draft spec still states the single-call exception.** `docs/superpowers/specs/2026-12-09-kiki-evidenced-routing-recovery-design.md:88` ("exactly one exception … only the single `tools.opencode.session.move` … call") and `:159` ("adding only the single native `session.move` exception") now contradict the owner-approved and implemented wording. The document is an unapproved draft and is not a requirement for this review. It should be brought in line through the normal spec loop so that a later implementation does not restore the old wording.
5. **The prompt names the call but not its argument.** The move target must be the directory that `worktree_create` returns; the sentences do not say so. They also depend on the orchestrator's session listing both calls in its Code Mode catalog, because `search` is forbidden. This is unverified at runtime.
6. **The English sentences have no test.** Only the German tool line is pinned (`tests/cli/permission-baseline-simplification.test.ts:36`, `:53`). The wording at `:501` and `:891` is unpinned, as it was before this change.
7. **Outside this delta.** The working-tree diff of `.agentic/kiki/TASK_REGISTRY.json` (+292 lines) and the untracked specs, plans, review reports and `opencode.jsonc` existed before this change and were not reviewed, apart from the new `worktree-creation-block` entry. The historian's and the builder's files do not overlap.

### Not judged

- Runtime behavior of `tools.opencode.worktree_create` and `tools.opencode.session.move`, the effective boundary, Location inheritance, installed prompts and the result of a live `kiki update`.
- The registry beyond the new entry, and the untracked drafts.

### Assessment

**Ready to accept: Yes, with the notes above.** The source changes exactly three prompt sentences and nothing else, and each change matches the approved scope. The test literal is byte-equal to the source, no other test expectation is affected by the changed text, the generated output corresponds to the source, and the documentation is accurate. No permission rule, secret rule or dependency changed. Nothing was executed in this review, so this verdict makes no statement about test results or runtime behavior.
