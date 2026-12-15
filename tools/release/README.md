# Kiki Release Tool

`npm run release -- ...` prepares and validates a local release without performing one.
It runs only in a Kiki source checkout and reads Git history only through `git log`,
`git ls-files` and `git status`; it never commits, tags, pushes or publishes.
The npm script compiles this tool under `tools/release/dist/` and runs the built CLI.

```bash
npm run release --                  # dry run: validate only; no checkout writes
npm run release -- --apply          # write release source files and rebuild dist
npm run release -- --bump minor     # auto (default), major, minor or patch
npm run release -- --since <ref>    # explicit baseline; range is <ref>..HEAD
npm run release -- --security-exception <reason>  # approve high/critical findings
npm run release -- --help
```

The default is a dry run, but a prior dry run is only an optional preview:
`--apply` creates and validates its own fresh candidate. `--apply` is required
for any checkout write and additionally requires a clean working tree, including
untracked files. The candidate tree is built outside the checkout from tracked
working-tree files only; untracked and ignored files are not part of the release.
The local `node_modules` tree is byte-copied separately so gates run without
touching or symlinking source dependencies; npm cache/log/tmp state is redirected
to run-owned temporary paths. Local development dependencies must already be
installed — gates never use `npx` or download tooling.

Five gates run against that candidate: the candidate's own `tsc` build, the Vitest
test suite, source-only ESLint, a full-tree `npm audit` including dev/optional/peer
dependencies, and release invariants (version fields, generated plugin version,
changelog headings, allowlisted changed files). The audit is the only network query. It
fails closed with `security: INCOMPLETE — npm audit unavailable (<reason>)` when the
registry or advisory data is unavailable, the audit output is malformed, or the audit
subprocess fails; incomplete results can never be excepted.

Without `--security-exception`, any high or critical vulnerability blocks the release,
while low and moderate findings are reported only. `--security-exception <reason>`
requires a non-empty reason and changes only that high/critical block decision when the
audit produced complete evidence: the audit still runs, all counts are still reported,
and low/moderate behavior is unchanged. An excepted result reports
`security: passed with approved exception (N high, M critical; reason: …)` — never a
clean pass.

The baseline is the newest commit whose subject contains an exact `release v<current>`
match. If none exists, the command fails closed and asks for `--since <ref>`; an explicit
`--since` defines `<ref>..HEAD`. Conventional commit subjects and bodies infer the
semver bump (`!` or a breaking footer is major, `feat` is minor, `fix`/`perf` is patch);
`--bump` overrides inference, and a non-increasing or non-release-worthy range fails
closed.

Changelog generation is deterministic and mandatory: an empty `[Unreleased]` section is
filled from the commit range, then renamed to a dated heading with a fresh empty
`[Unreleased]` above it. Existing human-authored content is never rewritten.

`--apply` snapshots the four version/changelog source files, writes the candidate
back, then verifies every byte in both directions; any write or verification failure
restores the snapshot and reports the retained backup location. After that source
transaction succeeds, apply clears the generated `dist/` directory in the checkout
without following a symlink outside it, runs `npm run build` there, and verifies that
the emitted `dist/cli/config.js` has exactly one anchored `KIKI_VERSION` export matching
the approved next version. A cleanup, build or emitted-version failure is a post-write
failure: the verified source files stay written (generated `dist/` is reproducible from
them) and the command rejects without reporting success. Generated `dist/` is never
copied back, backed up or rolled back; only the four source files participate in the
apply transaction and its rollback. Both modes print manual `git add`/`git commit`/tag/push
next steps but never execute them.

Dependency `.bin` links are rewritten as candidate-owned POSIX `/bin/sh` shims.
Node-shebang (or `.js`/`.mjs`/`.cjs`) entrypoints run through the current Node binary
with the candidate-local entrypoint; recognized native ELF executables are executed
directly. Other linked executables are rejected. This is a POSIX-only shim mechanism,
not a general Windows launcher.

Run `npm run test:release` after every change to this tool, its dependencies, or the
repository layout; its checks are not part of the core `npm test` run. `dist/` outputs
of the repository and tools are generated and ignored.
