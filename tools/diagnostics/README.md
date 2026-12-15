# Kiki Diagnostics Plugin

This repo-local, optional OpenCode plugin records metadata-only usage
diagnostics and provides the read-only `stats` summary. It is not part of the
published `kiki` package and is not registered or managed by `kiki install`,
`update`, `reset` or `doctor`.

The plugin's reach is repo-local: its code exists only in this checkout, and
other projects can use it only through its absolute package path. It imports no
core runtime module; its configuration defaults and the orchestrator prompt
names are kept aligned by contract tests.

## Build, test and summary

```bash
npm run build:diagnostics
npm run test:diagnostics
npm run stats -- [path]
```

`npm run stats` needs the built tool (`npm run build:diagnostics`). Run
`npm run test:diagnostics` after every change to this tool, its dependencies or
the repository layout; its checks are not part of the core `npm test` run. The
tests also cover the core-default contract, the health-log rotation contract
and the orchestrator prompt references.

## Enable

Collection is off by default. Opt in per project in
`.agentic/kiki/config.json`:

```json
{
  "diagnostics": {
    "enabled": true
  }
}
```

Only an explicit boolean `true` enables collection. Without the opt-in the
plugin registers no hooks, writes nothing and creates no ledger file.

The orchestrator prompt's dispatch-label and comparison-marker rules apply only
when this setting is `true`: the orchestrator reads the project configuration
before its first dispatch of a session and keeps the result for the session; no
command is required. The plugin additionally requires its registration to
collect anything. If the key stays `true` while the plugin is not registered,
dispatch descriptions can carry labels that nothing records; remove the key
when the plugin is not registered. `true` without registration is intentionally
a prompt opt-in with no collection.

## Register (repo-local)

OpenCode loads the plugin from its absolute package directory in the global
`plugins` list, alongside the core `kiki` package:

```jsonc
{
  "plugins": [
    "/absolute/path/to/kiki",
    "/absolute/path/to/kiki/tools/diagnostics"
  ]
}
```

The package exports `./server` (`dist/index.js`). `opencode plugin list` shows
the registered plugin with id `kiki-diagnostics` and its package path in the
`SOURCE` column; the preparation builder uses that `SOURCE` to locate the built
`dist/ledger.js`. Registration and build can be checked once with
`opencode plugin list` and an opt-in run.

## Ledger and summary input

The ledger path is fixed at `.agentic/kiki/run_ledger.jsonl` relative to the
project; it is not configurable. It is append-only and grows without rotation;
delete it manually to discard history. `stats` reads an existing ledger
regardless of the current collection setting, plus the configured health log
and task-registry metadata. It never writes, creates directories, calls a
model/network, or opens referenced spec/plan/code contents. It reports
`config=unavailable` and exits 1 when the project configuration is present but
malformed or unreadable, and `ledger=unavailable` and exits 1 on a ledger read
error.

### Health log rotation in `stats`

The server watchdog writes the health log at `health.logPath` (default
`.agentic/kiki/health_log.jsonl`), rotating to the sibling with `.1` inserted
before the extension (`health_log.1.jsonl`; an extensionless path gets `.1`) when
the next full line would exceed `health.logMaxBytes` (default `5242880`).

`stats` derives the rotated path with the same rule and reads the rotated copy
first, then the active file, so incident counts span a rotation boundary. It
prints:

- `healthLog=<resolved active path>`
- `healthLogStatus=<ok|missing|unreadable|rotated-copy-only>` — `rotated-copy-only`
  means the active file is missing and the rotated copy was read; `missing`
  means neither exists; `unreadable` means a present file could not be read
  (including an unreadable rotated copy even when the active file is readable).
- `healthLogFiles=<comma-separated paths read>` or `none`
- `abortIncidents=<n>`, `abortOutcomes ok=<n> failed=<n>`,
  `quietWarnings=<n>` and `healthLogSkipped=<n>` when a complete status is
  available.

When the status is `missing` or `unreadable`, incident counts are printed as
`unknown`, not zero, with the reason. Skipped lines are reported rather than
silently ignored. A project with a custom `health.logPath` must ignore its own
active and rotated paths itself.
