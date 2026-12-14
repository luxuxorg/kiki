# Final diff review — `dispatch-scope-necessity`: task-worded handover, in-place spec reduction, spec review with a draft baseline

**Reviewer:** kiki-reviewer · **Date:** 2026-12-14 · **Reviewed checkout:** task worktree `dispatch-scope-necessity` at `c5b1fdb` (equal to main `HEAD`), uncommitted working tree. This report is saved in the main checkout.
**Comparison targets:** the owner approval as relayed by the orchestrator (proposals 1, 3 and 4, the final iterated proposal 2, spec and plan files waived, the relay serving as the sufficient directive), `.agentic/kiki/alignment.json` (read fresh) and the builder's recorded evidence (registry progress prose for the task plus the orchestrator's relay). The approval is known to this review only through that relay.
**Review type:** read-only. No build, test, lint, audit, install, live update, commit or probe was run, and no subagent was used. Only `git status`, `git diff`, `git grep`, hashes, file reads and read-only text comparisons were used. Prompt wording is judged; runtime behavior is not claimed.

## Verdict: PASS_WITH_NOTES

### Basis

**Reviewed state (sha256 prefixes, identical at the start and the end of the review).** `src/cli/config.ts` `e21abe87a65d`, `dist/cli/config.js` `2077e03937fb`, `dist/cli/config.js.map` `7db056e39920`, `dist/cli/config.d.ts.map` `6d49356d2faa`, `tests/cli/loop-controls.test.ts` `dd878d2c1e2e`, `tests/cli/install.test.ts` `1666d8e3843e`.

**Diff accounting.** Six tracked files, +133/−19; no untracked file, no other modification:

| File | Change |
|---|---|
| `src/cli/config.ts` | +15/−8, all inside prompt strings: orchestrator `:513`, `:526`, `:596`; brainstormer `:625`; reviewer `:736`, `:742`, `:743`, `:760`, `:762`; workflow `:860`, `:885`, `:889`, `:891`, `:898` |
| `dist/cli/config.js` | +15/−8, the same sentences at `:426`, `:439`, `:509`, `:537`, `:644`, `:650`, `:651`, `:668`, `:670`, `:767`, `:792`, `:796`, `:798`, `:805` |
| `dist/cli/config.js.map`, `dist/cli/config.d.ts.map` | only the `mappings` value |
| `tests/cli/loop-controls.test.ts` | +92/−1: one expectation updated at `:383`; one `describe` with four tests added at `:1575-1663` |
| `tests/cli/install.test.ts` | +9: three expectations at `:161-169` |

`dist/cli/config.d.ts`, `package.json`, `package-lock.json`, `README.md`, `CHANGELOG.md`, the permission generators (`generateAgentPermissions` `:221`, `generateGlobalPermissions` `:253`, `generateSecretPolicies` `:262`), `PERMISSION_BLOCK_PROMPT`, `ALIGNMENT_GUARDRAIL_PROMPT`, `NECESSITY_CRITERIA` and `withBaselineBehaviorPrompt` are identical to `HEAD`.

**Approved semantics against the source.**

| Required semantics (as relayed) | Source (`src/cli/config.ts`) | Result |
|---|---|---|
| 1. Orchestrator hands over the user's task in the user's words plus the later governing instructions; no orchestrator-authored requirements, mechanisms or tests; added context is clearly orchestrator context | orchestrator Key Rules `:596`; workflow "Handover" `:898` | Present. "the user's task statement and the user's later instructions in the user's own words … marked as such"; "Do not replace them with a requirements list of your own, and do not add requirements, mechanisms or tests in your own name"; "context you add is labelled as orchestrator context, never as a user requirement". |
| 2. A narrowing user instruction replaces the affected earlier requirements and authorizes cutting the spec | orchestrator Ownership `:526`; workflow `:860`, `:885` | Present: "replaces the affected earlier requirements and authorizes cutting the spec accordingly". |
| 2. Approval is requested on the full draft, every element beyond the user's request is named, and a summary omitting checks or mechanisms is never the approval basis | orchestrator `:526`; workflow `:860` | Present: "Ask for spec approval on the draft itself, name every element beyond the user's request, and do not offer a summary that omits checks or mechanisms as an approval basis." |
| 2. Brainstormer edits the current spec: cut requirements, mechanisms and acceptance criteria are removed and affected sections rewritten; no retained history or change notes; untouched requirements and security boundaries and the VCS/review history are preserved | brainstormer item 5 `:625`; workflow `:860` | Present: "remove the cut requirements, mechanisms and acceptance criteria, and rewrite affected sections to describe only the remaining scope. Do not keep removed scope as historical text or merely append a change note. Preserve untouched requirements and security boundaries; earlier versions remain in version control and review history." |
| 3. Necessity check extended to spec review; draft baseline is the handed-over user's task wording, not the draft; each added element is checked against null/reuse and the smallest sufficient change; approval settles goals, not the necessity of technical means, which stays checked at plan review | reviewer `:736`, `:742`, `:743`, `:760`, `:762`; workflow Necessity Gate `:889`, `:891` | Present in the reviewer prompt and the workflow document with the same 533-character baseline paragraph. |
| 3. Existing routing and guardrails preserved | outside the diff | Unchanged. The orchestrator sections "Routing Review Verdicts" (`:529-538`), "Loop Caps and Recording" (`:586-592`) and the workflow "Orchestrator Routing and Loop Caps" (`:900-912`) have no hunk. The guardrail block is not in the diff. |
| 4. Orchestrator dispatches a reviewer spec review of the current draft before each approval request unless the user explicitly declines; sequential; no new phase or schema | orchestrator Process step 2 `:513`; workflow `:860` | Present: "Before each request for spec approval, dispatch `kiki-reviewer` for the spec review of the current draft, unless the user explicitly declines that review." The sentence follows the brainstormer dispatch in the same step, which fixes the order. The registry schema (`:935-952`) and its `phase` list are unchanged; no counter, field, verdict, Reason or CLI command is added. |

**Exact wording delta.**
- `:513`: one sentence appended to step 2 (spec review before each approval request, decline clause).
- `:526`: one line added to Ownership (narrowing authorization, approval on the draft itself, naming elements beyond the request, no summary as approval basis).
- `:596`: one Key Rule added ("Hand over the task, not a scope.").
- `:625`: brainstormer item 5 added.
- `:736`: reviewer role sentence replaced ("Review draft specs, plans and code against the user's task wording, the approved spec and the approved plan.").
- `:742`: instruction 4 now names "code diff, spec draft or plan" and adds the spec-review comparison against the handed-over task wording with quoted draft passages; the plan-review and code-review clauses are retained.
- `:743`: instruction 5 now reads "Judge the diff, plan or spec draft plus the recorded evidence."; the rest of the sentence is retained.
- `:760`, `:762`: the necessity scope now covers "every spec review, plan review and final review" and "the spec (the draft in a spec review; the approved spec otherwise)"; the baseline paragraph is added after the criteria. The "Focus per artifact" paragraph is retained.
- `:860`: workflow Brainstorm extended by the spec review, report location, existing routing, standing necessity check, approval-basis and reduction rules; the closing sentence on the spec's existing prose is retained.
- `:885`: workflow Ownership extended by the narrowing sentence.
- `:889`, `:891`: workflow Necessity Gate mirrors the reviewer.
- `:898`: workflow "Handover" paragraph added, same content as `:596` without the bold rule label.

**Generated output.** The added and removed lines of `git diff -- dist/cli/config.js` are identical to those of `git diff -- src/cli/config.ts` (compared as text). `dist/cli/config.js` (13:11:42) is newer than the last edit of `src/cli/config.ts` (13:11:16). `dist/cli/config.d.ts` is not modified, which matches the absence of any signature change. The workflow template (`generateWorkflowTemplate`) and the agent prompts carry the same rules; no other tracked copy of the prompt or workflow text exists in the repository.

**Role boundaries.** The orchestrator text adds dispatch, handover and approval-request duties only; "NEVER do implementation, spec, plan, review, or documentation work yourself" (`:602`) is unchanged, and the workflow names the brainstormer as the editor of the draft (`:860`). The brainstormer edits only its own artifact (`:625`) and still writes no source code. The reviewer reads the draft and still "do[es] not edit the plan or spec" (`:744`); its reports stay main-owned. No role receives a new tool, permission or write target.

**Tests: static check only, nothing executed.**
- Every assertion string of at least 12 characters in the new block of `tests/cli/loop-controls.test.ts` (`:1575-1663`) and in `tests/cli/install.test.ts:161-169` is a substring of the corresponding template in `src/cli/config.ts` after unescaping the template backticks. The strings not found are describe/test names, assertion labels and the two intentional old-wording negations.
- The two negations (`:1628`, `:1631`) target the exact previous wording ("In every plan review and final review, check the approved spec"; "in every plan review and final review, from existing spec/plan/code substance"), and that wording is absent from the source.
- Under `tests/` the previous wording occurs only in those two negations. No other test, fixture or integration file quotes a changed sentence.
- The new tests run against both configured path variants (`CONFIGS`), and `install.test.ts` checks the sentences in the installed agent files, not only in the generator.
- Each semantics has at least one positive assertion in the agent prompt and one in the workflow document. The reviewer role sentence (`:736`) has no direct assertion; its spec-review clause (`:742`) does.
- Limit: these tests pin wording. They do not show that a model obeys the prompts at runtime.

**Alignment.** `.agentic/kiki/alignment.json` holds the three baseline guardrails and no custom rules. The delta is prompt text, test expectations and generated output. It contains no secret, no database access and no API response path. No violation. The compliance entries are project context and are not assessed.

**Necessity (proportional).** The change adds no dependency, persistence, abstraction, permission rule or schema field; it edits existing prompt sections and regenerates the tracked output, which is the smallest sufficient form for the approved corrections. Without it, an orchestrator may hand over a scope of its own, a reduced spec keeps its cut scope as history, the necessity check starts only at plan review, and no review stands between a draft and the approval request. The wording is duplicated between the agent prompts and the workflow document, as the existing architecture already does for the ownership and routing rules; that is no new coupling. The owner approved the goals; the reviewer's own session confirms the reviewer prompt now carries the spec-review baseline.

**Recorded evidence, judged as reported.**
- Focused test file, RED: 5 failed, 35 passed. Expected: four new tests and one updated expectation fail against the old wording.
- Focused test file, GREEN: 40 of 40 passed. Corroborated statically: the file holds 40 tests, and every new assertion string matches the source.
- Prompt-focused run: 104 of 104 passed. Related run: 41 of 41 passed. Accepted as reported; see note 3.
- `npm run build`: exit 0. Accepted and corroborated by the source/dist parity above.
- Lint and `git diff --check`: exit 0. Accepted as reported; the source delta is string content.
- Full suite: not run, for a risk-proportionate reason. Accepted: the delta is prompt text with static wording tests.
- Runtime obedience: not claimed. Install and live update: not run and not claimed.

**Scope creep.** None found. Every added sentence maps to one of the four approved semantics or restates an existing rule for the spec review (report location, existing verdict routing, standing necessity check). No unrelated refactor, permission change, dependency, fixture or documentation edit is in the diff.

### Notes (non-blocking)

1. **Routing and round accounting for a spec review stay as before, which has concrete consequences.** A spec review that ends in FAIL with Reason `spec` follows the existing route "stop and ask the user" (`:536`, `:905`); the brainstormer is not re-dispatched automatically, so a revision of a failed draft depends on the user's next instruction. The cap "at most two review rounds per task" (`:588`, `:912`) does not say whether a spec review is one of those rounds, and a spec-review FAIL increments no `failures` value (`:591`). The change deliberately resolves none of this. If the extra user stop or the open counting becomes a practical problem, it needs an owner decision, not a wording fix.
2. **Documentation is pending and is now stale in three places.** The historian needs to update `README.md` and `CHANGELOG.md` as listed under "Documentation needs for the historian" below. The builder's documentation edit was correctly denied; nothing in the reviewed diff is inaccurate on that account.
3. **The two broader test runs cannot be reconstructed from the record.** The registry prose and the relay give the scope names and the counts (104 of 104, 41 of 41) but not the command lines or the file lists. The focused result is corroborated statically; the two broader results rest on the builder's record.
4. **The orchestrator prompt leaves two things implicit.** `:526` says a narrowing instruction "authorizes cutting the spec" but does not name who cuts; the answer (the brainstormer, `:860`) follows from `:602`. "name every element beyond the user's request" does not say that the reviewer's spec review is the source of that list. An orchestrator could try to compile the list itself. The approved wording is workable; a later wording pass could name both.
5. **Two qualifiers go beyond the literal relayed semantics and were judged consistent with existing rules.** "(quoted, without secret content)" at `:596` and `:898` applies the existing absolute secret protection to the quoted task. "nor to a project guardrail or a security requirement the user stated" at `:762` and `:891` keeps an element required by `.agentic/kiki/alignment.json` from being classed as an unnecessary addition, which would otherwise contradict the standing alignment check. Neither adds a rule, permission or obligation.
6. **Live prompts do not change with this diff.** The installed agent files receive the new wording only through the ordinary `kiki update`. No install or live update was run or claimed.
7. **The tests prove wording, not obedience.** The four semantics depend on model behavior at runtime; that was not and cannot be shown by the static suite.
8. **Two descriptions were not extended.** The reviewer frontmatter description (`:733`, "read-only code and security review") and workflow "### 6. Review" (`:871-876`) are unchanged; the spec review is described only under "### 2. Brainstorm" and in the reviewer body. This is accurate and complete enough; extending the description is optional.
9. **Historical records intentionally keep the earlier wording.** `docs/superpowers/specs/2026-11-17-kiki-sensemaking-gate-design.md:241`, `docs/research/Kiki improvement brief for brainstorming.md:273-274` and the eval input `.agentic/kiki/evals/reviewer-precision/cases/C/input/case.patch:227-235,889` describe earlier states and were correctly not edited.

### Documentation needs for the historian

**`README.md`**
1. `:601-604` (**Ownership.**): add that a user instruction narrowing the task replaces the affected earlier requirements and authorizes cutting the spec; that the brainstormer edits the current draft (removes the cut requirements, mechanisms and acceptance criteria, rewrites the affected sections, keeps no removed scope as historical text or change note, preserves untouched requirements and security boundaries, with earlier versions remaining in version control and review history); and that approval is requested on the draft itself with every element beyond the user's request named, never on a summary that omits checks or mechanisms.
2. Section "Loop controls and review governance" (`:542`), next to **Routing.** (`:574`) or as a new bold-led paragraph: before each request for spec approval the orchestrator dispatches `kiki-reviewer` for a spec review of the current draft unless the user explicitly declines; the reviewer saves the review under `.agentic/reviews/*` in the main checkout; the orchestrator applies the existing verdict and Reason routing; the spec review includes the standing necessity check.
3. Same section: the handover rule. Every dispatch to the brainstormer, planner, builder or reviewer carries the user's task statement and later instructions in the user's own words, marked as such; the orchestrator replaces them with no requirements list of its own, adds no requirements, mechanisms or tests in its own name, and labels added context as orchestrator context.
4. `:659-660` (**Necessity check.**): change "In every plan review and final review" to "In every spec review, plan review and final review" with the object "the spec (the draft in a spec review; the approved spec otherwise), plan and code substance", and add the draft baseline: the user's task wording handed over with the dispatch, not the draft; each draft element that traces neither to that wording nor to a project guardrail or a security requirement the user stated is an addition, checked on its own against the null/reuse alternative and the smallest sufficient change; approval settles the goals the user decided, not the necessity of the technical means, which remain checked at plan review.
5. `:936` (Agents table): `kiki-reviewer` — "Reviews plans, code and security" becomes "Reviews draft specs, plans, code and security".
6. `:685-687` stays as it is: the statement that this is prompt-level guidance, that static tests prove only the wording, and that `kiki update` delivers the regenerated prompts remains correct.

**`CHANGELOG.md`, `[Unreleased]`, `### Changed`**
- One entry: the orchestrator now hands over the user's task in the user's words and labels its own context; requests a reviewer spec review of the current draft before each spec approval request unless the user declines; requests approval on the draft itself and names every element beyond the user's request; a narrowing user instruction authorizes cutting the spec, and the brainstormer edits the current draft in place instead of keeping history or change notes; the reviewer's necessity check also covers spec reviews, with the handed-over task wording as the baseline for a draft. No phase, registry field or counter, permission rule, CLI command or dependency changed.

**Not to edit:** historical specs, plans, review reports, the research brief and the eval fixture listed in note 9.

### Declined to judge

- Runtime obedience of the orchestrator, brainstormer and reviewer to the new wording; no run exists and none was made.
- The live installation and the result of a future `kiki update`.
- Whether the four semantics are the right product decisions; the owner approved them.
- The historical documents in note 9, which are records of earlier states.
- The registry entry itself, including its `phase` value `code_review`, which is outside the documented `phase` list (`src/cli/config.ts:940`); the orchestrator owns the registry and it is not part of this diff.
- The full test suite, which was not run.

### Assessment

**Ready to accept: Yes, with the notes above.** The diff changes only prompt sentences, their tests and the regenerated output, and each sentence matches one of the four approved semantics. The generated output equals the source, every new assertion string matches the source, the previous wording survives only in deliberate negations and historical records, and the routing, caps, verdicts, Reasons, schema, permissions and dependencies are unchanged. No scope creep was found. The recorded checks cover the affected scope and are consistent with the diff. The verdict makes no statement about test results beyond the builder's record or about runtime behavior.
