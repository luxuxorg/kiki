# Addendum: Kiki v4 normal-task worktree Location handoff

**Date:** 2026-12-07 · **Status:** DRAFT — owner approval required; no implementation or live change authorized

**Extends:** `2026-12-04-kiki-v4-boundaries-and-oc2-alignment-design.md` Rev. 4
**Evidence:** `.agentic/reviews/2026-12-07-kiki-v4-requirements-evidence-audit.md`, especially B1/B2, F4–F7 and N12

## 1. Decision and scope

For one **normal task worktree**, the orchestrator must switch its own current OpenCode Location into that worktree after native creation and before dispatching work targeted at that worktree. A dispatched child inherits the orchestrator's current Location. Passing an absolute path, changing a shell's working directory, or naming a worktree in the prompt does not perform that switch.

This addendum supersedes only the clause **„Der Orchestrator bleibt dort“** in v4 §5's review bullet. It preserves the rest of that bullet: **project review reports are written in the main checkout**, and the reviewer reads the worktree diff through Git. Role ownership, file scopes, publishing boundaries, and all other v4 policies remain unchanged.

The scope is one ordinary task with main checkout `M` and native task worktree `W`. Comparison runs retain their existing independent-worktree, consent, labeling, attribution, and dispatch semantics; this addendum neither applies a shared-Location protocol to concurrent trials nor authorizes a comparison runner.

## 2. Current evidence and why a correction is necessary

- v4 §5 requires native worktree creation and main-checkout reviews, but its statement that the orchestrator remains in main provides no usable handoff for task-owned work by other roles (`2026-12-04-…-design.md:93–103`). The generated baseline likewise says only „Create worktrees through OpenCode. Write project review reports in the main checkout.“ (`src/cli/config.ts:304–312`).
- The isolated OpenCode 2.4.5 probes already read by the audit establish the mechanism and the failure, not the proposed move:
  - `S3.target-location.relative.head-config`: a direct session rooted in the target still rejects an edit for which only main's uncommitted config contains an allow.
  - `S3.target-location.relative.worktree-config-with-allow`: after the target worktree's own config contains the allow, the relative edit succeeds in a **fresh** `opencode run --standalone` process.
  - `S5.session-created-events` / `S5.dispatched-child`: a child dispatched by a main-rooted parent has main as `location.directory`; its absolute target-worktree edit is rejected.
  - `S5b.dispatched-child.relative`: that main-rooted child can instead edit relative `DESIGN.md` in main while the worktree file remains unchanged.
  Sources: `/tmp/opencode/kiki-PYN07G/report2.json` and `matrix2.out`; no probe was rerun for this design.
- The native OpenCode tool contract available in this session exposes `tools.opencode.session.move({ directory })`. Omitting `sessionID` selects the current session; the contract says that this move becomes effective at the **next safe boundary** and forbids destination-dependent tools in the same action. The existing probes did not exercise this move or a child dispatched after it.

Doing nothing leaves the demonstrated wrong-Location behavior in place. Reusing native session movement adds no permission source, persistence, dependency, child-dispatch argument, or second session registry. Its unique value is that every ordinary task role, including the historian, can edit its existing territory in `W` without silently editing `M` or requiring an external-path grant. Without this addition, that capability remains absent.

## 3. Required Location protocol

### 3.1 Entering the task worktree

1. Create `W` through the existing native OpenCode worktree operation and retain the returned directory for this orchestration. Do not substitute shell `git worktree add`.
2. If the orchestrator's current Location is already `W`, stay there and do not request a redundant move.
3. Otherwise call **`tools.opencode.session.move({ directory: W })` for the current orchestrator session** (omit `sessionID`). This targets the parent, not a future child.
4. Return control to OpenCode and wait until the deferred move is effective at its safe boundary. Do not dispatch and do not run destination-dependent tools in the same action. Resume only when the orchestrator's current Location is `W`; the requested directory in the immediate return value alone is not proof that a deferred move has taken effect.
5. Only then dispatch task-worktree work. The child inherits `W`; do not invent or rely on a child `cwd`, `directory`, or `worktree` argument.

The named native session-move operation is not authorization for arbitrary Code Mode. If the host exposes it through `execute`, that action contains only the native move call; all other orchestrator Code Mode restrictions remain. No general tool permission is added.

### 3.2 Main-owned exceptions and return switches

Location follows the artifact's existing ownership, not a new role-ownership rule:

- **Task diff in `W`:** implementer and GUI-designer work is dispatched from `W`. Historian updates to the task's `README*`, `CHANGELOG*`, and `docs/**` are also dispatched from `W`; the historian is not a main-checkout exception.
- **Specs and plans:** brainstormer/planner work uses the checkout that owns the artifact being created or revised. An existing canonical spec/plan in `M` remains main-owned; task-worktree artifacts require `W`. This does not transfer spec/plan ownership or permit the orchestrator to edit them.
- **Review and escalation reports:** before dispatching a reviewer or escalation whose report belongs in main `.agentic/reviews/**`, switch the orchestrator from `W` to `M` with the same native move-and-boundary protocol. The reviewer continues to inspect `W` read-only through Git and writes its report in `M`.
- **Canonical coordination state:** the existing main `.agentic/kiki/TASK_REGISTRY.json` remains the single registry. A direct orchestrator registry update occurs only while its effective Location is `M`; no worktree registry copy is created. Other already main-owned artifacts follow the same rule.

After completing a main-owned step, switch back to `W` and wait for effectiveness before any further worktree dispatch. These switches do not change retry limits, review routing, documentation gates, or artifact ownership.

### 3.3 Safe stop and forbidden workarounds

If native move is unavailable, fails, or cannot be confirmed effective at the required boundary, report the Location blocker and dispatch no work for the intended target. Do not fall back to shell `cd`, absolute-path edits, a fabricated child working-directory argument, extra `.worktrees/**` or external-path grants, project `opencode.json(c)` edits, config copying, another API/tool route, or delegation intended to bypass the missing switch. Existing native approval and `PERMISSION_BLOCKED` rules remain untouched.

## 4. Meaning of „Die Regeln aus Main gelten auch im Worktree“

This sentence has two separate meanings:

- Kiki's role ownership and behavioral boundaries continue to apply to the same role in either Location.
- OpenCode's effective configuration comes from the **current Location's own directory chain**, together with applicable global/managed configuration. It is not a literal overlay of main's dirty working-copy configuration onto `W`.

Consequently, moving to `W` does not copy main's uncommitted `opencode.json(c)` changes. `S3.worktree-config-on-create` observed `hasDesignAllow: false` in `W` while main had `mainHasDesignAllow: true`. No automatic copying or permission reconciliation is introduced here.

## 5. Evidence boundary

The existing isolated OpenCode 2.4.5 evidence establishes direct target-Location behavior in fresh standalone processes and that a child dispatched from main inherits main. It does **not** execute `session.move`, establish its effective-boundary behavior in this workflow, or observe a child dispatched after such a move.

Accordingly, this addendum defines the required correction but does not call the corrected workflow verified. No probes were rerun and no new execution evidence is claimed for this design revision.

## 6. Explicitly separate open questions and tradeoffs

- **Uncommitted configuration:** whether intended project-local config should be committed, deliberately recreated, or otherwise migrated is a lifecycle decision outside this addendum. Location switching neither copies it nor makes it effective. The orchestrator is not authorized to repair it during handoff.
- **Existing-project setup:** `kiki init <project>`, `worktree.directory`, legacy-grant review, and relocation of existing worktrees retain their current behavior and documentation issues. This correction does not run setup, relocate worktrees, or silently broaden the change into an existing-project migration.
- **Reload semantics:** S3's successful edit used a fresh standalone process; it says nothing about a long-lived server, an existing session after config reload, or pending approvals. Native session movement must not be presented as a reload test. v4 Q5/criterion 9 remains a separate verification question and is not rewritten here.
- **Comparison semantics:** no conclusion is drawn about switching one orchestrator among simultaneous comparison worktrees. A later comparison-specific change needs its own approved design and evidence.

The chosen native-parent-switch approach is preferable to mirror grants/config copying, which would duplicate configuration and widen rights without fixing child inheritance, and to dispatch-then-move children, which lets work begin in the wrong Location. Its coupling cost is the native `session.move` name and deferred-boundary contract: orchestration wording must follow supported OpenCode versions, and absence of that capability is a safe blocker rather than a reason to recreate session state in Kiki.
