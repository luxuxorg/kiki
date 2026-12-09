# Final source review — `permission-deadlock` (round 2): test-expectation update and canonical registry Location

**Reviewer:** kiki-reviewer · **Date:** 2026-12-09 · **Checkout:** main, `7858676`, uncommitted working tree
**Comparison targets:** the owner-directed scope of this continuation as relayed by the orchestrator (update the stale test expectations in five existing files; add the canonical registry Location rule and name the reviewer or escalation as the one who inspects the diff), the accepted round-1 review (`.agentic/reviews/2026-12-09-permission-block-recovery-prompt-review.md`), and `.agentic/kiki/alignment.json` (read fresh).
**Review type:** read-only. No test, probe, lint, security check or build was run. No installed prompt or global configuration was read, no session was moved and nothing was updated live. The checks used were `git diff`, `git show`, `git status`, `git diff --check`, grep, file reads and read-only text comparisons. Nothing in the test files was executed or type-compiled; runtime behavior is not claimed.

## Verdict: FAIL

### Blocking item

**Reason:** implementation · **Severity:** major

The owner-directed work of this round was to make the existing prompt tests consistent with the generated text. Two assertions in `tests/cli/loop-controls.test.ts` still contradict the source, so two test cases cannot pass as written. This is a static substring conclusion; the tests were not run.

- **a. A newly written assertion uses the workflow wording for the orchestrator prompt.** `tests/cli/loop-controls.test.ts:939` (in `R5_non_resend_and_bounded_permission_recovery`) expects the orchestrator body to contain `Dispatch outcomes never resend the same prompt`. The orchestrator template says `These outcomes never resend the same prompt:` (`src/cli/config.ts:548`). The asserted phrase exists only in the workflow template (`src/cli/config.ts:903`). The line was rewritten in this round.
- **b. One stale assertion was not updated.** `tests/cli/loop-controls.test.ts:1029` (in `R13_caps_use_existing_failures_and_phase_prose`) expects `The same failure twice stops automatic work.` with a trailing period. Since round 1 the orchestrator text reads `The same failure twice stops automatic work; a second denial for the same blocked handoff stops corrected dispatch.` (`src/cli/config.ts:589`). The expectation is unchanged from `HEAD` and was missed by the update. The round-1 list of stale assertions missed it too.

Why this blocks: a test case that fails by construction is the same kind of defect this round was asked to remove. In each of the two cases the assertions that follow the failing one are never evaluated, including four of the new recovery assertions.

What resolves it (two test literals; no prompt change is needed):
- At `:939`, expect `These outcomes never resend the same prompt`, or assert `Dispatch outcomes never resend the same prompt` against `generateWorkflowTemplate`.
- At `:1029`, expect the phrase without the trailing period, or the full new sentence.

A static re-check of the two lines is enough to confirm the correction. A focused run of the five files would be stronger evidence if the owner allows tests to be executed.

### Basis

**Reviewed state (sha256 prefixes).** `src/cli/config.ts` `b3fa7e7f9557`, `dist/cli/config.js` `3dc1f3d0441d`, `dist/cli/config.js.map` `a4f4b8014418`, `dist/cli/config.d.ts.map` `1142f3285eb8` (unchanged since round 1); tests: `loop-controls` `1e1605379933`, `install-transaction` `7a458538dd5a`, `permission-baseline-simplification` `40f87ee72257`, `update` `de57b17e959d`, `oc2-permissions` `5cd25de74f45`; `README.md` `8f457db648ab`, `CHANGELOG.md` `34fbb4d88bb6`.

**Exact delta since round 1.** The builder's pre-change inventory (`/tmp/opencode/kiki-3pDcVn/tracked-before.patch`, 16:19) was applied to `HEAD` copies in a scratch directory. The reconstructed files have the same SHA-256 prefixes as the round-1 review recorded (`src/cli/config.ts` `466bb04c09bf`, `dist/cli/config.js` `979cae1cde6f`, `README.md` `39ead5bf17d1`, `CHANGELOG.md` `0806f8b8d855`), so the comparison is against the exact accepted state. A line and word comparison of the reconstructed source with the current source shows only the registry and inspector wording below.

**Source: five lines changed, all within the two requested gaps.**

| Line (`src/cli/config.ts`) | Change | Result |
|---|---|---|
| `:489` | Orchestrator role: the registry is "main-owned" and is edited "only while your effective Location is main". | Matches the owner's rule. |
| `:501` | Preflight: the registry "remains the single main-owned source; never copy it into a worktree"; switch to main before a registry write and return to the task worktree before any further worktree dispatch. The reviewer or escalation, "not the orchestrator", inspects the diff. | Matches. |
| `:519` | Process step 8: "Switch to main and update the main-owned" registry. | Matches. |
| `:878` | Workflow step 8: same rule. | Matches. |
| `:891` | Workflow "Role and Location": same registry rule and the same inspector. | Matches. |

The rest of the file is byte-identical to round 1. In particular the shared denial line, the secret-denial rule, the explicit-authorization paragraph and every permission generator are unchanged, so the secret and native gates are as accepted in round 1.

**Consistency of the new rule.** The registry rule agrees with the existing instruction to update the registry after every phase transition, because the role sentence now conditions that edit on the effective Location being main. The fail-stop sentence at the end of the preflight is unchanged and still forbids an absolute-path write. No new contradiction with another part of the prompt was found by reading.

**Generated output.** `dist/cli/config.js` differs from round 1 in exactly five lines (`:402`, `:414`, `:432`, `:785`, `:798`), which mirror the five source lines. `dist` (16:22:31) is newer than the last source edit (16:22:24). `dist/cli/config.d.ts` is identical to `HEAD`, and the two `.map` files differ from `HEAD` only in the `mappings` key.

**Tests.** Five files changed; `git status` shows no other test change. The number of `it` blocks is unchanged in each file (36, 22, 11, 6, 12), so no test case was added.

| File | Changed expectations | Static result |
|---|---|---|
| `tests/cli/loop-controls.test.ts` | 14 rewritten, 5 added inside two existing tests | 18 match; 1 rewritten (`:939`) and 1 untouched (`:1029`) do not |
| `tests/cli/install-transaction.test.ts` | 2 consent literals | Match by reading the migration helper |
| `tests/cli/permission-baseline-simplification.test.ts` | 2 constants; 4 assertions added for the migration of the previous consent line | Match by reading the migration helper |
| `tests/cli/update.test.ts` | 2 | Match |
| `tests/cli/oc2-permissions.test.ts` | 1 consent constant, 4 assertions and 1 comment | Match; the new consent line appears once in each of the eight roles |

Method: every `toContain` and `not.toContain` string assertion in the ten test files that consume generated prompts was compared with an approximation of the emitted prompt text. The approximation was built from the source by extracting each template, substituting the constants and un-escaping. Of 303 positive assertions, 299 are present and 2 are absent (item a and item b above); the remaining 2 (`:323`, `:371`) use an interpolated command literal that the comparison cannot parse and were checked by hand and match. All 15 negated assertions are correctly absent. Assertions on the output of the migration helper were checked by reading the code, not by the comparison.

The updated assertions no longer assert the old terminal or consent behavior. They state the new contract: a permission block is classified for recovery, `environment/permission` stops automatic work, a report-save denial keeps the verdict provisional, and the consent line carries role, Location, target and the denied call.

**Documentation.** The historian's delta since round 1 is accurate against the source: `README.md:400-411` and `CHANGELOG.md:42-48` state the registry rule and name the reviewer or escalation as the inspector. The CHANGELOG still says that tests were not run, which is correct.

**Alignment.** `.agentic/kiki/alignment.json` holds the three baseline guardrails and no custom rules. The delta is test expectations, prompt text and documentation. It contains no secrets, no database access and no API response path. No violation.

**Recorded evidence, judged as reported.**
- `npm run build`: exit 0 after the final source edit — accepted as reported and corroborated by the five-line `dist` parity above. The builder ran the build twice in this continuation, as in round 1. The artifact is unaffected and no further build is needed.
- Tests: **not run**, by the owner's instruction. See the blocking item.
- Lint: **not run**. `npm run lint` covers `src/**/*.ts` only, so the test delta is outside its scope; the source delta is string content.
- Security audit: **not run**; no dependency changed.
- Probes, live update, install: none, and none claimed.

### Current state against the round-1 notes

| Round-1 note | Current state |
|---|---|
| 1. Stale tests | Largely addressed. Five files were updated without adding test cases. Two assertions in `tests/cli/loop-controls.test.ts` remain inconsistent with the source and are the blocking item above. |
| 2. Registry Location after the move | Addressed in the source (`:489`, `:501`, `:519`, `:878`, `:891`) and in the documentation. No test pins the new wording, because the owner asked for no new test cases. Runtime behavior is unverified. |
| 3. Hardening (provenance of the lift, role-territory against policy denial, Location on a successful save, no secret reads for diagnosis) | Not requested in this round; the text is unchanged and the note still applies. |
| 4. Clarity gaps in the preflight | Addressed. The return to the task worktree is now stated (`:501`, `:891`), and the reviewer or escalation is named as the one who inspects the diff. |
| 5. Minor text consistency | Unchanged. Workflow step 4 (`:862`) and the workflow Escalation paragraph (`:922`) still name `.agentic/reviews/*` without "in the main checkout". `README.md:422-424` still says "the exact previously generated line" although there are now two. The unapproved 2026-12-09 draft still says the shared denial line remains unchanged. |
| 6. Process and evidence | The build again ran twice. The build evidence is a relayed exit status. Lint was not run. The documentation does not mention that test expectations were changed. |
| 7. Migration coverage and the unverified observation | Unchanged. |

### Other notes (non-blocking)

1. **The handoff understates the test delta.** "Existing stale expectations only" and "existing migration test extended to V2" describe most of the change, but five assertions were also added inside two existing tests in `tests/cli/loop-controls.test.ts`: four in `R5_non_resend_and_bounded_permission_recovery` (`:955-965`) and one in the workflow test (`:640-642`). No test case was added. All five match the source. These additions were recommended in round 1 and are within the requested gap.
2. **The new rules are not pinned by tests.** By the owner's direction no test case was added, so the registry Location rule, the Location fail-stop and the inspector wording have no test.
3. **The return to the worktree is stated by analogy.** `:501` and `:891` say "just as you return from a main-owned report" instead of giving the return its own instruction. The meaning is clear enough to read.

### Declined to judge

- Round-1 notes 3, 5 and 7 beyond restating that they still apply: the owner limited this round to two gaps.
- Runtime behavior of `tools.opencode.session.move`, Location inheritance, installed prompts, the live `kiki update` result and the test suite's actual pass or fail.
- The documentation beyond factual accuracy against the source.
- The registry diff beyond the `permission-deadlock` entry, the unapproved drafts under `docs/superpowers/` and the untracked `opencode.jsonc`.

### Assessment

**Ready to accept: No.** The source change is correct and limited to the five lines the owner asked for, the generated output matches it, and the documentation is accurate. The test update is one round of checking short: two assertions in `tests/cli/loop-controls.test.ts` (`:939`, `:1029`) contradict the generated text and keep two test cases red by construction. Correcting those two literals is enough; the prompt text does not need to change.
