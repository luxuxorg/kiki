# Review: GUI Design-Source Adoption — Design (DRAFT spec), round 2

**Reviewed states of `docs/superpowers/specs/2026-12-07-gui-design-source-adoption-design.md`**
- Round 1: 2026-12-07 18:53 state (85 lines, 10,960 bytes) — verdict FAIL, Reason `spec`, items B1–B3 (condensed below).
- Interim 19:04:59 state: only the status line (L4) changed.
- **Current: 2026-12-07 19:05:43 state (86 lines, 14,821 bytes, sha256 prefix `61477c6bc51d3ba0`) — this verdict.** Line numbers below refer to this state.

**Compared against:** the four role generators in `src/cli/config.ts` (Brainstormer 578-603, Planner 605-645, GUI designer 671-688, Reviewer 690-736; unchanged, no diff), role tool lines (288-302), permission territories (205-250), builder handoff (420-446), orchestrator routing (476-544), `.agentic/kiki/alignment.json`, the approved role matrix `docs/superpowers/specs/2026-12-02-web-mcp-role-matrix-design.md`, and the GUI designer's already-loaded skill `~/.opencode/skills/ui-ux-pro-max/SKILL.md`.
**Task:** `design-system-prompts` (registry phase `review`). Read-only draft review: nothing built, run or changed; no spec, plan or registry edits.

## Verdict: PASS_WITH_NOTES

**Basis:** the current version carries all six owner-approved additions and the conflict-priority rule in the Scope section and in all four proposed prompt texts (line evidence under "Owner decisions"). The round-1 contradiction between the owner's "when available" decision and a stop for source-less projects is removed, and the reviewer's wholly-new verification is now conditioned on an available source. No critical or major item with complete evidence remains. The notes are outstanding draft checks for the Brainstormer's next revision; none of them is a new gate, and approval of the spec stays with the owner.

**Limits:** the owner's decisions are known to this review only as relayed by the orchestrator; wording attributed to the owner is checked as incorporated, not re-derived. No live design source was probed; MCP reachability statements rest on the approved role-matrix spec and the generated tool lines. The file was being revised during this round; a later state needs its own check.

## Owner decisions recorded (not reopened)

| # | Approved decision | Incorporated at |
|---|---|---|
| 1 | Actual reuse of existing tokens, components and layouts — not copied values or parallel lookalikes | L26, L48, L56, L66, L77 |
| 2 | Proportionate coverage of responsive, loading, error, empty, focus, keyboard and accessibility states; ordinary states need no mirror | L27, L48, L56, L66, L77 |
| 3 | Shared design system is protected from autonomous modification, deletion or cleanup; system changes keep their owning roles and approvals | L30, L48, L56, L68, L77 |
| 4 | Production promotion ends the temporary exception and requires reassessment | L29, L48, L56, L67, L77 |
| 5 | Integrity check covers affected screens and impacted shared elements, not the entire design system | L30, L48, L56, L68, L77 |
| 6 | A failed access tool does not establish source absence | L48, L56, L69, L77, L82 |
| 7 | Conflict priority: an explicit briefing decision governs; otherwise design token specifications and approved screens are the reference, with no ordering between them when they materially conflict | L24, L48, L56, L65, L77 |

Decision 7 is incorporated without an invented ranking ("without an absolute ranking between them"). This review proposes no ordering between token specifications and approved screens.

## Prior-draft gaps versus the current version

| Round-1 item | Round-1 finding (18:53 state) | Current version | Status |
|---|---|---|---|
| B1 absent-source contradiction | L23/L81 ("no implementation gate, no new product condition") contradicted the GUI designer sentence "If a wholly new design has no available design source, surface the unresolved product decision" and an unconditional reviewer verification | That sentence is removed. L65 states "source absence creates no mandatory … gate"; L77 requires source-first design only "with an available design source"; L56 conditions both source-first design and approval | Resolved in substance; residual wording inconsistency → Note 1 |
| B2 novelty pivot undefined for ordinary states | Loading/empty/error/focus states of an existing screen textually qualified as "wholly new", triggering source-first design and approval | Owner decision 2; L27 "Ordinary screen/state adaptations and individual states need no design-management mirror"; L66, L77 carry the same | Closed; state list omits "disabled" and long-content → Note 5 |
| B3 loaded skill generates instead of adopting | `ui-ux-pro-max` has "Generate Design System (REQUIRED)" and `--persist`; no precedence given | Decision 7 makes the project's token specifications and approved screens the reference, which settles precedence over the skill's generated recommendation; the skill itself is still not mentioned | Downgraded → Note 7 |
| N1 role access not uniform | Brainstormer/Planner have no Code Mode | L48 and L56 now carry the tool-failure rule; reachability is unchanged | Partly addressed → Note 8 |
| N2 "no permission needed" unqualified | Local design sources outside the builder territory are not file-editable | L16, L86 unchanged | Open → Note 9 |
| N3 integrity scope underdefined | "all affected screens", "visual drift" undefined | L30, L68, L77: affected screens and impacted shared elements, "not the entire design system"; "visual drift" wording removed | Closed in substance → Note 6 |
| N4 usage vs inspection | Reviewer checked that sources "were used" | L77 verifies "actual reuse … not copied magic values or parallel lookalikes" | Closed |
| N5 temporary scope | No promotion rule; label origin unstated | Promotion rule incorporated (decision 4); label origin is not addressed and was not approved | Closed for promotion; origin is an observation only (below) |
| N6 approval mechanism unnamed | Approval pause vs "end-to-end" ownership | Unchanged | Open → Note 10 |
| N7 handoff proportionality | Three unconditional "record in the handoff" duties | L31, L69: "concise, proportionate … no new report format" | Closed; approval record → Note 4 |
| N8 reviewer side effects | MCP tools can mutate | L32, L77 keep read-only as a behavioral rule, consistent with the role matrix | Closed |
| N9 builder asymmetry | Only the GUI designer has the duties; reviewer check is not builder-limited | Unchanged | Open → Note 11 |
| N10 approved vs proposed unmarked | Approved requirements not listed | L4 updated; the decisions are still not listed in the spec | Open → Note 12 |
| N11 terminology | Design source / design system undefined | "briefing" is now the key term of decision 7 and is undefined | Open → Note 2 |

## Notes — outstanding draft checks (prioritized, non-blocking)

1. **Condition "explicit design approval" consistently.** L48 (Brainstormer) and L66 (GUI designer) require "source-first design in an available design source and explicit design approval" without tying the approval to availability; L56 (Planner) and L77 (reviewer) require both only "with an available design source". In a source-less project the Brainstormer and GUI designer text can be read as still demanding an approval whose object is undefined, while planner and reviewer do not. Align the four sentences to the owner's "when available" decision; no new rule is needed.
2. **Define "briefing" and repair the dangling reference.** "An explicit briefing decision governs that decision" (L24, L48, L56, L65, L77) has no antecedent: at L48 the nearest noun is "source absence", which is not the intended decision. Name the decision the briefing governs (the reference choice) and say once in the Scope section what "briefing" maps to in the existing flow — the user's request and the approved spec in the full flow, the conversation/handoff in the proportional flow (`src/cli/config.ts:504`). This matters because plans are machine-owned (`src/cli/config.ts:622`): if a plan could count as the briefing, a machine-written decision would outrank the references.
3. **"Surface" the material contradiction without creating a gate.** L24/L48/L56/L65 add "a truly unresolved material contradiction is surfaced precisely, never silently resolved". That handling was not part of decision 7 as relayed to this review. It is acceptable as a recorded, reported conflict; it should name the existing channel (handoff record; BLOCKED only when the builder cannot proceed, `src/cli/config.ts:430-437`) so it is not read as a new stop-and-ask gate. Confirm the wording is the owner's.
4. **Record the design approval.** L77 verifies "recorded source-first design and explicit design approval", but the GUI designer's record sentence (L69) names only "source/reference and inspection evidence". Restore the approval to that sentence so the reviewer has evidence to judge; otherwise the downgrade rule turns every wholly-new check into a note.
5. **State list.** L27, L48, L56, L66 and L77 list "loading, error, empty, focus, keyboard, and accessibility"; "disabled" and long-content/overflow states are absent. If the list is illustrative, say so; this adds no gate.
6. **One defining clause for scope terms.** "Affected screens" and "impacted shared elements" (L30, L68, L77) become determinate for the reviewer with one clause — screens changed by the diff and consumers of shared tokens, components or layouts the diff changes. The check stays a code inspection; the removed "visual drift" wording correctly implies no screenshot tooling.
7. **The loaded skill is not examined.** `src/cli/config.ts:677` tells the GUI designer to follow `ui-ux-pro-max` "exactly"; the skill's "Step 2: Generate Design System (REQUIRED)" (`SKILL.md:48-50`) and its `--persist` mode (`SKILL.md:67-90`, `scripts/search.py:90-97`) write `design-system/<project>/MASTER.md` as a "Global Source of Truth". Decision 7 implies the generated system is advisory; the draft's necessity claims (L19 "creates no second source of truth", L39 rejection of a registry) should account for that write path, and the no-autonomous-system-change clause (decision 3) should be checked against it. One sentence, or a recorded "out of scope", is enough; this is a pre-existing capability, not something the change introduces.
8. **Role reachability (L16 overstates it).** Brainstormer and Planner carry "kein Code Mode" (`src/cli/config.ts:301`), while the approved role matrix says MCP-only tools such as Penpot are reachable only through Code Mode (`2026-12-02-web-mcp-role-matrix-design.md` L10, L18). In a Penpot-only project the Brainstormer classifies novelty without seeing the source. The existing Necessity criterion 1 already requires it to state what it checked; the GUI designer's execution-time classification (L66) governs, with a divergence reported through the existing BLOCKED path.
9. **Qualify "No … permission is needed" (L16, L86).** A local design source outside the builder territory (for example a repo-root `design/` or `design-system/`) is readable but not file-editable by the GUI designer (`src/cli/config.ts:205-214, 225-242`). Source-first work there follows the existing permission-request/BLOCKED path that L82 already points to.
10. **Name the approval path for wholly-new work.** The GUI designer "owns UI/UX design and implementation end-to-end … Do not split visual work from implementation" (`src/cli/config.ts:677`). No new mechanism is needed: either the plan separates "create source-first design, record reference" from "implement after approval", or the GUI designer reports BLOCKED with the approval need and is re-dispatched after the decision (existing routing, `src/cli/config.ts:538-544`).
11. **Builder asymmetry.** The reviewer's check (L77) is not limited by builder, the implementer has no corresponding duty, and the orchestrator may route UI-affecting work to the implementer (`src/cli/config.ts:477-478`). Whether that matters is the owner's call; it is not a defect of the approved four-role scope.
12. **List the approved decisions in the spec.** L4 records that the scope is owner-approved, but the spec does not state the seven decisions above, so an implementer or reviewer cannot tell approved requirements from author wording.
13. **Prompt size (observation).** The four additions total about 1,008 words (245 / 237 / 261 / 265), against 81 words of current role-specific text for the GUI designer (`src/cli/config.ts:677-681`). The Brainstormer and Planner paragraphs restate builder and reviewer duties, for example the no-autonomous-cleanup rule. This is a proportionality choice for the owner and Brainstormer, not a defect.
14. **Observation only, not approved and not a review requirement:** the temporary label is currently applied by the builder itself; nothing in the draft states where temporary scope originates.
15. **Verified correct:** `src/cli/config.ts` is unchanged; all cited line ranges match (function-end lines off by one at most); `.agentic/kiki/config.json` overrides only `health`; the four insertion anchors exist (594, 621/624, 679, 714) and are compatible with the ordering pins in `tests/cli/loop-controls.test.ts:1312-1336`; no test caps prompt length.

## Alignment and standing checks
- **Guardrails** (`.agentic/kiki/alignment.json`): documentation-only draft; no secrets, database queries or API responses involved. No violation. Compliance entries are project context only.
- **Scope creep:** no addition beyond the seven owner decisions was found, with one item to confirm (Note 3, the "surface" clause). The draft introduces no dependency, persistence, permission or new report format.
- **Parallelization:** not applicable.
- **Necessity:** the gap is real — none of the four prompts mentions design sources today. The smallest sufficient change remains prompt text; Note 7 records the one existing capability (the loaded skill) the draft's analysis has not weighed.

## Routing
PASS_WITH_NOTES on the 19:05:43 state. Notes 1–12 go to the Brainstormer for the next draft revision through the orchestrator; the owner's approval of the spec remains pending by the spec's own status line. No fix round, no implementation.
