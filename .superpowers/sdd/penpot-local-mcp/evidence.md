# Penpot local MCP — small wrapper scope-reset evidence

- Date: 2026-12-14
- Effective Location: native task worktree `/home/lutz/.local/share/opencode/worktree/3d0de0/penpot-local-mcp`
- User scope reset supersedes the earlier overbuilt spec/plan implementation: only start the official package, resolve its version, set persistent paths and required environment, print the selection/endpoints/configured timeout, and run the official foreground launcher.
- No install, registry query, live MCP start, design call, production port, production HOME/config write, commit, nested agent, or secret access was performed.

## Staged artifacts

- `.superpowers/sdd/penpot-local-mcp/penpot-local-mcp` — `0755`, 84 lines, sha256 `7c8702f8248afbe128dee8c875458149cbcb98e231ffeb6fd30f9e586174cdc5`
- `.superpowers/sdd/penpot-local-mcp/test_penpot_local_mcp.py` — `0644`, 190 lines, sha256 `0686504653cac022111fdf9036907e1c90396d1079570ee4e0cc34e9bc40bcea`
- `.superpowers/sdd/penpot-local-mcp/evidence.md` — this file.

The earlier large round-1/2 starter and test suite are retired by this reset. Their passing results are **not** carried forward as assurance for this smaller artifact; the checks below are the evidence for this version.

## What the wrapper does

- `npm view @penpot/mcp versions --json`, then selects the highest numeric non-prerelease `X.Y.Z` version via a small Node stdlib expression. Failed lookup, invalid JSON, empty/prerelease-only or no valid release stops before npx.
- Runs exact `npx -y "@penpot/mcp@<selected-or-exact-version>"` in the foreground. Minimal `--version X.Y.Z` exact rollback is retained.
- Creates private paths under `~/.local/share/penpot-local-mcp/{cache,npm,logs}` (`umask 077`) and sets `XDG_CACHE_HOME`, `npm_config_cache`.
- Removes inherited `PENPOT_MCP_*`, `PENPOT_LOGGERS_*`, `PENPOT_TENANT`, `WS_URI`; sets the upstream-confirmed `PENPOT_MCP_SERVER_HOST=127.0.0.1`, `PENPOT_MCP_PLUGIN_SERVER_HOST=127.0.0.1`, `PENPOT_MCP_REPL_ENABLE=false`, `PENPOT_MCP_TOOL_TIMEOUT_S=1800`, leaving the upstream default Host/Origin allow-list active.
- Prints selected version, endpoints (`4400` manifest, `4401` MCP, `4402` WebSocket) and “1800 Sekunden (konfiguriert)”. It makes no runtime/connection claim.
- Writes the header and launcher output to one private timestamped log via `tee`; the official launcher remains the foreground process in the terminal process group, so terminal signals reach it. No session, anchor, pidfd, process inventory, port manager, readiness/status parser, history, or supervisor is used.

Upstream environment names were checked against the already available spec table (`docs/superpowers/specs/2026-12-11-penpot-local-mcp-design.md` lines 45–50) and the accepted upstream review references; no new research or live probe was made.

## Checks

Command:

```sh
python3 -m unittest discover -s .superpowers/sdd/penpot-local-mcp -p test_penpot_local_mcp.py -v
```

Result: exit `0`; `Ran 5 tests in 0.705s`; `OK`.

The minimal tests use isolated `HOME` under `/tmp/opencode`, stub `npm`/`npx`, and assert:
- highest non-prerelease selection including new major and numeric ordering; exact npx argv `["-y","@penpot/mcp@<version>"]`;
- npm failure and invalid JSON stop before npx;
- exact `--version` skips npm and uses the exact npx argument;
- child env paths/security values: private `cache`/`npm`/`logs` paths, loopback hosts, REPL false, timeout `1800`, dangerous inherited overrides removed, no sentinel in terminal/log;
- private log mode/content and shell syntax.

Syntax check:

```sh
bash -n .superpowers/sdd/penpot-local-mcp/penpot-local-mcp
```

Result: exit `0`.

Evidence logs: `/tmp/opencode/kiki-pKasKM/scope-reset-red.log`, `scope-reset-syntax-final.log`, `scope-reset-green-final.log`.

No Kiki build, lint, audit or dependency check was run: this reset adds no product source or dependency. No live npm registry, real npx/MCP start, design call, ~150 s read, or write test was attempted.

## Known limits

- Deliberately no duplicate/lock/port-owner manager; concurrent starts and occupied ports are left to the upstream package/terminal behavior. No foreign process is ever signalled.
- No readiness proof, actual running-version proof, plugin/connection claim, log parser, history, status, stop command, supervisor, or memory measurement is provided.
- Logs accumulate under the private log directory; no rotation/deletion is implemented.
- Live behavior of the current published package, plugin connection, default Host/Origin rejection, timeout effect, PSS and restart remain owner acceptance items, not claimed here.

## Installation handoff (deferred; do not execute from this worktree)

1. Native-home dispatch decides that installation is wanted.
2. At native Location `/home/lutz`, after reviewing this artifact, copy the reviewed file to `/home/lutz/.local/bin/penpot-local-mcp`, verify the hash and owner executable mode, and do not start it during transfer. Runtime paths are created by the owner's first manual run under `/home/lutz/.local/share/penpot-local-mcp/`.
3. No global OpenCode registration was added by this reset. Hosted credentials/config remain untouched and deferred.
