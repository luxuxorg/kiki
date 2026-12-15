import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadProjectConfig } from '../src/project-config';
import { DEFAULT_HEALTH, DEFAULT_PATHS } from '../../../src/cli/config';

describe('loadProjectConfig', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'kiki-project-config-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  const writeConfig = (value: unknown): void => {
    mkdirSync(join(root, '.agentic', 'kiki'), { recursive: true });
    writeFileSync(join(root, '.agentic', 'kiki', 'config.json'), JSON.stringify(value));
  };

  it('returns the safe defaults for missing, unreadable and malformed files', () => {
    const expected = {
      diagnosticsEnabled: false,
      healthLogPath: '.agentic/kiki/health_log.jsonl',
      taskRegistryPath: '.agentic/kiki/TASK_REGISTRY.json',
    };
    expect(loadProjectConfig(root)).toEqual(expected);

    mkdirSync(join(root, '.agentic', 'kiki'), { recursive: true });
    writeFileSync(join(root, '.agentic', 'kiki', 'config.json'), '{not json');
    expect(loadProjectConfig(root)).toEqual(expected);

    rmSync(join(root, '.agentic', 'kiki', 'config.json'));
    mkdirSync(join(root, '.agentic', 'kiki', 'config.json'));
    expect(loadProjectConfig(root)).toEqual(expected);

    rmSync(join(root, '.agentic', 'kiki', 'config.json'), { recursive: true, force: true });
    writeConfig(null);
    expect(loadProjectConfig(root)).toEqual(expected);
  });

  it('enables only for an explicit boolean true opt-in', () => {
    for (const value of [null, false, 1, 'true', [], [true], {}, { enabled: 1 }, { enabled: 'true' }]) {
      writeConfig({ diagnostics: { enabled: value } });
      expect(loadProjectConfig(root).diagnosticsEnabled).toBe(false);
    }
    writeConfig({ diagnostics: { enabled: true } });
    expect(loadProjectConfig(root).diagnosticsEnabled).toBe(true);
  });

  it('preserves valid custom paths and independently falls back on invalid ones', () => {
    writeConfig({
      diagnostics: { enabled: true },
      health: { logPath: 'custom/health.jsonl' },
      paths: { taskRegistry: '.agentic/custom/registry.json' },
    });
    expect(loadProjectConfig(root)).toEqual({
      diagnosticsEnabled: true,
      healthLogPath: 'custom/health.jsonl',
      taskRegistryPath: '.agentic/custom/registry.json',
    });

    writeConfig({
      health: { logPath: '' },
      paths: { taskRegistry: 42 },
    });
    expect(loadProjectConfig(root)).toEqual({
      diagnosticsEnabled: false,
      healthLogPath: '.agentic/kiki/health_log.jsonl',
      taskRegistryPath: '.agentic/kiki/TASK_REGISTRY.json',
    });
  });

  it('matches the core defaults for the shared path contracts', () => {
    expect(loadProjectConfig(root)).toEqual({
      diagnosticsEnabled: false,
      healthLogPath: DEFAULT_HEALTH.logPath,
      taskRegistryPath: DEFAULT_PATHS.taskRegistry,
    });
  });
});
