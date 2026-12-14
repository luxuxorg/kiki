# Final diff review: `prompt-refresh-diff-hunks`

Verdict: FAIL

## Basis

Reviewed the actual working-tree diff at `8fc01418228be6e8f9933e8bc3f5c8eff9f163fb`, including new source, regression tests, emitted JS/declarations/maps and documentation, against the follow-up scope and the superseding approved updater behavior in `.agentic/kiki/TASK_REGISTRY.json:4–24`. The earlier sidecar/adoption design is not the acceptance target. The parent's three explicitly waived findings were not reopened.

- `src/cli/prompt-refresh.ts:202–305` reuses the existing line comparison and limits each hunk to three outer context lines, merging touching context windows. Old/new offsets are counted separately, including zero-length ranges; control escaping and missing-final-newline markers survive the change. `tests/cli/prompt-refresh.test.ts:570–644` checks end-of-line handling, small previews for a replacement and a leading deletion, and two separate ranges.
- `src/cli/opencode-config.ts:489–525` maps a zero-byte read to EOF and uses a 10 ms blocking wait between would-block retries. `src/cli/prompt-refresh.ts:99–131` keeps transient errors out of the EOF branch and surfaces other errors. On EOF the question is finished with a newline; later choices remain latched off. `tests/cli/prompt-refresh.test.ts:232–352` covers these branches via seams, not via a real PTY. The owner separately reports a successful live TTY retest and removal of the `TEST` marker.
- The corresponding `dist/cli/prompt-refresh.js` and `dist/cli/opencode-config.js` branches match by inspection, the new declarations are present, and the generated maps name their expected sources. This was not a rebuild or a byte-for-byte regeneration check.
- Reuse is the smallest sufficient change: the existing comparator and chooser already own rendering and input; leaving them alone retains the full preview and premature EOF. The byte/wait seam exercises the distinction without a terminal or new dependency, persistence, permission, or format coupling. Fresh `.agentic/kiki/alignment.json:2–10` matches all three baseline guardrails; no hardcoded secrets, database queries, or API stack-trace surface were added. `.agentic/kiki/config.json:1–5` has no check-path overrides. No parallel tasks to assess.

## Blocking item

- **Reason: implementation. Severity: major. Evidence:** The follow-up’s own affected-check record (`.agentic/kiki/TASK_REGISTRY.json:9` and the review handoff) gives 33, 67 and 662 passes and build/lint exit 0. The handoff gives the prompt-refresh and CLI-suite invocations but not their recorded runner output or exit status; the 67-pass run has a suite description but no literal command or result output. The build and lint have named commands and reported exit 0 but no accompanying command output or link to the checked work state. The two accessible `/tmp/kiki-smoke-cli*.log` results are for the earlier 653-test state, not the new 662-test result. This does not meet the exact affected-check evidence requirement for the newly added hunk/TTY regressions and emitted artifact; it is not a failed-test finding. Supply the existing builder transcripts with invocations, scope, statuses, relevant results and the tested work state. No checks were rerun here.

## Notes

- `README.md:138–143` says “apply one answer to all remaining agents,” which could imply keep-all. The `all` choice actually overwrites the current and remaining differences (`src/cli/opencode-config.ts:630–633`), as `CHANGELOG.md:13–16` already states. Both docs could distinguish would-block from arbitrary read errors and say that only EOF is treated as EOF; other read errors abort.
- `src/cli/prompt-refresh.ts:100–103` also matches raw positive errno numbers 11 and 35. The symbolic code is the reliable discriminator; raw errno numbers are platform-dependent and the fallback is not exercised by the seam tests. No production misclassification was demonstrated.

## Selective staging advisory

- **Include:** `src/cli/commands/update.ts`, `src/cli/index.ts`, `src/cli/opencode-config.ts`, `src/cli/prompt-refresh.ts`, `tests/cli/prompt-refresh.test.ts`, `CHANGELOG.md`; only the README updater hunks (base lines 104, 114, 127, 134).
- **Include emitted counterparts:** `dist/cli/index.js` and the `.js`, `.js.map`, `.d.ts`, `.d.ts.map` sets for `dist/cli/commands/update`, `dist/cli/opencode-config`, and `dist/cli/prompt-refresh`. All four new prompt-refresh outputs are currently untracked; the emitted updater imports the new module.
- **Exclude:** `.agentic/kiki/TASK_REGISTRY.json`, local `opencode.jsonc`, review artifacts, and the independent paid-comparison/dispatch change: `src/cli/config.ts`, all three modified `dist/cli/config.*` outputs, `tests/cli/loop-controls.test.ts`, `docs/superpowers/plans/2026-11-15-lightweight-usage-diagnostics-plan.md`, and the README hunk at base line 757. The refresh uses the generator but does not require that separate prompt-policy change.
- **Route observed locally:** `main` tracks `origin/main`; both resolved to the same base SHA above, with an empty staged diff. `origin` fetch and push URLs were `https://github.com/luxuxorg/kiki.git`; configured merge ref `refs/heads/main`. Intended mapping is `origin`, `refs/heads/main:refs/heads/main`, subject to approval. No fetch, staging, commit, push, registry edit, or live update was performed.
