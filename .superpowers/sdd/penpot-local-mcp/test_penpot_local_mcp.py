#!/usr/bin/env python3
"""Minimal offline checks for the small penpot-local-mcp wrapper.

Stub npm/npx only; isolated HOME under /tmp/opencode; no registry, real MCP,
production ports, production HOME or OpenCode config access.
"""

import json
import os
import shutil
import stat
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
STARTER = HERE / "penpot-local-mcp"
TMP_BASE = Path("/tmp/opencode")
SENTINEL = "SCOPE-RESET-SENTINEL"


class WrapperTests(unittest.TestCase):
    def setUp(self):
        TMP_BASE.mkdir(parents=True, exist_ok=True)
        self.root = Path(tempfile.mkdtemp(prefix="penpot-local-mcp-min-", dir=str(TMP_BASE)))
        self.home = self.root / "home"
        self.home.mkdir(mode=0o700)
        self.bin = self.root / "bin"
        self.bin.mkdir()
        self.records = self.root / "records"
        self.records.mkdir()
        (self.bin / "npx").write_text(
            "#!/usr/bin/env python3\n"
            "import json, os, sys\n"
            f"open({str(self.records / 'npx.jsonl')!r}, 'a').write("
            "json.dumps({'argv': sys.argv[1:], 'env': dict(os.environ)}) + '\\n')\n"
            "print('stub-npx-ok')\n"
            "sys.exit(0)\n"
        )
        (self.bin / "npx").chmod(0o755)
        self.write_npm("[]", 0)

    def tearDown(self):
        shutil.rmtree(self.root, ignore_errors=True)

    def write_npm(self, output, code):
        (self.bin / "npm").write_text(
            "#!/usr/bin/env python3\n"
            "import json, os, sys\n"
            f"open({str(self.records / 'npm.jsonl')!r}, 'a').write("
            "json.dumps({'argv': sys.argv[1:], 'env': dict(os.environ)}) + '\\n')\n"
            f"sys.stdout.write({output!r})\n"
            f"sys.exit({code})\n"
        )
        (self.bin / "npm").chmod(0o755)

    def calls(self, name):
        path = self.records / f"{name}.jsonl"
        if not path.exists():
            return []
        return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]

    def run_wrapper(self, args=(), env_extra=None, npm_stdout="[]", npm_exit=0):
        self.write_npm(npm_stdout, npm_exit)
        env = {
            "HOME": str(self.home),
            "PATH": f"{self.bin}:{os.environ.get('PATH', '')}",
            "LANG": "C.UTF-8",
        }
        if env_extra:
            env.update(env_extra)
        bash = shutil.which("bash")
        self.assertIsNotNone(bash)
        return subprocess.run(
            [bash, str(STARTER), *args],
            env=env,
            capture_output=True,
            text=True,
            timeout=30,
        )

    @property
    def data_root(self):
        return self.home / ".local" / "share" / "penpot-local-mcp"

    def test_version_selection_and_exact_argv(self):
        cases = [
            (["2.19.5", "2.20.9", "2.20.10", "2.21.0-rc.1", "3.0.0"], "3.0.0"),
            (["2.19.5", "2.20.9", "2.20.10", "2.21.0-rc.1"], "2.20.10"),
            (["2.99.99", "3.0.0"], "3.0.0"),
            (["2.9.0", "2.10.0"], "2.10.0"),
        ]
        for versions, expected in cases:
            with self.subTest(versions=versions, expected=expected):
                result = self.run_wrapper(npm_stdout=json.dumps(versions))
                self.assertEqual(result.returncode, 0, result.stderr)
                npx_calls = self.calls("npx")
                self.assertTrue(npx_calls)
                self.assertEqual(npx_calls[-1]["argv"], ["-y", f"@penpot/mcp@{expected}"])
                self.assertEqual(self.calls("npm")[-1]["argv"],
                                 ["view", "@penpot/mcp", "versions", "--json"])
                self.assertIn(expected, result.stdout)
                self.assertIn("http://127.0.0.1:4400/manifest.json", result.stdout)
                self.assertIn("http://127.0.0.1:4401/mcp", result.stdout)
                self.assertIn("ws://127.0.0.1:4402", result.stdout)
                self.assertIn("1800", result.stdout)
                self.assertNotIn("Transport erreichbar", result.stdout)
                self.assertIn("stub-npx-ok", result.stdout)

    def test_resolution_failure_stops_before_npx(self):
        before = len(self.calls("npx"))
        result = self.run_wrapper(npm_exit=1)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(len(self.calls("npx")), before)
        self.write_npm("{not-json", 0)
        result = self.run_wrapper(npm_stdout="{not-json")
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(len(self.calls("npx")), before)

    def test_exact_version_skips_resolution(self):
        self.run_wrapper(npm_stdout=json.dumps(["2.20.10"]))
        npm_before = len(self.calls("npm"))
        result = self.run_wrapper(args=("--version", "2.19.5"))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(len(self.calls("npm")), npm_before)
        self.assertEqual(self.calls("npx")[-1]["argv"], ["-y", "@penpot/mcp@2.19.5"])
        self.assertIn("2.19.5", result.stdout)

    def test_environment_paths_and_secret_sanitising(self):
        dangerous = {
            "PENPOT_MCP_SERVER_HOST": "0.0.0.0",
            "PENPOT_MCP_PLUGIN_SERVER_HOST": "0.0.0.0",
            "PENPOT_MCP_ALLOWED_HOSTS": SENTINEL,
            "PENPOT_MCP_DEVENV": "true",
            "PENPOT_MCP_REPL_ENABLE": "true",
            "PENPOT_MCP_TOOL_TIMEOUT_S": "120",
            "PENPOT_MCP_SECRET": SENTINEL,
            "PENPOT_LOGGERS_LEVEL": SENTINEL,
            "PENPOT_TENANT": SENTINEL,
            "WS_URI": "ws://" + SENTINEL,
        }
        result = self.run_wrapper(
            env_extra=dangerous,
            npm_stdout=json.dumps(["2.20.10"]),
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        child = self.calls("npx")[-1]["env"]
        expected = {
            "XDG_CACHE_HOME": str(self.data_root / "cache"),
            "npm_config_cache": str(self.data_root / "npm"),
            "PENPOT_MCP_SERVER_HOST": "127.0.0.1",
            "PENPOT_MCP_PLUGIN_SERVER_HOST": "127.0.0.1",
            "PENPOT_MCP_REPL_ENABLE": "false",
            "PENPOT_MCP_TOOL_TIMEOUT_S": "1800",
        }
        for key, value in expected.items():
            self.assertEqual(child.get(key), value)
        for key in child:
            self.assertFalse(key.startswith("PENPOT_LOGGERS_"), key)
            self.assertNotIn(key, ("PENPOT_TENANT", "WS_URI"))
            if key.startswith("PENPOT_MCP_"):
                self.assertIn(key, set(expected))
        self.assertNotIn(SENTINEL, json.dumps(child))
        self.assertNotIn(SENTINEL, result.stdout + result.stderr)

        for path in (self.data_root / "cache", self.data_root / "npm", self.data_root / "logs"):
            self.assertTrue(path.is_dir(), path)
            self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o700, path)
        logs = list((self.data_root / "logs").glob("*.log"))
        self.assertEqual(len(logs), 1)
        self.assertEqual(stat.S_IMODE(logs[0].stat().st_mode), 0o600)
        log_text = logs[0].read_text()
        self.assertIn("2.20.10", log_text)
        self.assertIn("4400", log_text)
        self.assertIn("4401", log_text)
        self.assertIn("4402", log_text)
        self.assertIn("1800", log_text)
        self.assertNotIn(SENTINEL, log_text)

    def test_shell_syntax(self):
        bash = shutil.which("bash")
        self.assertIsNotNone(bash)
        result = subprocess.run([bash, "-n", str(STARTER)], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
