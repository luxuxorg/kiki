# Kiki evidenced routing recovery and current authorization — design addendum

**Date:** 2026-12-09 · **Status:** DRAFT — owner scope/security approval required before implementation

**Extends:** `2026-12-04-kiki-v4-boundaries-and-oc2-alignment-design.md` Rev. 4

**Related draft:** `2026-12-07-kiki-v4-worktree-location-handoff-design.md`; that correction remains draft, uncommitted and unchanged. The native move steps needed here are stated below, so this draft does not silently approve the earlier addendum's broader normal-task handoff.

**Owner requirement already authorized for this design:** correct provably wrong role/Location assignments automatically, without another user question; recognize a current explicit user authorization instead of treating an older refusal as permanent. Drafting is authorized, not implementation, rollout, commits or publishing.

## 1. Decision and scope

Kiki will classify a blocked handoff before treating `PERMISSION_BLOCKED` as terminal. When native evidence proves that the orchestrator assigned the wrong existing role or effective OpenCode Location, the orchestrator will correct the assignment and dispatch the existing artifact owner from the correct Location. This needs no further user decision. A correct-role/correct-Location denial, a rejected approval, a missing credential, or a real policy/secret prohibition remains blocked.

For main checkout `M` and task worktree `W`, review and escalation reports remain in `M/.agentic/reviews/**`; task-owned worktree artifacts remain in `W`. The orchestrator switches its own effective native Location before dispatch. A child inherits the dispatching session's Location; no child `cwd`, `directory` or `worktree` argument is invented.

This is a prompt/workflow correction using existing roles, native permissions, native dispatch, native session movement, and the existing task registry. It adds no permission grants, secret-policy changes, dependency, service, recovery engine, registry schema field or counter.

## 2. Current evidence and why correction is needed

- In verified incident `ses_daf684ab0ffedFoEESnPM05COT`, an implementer in the task worktree attempted the main `CHANGELOG.md` edit and was denied. The orchestrator acknowledged the routing error but stopped instead of dispatching the historian. A sibling reviewer in the worktree was likewise denied when writing the main-owned review report. Switching to the built-in Build agent restored progress with broader permissions; that is evidence of the routing defect, not an acceptable remedy. The supplied redacted bundle is `/tmp/opencode/kiki-Ka0AcZ/`; `agent_switched.json` records later switches involving `build`, and `loc_switched.json` records a later worktree-to-main move. Neither is a prescribed fix.
- The generator already contains the right role-boundary reaction — another role owns the artifact, route to that role without rights (`src/cli/config.ts:547–553`) — but elsewhere makes every `PERMISSION_BLOCKED` terminal (`src/cli/config.ts:526`, `537–544`). The installed orchestrator has the same conflict (`~/.config/opencode/agents/kiki-orchestrator.md:62–78`). Thus an admitted ownership error can incorrectly become a user-facing stop.
- Main report ownership is currently only a shared baseline sentence (`src/cli/config.ts:304–312`; installed orchestrator line 123 and reviewer line 64). The reviewer instruction says “active project” rather than main checkout (`src/cli/config.ts:705–719`; installed reviewer line 13), while the orchestrator has no operative move-before-review rule. Existing reviewer rights allow relative `.agentic/reviews/**` (`src/cli/config.ts:243–244`; installed global `opencode.jsonc:1138–1173`), so dispatch from `W` naturally targets the wrong checkout.
- Role territories already distinguish the implementer, historian and reviewer (`src/cli/config.ts:221–249`). The installed arrays likewise give the historian `README*`/`CHANGELOG*` and the reviewer `.agentic/reviews/**` (`~/.config/opencode/opencode.jsonc:1414–1464`, `1138–1158`). No new grant is needed to express ownership.
- The existing registry already has numeric `failures` plus free-form `phase`/`progress` prose, and the orchestrator already records retries and phase state there (`src/cli/config.ts:563–569`, `891–915`). These are sufficient to bound and describe recovery without a second recovery ledger.
- The supported native move contract and its deferred safe boundary are documented in the prior draft (`2026-12-07-kiki-v4-worktree-location-handoff-design.md:25–54`). This design reuses that contract; it does not claim the move was newly probed or verified.

Doing nothing preserves the demonstrated deadlock and encourages broader-rights workarounds. The existing owner map, dispatch mechanism, native Location mechanism and registry can be reused as-is; only their orchestration wording and evidence requirements need correction. The unique user-visible result is that correctly owned documentation and saved main reviews can proceed after orchestrator misrouting without owner intervention or a Build-agent escape.

### Evidence boundary

The configured `.agentic/kiki/config.json` contains only a health threshold, so the configured spec path falls back to `docs/superpowers/specs/` (`src/cli/config.ts:48–59`). `.agentic/kiki/alignment.json` retains the three existing guardrails. Source generators, installed generated prompts/permissions and the supplied incident bundle were read; no tests, probes, builds, shell commands, denied-operation replays or live changes were run for this draft. Installed prompts differ from portions of current source and are evidence of current behavior, not files modified by this draft.

## 3. Goals, non-goals and anti-goals

### Goals

1. Prevent wrong-owner/wrong-Location dispatch where possible and recover once from a provable misrouting denial without asking the user.
2. Make every reviewer/escalation report save in `M`, while review evidence from `W` remains read-only through Git.
3. Recognize the latest clear, bounded user authorization, including a later reversal of an earlier refusal, through the intended native tool/approval route.
4. Preserve native approval, credential, policy and secret boundaries exactly.
5. Bound recovery with the existing registry counter/prose and existing loop caps.

### Non-goals

- No built-in Build fallback, orchestrator-authored artifact, permission edit, shell/API alternate execution, or broader agent/model route.
- No blanket conversion of `PERMISSION_BLOCKED` into a retry.
- No general Code Mode allowance, new child-dispatch working-directory argument, or parallel session registry.
- No changes to `SECRET_GLOBS`, generated policies, project-permission validation, credentials, automation, doctor, `kiki-gui-skill`, or unrelated GUI behavior.
- No new secret definition that would block unrelated benign files. Existing secret guardrails/policies are referenced, not redesigned.
- No live prompt update, reload, commit, push, implementation or verification is authorized by this draft.

### Anti-goals

A result is a failure if recovery performs the same denied call under broader rights, reroutes after a human rejection or secret-policy denial, accepts an unsaved/provisional review as complete, creates an endless owner/Location reroute chain, or dismisses a current explicit owner instruction by citing only an older refusal.

## 4. Approaches

**Selected for this draft: evidence-classified corrective dispatch.** Keep the denied call stopped. Prove the ownership/Location mismatch from the dispatch context and native denial, move the orchestrator when required, then make one fresh dispatch to the existing owner under that role's unchanged permissions. Record it in existing registry state. This is the smallest change that fixes both incident shapes and preserves native authority.

**Blanket retry or broader-rights fallback.** Retrying `PERMISSION_BLOCKED`, adding worktree/external-path grants, or switching to Build would conflate routing defects with human/policy denials and could bypass the intended boundary. Rejected.

**A durable recovery classifier/service with new recovery counters.** This would duplicate OpenCode session/permission authority and Kiki's registry for two known prompt-routing defects. Rejected as unnecessary persistence and abstraction. If classification evidence is insufficient, the safe behavior is a precise blocker, not a new runtime guesser.

The null alternative is the current stop-and-report behavior. It remains correct for genuine denials but cannot recover the two evidenced misroutes, so it is retained only for the terminal classifications below.

## 5. Ownership and effective Location

Location follows the artifact's existing ownership, not whichever path a misrouted child happened to request:

| Work | Existing owner | Required effective Location |
|---|---|---|
| Task implementation in `W` | implementer or GUI designer | `W` |
| Task `README*`, `CHANGELOG*`, `docs/**` in `W` | historian | `W` |
| A deliberately main-owned documentation/release artifact | historian | `M` |
| Spec/plan creation or revision | brainstormer or planner | checkout that owns that canonical artifact |
| Review or escalation report in `.agentic/reviews/**` | reviewer or escalation | `M` |
| Canonical `.agentic/kiki/TASK_REGISTRY.json` | orchestrator only | `M` |

A requested absolute path does not transfer ownership. If the task intent identifies a worktree artifact, an erroneous main path is corrected to `W`; if the artifact is deliberately main-owned, the historian works in `M`. Reviewers inspect the `W` diff through Git but save only in `M`.

Before a covered dispatch, the orchestrator compares the required Location with its effective Location. If already correct, it does not request a redundant move. Otherwise it calls native `tools.opencode.session.move({ directory: requiredLocation })` for its own current session, omitting `sessionID`, returns control to OpenCode, and waits for the deferred safe boundary. It resumes only when the required Location is effective; the immediate return value alone is insufficient. No destination-dependent operation occurs in the same action. Only then does it dispatch, without a fabricated child working-directory property.

After a main-owned step, the same protocol is used before any subsequent `W` dispatch. The canonical registry is never copied into `W`.

### Narrow Code Mode exception

The orchestrator's no-Code-Mode rule has exactly one exception: if the supported native session-move operation is exposed only through Code Mode `execute`, that action may contain only the single `tools.opencode.session.move({ directory: requiredLocation })` call for the current orchestrator. It may not use `search`, another tool, arbitrary JavaScript, a shell/API substitute, or a destination-dependent call in that action. This is not a broad `execute` grant and adds no native permission rule.

If native movement is unavailable, denied, fails, or cannot be confirmed at the safe boundary, the orchestrator reports that exact Location blocker and dispatches nothing for the intended target. It does not use `cd`, an absolute-path write, config copying, extra grants, a shell/API route, delegation, or Build to work around it.

## 6. Classification before any recovery

The orchestrator first freezes the denied operation, then classifies the complete evidence. A model's admission that routing was wrong is useful but insufficient by itself.

### Evidence required for automatic routing recovery

All of the following must hold:

1. The original dispatch, acting role, intended native operation and intended artifact are known.
2. The effective dispatch Location and the canonical `M`/`W` target are known from the orchestration/native session context, not inferred from a fabricated child argument.
3. The native denial is consistent with the role-territory or wrong-Location boundary; it is not a human rejection, secret/policy denial or missing credential.
4. The existing ownership table identifies a different correct owner and/or a different required Location.
5. The logical task and artifact remain unchanged; recovery does not expand scope or authorize a new operation.

The evidence may come from the orchestrator's dispatch record plus the child's native denial/handoff. The handoff should identify the intended operation and artifact and quote or reference the native denial without exposing protected content. If any required fact is unknown, automatic recovery is not allowed; report the specific missing evidence rather than guessing.

### Classification and response

| Classification | Required response |
|---|---|
| Proven wrong role, wrong Location, or both | Automatic bounded corrective dispatch below; no user question |
| Native approval pending | Leave the pending request with OpenCode and let the host resolve it; do not invoke a duplicate, ask again in chat or use an alternate route |
| Current explicit bounded user authorization, including a later reversal | Treat as changed current authorization within allowed non-secret scope; use the intended native tool/approval route afresh as specified in §8 |
| Human rejection in chat or explicit native approval rejection | Stop that attempt; no autonomous retry, reroute or workaround. Only a later clear user reversal of the same bounded operation can create a new attempt, and never for secrets/hard prohibitions |
| Native role denial despite correct owner and correct Location | Genuine permission blocker: stop and report; no grant edit, Build route or corrective-dispatch label |
| Missing credential, unavailable required service, unresolved product/scope choice | Stop for the specific actionable owner decision; never manufacture credentials or convert it into routing recovery |
| Explicit higher-priority/system policy or secret-policy prohibition | Terminal; no reroute, retry or user/chat override |

A generated role-territory denial is recoverable only when the mismatch proof above holds. “Permission denied” text alone never selects the recovery row.

## 7. Bounded corrective dispatch

For one blocked handoff identified by task, logical operation and artifact:

1. Keep the original denied call stopped and leave its session without a same-prompt retry.
2. Select the existing owner and required Location from §5.
3. Move the orchestrator and confirm effectiveness before dispatch if the Location changes.
4. Make **one fresh corrective dispatch** to that owner with the original task context, intended artifact, relevant prior handoff/findings, and the routing evidence. The dispatch explicitly states the corrected owner/Location and unchanged native boundaries.
5. Record the recovery in the task's existing `phase`/`progress` prose and increment the existing numeric `failures` once. Add no `recoveries` field or other counter and do not reset existing review, fix or escalation budgets.
6. A second denial for the same blocked handoff, or the same routing failure again, stops automatic recovery under the existing same-failure-twice rule. A later genuinely different phase/artifact is new work, not a license to chain corrections for this handoff.

Correcting a reviewer save completes the same review round; it is not an additional review round. Correcting a documentation assignment completes the existing documentation phase. Neither consumes an implementation fix or escalation.

This is **new correctly assigned work**, not replaying a blocked call: the original child is not told to repeat the same tool call, no rights are broadened, and the new dispatch is made only to the role/Location that should have received the original task. The new owner must still use its normal native tools and pass native permission evaluation. Prohibited substitutes include reusing Build, direct orchestrator writes, shell/Python/API file writes, alternate agents with broader rights, new external-directory/worktree grants, and raw same-session/same-prompt retries.

If the recovered dispatch instead returns a genuine implementation/plan/spec result, the existing verdict routing applies normally; recovery does not hide or reclassify that result.

### Review-specific completion rule

A verdict produced before a denied report save remains provisional. After moving to `M`, the corrective reviewer receives the prior analysis as unverified context, checks what it needs under its normal review contract, and writes the report itself to `M/.agentic/reviews/**`. The orchestrator does not backfill, synthesize or accept a verdict until the saved main report path exists and is returned. The same main-Location rule applies to escalation reports.

## 8. Current authorization, rejection and secrets

Authorization is evaluated from the **latest clear applicable owner instruction**, not frozen at the first denial and not derived solely from old registry prose or an assistant summary.

- A prior user denial stops that attempt. If the user later clearly reverses it or explicitly authorizes the same bounded operation, that is a new current authorization. The orchestrator must not cite the older refusal as a permanent prohibition. It makes a fresh attempt through the intended native tool/approval route, with the exact operation, target and limits carried into the dispatch.
- Current chat authorization does not itself execute the operation, mutate a native hard-deny rule, create a grant, or supply credentials. For an operation governed by native `ask`, invoke that intended operation and let OpenCode ask; do not request the same approval again in chat. A pending request waits for the host. An explicit native rejection stops the current attempt with no alternate route.
- A later user reversal cannot override a higher-priority/system constraint or native hard deny. A separately proposed configuration or security-policy change is outside automatic recovery and requires its normal owner/design approval; it is never silently performed to make the blocked call succeed.
- If satisfying the instruction requires an actual product scope or security-intent change, name the exact conflicting requirement and remaining blocker and route it to the existing owner: the user owns that decision, with brainstormer/planner artifacts revised through the normal spec loop. Do not dismiss the instruction generically, but do not implement before the required approval.

**Secrets are sacrosanct.** Existing secret protections are non-overridable by user or chat approval in this workflow. A native secret-policy denial is terminal regardless of consent. The orchestrator must not classify it as a role/Location error and must not retry through another role, agent, tool, shell, API or Location, or alter permission rules to obtain access. New explicit user authorization applies only to otherwise allowed, non-secret scope. No secret file or protected content is read to improve the diagnosis; reports remain redacted. This references the existing `SECRET_GLOBS`/policy mechanism (`src/cli/config.ts:163–171`, `257–267`) and approved v4 G4/criterion 6 without changing their patterns or enforcement.

## 9. Exact generated prompt families affected

Implementation, if separately approved, should make focused wording changes in `src/cli/config.ts` and mirror the user-facing workflow in `generateWorkflowTemplate`:

1. **`generateOrchestratorTemplate` — `kiki-orchestrator`:** artifact/Location pre-dispatch routing; move-before-review and recovery dispatch; the classification precedence in §6; one-recovery bound and existing `failures`/phase recording; current-authorization/reversal handling; native pending/rejected distinction; non-overridable secrets; explicit prohibition of Build, rights edits and alternate execution.
2. **Orchestrator-only `behaviorToolLine` branch:** retain no Web/MCP/general Code Mode while adding only the single native `session.move` exception in §5. No other role receives this exception.
3. **`generateReviewerTemplate` — `kiki-reviewer`:** replace ambiguous “active project” report wording with the main checkout; require the intended main report path and native denial evidence in a blocked handoff; preserve provisional verdict and no-self-workaround behavior.
4. **`generateEscalationTemplate` — `kiki-escalation`:** state that its report is main-owned and follows the same wrong-Location handoff behavior; no diagnostic or fix permissions change.
5. **Shared `buildBuilderHandoffPrompt` — `kiki-implementer` and `kiki-gui-designer`:** retain stop/no-retry behavior while requiring the intended operation/artifact and available native denial evidence so the orchestrator can distinguish misrouting from genuine denial. This does not modify `kiki-gui-skill` or grant Code Mode.
6. **`generateWorkflowTemplate`:** mirror the same ownership/Location, recovery, authorization and loop-cap rules so the generated workflow does not reintroduce blanket-terminal wording.

No dedicated historian, brainstormer or planner behavior change is required: the orchestrator corrects their dispatch, and their existing artifact ownership is sufficient. Shared `PERMISSION_BLOCK_PROMPT`, `ROLE_SCOPE_PROMPT`, `generateAgentPermissions`, `generateSecretPolicies`, `oc2-permissions.ts`, native permission arrays and secret policies remain unchanged. The stop-on-rejection language continues to bind the current attempt; the orchestrator-specific current-authorization rule governs a later fresh dispatch.

Normal generated distribution artifacts may be refreshed only during an approved implementation. Installed global prompts/configuration and live sessions are outside this draft and require the usual separate update/reload path.

## 10. Design-level acceptance criteria

These are required behaviors, not commands run for this draft:

1. A worktree implementer denied on a historian-owned task `CHANGELOG.md` produces one bounded historian dispatch in the artifact's owning checkout, with no user question or Build switch.
2. A reviewer dispatched from `W` cannot accidentally save its required report in `W`; the orchestrator moves to `M` before corrective/initial review dispatch, and only a saved `M/.agentic/reviews/**` report can support a verdict.
3. The same denial with the correct reviewer in `M` remains a genuine blocker: no grant, Location hop, Build fallback or alternate write.
4. A second denial for the same recovered handoff stops automatic rerouting; existing `failures` and phase/progress prose describe the recovery without new schema.
5. A current explicit owner approval is honored despite an older refusal for the same allowed bounded operation: the intended native route is used, native `ask` remains native, and no duplicate chat question is added.
6. A rejected native approval has no autonomous replay. A later explicit reversal permits a fresh native attempt only where no hard prohibition applies.
7. Pending native approval is left to OpenCode; missing credentials and unresolved product/security scope produce precise owner-actionable blockers, not routing recovery.
8. Secret-policy denial remains terminal even with explicit user consent, and no diagnostic or recovery path exposes protected content.
9. Unavailable/unconfirmed native movement stops the intended dispatch without shell, API, permission or delegation workarounds.

No test, probe, build or live acceptance run is requested or claimed here.

## 11. Implementation constraints and coupling

Exact prompt wording may be chosen by the planner/implementer within the existing managed-prompt generation and refresh mechanics, but it must preserve the classification precedence, evidence threshold, single-recovery bound and secret exception without adding a runtime classifier or persistent state. No broader normal-task worktree migration is smuggled in from the related draft.

The coupling cost is the supported native `session.move` name, its deferred-boundary semantics and child Location inheritance. Prompt wording must track supported OpenCode versions; absence is a safe blocker, not a reason to recreate session state in Kiki. Registry recovery notes use existing prose and need no migration. Removal would be a prompt/workflow revert with no recovery-state cleanup. No new source of truth is introduced.
