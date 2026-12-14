# Final Diff Review: `kiki-gui-skill` — Penpot local MCP guidance

- **Date:** 2026-12-14. **Reviewer:** kiki-reviewer. Read-only on the reviewed worktree; this report is the only file written, in main.
- **Gate type:** final, risk-proportionate diff review of a small skill-text change (a semantically relevant prompt delta). No spec or plan file exists for this change; the comparison baseline is the user's task wording handed over with the dispatch.
- **Effective Location (native):** Kiki main `/home/lutz/lprojekte/kiki`. The report was saved through the relative path `.agentic/reviews/2026-12-14-penpot-local-skill-review.md`.
- **Reviewed work state:** task worktree `/home/lutz/.local/share/opencode/worktree/3d0de0/penpot-local-skill`, detached HEAD `4c5f0f2281acb5cd4c5832c28cfb51145b9db17d` (equal to `main`, "chore(release): release v4.1.0"), plus its uncommitted working-tree changes. Nothing was written or executed there.
- **Project context read fresh:** `.agentic/kiki/alignment.json` (three baseline guardrails, no custom rules) and `.agentic/kiki/config.json` (only `health.stuckThresholdMs`; no custom paths or commands).

## Verdict: PASS_WITH_NOTES

The change adds one conditional paragraph to the canonical GUI skill, rebuilds the four `dist` artifacts of that module and adds one installation test. The paragraph states the four rules the user asked for, in the skill source only. It leaves the existing generic rule (no mandatory vendor, platform, server or tool) untouched, adds no permission, command, dependency, gate or start mechanics, and the implementer prompt is unchanged. The generated artifacts and the test assertions match the source. The notes below concern the known reachability gap, three wording elements that go slightly beyond the four requirements as relayed, and the limits of the recorded evidence. None of them blocks.

## Requirements used as baseline

As relayed with the dispatch (the user's verbatim wording was not handed over):

- **R1:** When Penpot is used in a project, state explicitly that the implementer owns the local Penpot MCP installation and start.
- **R2:** Before installation, ask the user whether to use the local MCP or the official Penpot MCP.
- **R3:** If the local MCP is installed, always start it.
- **R4:** A start attempt is the simplest test.
- **Constraints:** update only the `kiki-gui-skill` source, with a hint addressed to the implementer; do not alter the implementer prompt or permissions; add no contradiction and no extra mechanics; preserve the existing generic rule (no mandatory vendor or server gate); add no permissions or commands. The user knowingly chose the skill as the only location although the implementer does not load it.

## Basis

### 1. Diff inventory and work state

- `git diff --numstat` against HEAD: six files, 29 insertions and 3 deletions.
  - `src/cli/gui-skill.ts` +3/−0.
  - `tests/cli/install.test.ts` +20/−0.
  - `dist/cli/gui-skill.js` +3/−0.
  - `dist/cli/gui-skill.d.ts` +1/−1.
  - `dist/cli/gui-skill.js.map` +1/−1.
  - `dist/cli/gui-skill.d.ts.map` +1/−1.
- Nothing staged, no untracked files. Ignored entries only: `node_modules/` (from `npm ci`), an empty `tmp/`, `.agentic/kiki/health_log.jsonl` and `.agentic/kiki/routing_log.jsonl`.
- `package.json`, `package-lock.json`, `src/cli/config.ts` (role prompts and permissions), README and CHANGELOG are unchanged. The recorded "`npm ci` — exit 0, dependencies only" agrees with the unchanged lockfile.
- A stash entry `stash@{0}: autostash` dated 2026-12-07 11:09 exists in the shared repository. It predates this task by a week and is unrelated to the diff. Only its file list was read, not its content.

### 2. Wording against the requirements

The whole addition to the skill is one heading and one paragraph at `src/cli/gui-skill.ts:29-30`:

> `### Penpot local MCP`
> "When a project uses Penpot as a design source, the implementer owns installing and starting the local Penpot MCP. Before installing it, ask the user whether to install the local MCP or use the official Penpot MCP, and do not install it before the user chooses the local MCP. If the local MCP is already installed, always start it before Penpot work. Use a start attempt (\`penpot-local-mcp\`) as the simplest availability test; do not claim it is absent or unusable solely from a tool failure."

| Sentence | Requirement | Finding |
|---|---|---|
| "When a project uses Penpot as a design source, the implementer owns installing and starting the local Penpot MCP." | R1 | Stated explicitly, conditional on the project already using Penpot. |
| "Before installing it, ask the user whether to install the local MCP or use the official Penpot MCP, …" | R2 | Both options are named and the question comes before installation. |
| "If the local MCP is already installed, always start it before Penpot work." | R3 | Unconditional start when installed. |
| "Use a start attempt (\`penpot-local-mcp\`) as the simplest availability test; …" | R4 | The start attempt is named as the test; no probe, version check, log check or readiness logic is added. |

Three elements of the paragraph are not part of the four requirements as relayed: the clause "and do not install it before the user chooses the local MCP", the command name in parentheses, and the clause "do not claim it is absent or unusable solely from a tool failure". They are assessed in note 2.

### 3. Existing generic rule preserved

- `src/cli/gui-skill.ts:25` is unchanged: "Do not require a vendor, platform, server, or tool. When no design source is available, these source-dependent duties create no mandatory platform gate. A failed access tool does not establish source absence; report the actual inspected source/access distinction and do not invent new permissions."
- The new paragraph creates no vendor or server gate. It applies only when the project already uses Penpot, it lets the user choose the official MCP instead, and it does not tell any role to stop UI work when the local MCP is missing or fails.
- The new test pins the sentence 'Do not require a vendor, platform, server, or tool.' (`tests/cli/install.test.ts:96`).

### 4. No new permissions, commands, dependencies or mechanics

- The named command `penpot-local-mcp` already exists. It is the wrapper delivered by the previous task, tracked in the repository at `.superpowers/sdd/penpot-local-mcp/penpot-local-mcp` (84 lines) and installed at `~/.local/bin/penpot-local-mcp` (mode 0755, 2822 bytes). The installed copy was located with a PATH lookup only; it was not executed.
- The paragraph grants no permission and prescribes no procedure for starting, installing, checking or reporting.
- The frontmatter and `description` of the skill are unchanged, so skill discovery and triggering are unaffected.

### 5. Generated artifacts and assertions are consistent with the source

Checked read-only, without running the build:

- The rendered document from the template literal in `src/cli/gui-skill.ts` is byte-equal to the literal in `dist/cli/gui-skill.js` and to the string in `dist/cli/gui-skill.d.ts` (4865 characters each). The escaped backticks render correctly; the new lines carry no tabs or trailing whitespace.
- Fingerprint of the rendered document at the reviewed state: SHA-256 `00c1fb406cb60b20fc253250dd868fc1244c5203fc9467702b4a4b6472c77e63`.
- The `dist` files were written at 17:47:12, after the last edit of the source at 17:47:04. The test file was last edited at 17:46:58, which is consistent with the recorded RED-then-GREEN order.
- `dist/cli/gui-skill.js.map` now describes 191 generated lines, the same number as `dist/cli/gui-skill.js` (188 before the change). `dist/cli/gui-skill.d.ts.map` describes 12 lines and 60 segments, as before.
- No other `dist` or `src` file embeds the document text.
- All seven phrases pinned by the new test (`tests/cli/install.test.ts:86-96`) occur verbatim in the document.
- The new heading is a `###` heading inside the Kiki-managed span. The span detection at `src/cli/gui-skill.ts:117-171` recognises only `##` headings as boundaries, and the managed section is derived from the document itself (`src/cli/gui-skill.ts:60`). An existing installation therefore receives the paragraph through the ordinary content comparison of `kiki update` (`src/cli/gui-skill.ts:213`) without a heading change.

### 6. Tests

- The new test at `tests/cli/install.test.ts:80-97` runs a real `install([])` into a temporary `XDG_CONFIG_HOME`, not a mock, and reads the installed `SKILL.md` back.
- It asserts that the installed file equals `GUI_SKILL_DOCUMENT` and contains the seven pinned phrases.
- No existing test hardcodes the previous document text, so none can fail because the text changed.

### 7. Alignment and scope

- No hardcoded secret, no database query and no API or stack-trace surface. `OWASP Top 10` and `SOC 2 Type II` are project context and are not assessed here.
- No dependency, permission or prompt change, no unrelated refactor, no file outside the skill module, its build artifacts and one test.

### 8. Necessity and proportionality

- **Existing sources checked:** a search for `Penpot` and `penpot` across the worktree (excluding `node_modules` and `dist`). Before this change, the word appeared in the product text only as an example of MCP tool use (`src/cli/config.ts:598`; `README.md:373-374`; two older CHANGELOG entries at lines 127 and 161; the role-matrix spec of 2026-12-02), in the wrapper files of the previous task and in earlier review documents. None of them states who installs and starts the local MCP, that the user is asked first, or that a start attempt is the test. The paragraph duplicates nothing.
- **Null alternative:** without the change, the roles that load the skill receive no rule for the local Penpot MCP.
- **Smallest sufficient change:** three lines of text, the matching build output and one test.

## Notes (non-blocking, no fix demanded)

1. **Reachability (known and accepted by the user).** The paragraph assigns the duty to "the implementer", but the implementer prompt loads only `executing-plans`, `test-driven-development` and `systematic-debugging` (`src/cli/config.ts:694`) and has no trigger for `kiki-gui-skill`. Only the brainstormer, planner, GUI designer and reviewer load it (`src/cli/config.ts:629`, `:661`, `:722`, `:746`), and the "Role duties and evidence" section of the skill does not list the implementer. The duty therefore reaches the implementer only when one of those four roles passes it on through the spec, plan or handoff. The implementer is also a subagent; its existing channel for a question it cannot settle is the `BLOCKED` report to the orchestrator (`src/cli/config.ts:440-449`). This is the skill-only location the user chose.

2. **Three wording elements beyond the four requirements as relayed.** The user's verbatim wording was not available, so these cannot be checked against it.
   - "and do not install it before the user chooses the local MCP" restates the ask-before-install rule as a prohibition. It adds no mechanism.
   - The command name `penpot-local-mcp` makes the start attempt concrete. Kiki neither ships nor documents this command. On a machine without it, the paragraph names a start command that does not exist and gives no install route; the agent then falls back to asking the user.
   - "do not claim it is absent or unusable solely from a tool failure" repeats, for this case, the existing sentence at line 25. It also fits the wrapper: a start that fails because the ports are already in use does not mean the MCP is absent or unusable. The phrase "a tool failure" could also be read to include a failed start attempt, which would make a negative result of the "simplest availability test" inconclusive on its own. Even under that reading the agent reports the actual failure and asks the user before installing, so the flow the user asked for is kept. If a failed start attempt is meant to count as proof of absence, a narrower phrase such as "an MCP tool failure" would remove the ambiguity.

3. **The named wrapper runs in the foreground** (`.superpowers/sdd/penpot-local-mcp/penpot-local-mcp:2` and `:81`). The skill deliberately says nothing about how to run the attempt (in the background, with a timeout). That is consistent with the request for no extra mechanics. It is recorded so that "start attempt" is not read as a documented procedure.

4. **Test design.** The seven `toContain` assertions check substrings of the same constant that line 85 already equates with the installed file. They guard against unintended wording changes rather than against a delivery defect; a deliberate wording change now requires a deliberate test update. No test exercises `kiki update` refreshing an installation that still holds the previous managed section. That gap predates this change: no test refers to `planGuiSkill` or to the managed heading, and the comparison code is unchanged.

5. **Evidence.** The builder's evidence reached this reviewer as the orchestrator's summary, without raw output or the exact command lines. It was judged as recorded, and the parts that can be checked without running anything were checked (see "Evidence and test status"). The set of "5 files, 92 tests" could not be identified from the test files and is accepted as recorded.

## Evidence and test status

| Check | Recorded result | Assessment |
|---|---|---|
| `npm ci` | exit 0, dependencies only | Agrees with the unchanged `package.json` and lockfile. |
| Focused test, before the source change | 1 failed | Consistent with one new `it`. |
| Focused test, after the source change | 1 passed | Consistent with the file order and the read-only comparison of the artifacts. |
| Affected tests | 5 files, 92 tests passed | Accepted as recorded; the file set is not reproducible statically. |
| Build | exit 0 | The `dist` literal equals the source and is newer than the last source edit. |
| Lint (`eslint "src/**/*.ts"`) | exit 0 | The lint scope is `src` only; the change there is template text. |
| Full suite (`vitest run`) | **Not a green run:** 2 files, 7 failures | 6 failures have the known cause of an unset `OPENCODE_TEST_BINARY`; the same count and cause are documented in `.agentic/reviews/2026-12-07-agent-verification-boundaries-review.md:51` for `tests/integration/oc2-security-boundaries.test.ts`. 1 failure was a timeout in `tests/cli/lint-config.test.ts`, which has 9 tests and passed 9 on the recorded isolated rerun. Neither file touches the changed module. |
| Live behaviour | Not claimed | Neither the builder nor this review claims that a running session loads the changed skill. |

The deployed skill was loaded read-only for comparison: the managed section installed at `~/.config/opencode/skills/kiki-gui-skill` is the previous text without the Penpot paragraph. The change reaches an installation only after a commit, `kiki update` and the usual reload.

## Documentation needs for the historian

1. **CHANGELOG, `## [Unreleased]` (line 7):** an entry under Changed stating that the bundled `kiki-gui-skill` gains a conditional "Penpot local MCP" paragraph with the four rules; that `kiki update` refreshes the managed section of existing installations; that the implementer prompt is unchanged and does not load the skill; and the evidence status (focused and affected tests passed; the full suite had the six known environment failures and one timeout that passed on rerun; no live-load check).
2. **README, "Bundled GUI design skill" (lines 143-192):** one sentence on the conditional Penpot rule and on `penpot-local-mcp` being a user-local prerequisite that Kiki does not ship. The statement at line 165 that no vendor or platform is required remains correct and should stay.
3. **Release:** HEAD is the v4.1.0 release commit. The change belongs to the next version through the normal release flow.
4. **User action:** run `kiki update` and reload OpenCode. No live-load guarantee should be stated.
5. **Not to be changed:** the v1 text embedded in `docs/superpowers/specs/2026-12-07-gui-design-source-adoption-design.md` (from line 55) is a historical record of that design.

## Declined to judge

- Whether the user's verbatim wording contains the three elements listed in note 2; only the relayed summary was available.
- Whether a running OpenCode session loads the refreshed skill after `kiki update` and a reload.
- The runtime behaviour of the wrapper; it was read, not run.
- The other worktrees of the repository and the stash entry from 2026-12-07.
- The version number and the release steps for the next release.

## Limits of this review

- Read-only: no build, test or lint was rerun; no installation, live MCP call, process or secret access; no nested agents.
- Consistency of the build artifacts was checked by comparing file contents and modification times, not by rebuilding.
- Outside the worktree, only the PATH lookup of the installed wrapper and the read-only load of the installed skill were made.
