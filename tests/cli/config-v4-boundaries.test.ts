import { describe, expect, it } from 'vitest';
import { generateAgentPermissions, generateGlobalPermissions } from '../../src/cli/config';

const roles = generateAgentPermissions();

describe('v4 role boundaries', () => {
  it('requires native approval for lftp and the supported git push forms', () => {
    for (const [role, rules] of Object.entries(roles)) {
      for (const resource of ['lftp *', 'git push *', 'git -C * push *', 'git -c * push *']) {
        expect(rules.findLast(rule => rule.action === 'shell' && rule.resource === resource), role)
          .toEqual({ action: 'shell', resource, effect: 'ask' });
        expect(generateGlobalPermissions()).toContainEqual({ action: 'shell', resource, effect: 'ask' });
      }
    }
  });

  it('provides narrow scratch access to every role', () => {
    for (const [role, rules] of Object.entries(roles)) {
      for (const action of ['read', 'edit', 'external_directory']) {
        expect(rules, role).toContainEqual({ action, resource: '/tmp/opencode/**', effect: 'allow' });
      }
      expect(rules.some(rule => ['/tmp/**', 'tmp/**'].includes(rule.resource)), role).toBe(false);
    }
  });

  it('does not make a whole worktree writable by builders', () => {
    for (const role of ['kiki-implementer', 'kiki-gui-designer']) {
      expect(roles[role]).toContainEqual({ action: 'edit', resource: '.worktrees/*/src/**', effect: 'allow' });
      expect(roles[role]).not.toContainEqual({ action: 'edit', resource: '.worktrees/**', effect: 'allow' });
      expect(roles[role]).toContainEqual({ action: 'edit', resource: '.worktrees/*/docs/superpowers/**', effect: 'deny' });
    }
  });

  it('keeps project reports and plans out of the historian territory', () => {
    expect(roles['kiki-historian']).toContainEqual({ action: 'edit', resource: 'docs/superpowers/**', effect: 'deny' });
    expect(roles['kiki-historian']).not.toContainEqual({ action: 'edit', resource: '.agentic/**', effect: 'allow' });
    expect(roles['kiki-reviewer']).not.toContainEqual({ action: 'edit', resource: '.opencode/docs/reviews/*', effect: 'allow' });
  });

  it('keeps the reviewer report territory narrow and grants no env-file access', () => {
    const reviewerEditAllows = (roles['kiki-reviewer'] ?? [])
      .filter(rule => rule.action === 'edit' && rule.effect === 'allow')
      .map(rule => rule.resource);
    expect(reviewerEditAllows).toEqual(['.agentic/reviews/**', '/tmp/opencode/**']);

    for (const role of Object.keys(roles)) {
      const allowed = (roles[role] ?? [])
        .filter(rule => rule.effect === 'allow')
        .map(rule => rule.resource);
      for (const secretScope of ['.env*', '**/.env*', '**/*secret*', '**/*credential*']) {
        expect(allowed, role).not.toContain(secretScope);
      }
    }
  });
});
