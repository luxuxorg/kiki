import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, generateAllTemplates, PERMISSION_REQUEST_FRAGMENT } from '../../src/cli/config';
import { parseAgent, refreshInstalledAgentPrompts } from '../../src/cli/opencode-config';

const name = 'kiki-reviewer';
const file = '/fixture/agents/kiki-reviewer.md';
const frontmatter = '---\ndescription: Custom reviewer\nmode: subagent\n---\n';

describe('retiring the agent permission command', () => {
  it('does not advertise it and leaves automation management to the user', () => {
    for (const [role, prompt] of Object.entries(generateAllTemplates(DEFAULT_CONFIG))) {
      expect(prompt, role).not.toContain('kiki permissions add');
      if (role !== 'workflow') expect(prompt, role).toContain('Do not create or modify automations.');
    }
  });

  it.each([false, true])('removes the exact fragment when the body is kept (interactive=%s)', (interactive) => {
    const text = `${frontmatter}Custom head.\n\n${PERMISSION_REQUEST_FRAGMENT}\n\n## Custom tail\nKeep me.\n`;
    const [result] = refreshInstalledAgentPrompts([{ name, file, text }], {
      interactive, choose: () => 'keep', print: () => {},
    });
    const parsed = parseAgent(result.content, name);
    expect(parsed.prompt).toContain('Custom head.');
    expect(parsed.prompt).toContain('## Custom tail\nKeep me.');
    expect(parsed.prompt).not.toContain('kiki permissions add');
    expect(parsed.settings.description).toBe('Custom reviewer');
  });

  it('preserves a user-edited fragment and names the file', () => {
    const text = `${frontmatter}${PERMISSION_REQUEST_FRAGMENT.replace('Never self-authorize', 'Custom wording')}\n`;
    const reports: string[] = [];
    const [result] = refreshInstalledAgentPrompts([{ name, file, text }], { print: line => reports.push(line) });
    expect(result.content).toContain('Custom wording');
    expect(reports.some(line => line.includes(file) && line.includes('legacy permission'))).toBe(true);
  });
});
