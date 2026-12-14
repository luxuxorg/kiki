# Kiki v4 Boundaries — Implementation Plan A

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep Kiki's role ownership intact while making routine project work prompt-free and routing direct outbound commands through native OpenCode approval.

**Architecture:** Generate native rules in `src/cli/config.ts` and upgrade existing installs through the existing transaction in `src/cli/opencode-config.ts`. Prove the new rules before retiring Kiki's grant command. Configure native worktrees only in Kiki projects.

**Tech Stack:** TypeScript, Vitest, JSONC, Git, OpenCode 2.4.4 and the existing integration fixture provider.

**Spec:** [`../specs/2026-12-04-kiki-v4-boundaries-and-oc2-alignment-design.md`](../specs/2026-12-04-kiki-v4-boundaries-and-oc2-alignment-design.md). The user approved narrower outbound patterns and worktree access, project-only worktree setup and CLI retirement in Plan A after the [first plan review](../../../.agentic/reviews/2026-12-04-kiki-v4-plan-review.md). See the [second review](../../../.agentic/reviews/2026-12-04-kiki-v4-plan-review-round-2.md) for the approval with notes. Plans B/C cover the general prompt updater, watchdog removal with `steps`, and legacy catalog/ledger cleanup. Keep the existing watchdog running until Plan C.

## Global Constraints

- Automations stay enabled. Kiki agents do not create or modify them. No `/goal` integration in this plan.
- Preserve existing secret policies. File-tool territory rules are not a shell sandbox; project agent overrides remain supported.
- `/tmp/opencode/**` is writable by all Kiki roles for scratch. Explicitly allow `read`, `edit` and `external_directory` there; global secret policies still win. Do not retain generated broad `/tmp/**` or `tmp/**` rules.
- Use a clean implementation worktree after plan approval; never stage the pre-existing edits in the current checkout. Stage only task-owned changes. Rebuild and include the tracked `dist/` output corresponding to changed source, including removal of artifacts for deleted entry points. Do not publish, push, or update the user's live configuration.
- Run integration tests with `OPENCODE_TEST_BINARY="$(command -v opencode)"`; verify `opencode --version` is `v2.4.4`. Use disposable fixture configs, empty saved approvals for permission tests, a stub provider and local stubs/remotes. Never use `--auto` to test `ask`.

## Review Focus

1. A v3.2 upgrade preserves unrelated settings and does not preserve old generated write rights or reintroduce a self-grant route (Tasks 1 and 4).
2. Direct outbound commands ask while the same role can run routine shell and read-only GitHub commands (Task 3).
3. Roles keep their file scopes from the main checkout and from a native worktree (Tasks 1–3).
4. Worktree setup is repeatable and project-local; existing locations, comments and ignore rules survive (Task 2).
5. Human-managed automations remain usable; unknown unattended approval behavior cannot become an agent grant path (Tasks 0 and 4).

### Task 0: Characterize unattended automation approval

**Metadata:** risk medium; parallel false; depends_on none.

**Files:** `tests/helpers/oc2-fixture.ts` (reuse); record results in the Plan A implementation handoff alongside the Task 3 verification output.

**Interfaces:** Consumes OC2 automation API and the fixture's isolated server; produces observed results for `shell` and `code`.

- [ ] In a disposable server, put an `ask` rule on one harmless local marker command. Attempt to create a one-shot `shell` action for that command, then repeat with a `code` action calling the shell tool. Use a fresh marker and automation for each case. Record whether each asks at creation, asks when it fires, runs without another ask, or cannot be exercised with the fixture. Verify both the marker and the permission events; remove fixture jobs on cleanup. Do not use a remote, a live config or a paid model.
- [ ] If the surface cannot be exercised, record the gap. In either case keep Automations enabled and human-managed; do not claim approval is checked on every scheduled run. This characterization is not evidence that an agent is allowed to create jobs.

### Task 1: Generate and migrate the v4 role rules

**Metadata:** risk high; parallel false; depends_on Task 0.

**Files:** `src/cli/config.ts`, `src/cli/opencode-config.ts`, `src/cli/permission-consolidation.ts`, `tests/fixtures/kiki-permission-history.json`; contract tests under `tests/cli/`: `config-readonly-git.test.ts`, `config-worktrees.test.ts`, `oc2-permissions.test.ts`, `permission-baseline-simplification.test.ts`, `project-permissions-bounded.test.ts`, `permission-consolidation.test.ts`, `managed-global-fragments.test.ts`, `install-transaction.test.ts`, `install.test.ts`, `permission-baseline-reconciliation.test.ts`.

**Interfaces:** Keep `generateAgentPermissions(config?: KikiConfig): Record<string, PermissionRule[]>`, `generateGlobalPermissions(): PermissionRule[]`, `classifyPermissionSources(...)` and `installGlobalFiles(...)`. Use the existing JSONC planning and rollback paths.

- [ ] Add failing tests for the rule contract below. Verify effective unit-test outcomes for specific paths, not just absence of a broad allow. Fix the test evaluator's shell ` *` matching to include the command without arguments. Keep the two legacy managed CLI asks in the intermediate expectations. Replace the old fixed matrix/count assertions with checks against the new contract.
- [ ] Add failing fixture tests for upgrading the exact old marked singleton `[{action:'shell',resource:'git push *',effect:'ask'}]` and the complete generated arrays at `77c627f`, including the old scratch and second review-path grants. Check preservation of unrelated JSONC bytes, custom rules and agent model settings, refusal on unknown managed block drift, rollback on a write failure and no change on a second update. Exercise one custom broad shell allow in a Kiki role and verify that it cannot override the final outbound asks in Kiki's own installed array.
- [ ] Run the named CLI tests and verify the new failures.
- [ ] Implement the generator. Preserve `deny edit *` before the per-role allows. Keep configured source/test/docs/spec paths; use Rev. 3's explicit builder files and other role territories, with these refinements:
  - Builders get only worktree mirrors of their allowed project files (`.worktrees/*/src/**`, `.worktrees/*/tests/**`, and equivalent patterns for allowed scripts, package/lock/config files and their other owned paths). No `.worktrees/**` allow. Add later worktree denies for protected specs/plans, reviews and registry; OC2 `*` spans slashes, so include adversarial nested-path tests such as `.worktrees/demo/docs/superpowers/src/x.ts`. Native sessions already rooted in the worktree use ordinary project-relative rules.
  - Historian denies configured `docs/superpowers/**` after allowing docs and has no `.agentic/**` allow; reviewer/escalation get `.agentic/reviews/**` and shared scratch, no `.opencode/docs/reviews/*`.
  - Emit this outbound list at top level and at the end of each role after `shell * allow`: `git push *`, `git -C * push *`, `git -c * push *`, `lftp *`, `ssh *`, `scp *`, `sftp *`, `rsync *`, `{npm,pnpm,yarn,bun} publish *` (four separate patterns), `gh release *`, `gh pr {create,merge,close,edit} *` and `gh repo {create,delete,edit} *` (one entry per subcommand). No broad `gh api`, `gh pr`, `gh repo` or `git * push *` pattern. Read-only `gh pr view/list/checks` and `gh repo view` are ordinary operations. Document the concrete coverage and limitations, including combined/unlisted Git options and wrappers; native command matching is not a network boundary.
- [ ] Implement in-place replacement of the exactly recognized old marked permissions block via `inspectManagedBlock`/`planManagedArray`; leave policies and unknown-drift handling intact. Capture the eight exact previous arrays by running the generator from the tracked `77c627f` revision in an isolated copy; add provenance in `permission-consolidation.ts` and its fixture. Preserve user-owned rules; remove the old known generated entries. In `installGlobalFiles`, put preserved custom rules before the generated outbound tail, and keep the two legacy grant asks effective during this transition. Do not change separately authored project overrides.
- [ ] Update `install.test.ts` and `permission-baseline-reconciliation.test.ts` to assert that the preserved custom rules precede the final outbound asks. Run `npx vitest run tests/cli` before committing. Update the same expectations in existing integration tests that assert old arrays. Rebuild and commit the bounded rule and migration change.

### Task 2: Place worktrees only in Kiki projects

**Metadata:** risk medium; parallel false; depends_on Task 1.

**Files:** `src/cli/commands/install.ts`, `src/cli/opencode-config.ts`; extend `tests/cli/install.test.ts` and `tests/cli/install-transaction.test.ts`.

**Interfaces:** `installProjectConfig(target: string, config: KikiConfig): void` remains the shared entry point for project installation and `kiki init`. Reuse `configTarget`, `patchValue`, `writeAtomic` and snapshot/restore helpers in `opencode-config.ts`.

- [ ] Add failing install tests: fresh and existing Kiki projects without a worktree setting get project-local `worktree.directory: ".worktrees"`; explicit effective directory is preserved, including an inherited one. With `.worktrees`, preserve `.gitignore` and append `/.worktrees/` only if not already ignored. Check `git check-ignore` against a fixture path, second-run byte stability, global config unchanged and config/ignore rollback on failure. Assert global-only install does not set a directory.
- [ ] Implement the default in the project install path, reading effective config before inserting a leaf into the existing project JSONC tier. Validate config and plan both writes before applying either; preserve user config/comments. Only add the ignore entry for the `.worktrees` default/effective value. Reviewers use the main checkout for project reports; agent worktree creation uses native OpenCode, not an arbitrary `git worktree add` fallback. Document `kiki init <project>` as the upgrade path for existing projects; configuration does not relocate existing worktrees.
- [ ] For non-Git project fixtures, keep project setup working; skip the Git-specific config/ignore writes and assert no new `.gitignore` is created. For tests using shared scratch, create a unique subdirectory under `/tmp/opencode` and clean up only that subdirectory after each run.
- [ ] Run `npx vitest run tests/cli/install.test.ts tests/cli/install-transaction.test.ts tests/cli/config-worktrees.test.ts`. Rebuild and commit project-local setup.

### Task 3: Prove the new boundary before removing the old grant path

**Metadata:** risk high; parallel false; depends_on Task 2.

**Files:** `tests/integration/oc2-security-boundaries.test.ts`, `tests/integration/oc2-baseline-worktree.test.ts`, `tests/integration/oc2-permission-request-matcher.test.ts` (reuse its reply fixture).

**Interfaces:** Exercise the arrays returned by `generateAgentPermissions(DEFAULT_CONFIG)` and the existing fixture provider; use native permission requests/replies for `once` and `reject`.

- [ ] Run the following in a fresh fixture **with the generated role array** and real OpenCode scanner. No blanket shell ask in this fixture. Positives: `git status`, `git -C <fixture> status`, commit message containing `push`, read-only GitHub stub. Outbound: direct `git push`, `git status && git push`, `git -C <fixture> push`, `git -c <harmless-option> push`, and stub `lftp`. Run a Child-Session probe with clean saved approvals for `git push` and `lftp`: observe one request, no remote ref/marker change on rejection, exactly one change on `once`, and a fresh request next time. Use a local bare remote and an `lftp` stub, never a network endpoint. Exercise wrapper forms separately and document the observed limitations. Demonstrate the test fails if the corresponding generated ask is omitted.
- [ ] Use actual file-tool calls with the generated arrays. Implementer writes `src`, `tests`, `package.json`, one lockfile and `scripts` without approval, and cannot edit a plan. All eight roles read/write a disposable file under `/tmp/opencode` without approval and cannot edit ordinary unrelated external files with file tools. Reviewer can write its report but not source or the legacy report path; Historian can write ordinary docs but not Specs/Plans, the Registry or reviews. Existing secret-policy tests remain mandatory.
- [ ] Create a Git fixture with a commit and the project-local `.worktrees` config, create the worktree using the native worktree API, and test the Implementer from both main-checkout and worktree Locations. Editing worktree `src` must succeed without grants, editing worktree plans/Specs/reviews/Registry must fail; use the protected nested path from Task 1 as a regression case. Check that the Reviewer writes to `.agentic/reviews/` in the main checkout. Record the user's TUI observation separately from the API-level test.
- [ ] Add a smoke test through the CLI actually built for the release: use `kiki install` with fixture HOME/XDG directories, then use `--agent kiki-implementer` with the fixture provider. Confirm an ordinary project edit and an outbound `ask` using the loaded installed config. Check nested worktree paths under docs as well as explicitly protected locations; do not broaden allowances to pass a failure. Include `git -C <fixture> commit -m "fix the push path"` in scanner characterization and record any false positive of the documented wildcard separately from direct `git push` coverage.
- [ ] Run the three focused integration files with the binary set. Inspect execution markers and approval events; a skipped test does not meet the gate. If any acceptance criterion fails, correct Tasks 1–2 and re-run before Task 4. Commit the evidence-bearing tests.

### Task 4: Retire the permission command and migrate installed prompts atomically

**Metadata:** risk high; parallel false; depends_on Task 3.

**Files:** `src/cli/index.ts`, `src/cli/commands/permissions.ts`, `src/cli/permission-requests.ts`, `src/cli/config.ts`, `src/cli/opencode-config.ts`; update `tests/cli/permissions-command.test.ts`, `permission-requests.test.ts`, `config-readonly-git.test.ts`, `loop-controls.test.ts`, `install-transaction.test.ts`, `permission-baseline-simplification.test.ts` and affected integration expectations. Update `README.md`, `CHANGELOG.md` and corresponding `dist/` entries.

**Interfaces:** Remove the public `kiki permissions` dispatch and mutation implementation. Keep the installer transaction and helpers still needed by tests/other features; `oc2-permissions.ts` is used by existing tests and is not deleted by assumption.

- [ ] Add failing upgrade coverage for the exact `PERMISSION_REQUEST_FRAGMENT` in installed prompts and the generated workflow. Include noninteractive update and interactive `keep`, preserving authored text before/after the fragment and frontmatter. Check no generated prompt calls the retired command, all eight agent prompts say not to create or alter automations, the installed CLI rejects the removed subcommand without touching project config, and upgrade is idempotent. Scope the automation assertion to agent prompts; the shared workflow is not an agent.
- [ ] Delete the CLI dispatch/help and its mutation-only modules/tests. Remove the two native `kiki permissions` asks only together with the command retirement, targeted installed-prompt migration and rebuilt package artifacts. Do not release the intermediate state. Preserve the old pattern classifier during this release so obsolete asks do not survive as custom rules. Do not claim other separately installed older executables have been removed.
- [ ] Replace the nine generator wrappers (eight roles and workflow). In `opencode-config.ts` replace all three calls (`nativeAgentContent`, its baseline path, and the prompt-refresh path) and update `withProjectConfigPointer`. Keep the old exact fragment only for the upgrade migration, including CRLF; do not silently delete user-edited prose. Apply the migration even when an existing body is kept, inside the existing atomic update. Keep general overwrite simplification for Plan B.
- [ ] If the legacy heading exists with modified or duplicated content, preserve the authored text and report the affected file for manual review; the retired subcommand must still fail without changing config. Add a fixture case for the modified fragment. In README and CHANGELOG, explain the final ask ordering for installer-managed roles, the top-level asks affecting non-Kiki agents, and the difference between saved OC2 approvals and grants already written to project configuration: the latter remain until a person removes the relevant `agents.<id>.permissions` entries. Also document the native reload behavior for acceptance criterion 9; keep any exact behavior not covered by the fixture identified as documented rather than observed.
- [ ] Update role handoffs: plan defects go back to the planner, not to the user as a permission request. `ask` approval resumes the authorized operation; refusal does not authorize an alternative route. Move fixed `/tmp/kiki-*` scratch filenames into run-owned paths under `/tmp/opencode`, update the escalation scratch wording and the native-worktree/review-location instructions. Specify that agent automation management is a behavior rule unless native enforcement has been demonstrated.
- [ ] Update **all** changed expectations before running tests, including the legacy ask counts and managed fragment assertions. Run `npm test`, `npm run build`, `npx tsc --noEmit`, and `npm run lint` with the integration binary configured. Re-run the Task 3 gate against the final arrays. Check the package exposes no grant command and generated files contain no old CLI entry point. Commit only tracked deliverables of this task and matching generated output.

## Handoff

Plan A is done only when both the upgrade and real-binary gates pass. Plan B retains project overrides and backups while replacing the general installed-prompt updater. Plan C removes the watchdog, introduces native step bounds and handles retirement of old telemetry/catalog data; neither plan is authorized for implementation by this document.
