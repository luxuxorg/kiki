# Final diff review: `penpot-local-mcp` minimal wrapper (scope reset, round 2)

Verdict: PASS_WITH_NOTES

- **Date:** 2026-12-14. Reviewer: kiki-reviewer (read-only; this report is the only file written, in main).
- **Gate type:** Final risk-proportionate diff review of the staged 84-line wrapper, its 190-line offline tests and the 67-line recorded evidence, in the remaining round-2 slot. It stands on its own. The [round 1 code review](2026-12-14-penpot-local-mcp-code-review.md) (FAIL) and the [plan review](2026-12-14-penpot-local-mcp-plan-review.md) judged the superseded, larger starter and plan; the earlier round-2 attempt stopped without a saved report. No earlier verdict is carried over to this artifact in either direction.
- **Effective Location (native):** Kiki MAIN `/home/lutz/lprojekte/kiki` (session working directory; report saved through a relative path under `.agentic/reviews/`). The reviewed artifacts were handed off read-only from the task worktree `/home/lutz/.local/share/opencode/worktree/3d0de0/penpot-local-mcp/.superpowers/sdd/penpot-local-mcp/`; nothing was written or executed there.
- **Reviewed artifacts (read in full; hashes recomputed read-only with `sha256sum`, line counts with `wc -l`, modes with `ls -la`):**

  | File | Lines | Mode | sha256 | Matches |
  |---|---:|---|---|---|
  | `penpot-local-mcp` | 84 | `0755` | `7c8702f8248afbe128dee8c875458149cbcb98e231ffeb6fd30f9e586174cdc5` | orchestrator and `evidence.md:10` |
  | `test_penpot_local_mcp.py` | 190 | `0644` | `0686504653cac022111fdf9036907e1c90396d1079570ee4e0cc34e9bc40bcea` | orchestrator and `evidence.md:11` |
  | `evidence.md` | 67 | `0644` | `c60b7a6ed7a55597bcef17fb3c62aee7a30880046ae86fa98c946d2f7793a4c4` | orchestrator |

  The staging directory contains exactly these three files. The worktree shows them as untracked, with no commit.

- **Requirement source:** the user's approved scope reset as relayed by the orchestrator: start the official package; resolve the highest published non-prerelease numeric version; persistent paths; the necessary environment including loopback hosts, the default Host/Origin allow-list, REPL off and 1800 s; output; no homegrown operations management; an explicit exact `--version` rollback. Global OpenCode registration is outside the reset and the hosted token is deferred. The worktree design draft `docs/superpowers/specs/2026-12-11-penpot-local-mcp-design.md` was read only at lines 1–30 and 43–50, as the reference that `evidence.md:25` cites for upstream variable names, values and default ports. Its larger runtime-management scope (sections 4.1 steps 1, 4, 5 and 6, 4.2 and 4.3) is superseded and is not enforced here.
- **Project context read fresh:** `.agentic/kiki/alignment.json` (three baseline guardrails, no custom rules beyond them) and `.agentic/kiki/config.json` (only `health.stuckThresholdMs`; no custom paths or commands).
- **Not done by the reviewer:** no test or syntax rerun, no live, registry or design call, no secret read, no worktree edit, no nested agent. Parallelization logic is not applicable: one artifact, no parallel tasks.

## Basis

The wrapper was checked line by line against the reset, the tests against the wrapper, and the recorded evidence against the logs it names.

**Shell correctness**

- `set -euo pipefail` (`penpot-local-mcp:4`), the `HOME` guard (6), quoted paths (7–9) and `umask 077` (8) are in place.
- The argument loop (11–24) reads `$2` only after checking `$#` (15).
- The inherited-variable loop over `compgen -e` (26–30) and the assignment-with-`||` idiom for `npm view` (43–44) behave correctly under `set -e`.
- The Node selection runs under `pipefail` (45–68).
- `set +e`, `PIPESTATUS[0]`, `set -e` and `exit` are adjacent and in the right order (80–84).

**Exact arguments**

- `npm view @penpot/mcp versions --json` (43).
- `npx -y "@penpot/mcp@<version>"` (81).
- Both are asserted verbatim by the tests (`test_penpot_local_mcp.py:101–103`, `128`).

**Version rule and failed resolution**

- Both branches accept only a strict `X.Y.Z` shape (39, 52), so prereleases and build metadata are excluded and no other text can reach the `npx` argument.
- Components are compared numerically by major, minor and patch (58–60).
- A failed lookup exits 1 before `npx` (44). Invalid JSON, a non-array answer or no release exits 1 (50–51, 65, 68).
- The tests cover these paths (`test_penpot_local_mcp.py:112–120`).

**`--version` rollback**

- A missing or invalid value exits 2 (15, 39–40).
- A valid value skips `npm` entirely (38–41), as `test_penpot_local_mcp.py:122–129` asserts.

**Environment values**

- The strip patterns (28) cover `PENPOT_MCP_*` (including the allow-list and `PENPOT_MCP_DEVENV`), `PENPOT_LOGGERS_*`, `PENPOT_TENANT` and `WS_URI`.
- The six exports (31–36) equal the reference table at draft lines 45–50, value for value.
- No allow-list variable is set, so the upstream default named in draft line 27 stays active.

**Private logs, secrets, permissions**

- New directories are created `0700` and the log file `0600` (8–9, 71–72).
- The header contains only the version, endpoints, timeout and log path (74–77); no environment is dumped.
- The tests confirm the modes and the absence of a sentinel in the child environment, terminal output and log (`test_penpot_local_mcp.py:168–180`).
- The wrapper holds literal non-secret values only. It writes only under `$HOME/.local/share/penpot-local-mcp`. It uses no privilege change and touches no foreign path, OpenCode config or registration.

**Honest output and exit status**

- The header says "Ausgewählte Version" (74) and "1800 Sekunden (konfiguriert)" (76). It makes no claim that anything is running or reachable, and `test_penpot_local_mcp.py:109` asserts the absence of "Transport erreichbar".
- The launcher's exit status is propagated (82–84).

**Scope and guardrails**

- Nothing of the removed manager remains: there is no session, pidfd, status, working-directory or version parser, history, preflight or port-owner logic in the file.
- The three alignment guardrails are satisfied or not applicable: no secret is hardcoded; there is no database access and no API response.
- OWASP Top 10 and SOC 2 Type II are project context only; nothing here advances or claims either.

## Recorded evidence (judged, not rerun)

| Command | Exit | Recorded result | Reviewer reading |
|---|---:|---|---|
| `python3 -m unittest discover -s .superpowers/sdd/penpot-local-mcp -p test_penpot_local_mcp.py -v` | 0 | `Ran 5 tests in 0.705s`, `OK` | `scope-reset-green-final.log` shows all five tests `ok` and the same summary. |
| `bash -n .superpowers/sdd/penpot-local-mcp/penpot-local-mcp` | 0 | none | `scope-reset-syntax-final.log` is empty. That fits a successful `bash -n` but records no exit status itself. `test_shell_syntax` (`test_penpot_local_mcp.py:182–186`) asserts return code 0 and passed in the green run. |
| earlier red run | non-zero | `FAILED (failures=7)` | See note 9. |

- **Test status:** 5 passed, 0 failed, 0 skipped.
- **Isolation:** the tests use a temporary `HOME` under `/tmp/opencode` and shadow `npm` and `npx` with stubs. The real `node` runs the selection expression. Nothing reaches a registry, a port or the production home.
- **Kiki build, lint, audit and dependency checks:** not run. That is irrelevant to this delta: no Kiki product source or dependency changes.

## Declined to judge

- Actual running version, endpoint reachability, plugin connection, the default Host/Origin rejection and the effect of the 1800 s timeout: runtime verification was expressly removed, and the fixtures cannot show it.
- Whether a terminal interrupt or close stops every upstream process: plain foreground behavior, accepted by the reset and not verifiable offline.
- Concurrent starts and occupied ports: left to the upstream package and the terminal by the reset.
- The global OpenCode registration and the hosted token: outside the reset, or deferred.
- The highest version actually published today: no registry call was permitted.
- Whether the draft's variable table matches current upstream source: the reviewer did not redo that research. The table is the project's cited reference, and the values match the user's reset.

## Notes

None of these blocks. Each suggestion is optional and is not a follow-up demand.

1. **Single-version registry answer** (`penpot-local-mcp:51`). npm is known to answer `versions --json` with a bare JSON string rather than an array when a package has exactly one published version. The reviewer did not verify this live. It does not apply while `@penpot/mcp` has several releases. If it ever applies, the wrapper stops before `npx` with exit 1, and `--version X.Y.Z` still works. Tolerating a string would be a small change.
2. **Error wording** (43–44, 68). Invalid JSON, a missing `node` and "no suitable release" all print "keine geeignete Nicht-Vorabversion". The behavior is right; only the diagnosis is blurred.
3. **Non-terminal output** (81). The launcher's output passes through `tee`, so upstream code sees a pipe rather than a terminal. Colors, buffering or prompts that depend on a terminal may differ from a direct `npx` run.
4. **Stop and signal behavior** (80–84). Upstream processes receive a terminal interrupt only because they stay in the terminal's foreground process group. That holds as long as none of them detaches into its own session or group. It was not tested live.
5. **Untested paths.** The `npx` stub always exits 0, so the propagated exit status is untested. Invalid arguments are not covered either. By reading, both are correct (`penpot-local-mcp:15–22`, `82–84`).
6. **Inherited npm configuration** (32, 43, 81). Only `npm_config_cache` is overridden. Other `npm_config_*` variables, `~/.npmrc` and a `.npmrc` in the current directory still apply to both commands, for example a registry mirror or `ignore-scripts`. "Official package" therefore means whatever the owner's npm configuration resolves. This is standard npm behavior and an owner-environment matter.
7. **Growth** (9, 71–72, 81). Logs have no rotation, as `evidence.md:60` states. The `npx` cache and the upstream runtime copies also accumulate, one set per version.
8. **Order and existing paths.** Directories are created (9) before arguments are validated (11–24), so an invalid call still creates them. Modes apply only to paths the wrapper creates itself.
9. **Red evidence.** In `scope-reset-red.log` the starter file was still non-shell content (`import: command not found`). The run shows only that the suite fails without the wrapper, not that each assertion tells right from wrong. Two intermediate logs (`scope-reset-green1.log`, `scope-reset-green2.log`) show typos in the test code that were fixed before the final run. The final run is the evidence.
10. **Endpoint line** (75). The three ports are printed as fixed defaults and are neither set nor probed. The line makes no claim, but the word "Standard" would make that plainer.

## Necessity

- **Existing capability.** The documented upstream start needs no wrapper: `npx -y @penpot/mcp@<spec>` (draft line 26, which cites `@stable`, `@latest` and exact versions). By itself it gives no numeric-highest non-prerelease pin, no persistent private cache locations outside `/tmp`, no forced environment values and no protection from inherited overrides. No existing repo module or tool supplies these; the staged change is this one file.
- **Null alternative.** The owner could type the raw command and set six variables by hand each time. The user chose the wrapper instead.
- **Additions.** There is no new dependency: bash, npm, npx and node are all needed by the documented start anyway. The two cache directories are required by the upstream start, which copies and builds into `$XDG_CACHE_HOME/penpot-mcp/<Version>` (draft line 26), and by the reset's persistent paths. The per-start log (71–81) is the only addition beyond that. It gives a private record of the launcher output.
- **Unique value.** Without the wrapper, deterministic version selection, the loopback, REPL-off and timeout environment, and the private persistent paths disappear.
- **Coupling cost.** Six upstream variable names, three default port numbers in one printed line, the array shape of the npm answer and GNU `date %N`. Removal means deleting `~/.local/bin/penpot-local-mcp` and `~/.local/share/penpot-local-mcp`.
- **Size.** At 84 lines with no config file and no state, this is the smallest change that meets the reset.

## Installation readiness and live limits

**Ready for the documented manual handoff, from the offline review only.** The steps are at `evidence.md:63–67`: copy the file with sha256 `7c8702f8…74cdc5` to `/home/lutz/.local/bin/penpot-local-mcp`, keep it owner-executable, and do not start it during the transfer. The reviewer did not perform or observe that copy.

**Not assured by the recorded fixtures.** These remain owner acceptance items at the first manual start:

- the live registry lookup and the version it selects;
- the real `npx` download, build and start, and the exit status on failure;
- the addresses and ports actually bound, and the default Host/Origin rejection;
- REPL off and the 1800 s timeout in the running server;
- stopping the whole upstream process tree from the terminal;
- behavior on a second start while the ports are occupied.

Global OpenCode registration and the hosted token remain outside the reset.

## Assessment

**Ready for the manual handoff:** Yes, on the strength of the offline evidence.

**Reasoning:** The 84-line wrapper does exactly what the reset asks and nothing from the removed manager. Its arguments, version rule, failure handling, environment values, private log and exit status are correct by reading and are consistent with the five recorded passing tests. The notes are minor and optional. Live behavior of the published package is untested and stays with the owner.
