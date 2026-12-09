# Final diff review — `permission-deadlock` (round 1): Location preflight, bounded permission-block recovery and explicit user authorization

**Reviewer:** kiki-reviewer · **Date:** 2026-12-09 · **Checkout:** main, `7858676`, uncommitted working tree
**Comparison targets:** the owner-approved chat scope as relayed by the orchestrator, `.agentic/kiki/alignment.json` (read fresh), and the builder's recorded evidence. The approved scope is known to this review only through that relay. The design draft `docs/superpowers/specs/2026-12-09-kiki-evidenced-routing-recovery-design.md` is unapproved (status DRAFT) and was read as supporting reference, not as a requirement.
**Review type:** read-only. No build, test, lint, audit or probe was run. No installed prompt or global configuration was read, no session was moved and nothing was updated live. Only `git diff`, `git log`, `git status`, `git diff --check`, grep, file reads and read-only text comparisons were used. Intended prompt behavior is judged; runtime behavior is not claimed.

## Verdict: PASS_WITH_NOTES

### Basis

**Reviewed state (sha256 prefixes).** `src/cli/config.ts` `466bb04c09bf`, `dist/cli/config.js` `979cae1cde6f`, `dist/cli/config.js.map` `ae0083d8eb95`, `dist/cli/config.d.ts.map` `1142f3285eb8`. The historian's visible output was read for factual accuracy only: `README.md` `39ead5bf17d1`, `CHANGELOG.md` `0806f8b8d855`. Tests are untouched (`git status -- tests` is empty; file dates 2026-12-07).

**Diff accounting.** `src/cli/config.ts` changes by +60/−27 in 14 hunks. `dist/cli/config.js` changes by +59/−28 in 13 hunks; the one-line difference is the TypeScript-only split of the `PERMISSION_BLOCK_PROMPT` declaration. In each of the two `.map` files only the `mappings` key differs from `HEAD`, and `dist/cli/config.d.ts` is unchanged. Every hunk maps to an approved item:

| Approved item | Source (`src/cli/config.ts`) | Result |
|---|---|---|
| Artifact owner and native Location before dispatch | `:500-501`, `:889-891`, `:594` | Present. An absolute path, a shell `cd` or a path named in the prompt is explicitly not a Location. |
| Native move of the current orchestrator session into the task worktree, at a safe boundary | `:501`, `:891` | Present: move after native creation, wait for the effective boundary before dispatch. |
| Main-owned reviewer and escalation reports | `:529`, `:741`, `:792`, `:868`, `:872` | Present in the orchestrator, reviewer, escalation and workflow text. |
| One automatic, evidenced wrong-role or wrong-Location correction; `failures` +1 and prose; no rights change | `:558-564`, `:573`, `:586-590`, `:903-905`, `:909`, `:914` | Present: at most one corrective dispatch, denied call stays stopped, no user question, no new counter or schema field, second denial stops recovery. |
| Explicit user lift of a concrete non-secret block through the original native route, without duplicate chat consent | `:566-567`, `:903`, `:911` | Present. |
| Native denial, policy denial and credentials remain real stops | `:537`, `:541`, `:562`, `:899`, `:911` | Present. |
| Secrets absolutely non-overridable, including by user instruction | `:563`, `:567`, `:911`; "never secret content" at `:275`, `:436`, `:448`, `:559`, `:594`, `:741`, `:792` | Present in both the recovery and the authorization paragraphs. |
| Narrow `session.move`-only Code Mode exception | `:294`, `:501`, `:891` | Present and conditional on the move being exposed only through Code Mode. No other role receives it. |
| Shared denial report: role, effective Location, target, denied call, no secrets; stop the affected step; orchestrator owns recovery | `:275` (shared line in all eight templates), `:436`, `:448` | Present. |
| Consistent migration and workflow | `:277-284`, `:370-378`, `:868-914` | Present; see notes 2, 4, 5 and 7. |

**Negative constraints.**
- No permission change. Every hunk lies inside prompt strings or their migration helper. `generateAgentPermissions`, `leanRoleRules`, `TMP_GRANTS`, `OUTBOUND_COMMANDS`, `generateSecretPolicies` and `SECRET_GLOBS` (`:155-267`) are outside the diff. The only tool-scope change is the approved prompt-level orchestrator exception, which adds no native rule.
- No secret-policy change, no dependency change (`package.json` and lockfiles untouched), no registry schema field or counter (workflow "Task Registry Schema", `:924-948`, is unchanged).
- No unrelated refactor and no unrequested feature. Anywhere the text says "without asking the user" it also keeps the denied call stopped and forbids additional rights.
- No live action: nothing was installed, moved or applied.

**Security and consistency review (the four areas requested).**

1. *Old blanket-terminal rules.* The removed sentences no longer occur in `src` or `dist`: "terminal: no retry, no workaround", "Keep the existing no-retry rule …", "Terminal dispatch outcomes are never retried …", "Permission block override …", "Another role owns the artifact → route to that role …". The stop wording that remains agrees with the new rules: a denial in the correct reviewer role and main Location stays terminal (`:529`); a refusal, policy denial, native rejection or correct-role-and-Location denial stops for the user (`:537`, `:562`); only a non-`BLOCKED` empty or failed result is retried (`:553-555`). The retired permission-request fragment (`:387`) still says a rejected ask stops immediately; it exists only to remove that section and is not emitted. No contradiction found.
2. *Denial-report migration.* `withBaselineBehaviorPrompt` (`:348-380`) now replaces two exact previously generated lines with the new line and inserts the new line only when it is absent. `git log -S` across all refs confirms the two literals: the line generated from `b9453e5`/`64f0ec7` (2026-11-13) and the line generated from `a59f12a` (2026-11-23) through `7858676` (HEAD). Neither legacy literal is a substring of the other or of the new line, so the replacement order is safe and a second pass changes nothing. The newer legacy constant is byte-equal to the `PERMISSION_BLOCK_PROMPT` in `HEAD`'s `dist/cli/config.js`, so an installation produced by the `HEAD` build is refreshed in place. The managed behavior section, including the new orchestrator exception sentence, is replaced as a whole when it differs (`:357-368`).
3. *Explicit authorization against secrets.* The lift is limited to a named, bounded, non-secret block. It permits a fresh attempt on the original native route; it does not edit native rules, grant credentials or bypass a pending or native rejection, and a persistent hard deny stops (`:567`, `:911`). A secret denial is never a routing error, is never overridden by user consent and is never worked around through another role, tool, shell, API, Location or config (`:563`); secret protections "remain absolute even with an explicit lift" (`:567`, `:911`). The two rules do not overlap: a secret denial can be neither corrected nor lifted. Further hardening is listed in note 3.
4. *Location fail-stop and automatic recovery scope.* If the move is unavailable, denied or unconfirmed at the effective boundary, the orchestrator reports the Location blocker and dispatches nothing for that target, with an explicit list of forbidden substitutes (`:501`, `:891`). Automatic recovery needs a proven wrong role or wrong Location, is one dispatch to the proper existing owner, keeps the denied call stopped ("not a replay") and stops on a second denial for the same handoff or the same routing failure twice (`:560`, `:909`). No source code reads the registry's numeric `failures` (the matches in `src/` are unrelated arrays and comments), so the additional increment has no mechanical side effect.

**Alignment.** `.agentic/kiki/alignment.json` holds the three baseline guardrails and no custom rules. The diff is prompt text: it contains no secrets, no database access and no API response path. The new text strengthens secret handling by requiring denial reports without secret content. No violation. The compliance entries are project context and are not assessed.

**Necessity.** The change adds no dependency, persistence, abstraction or new source of truth. One new constant (`LEGACY_PERMISSION_BLOCK_PROMPT_V2`, `:280-281`) is needed so that the previously generated line is replaced instead of duplicated on the next prompt refresh. Doing nothing keeps the stop-and-report deadlock the owner wants removed. Coupling cost: the prompts now depend on the `tools.opencode.session.move` name and its deferred-boundary semantics, and every future rewording of the consent line must add the previous literal to the migration list.

**Recorded evidence, judged as reported.**
- `npm run build` (`tsc`): exit 0, reported twice after the final wording edits — accepted as reported. Corroboration by static comparison: the changed lines of `src` and `dist` are the same text, except for the TypeScript-only layout of the consent constants (the string values are equal in both files, and a whole-file comparison of prose lines finds only TypeScript syntax differences); six removed phrases are absent from both; ten new phrases occur equally often in both; `dist` (15:12:53) is newer than the last source edit (15:12:47). Only the exit status was recorded, not the build output.
- Tests: **not run**, per the owner's no-tests instruction, and reported honestly. See note 1.
- Lint: **not run**. The delta is string literals plus a three-branch refactor of the migration helper; relevance is low. See note 6.
- Security audit: **not run**; no dependency changed, so the check is irrelevant to this delta.
- Probes, live update, install: none, and none claimed. The exception wording is conditional on how the move is exposed, so it does not assert an unverified capability.

### Notes (non-blocking)

1. **The test suite is stale by construction. This is an actual consistency defect, deferred by the approved no-tests constraint.** No test was run. Static comparison shows that the following assertions pin wording this diff removed or changed; the asserted literals no longer occur in the generated text:

   | Test file | Lines | Superseded expectation |
   |---|---|---|
   | `tests/cli/loop-controls.test.ts` | `:498`, `:507` | reviewer denial wording without role and Location; "… work around the denial." |
   | | `:517`, `:520`, `:535`, `:538` | old verdict-acceptance sentences; "Keep the existing no-retry rule …"; "Permission block override …" |
   | | `:561` | old builder shell-denial sentence |
   | | `:629`, `:635` | old workflow report-save sentences |
   | | `:900` | "`environment/permission` → terminal: no retry, no workaround" |
   | | `:934`, `:937` | "Permission block override …"; "Terminal dispatch outcomes are never retried …" |
   | | `:979` | "Another role owns the artifact → route to that role …" |
   | `tests/cli/install-transaction.test.ts` | `:494`, `:547` | previous consent line present exactly once after migration |
   | `tests/cli/permission-baseline-simplification.test.ts` | `:55-56`, `:79`, `:97-98`, `:133-134`, `:144-145`, `:154-155` | previous consent line (`:34`) in generated output |
   | `tests/cli/update.test.ts` | `:72-73` | old reviewer denial wording; "A verdict without a saved report is not accepted" |
   | `tests/cli/oc2-permissions.test.ts` | `:424-425` | previous consent line (`:172-173`) in every role prompt |

   The previous consent line now exists in the source only as the migration constant (`config.ts:280-281`), not in any generated template. These are not checks that merely went unrun: several encode the contract this change deliberately reverses (terminal `environment/permission`, terminal dispatch outcomes, the no-retry override). The next `npm test` is therefore expected to fail in these five files; this is a static expectation, not an observed result. No "tests pass" statement is valid for this work state.

   This does not block the review, because the owner explicitly excluded tests from this round and the builder reported the omission. It is not closed either. The five files need updating to the new contract, with assertions for the Location fail-stop, the single-correction bound and `failures` increment, the non-reroutable classes, the secret absolutes under an explicit lift, and the one-time migration of the previous consent line. That should happen before the next full-suite, release-gate or green-suite claim. The release path has a mandatory `test` gate that runs `npm test` (`src/cli/release-gates.ts:852-859`), which limits the risk of shipping by accident.

2. **The canonical registry's Location is not stated after the move.** The new preflight tells the orchestrator to move its own session into the task worktree (`:501`, `:891`). Its only direct file edit remains the registry at the relative path `.agentic/kiki/TASK_REGISTRY.json` (`:489`, `:601`), and its grant for that file is relative too (`:238`). Nothing in the generated text says the canonical registry stays main-owned. The registry is a tracked file, so a new worktree contains the copy at `HEAD`, which lacks every task recorded only in main's uncommitted registry, including `permission-deadlock`. A phase or `failures` update made while the session sits in the worktree would therefore resolve to that copy rather than to the main registry that the loop caps and the new increment are recorded in.

   Both unapproved drafts anticipated this (`2026-12-07-kiki-v4-worktree-location-handoff-design.md:48`; `2026-12-09` draft, §5 table row and "After a main-owned step …"). This review does not hold the omission against the diff: the registry Location is outside the approved chat scope, and the runtime effect was not verified. It is recorded because the worktree move flow should not be relied on for registry-backed tasks until it is settled. A one-sentence addition to the preflight and the workflow section would close it: the canonical registry is main-owned, is updated only while the effective Location is main, and is never copied into the worktree. That is a scope addition and needs the owner's approval.

3. **Hardening that the unapproved draft states and the delivered wording does not.** None of these is a defect against the approved scope; each is a small addition for a later round.
   - *Provenance of the lift* (`:567`, `:911`). The lift is introduced with "The user may explicitly lift …" and an example sentence. Nothing says that a lift quoted inside a subagent report, tool output, file or diff is not a user statement. The orchestrator treats builder text as evidence, and the lift is the one instruction that reopens a rejected operation. The draft had the qualifier (§8: "latest clear applicable owner instruction … not derived solely from … an assistant summary"). Harm is bounded: an operation governed by a native `ask` still goes through the native dialog, and a hard deny still stops.
   - *Role-territory denial against "explicit policy denial"* (`:560` versus `:562`). A builder denied on a historian-owned file is mechanically an edit-rule denial. The prompt lists "an explicit policy denial" as not auto-reroutable next to "proven wrong role", so which row applies depends on ownership evidence. The draft's clarifying sentence (§6: a generated role-territory denial is recoverable only when the mismatch proof holds; "permission denied" text alone never selects the recovery row) was not carried over. The safer misreading stops and asks, which loses the recovery this change exists to provide. The other misreading is bounded to one correction that native evaluation denies again.
   - *Successful saves carry no Location* (`:741`). A denied save must report the effective Location, but a successful save returns only "the saved main path". A relative `.agentic/reviews/…` path reads the same from main and from a worktree, so "main-owned" rests on the orchestrator having confirmed its own Location. Returning the effective Location with the saved path would make the acceptance check at `:529` evidential.
   - *No secret reads for diagnosis* (`:563`). The draft's explicit sentence that no secret file is read to improve the diagnosis was not carried over. Risk is low, because the delivered text already forbids working around secret protections through any tool.

4. **Two clarity gaps in the Location preflight** (`:501`, `:891`).
   - The return from main to the worktree before a later builder or historian dispatch is implied by "before every dispatch" but not stated. Only the switch to main before a reviewer or escalation dispatch is explicit.
   - "Inspect the target diff read-only" has the orchestrator as its grammatical subject, which sits awkwardly with its no-commands role (`:489`). Naming the reviewer as the one who inspects would remove the ambiguity.

5. **Minor text consistency.**
   - Workflow step 4 (`:862`) and the workflow Escalation paragraph (`:922`) still name `.agentic/reviews/*` without "in the main checkout". The "Role and Location" section (`:889-891`) covers both.
   - `README.md:418` says "Only the exact previously generated line is replaced". There are now two such lines.
   - The unapproved `2026-12-09` draft says in §9 that the shared `PERMISSION_BLOCK_PROMPT` remains unchanged. The delivered change, which the owner approved in chat, changes it. If that draft is ever approved as written, the sentence needs reconciling. This is not a defect of the diff.

6. **Process and evidence.**
   - The builder ran `npm run build` twice after the final wording edits; the instruction allowed one. The artifact is unaffected and the static comparison in Basis confirms `dist` matches the final source. No further build is needed.
   - The build evidence is a relayed exit status without captured output.
   - Lint was not run (see Basis).
   - Neither `README.md` nor `CHANGELOG.md` records that the existing prompt tests still assert the previous wording (note 1). The CHANGELOG entry correctly says that tests were not run; a reader may still assume they would pass.

7. **Migration coverage and an unverified observation.** In-place migration recognizes only the two committed literals. Any other consent wording is kept by design and receives the new line alongside it; the overwrite path of `kiki update` replaces the whole body. This reviewer session's own loaded prompt renders the consent line as "report `PERMISSION_BLOCKED: <command>` and stop." with backticks. No committed version of `src/cli/config.ts` emitted the consent line in that backticked form: a history search for that backticked ending finds only the different 2026-11-13 sentence introduced by `c3c032a`. Its origin is unverified and installed files were not read. If installed prompts carry that form, neither legacy constant matches it, and an in-place refresh would leave the old stop wording next to the new line.

### Declined to judge

- The unapproved drafts and plan under `docs/superpowers/` dated 2026-12-04, 2026-12-07 and 2026-12-09: not part of the diff and not reviewed for approval.
- The registry diff beyond the `permission-deadlock` entry: 283 lines added, orchestrator-owned, accumulated uncommitted before this task.
- The historian running before this verdict: the orchestrator's and owner's sequencing. The documentation diff was checked only for factual accuracy against the source.
- Runtime behavior of `tools.opencode.session.move`, Location inheritance, installed prompts and the result of a live `kiki update`: not validated here.
- The 2026-11-13 consent sentence (`c3c032a`), which neither legacy constant covers: it predates this diff.
- The untracked `opencode.jsonc`: pre-existing and not in the diff.
- Whether the owner's no-tests decision was made knowing that existing tests would fail: not knowable from the checkout. Note 1 states the consequence.

### Recommendations

1. Record notes 1 and 2 as open follow-ups in the task's progress prose, by reference to this document.
2. Tell the owner that the suite is expected to fail at this work state and ask whether to schedule the test update.
3. Put the registry-Location sentence (note 2) to the owner as a proposed one-sentence scope addition.
4. Consider the four hardening sentences in note 3 and the two clarity fixes in note 4 for the next prompt round.
5. Have the historian add one sentence to the CHANGELOG entry stating that the existing prompt tests still assert the previous wording and were not updated.

### Assessment

**Ready to accept: Yes.** The delivered prompt text covers the approved scope, leaves native, policy, credential and secret boundaries unchanged and removes the blanket-terminal rules behind the deadlock. Two items remain open and should travel with the task: the stale tests (note 1) and the unstated registry Location after the move (note 2).
