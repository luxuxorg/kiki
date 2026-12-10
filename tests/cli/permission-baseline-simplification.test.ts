import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONFIG,
  SECRET_GLOBS,
  generateAgentPermissions,
  generateAllTemplates,
  generateSecretPolicies,
  withBaselineBehaviorPrompt,
} from '../../src/cli/config';

type Effect = PermissionRule['effect'];
type Rule = PermissionRule;

function rule(action: string, resource: string, effect: Effect): Rule {
  return { action, resource, effect };
}

describe('global permission baseline and prompts', () => {
  it('keeps duplicate rules out of every role', () => {
    for (const [role, rules] of Object.entries(generateAgentPermissions(DEFAULT_CONFIG))) {
      expect(new Set(rules.map(item => JSON.stringify(item))).size, role).toBe(rules.length);
    }
  });

  it('preserves the shared secret policy', () => {
    expect(generateSecretPolicies()).toEqual(SECRET_GLOBS.flatMap(resource => [
      { action: 'tool.use', resource: `read:${resource}`, effect: 'deny' },
      { action: 'tool.use', resource: `edit:${resource}`, effect: 'deny' },
    ]));
  });

  const WORKTREE_SENTENCE = 'Die Regeln aus Main gelten auch im Worktree.';
  const BEHAVIOR_HEADING = '## Kiki baseline behavior (v1)';
  const CONSENT = 'Behavioral rule: Do not circumvent publishing/Deploy-route approval via scripts, wrappers, alternate tools, APIs, or delegation. Request approval for the intended publishing operation. If approval is rejected, do not retry or work around it; report `PERMISSION_BLOCKED: <command>` with your role, effective Location, target and the denied call — never secret content — and stop the affected step; the orchestrator owns recovery.';
  const TOOL_LINES: Record<string, string> = {
    orchestrator: 'Verhaltensregel: Kein Web, kein MCP, kein Code Mode; Delegation nur an die sieben Kiki-Rollen. Ausnahme: pro Code-Mode-Execute-Aktion genau ein beabsichtigter nativer Aufruf, zuerst `tools.opencode.worktree_create` und danach getrennt ein `tools.opencode.session.move` für die eigene Sitzung, jeweils nur wenn ausschließlich über Code Mode erreichbar; kein beliebiges JS, Suchen, andere Tools oder sonstiger Code Mode; nach dem Move die effektive Grenze abwarten, bevor dispatcht wird.',
    brainstormer: 'Verhaltensregel: Web-Recherche und MCP sind erlaubt; keine Delegation, kein Code Mode.',
    planner: 'Verhaltensregel: Web-Recherche und MCP sind erlaubt; keine Delegation, kein Code Mode.',
    implementer: 'Verhaltensregel: Web-Recherche und MCP sind erlaubt; keine Delegation, kein Code Mode.',
    guiDesigner: 'Verhaltensregel: Web-Recherche, MCP und Code Mode sind erlaubt; keine Delegation.',
    reviewer: 'Verhaltensregel: Web-Recherche, MCP und Code Mode sind für lesende Prüfungen erlaubt. Keine Änderungen am Prüfgegenstand, keine Delegation, keine Umgehung von Berechtigungen.',
    escalation: 'Verhaltensregel: Web-Recherche und MCP sind erlaubt; keine Delegation, kein Code Mode.',
    historian: 'Verhaltensregel: Kein Web, kein MCP, keine Delegation, kein Code Mode.',
  };

  it('all_role_behavior_lines', () => {
    const templates = generateAllTemplates(DEFAULT_CONFIG);
    for (const [role, toolLine] of Object.entries(TOOL_LINES)) {
      const prompt = templates[role as keyof typeof templates];
      expect(prompt, role).toContain(WORKTREE_SENTENCE);
      expect(prompt.split(WORKTREE_SENTENCE).length - 1, `${role}: worktree line once`).toBe(1);
      expect(prompt, role).toContain(toolLine);
      expect(prompt.split(toolLine).length - 1, `${role}: tool line once`).toBe(1);
      expect(prompt.split(BEHAVIOR_HEADING).length - 1, `${role}: heading once`).toBe(1);
      expect(prompt, role).toContain(CONSENT);
      expect(prompt.split(CONSENT).length - 1, `${role}: consent once`).toBe(1);
      expect(prompt, role).not.toContain('Do not circumvent publishing-route approval');
      expect(prompt, role).not.toContain('## Kiki managed permission requests (v1)');
    }
    expect(templates.orchestrator).toContain('Delegation nur an die sieben Kiki-Rollen.');
    expect(templates.orchestrator).toContain('Subagents MUST NOT dispatch other subagents; nested delegation is forbidden');
    expect(templates.orchestrator).toContain('Role tool scopes are per-agent');
    expect(templates.orchestrator).toContain('GUI designer may use MCP and Code Mode');
  });

  it('withBaselineBehaviorPrompt is idempotent, CRLF-safe and minimally migrates consent', () => {
    const custom = `---
description: custom
mode: subagent
---
Custom body.

Do not circumvent publishing-route approval via scripts, wrappers, alternate tools, APIs, or delegation. Request approval for the intended publishing operation. If approval is rejected, do not retry or work around it; report PERMISSION_BLOCKED: <command> and stop.
`;
    const once = withBaselineBehaviorPrompt(custom, 'kiki-planner');
    expect(once).toContain('Custom body.');
    expect(once).toContain(WORKTREE_SENTENCE);
    expect(once).toContain(TOOL_LINES.planner);
    expect(once.split(CONSENT).length - 1).toBe(1);
    expect(once).not.toContain('Do not circumvent publishing-route approval');
    expect(withBaselineBehaviorPrompt(once, 'kiki-planner')).toBe(once);

    const previousConsent = 'Behavioral rule: Do not circumvent publishing/Deploy-route approval via scripts, wrappers, alternate tools, APIs, or delegation. Request approval for the intended publishing operation. If approval is rejected, do not retry or work around it; report PERMISSION_BLOCKED: <command> and stop.';
    const fromPrevious = withBaselineBehaviorPrompt(`Custom body.\n\n${previousConsent}\n`, 'kiki-planner');
    expect(fromPrevious).toContain(CONSENT);
    expect(fromPrevious.split(CONSENT).length - 1).toBe(1);
    expect(fromPrevious).not.toContain(previousConsent);
    expect(withBaselineBehaviorPrompt(fromPrevious, 'kiki-planner')).toBe(fromPrevious);

    const crlf = custom.split('\n').join('\r\n');
    const crlfOnce = withBaselineBehaviorPrompt(crlf, 'kiki-reviewer');
    expect(crlfOnce).toContain('\r\n');
    expect(crlfOnce).toContain(WORKTREE_SENTENCE);
    expect(crlfOnce).toContain(TOOL_LINES.reviewer);
    expect(crlfOnce).not.toContain('\r\r\n');
    expect(crlfOnce).not.toMatch(/[^\r]\n/);
    expect(withBaselineBehaviorPrompt(crlfOnce, 'kiki-reviewer')).toBe(crlfOnce);
  });

  it('withBaselineBehaviorPrompt adds missing consent and refuses duplicate headings', () => {
    const bare = 'Custom body only.\n';
    const added = withBaselineBehaviorPrompt(bare, 'kiki-historian');
    expect(added).toContain(WORKTREE_SENTENCE);
    expect(added).toContain(CONSENT);
    expect(added.split(CONSENT).length - 1).toBe(1);

    const duplicate = `${bare}\n${BEHAVIOR_HEADING}\n\n${WORKTREE_SENTENCE}\n\n${TOOL_LINES.historian}\n\n${BEHAVIOR_HEADING}\n`;
    expect(() => withBaselineBehaviorPrompt(duplicate, 'kiki-historian')).toThrow(/managed|conflict|duplicate/i);
  });

  it('withBaselineBehaviorPrompt replaces one conflicting section and preserves the surrounding prompt', () => {
    const custom = `# Custom head\n\nCustom body.\n\n${BEHAVIOR_HEADING}\n\nOld managed content.\n\n## Custom tail\n\nKeep this tail.\n`;
    const replaced = withBaselineBehaviorPrompt(custom, 'kiki-historian');
    expect(replaced).toContain('# Custom head');
    expect(replaced).toContain('Custom body.');
    expect(replaced).toContain('## Custom tail');
    expect(replaced).toContain('Keep this tail.');
    expect(replaced).not.toContain('Old managed content.');
    expect(replaced.split(BEHAVIOR_HEADING).length - 1).toBe(1);
    expect(replaced).toContain(WORKTREE_SENTENCE);
    expect(replaced).toContain(TOOL_LINES.historian);
    expect(withBaselineBehaviorPrompt(replaced, 'kiki-historian')).toBe(replaced);
  });

  it('withBaselineBehaviorPrompt replaces a conflicting CRLF section without mixing line endings', () => {
    const custom = `# Custom\r\n\r\n${BEHAVIOR_HEADING}\r\n\r\nOld managed content.\r\n`;
    const replaced = withBaselineBehaviorPrompt(custom, 'kiki-reviewer');
    expect(replaced).not.toContain('Old managed content.');
    expect(replaced).toContain(`\r\n${TOOL_LINES.reviewer}`);
    expect(replaced).not.toContain('\r\r\n');
    expect(replaced).not.toMatch(/[^\r]\n/);
    expect(withBaselineBehaviorPrompt(replaced, 'kiki-reviewer')).toBe(replaced);
  });

  it('withBaselineBehaviorPrompt keeps CRLF replacement byte-stable with existing consent', () => {
    const custom = `# Custom\r\n\r\n${CONSENT}\r\n\r\n${BEHAVIOR_HEADING}\r\n\r\nOld managed content.\r\n`;
    const replaced = withBaselineBehaviorPrompt(custom, 'kiki-reviewer');
    expect(replaced).not.toContain('Old managed content.');
    expect(replaced).toContain(`\r\n${TOOL_LINES.reviewer}`);
    expect(replaced).toContain(CONSENT);
    expect(replaced.split(CONSENT).length - 1).toBe(1);
    expect(replaced.endsWith('\r\n')).toBe(true);
    expect(replaced).not.toContain('\r\r\n');
    expect(replaced).not.toMatch(/[^\r]\n/);
    expect(withBaselineBehaviorPrompt(replaced, 'kiki-reviewer')).toBe(replaced);
  });

  it('withBaselineBehaviorPrompt adds consent when replacing an old block that has none', () => {
    const custom = `# Custom\n\n${BEHAVIOR_HEADING}\n\nOld managed content.\n`;
    const replaced = withBaselineBehaviorPrompt(custom, 'kiki-reviewer');
    expect(replaced).toContain(CONSENT);
    expect(replaced.split(CONSENT).length - 1).toBe(1);
    expect(replaced).not.toContain('Old managed content.');
    expect(replaced.split(BEHAVIOR_HEADING).length - 1).toBe(1);
  });

  it('withBaselineBehaviorPrompt migrates legacy consent and replaces an old block together', () => {
    const legacyConsent = 'Do not circumvent publishing-route approval via scripts, wrappers, alternate tools, APIs, or delegation. Request approval for the intended publishing operation. If approval is rejected, do not retry or work around it; report PERMISSION_BLOCKED: <command> and stop.';
    const custom = `# Custom\n\n${legacyConsent}\n\n${BEHAVIOR_HEADING}\n\nOld managed content.\n`;
    const replaced = withBaselineBehaviorPrompt(custom, 'kiki-reviewer');
    expect(replaced).toContain(CONSENT);
    expect(replaced.split(CONSENT).length - 1).toBe(1);
    expect(replaced).not.toContain(legacyConsent);
    expect(replaced).not.toContain('Old managed content.');
    expect(replaced.split(BEHAVIOR_HEADING).length - 1).toBe(1);
  });

  it('preserves configured path substitutions without adding decisions/knowledge grants', () => {
    const config = {
      ...DEFAULT_CONFIG,
      paths: {
        ...DEFAULT_CONFIG.paths,
        source: 'backend/',
        tests: 'spec/',
        superpowers: 'design/',
        docs: 'documentation/',
        readme: 'HISTORY.md',
        changelog: 'ABOUT.md',
        taskRegistry: 'registry/tasks.json',
        decisions: 'documentation/DECISIONS.md',
        knowledge: 'documentation/knowledge/',
      },
    };
    const permissions = generateAgentPermissions(config);
    expect(permissions['kiki-implementer']).toContainEqual({ action: 'edit', resource: 'backend/**', effect: 'allow' });
    expect(permissions['kiki-gui-designer']).toContainEqual({ action: 'edit', resource: 'spec/**', effect: 'allow' });
    expect(permissions['kiki-planner']).toContainEqual({ action: 'edit', resource: 'design/**', effect: 'allow' });
    expect(permissions['kiki-historian']).toContainEqual({ action: 'edit', resource: 'design/**', effect: 'deny' });
    expect(permissions['kiki-orchestrator']).toContainEqual({ action: 'edit', resource: 'registry/tasks.json', effect: 'allow' });
    expect(permissions['kiki-historian'].filter(rule => /DECISIONS|knowledge/.test(rule.resource))).toEqual([]);
  });
});
