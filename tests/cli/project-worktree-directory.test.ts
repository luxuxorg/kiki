import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG } from '../../src/cli/config';
import { initializeProjectAgents, readOpenCodeSettings } from '../../src/cli/opencode-config';

describe('project-local worktree setup', () => {
  let project: string;

  beforeEach(() => {
    project = mkdtempSync(join(tmpdir(), 'kiki-project-worktree-'));
    execFileSync('git', ['init', '--quiet', project]);
  });

  afterEach(() => rmSync(project, { recursive: true, force: true }));

  it('sets an ignored worktree directory without rewriting user config', () => {
    const config = join(project, 'opencode.jsonc');
    writeFileSync(config, '{\n  // User choice\n  "automations": true\n}\n');
    writeFileSync(join(project, '.gitignore'), 'build/\n');
    initializeProjectAgents(project, DEFAULT_CONFIG, join(project, 'unused-global'));

    expect(readOpenCodeSettings(project).worktree).toEqual({ directory: '.worktrees' });
    const installed = readFileSync(config, 'utf8');
    expect(installed).toContain('// User choice');
    expect(execFileSync('git', ['check-ignore', '.worktrees/probe/src/x.ts'], { cwd: project, encoding: 'utf8' }))
      .toContain('.worktrees/probe');
    initializeProjectAgents(project, DEFAULT_CONFIG, join(project, 'unused-global'));
    expect(readFileSync(config, 'utf8')).toBe(installed);
    expect(readFileSync(join(project, '.gitignore'), 'utf8')).toBe('build/\n/.worktrees/\n');
  });

  it('leaves a configured inherited worktree directory and global config alone', () => {
    const global = join(project, 'fixture-global');
    const config = join(global, 'opencode.jsonc');
    const content = '{ "worktree": { "directory": ".lane/trees" } }\n';
    mkdirSync(global);
    writeFileSync(config, content);
    initializeProjectAgents(project, DEFAULT_CONFIG, global);
    expect(readFileSync(config, 'utf8')).toBe(content);
    expect(existsSync(join(project, 'opencode.jsonc'))).toBe(false);
    expect(existsSync(join(project, '.gitignore'))).toBe(false);
  });

  it('does not add Git-specific settings to a non-Git project', () => {
    const nonGit = mkdtempSync(join(tmpdir(), 'kiki-non-git-'));
    try {
      initializeProjectAgents(nonGit, DEFAULT_CONFIG, join(nonGit, 'unused-global'));
      expect(existsSync(join(nonGit, 'opencode.jsonc'))).toBe(false);
      expect(existsSync(join(nonGit, '.gitignore'))).toBe(false);
    } finally {
      rmSync(nonGit, { recursive: true, force: true });
    }
  });
});
