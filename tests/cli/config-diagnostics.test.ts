import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { DEFAULT_CONFIG, DEFAULT_HEALTH, loadConfig } from '../../src/cli/config';
import { runWizard } from '../../src/cli/commands/init';

describe('core configuration without diagnostics ownership', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'kiki-config-setup-'));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    rmSync(root, { recursive: true, force: true });
  });

  const writeConfig = (value: unknown): void => {
    mkdirSync(join(root, '.agentic', 'kiki'), { recursive: true });
    writeFileSync(join(root, '.agentic', 'kiki', 'config.json'), JSON.stringify(value));
  };

  it('has no diagnostics field or default in the core configuration and keeps health defaults', () => {
    expect(DEFAULT_CONFIG.health).toEqual(DEFAULT_HEALTH);
    expect('diagnostics' in DEFAULT_CONFIG).toBe(false);
  });

  it('returns the default config when no project config file exists', () => {
    const config = loadConfig(root);
    expect(config.health).toEqual(DEFAULT_HEALTH);
    expect('diagnostics' in config).toBe(false);
  });

  it('keeps path and health handling while ignoring an existing diagnostics field', () => {
    writeConfig({
      paths: { source: 'backend/' },
      health: { stuckThresholdMs: 1234 },
      diagnostics: { enabled: true },
    });
    const config = loadConfig(root);
    expect(config.paths.source).toBe('backend/');
    expect(config.paths.tests).toBe('tests/');
    expect(config.health.stuckThresholdMs).toBe(1234);
    expect(config.health.absoluteMaxMs).toBe(DEFAULT_HEALTH.absoluteMaxMs);
    expect('diagnostics' in config).toBe(false);
  });

  it('builds a wizard config without diagnostics fields or prompts', async () => {
    const input = new PassThrough();
    const originalStdin = Object.getOwnPropertyDescriptor(process, 'stdin');
    Object.defineProperty(process, 'stdin', { value: input, configurable: true });
    const writes: string[] = [];
    const stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation((chunk: unknown) => {
      writes.push(String(chunk));
      return true;
    });
    try {
      const pending = runWizard(root);
      const answers = [
        'diag-project', 'typescript', 'src/', 'tests/', 'docs/',
        'CHANGELOG.md', 'create', 'docs/DECISIONS.md', 'create', 'docs/knowledge/', 'create',
        'custom-build', 'custom-test', 'custom-lint', 'custom-security',
        '', '', '', '', '', '', '', '',
      ];
      for (const line of answers) input.write(line + '\n');
      input.end();

      const config = await pending;
      expect(config.health).toEqual(DEFAULT_HEALTH);
      expect('diagnostics' in config).toBe(false);
      expect(writes.join('').toLowerCase()).not.toContain('diagnostics');
    } finally {
      stdoutSpy.mockRestore();
      if (originalStdin) Object.defineProperty(process, 'stdin', originalStdin);
    }
  });

  it('does not overwrite an existing project config during initialization', async () => {
    const { installProjectConfig } = await import('../../src/cli/commands/install');
    mkdirSync(join(root, '.agentic', 'kiki'), { recursive: true });
    const bytes = JSON.stringify({ projectName: 'keep-me', diagnostics: { enabled: true } });
    const configPath = join(root, '.agentic', 'kiki', 'config.json');
    writeFileSync(configPath, bytes);

    installProjectConfig(root, loadConfig(root));
    expect(existsSync(configPath)).toBe(true);
    expect(readFileSync(configPath, 'utf8')).toBe(bytes);
  });
});
