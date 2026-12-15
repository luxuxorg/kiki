# Kiki Diagnostics Plugin

This repo-local, optional OpenCode plugin records metadata-only usage
diagnostics and provides the read-only `stats` summary. It is not part of the
published `kiki` package and is not registered or managed by `kiki install`,
`update`, `reset` or `doctor`.

## Build and test

```bash
npm run build:diagnostics
npm run test:diagnostics
npm run stats -- [path]
```

`npm run stats` needs the built tool. Run `npm run test:diagnostics` after every
change to this tool, its dependencies, or the repository layout; its checks are
not part of the core `npm test` run.

## Enable

The plugin is off by default. Opt in per project in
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
when this setting is `true`. If you keep the key but do not register the
plugin, dispatch descriptions can still carry labels that nothing records;
remove the key when the plugin is not registered.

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

The package exports `./server` (`dist/index.js`) and reports the plugin id
`kiki-diagnostics` in `opencode plugin list`. In other projects the plugin is
only reachable through its absolute path; it is intentionally repo-local.

The ledger is `.agentic/kiki/run_ledger.jsonl` by default (configurable through
the project config), append-only and grows without rotation; delete it manually
to discard history. `stats` reads the existing ledger regardless of the current
collection setting, plus the configured health log and task-registry metadata,
and never writes, creates directories, calls a model/network, or opens
referenced spec/plan/code contents.

The plugin depends on the orchestrator prompt names `diagnostics.enabled`,
`createLedgerWriter` and `kiki-diagnostics`; contract tests in this tool keep
those prompt references, its own `createLedgerWriter` export, and the core
configuration defaults aligned.
