import { SECRET_GLOBS } from './config.js';
import type { PermissionRule } from './opencode-config.js';

/**
 * Pure classification of existing permission rules against the canonical
 * builder output and the proven historical defaults. Exact
 * (action, resource, effect) identity decides whether a rule is a known
 * default or an unknown custom; customs keep source order and are
 * deduplicated exactly.
 *
 * This is not a runtime evaluator: no path is applied, nothing is written.
 */

export interface PermissionSource {
  file: string;
  rules: PermissionRule[];
}

export interface ClassifiedRule {
  file: string;
  rule: PermissionRule;
  kind: 'generated' | 'custom';
}

export interface Classification {
  entries: ClassifiedRule[];
  customs: PermissionRule[];
}

/**
 * Evidenced historical generated rule membership, keyed by agent name. The
 * tracked fixture `tests/fixtures/kiki-permission-history.json` pins these
 * values; entries are added only with exact content and provenance. A
 * generated-looking tuple without a proven sequence is ordinary custom input.
 *
 * Each role keeps its recorded 2026-11-19 shape and the exact 2026-11-20
 * pre-change output of `generateAgentPermissions()` at bb1acee. The latter was
 * captured by compiling that revision before the managed-permission-requests
 * generator change, so an interruption during an update converges on rerun.
 * Rules are grouped by `<action>|<effect>` and expanded to flat membership at
 * load time; only membership, not ordering or grouping, is product data.
 */
const SHARED_BRAINSTORMER_PLANNER_GROUPS: Readonly<Record<string, readonly string[]>> = {
  'read|allow': ['*'],
  'read|deny': ['.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem', '**/*.key', '**/id_rsa*'],
  'edit|deny': ['*', 'src/**', 'tests/**', '.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem',
                '**/*.key', '**/id_rsa*'],
  'edit|allow': ['docs/superpowers/**', 'docs/superpowers/plans/**', 'docs/superpowers/specs/**',
                 '.worktree/**/docs/superpowers/**', '.worktrees/**/docs/superpowers/**',
                 '.worktree/**/docs/superpowers/plans/**', '.worktrees/**/docs/superpowers/plans/**',
                 '.worktree/**/docs/superpowers/specs/**', '.worktrees/**/docs/superpowers/specs/**'],
  'shell|deny': ['*', 'git push --force*', 'git push -f*', 'git push *--force*', 'git push * -f', 'git push * --force'],
  'shell|allow': ['git diff*', 'git log*', 'mkdir*', 'git status *', 'git rev-parse *', 'git worktree list *', '*',
                  'kiki permissions list', 'kiki permissions list *', 'kiki permissions check',
                  'kiki permissions check *'],
  'shell|ask': ['git push*', 'gh pr merge*', 'gh release*', 'gh workflow run*', 'scalingo *deploy*', 'railway up*',
                'railway deploy*', 'ssh*', 'sftp*', 'scp*', 'rsync*', 'lftp*', 'ftp*', 'curl*', 'wget*', 'npm publish*',
                'yarn publish*', 'pnpm publish*', 'kiki permissions add', 'kiki permissions add *',
                'kiki permissions remove', 'kiki permissions remove *'],
  'execute|deny': ['*'],
  'opencode_list_mcp_resources|deny': ['*'],
  'opencode_read_mcp_resource|deny': ['*'],
  'webfetch|allow': ['*'],
  'websearch|allow': ['*'],
  'skill|allow': ['*'],
  'subagent|deny': ['*'],
  '*_*|deny': ['*'],
};

const HISTORICAL_GROUPS: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  'kiki-orchestrator': {
    'edit|deny': ['.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem', '**/*.key', '**/id_rsa*', '*'],
    'read|allow': ['*'],
    'read|deny': ['.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem', '**/*.key', '**/id_rsa*'],
    'edit|allow': ['.agentic/kiki/TASK_REGISTRY.json', '.worktree/**/.agentic/kiki/TASK_REGISTRY.json',
                   '.worktrees/**/.agentic/kiki/TASK_REGISTRY.json', '.superpowers/sdd/**'],
    'shell|allow': ['*', 'kiki permissions list', 'kiki permissions list *', 'kiki permissions check',
                    'kiki permissions check *'],
    'shell|ask': ['git push*', 'gh pr merge*', 'gh release*', 'gh workflow run*', 'scalingo *deploy*', 'railway up*',
                  'railway deploy*', 'ssh*', 'sftp*', 'scp*', 'rsync*', 'lftp*', 'ftp*', 'curl*', 'wget*',
                  'npm publish*', 'yarn publish*', 'pnpm publish*', 'kiki permissions add', 'kiki permissions add *',
                  'kiki permissions remove', 'kiki permissions remove *'],
    'shell|deny': ['git push --force*', 'git push -f*', 'git push *--force*', 'git push * -f', 'git push * --force'],
    'execute|deny': ['*'],
    'opencode_list_mcp_resources|deny': ['*'],
    'opencode_read_mcp_resource|deny': ['*'],
    'webfetch|deny': ['*'],
    'websearch|deny': ['*'],
    'skill|allow': ['*'],
    'subagent|deny': ['*'],
    'subagent|allow': ['kiki-brainstormer', 'kiki-planner', 'kiki-implementer', 'kiki-gui-designer', 'kiki-reviewer',
                       'kiki-escalation', 'kiki-historian'],
    '*_*|deny': ['*'],
  },
  'kiki-brainstormer': SHARED_BRAINSTORMER_PLANNER_GROUPS,
  'kiki-planner': SHARED_BRAINSTORMER_PLANNER_GROUPS,
  'kiki-implementer': {
    'read|allow': ['*'],
    'read|deny': ['.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem', '**/*.key', '**/id_rsa*'],
    'edit|deny': ['*', 'docs/superpowers/**', '.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem',
                  '**/*.key', '**/id_rsa*'],
    'edit|allow': ['src/**', 'tests/**', '.worktree/**/src/**', '.worktrees/**/src/**', '.worktree/**/tests/**',
                   '.worktrees/**/tests/**', '/tmp/**', 'tmp/**', '.gitignore', '.worktree/**/.gitignore',
                   '.worktrees/**/.gitignore', '.superpowers/sdd/**'],
    'external_directory|allow': ['/tmp/**', 'tmp/**'],
    'shell|allow': ['*', 'git status *', 'git rev-parse *', 'git worktree list *', 'kiki permissions list',
                    'kiki permissions list *', 'kiki permissions check', 'kiki permissions check *'],
    'shell|ask': ['git push*', 'gh pr merge*', 'gh release*', 'gh workflow run*', 'scalingo *deploy*', 'railway up*',
                  'railway deploy*', 'ssh*', 'sftp*', 'scp*', 'rsync*', 'lftp*', 'ftp*', 'curl*', 'wget*',
                  'npm publish*', 'yarn publish*', 'pnpm publish*', 'kiki permissions add', 'kiki permissions add *',
                  'kiki permissions remove', 'kiki permissions remove *'],
    'shell|deny': ['git push --force*', 'git push -f*', 'git push *--force*', 'git push * -f', 'git push * --force'],
    'execute|deny': ['*'],
    'opencode_list_mcp_resources|deny': ['*'],
    'opencode_read_mcp_resource|deny': ['*'],
    'webfetch|deny': ['*'],
    'websearch|deny': ['*'],
    'skill|allow': ['*'],
    'subagent|deny': ['*'],
    '*_*|deny': ['*'],
  },
  'kiki-gui-designer': {
    'read|allow': ['*'],
    'read|deny': ['.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem', '**/*.key', '**/id_rsa*'],
    'edit|deny': ['*', 'docs/superpowers/**', '.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem',
                  '**/*.key', '**/id_rsa*'],
    'edit|allow': ['src/**', 'tests/**', '.worktree/**/src/**', '.worktrees/**/src/**', '.worktree/**/tests/**',
                   '.worktrees/**/tests/**', '/tmp/**', 'tmp/**', '.superpowers/sdd/**'],
    'external_directory|allow': ['/tmp/**', 'tmp/**'],
    'shell|allow': ['*', 'git status *', 'git rev-parse *', 'git worktree list *', 'kiki permissions list',
                    'kiki permissions list *', 'kiki permissions check', 'kiki permissions check *'],
    'shell|ask': ['git push*', 'gh pr merge*', 'gh release*', 'gh workflow run*', 'scalingo *deploy*', 'railway up*',
                  'railway deploy*', 'ssh*', 'sftp*', 'scp*', 'rsync*', 'lftp*', 'ftp*', 'curl*', 'wget*',
                  'npm publish*', 'yarn publish*', 'pnpm publish*', 'kiki permissions add', 'kiki permissions add *',
                  'kiki permissions remove', 'kiki permissions remove *'],
    'shell|deny': ['git push --force*', 'git push -f*', 'git push *--force*', 'git push * -f', 'git push * --force'],
    'execute|deny': ['*'],
    'opencode_list_mcp_resources|deny': ['*'],
    'opencode_read_mcp_resource|deny': ['*'],
    'webfetch|deny': ['*'],
    'websearch|deny': ['*'],
    'skill|allow': ['*'],
    'subagent|deny': ['*'],
    '*_*|deny': ['*'],
  },
  'kiki-reviewer': {
    'read|allow': ['*'],
    'read|deny': ['.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem', '**/*.key', '**/id_rsa*'],
    'edit|deny': ['*', 'src/**', 'tests/**', 'docs/**', '.env*', '**/.env*', '**/*secret*', '**/*credential*',
                  '**/*.pem', '**/*.key', '**/id_rsa*'],
    'edit|allow': ['.agentic/reviews/*', '.opencode/docs/reviews/*', '.worktree/**/.agentic/reviews/*',
                   '.worktrees/**/.agentic/reviews/*', '.worktree/**/.opencode/docs/reviews/*',
                   '.worktrees/**/.opencode/docs/reviews/*'],
    'external_directory|allow': ['/tmp/**', 'tmp/**'],
    'shell|deny': ['*', 'git push --force*', 'git push -f*', 'git push *--force*', 'git push * -f', 'git push * --force'],
    'shell|allow': ['git diff*', 'git log*', 'git status *', 'git rev-parse *', 'git worktree list *', '*',
                    'kiki permissions list', 'kiki permissions list *', 'kiki permissions check',
                    'kiki permissions check *'],
    'shell|ask': ['git push*', 'gh pr merge*', 'gh release*', 'gh workflow run*', 'scalingo *deploy*', 'railway up*',
                  'railway deploy*', 'ssh*', 'sftp*', 'scp*', 'rsync*', 'lftp*', 'ftp*', 'curl*', 'wget*',
                  'npm publish*', 'yarn publish*', 'pnpm publish*', 'kiki permissions add', 'kiki permissions add *',
                  'kiki permissions remove', 'kiki permissions remove *'],
    'execute|deny': ['*'],
    'opencode_list_mcp_resources|deny': ['*'],
    'opencode_read_mcp_resource|deny': ['*'],
    'webfetch|deny': ['*'],
    'websearch|deny': ['*'],
    'skill|allow': ['*'],
    'subagent|deny': ['*'],
    '*_*|deny': ['*'],
  },
  'kiki-escalation': {
    'read|allow': ['*'],
    'read|deny': ['.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem', '**/*.key', '**/id_rsa*'],
    'edit|deny': ['*', '.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem', '**/*.key', '**/id_rsa*'],
    'edit|allow': ['.agentic/reviews/*', '.opencode/docs/reviews/*', '.worktree/**/.agentic/reviews/*',
                   '.worktrees/**/.agentic/reviews/*', '.worktree/**/.opencode/docs/reviews/*',
                   '.worktrees/**/.opencode/docs/reviews/*'],
    'external_directory|allow': ['/tmp/**', 'tmp/**'],
    'shell|deny': ['*', 'git push --force*', 'git push -f*', 'git push *--force*', 'git push * -f', 'git push * --force'],
    'shell|allow': ['git diff*', 'git log*', 'git status *', 'git rev-parse *', 'git worktree list *', '*',
                    'kiki permissions list', 'kiki permissions list *', 'kiki permissions check',
                    'kiki permissions check *'],
    'shell|ask': ['git push*', 'gh pr merge*', 'gh release*', 'gh workflow run*', 'scalingo *deploy*', 'railway up*',
                  'railway deploy*', 'ssh*', 'sftp*', 'scp*', 'rsync*', 'lftp*', 'ftp*', 'curl*', 'wget*',
                  'npm publish*', 'yarn publish*', 'pnpm publish*', 'kiki permissions add', 'kiki permissions add *',
                  'kiki permissions remove', 'kiki permissions remove *'],
    'execute|deny': ['*'],
    'opencode_list_mcp_resources|deny': ['*'],
    'opencode_read_mcp_resource|deny': ['*'],
    'webfetch|deny': ['*'],
    'websearch|deny': ['*'],
    'skill|allow': ['*'],
    'subagent|deny': ['*'],
    '*_*|deny': ['*'],
  },
  'kiki-historian': {
    'read|allow': ['*'],
    'read|deny': ['.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem', '**/*.key', '**/id_rsa*'],
    'edit|deny': ['*', 'src/**', 'tests/**', '.worktree/**/src/**', '.worktrees/**/src/**', '.worktree/**/tests/**',
                  '.worktrees/**/tests/**', '.env*', '**/.env*', '**/*secret*', '**/*credential*', '**/*.pem',
                  '**/*.key', '**/id_rsa*'],
    'edit|allow': ['README*', 'CHANGELOG*', 'docs/**', '.worktree/**/docs/**', '.worktrees/**/docs/**', '.agentic/**',
                   '.worktree/**/README*', '.worktrees/**/README*', '.worktree/**/CHANGELOG*',
                   '.worktrees/**/CHANGELOG*', '.worktree/**/.agentic/**', '.worktrees/**/.agentic/**'],
    'shell|deny': ['*', 'git push --force*', 'git push -f*', 'git push *--force*', 'git push * -f', 'git push * --force'],
    'shell|allow': ['git log*', 'git diff*', 'git status *', 'git rev-parse *', 'git worktree list *', '*',
                    'kiki permissions list', 'kiki permissions list *', 'kiki permissions check',
                    'kiki permissions check *'],
    'shell|ask': ['git push*', 'gh pr merge*', 'gh release*', 'gh workflow run*', 'scalingo *deploy*', 'railway up*',
                  'railway deploy*', 'ssh*', 'sftp*', 'scp*', 'rsync*', 'lftp*', 'ftp*', 'curl*', 'wget*',
                  'npm publish*', 'yarn publish*', 'pnpm publish*', 'kiki permissions add', 'kiki permissions add *',
                  'kiki permissions remove', 'kiki permissions remove *'],
    'execute|deny': ['*'],
    'opencode_list_mcp_resources|deny': ['*'],
    'opencode_read_mcp_resource|deny': ['*'],
    'webfetch|deny': ['*'],
    'websearch|deny': ['*'],
    'skill|allow': ['*'],
    'subagent|deny': ['*'],
    '*_*|deny': ['*'],
  },
};

function expandGroups(groups: Readonly<Record<string, readonly string[]>>): PermissionRule[] {
  const rules: PermissionRule[] = [];
  for (const [label, resources] of Object.entries(groups)) {
    const separator = label.indexOf('|');
    const action = label.slice(0, separator);
    const effect = label.slice(separator + 1) as PermissionRule['effect'];
    for (const resource of resources) rules.push({ action, resource, effect });
  }
  return rules;
}
// Frozen last v3 baseline (77c627f); do not derive it from current defaults.
// The captured arrays in tests/fixtures/kiki-permission-baseline-77c627f.json
// verify that every retired rule is recognized on upgrade.
const LAST_V3_TERRITORIES: Record<string, string[]> = {
  'kiki-orchestrator': ['.agentic/kiki/TASK_REGISTRY.json', '.superpowers/sdd/**'],
  'kiki-brainstormer': ['docs/superpowers/**'],
  'kiki-planner': ['docs/superpowers/**'],
  'kiki-implementer': ['src/**', 'tests/**', '.gitignore', '.superpowers/sdd/**'],
  'kiki-gui-designer': ['src/**', 'tests/**', '.superpowers/sdd/**'],
  'kiki-reviewer': ['.agentic/reviews/*', '.opencode/docs/reviews/*'],
  'kiki-escalation': ['.agentic/reviews/*', '.opencode/docs/reviews/*'],
  'kiki-historian': ['docs/**', 'README*', 'CHANGELOG*', '.agentic/**'],
};

function lastV3Rules(territories: string[]): PermissionRule[] {
  return [
    { action: 'shell', resource: '*', effect: 'allow' },
    { action: 'shell', resource: 'kiki permissions add *', effect: 'ask' },
    { action: 'shell', resource: 'kiki permissions remove *', effect: 'ask' },
    { action: 'edit', resource: '*', effect: 'deny' },
    ...territories.map((resource): PermissionRule => ({ action: 'edit', resource, effect: 'allow' })),
    { action: 'edit', resource: '/tmp/**', effect: 'allow' },
    { action: 'edit', resource: 'tmp/**', effect: 'allow' },
    { action: 'external_directory', resource: '/tmp/**', effect: 'allow' },
    { action: 'external_directory', resource: 'tmp/**', effect: 'allow' },
    { action: 'shell', resource: 'git push *', effect: 'ask' },
  ];
}

function keyOf(rule: PermissionRule): string {
  return `${rule.action}\u0000${rule.resource}\u0000${rule.effect}`;
}

export const HISTORICAL_GENERATED_RULES: Readonly<Record<string, readonly PermissionRule[]>> =
  Object.fromEntries(Object.entries(HISTORICAL_GROUPS).map(([agent, groups]) => {
    const rules = expandGroups(groups);
    const known = new Set(rules.map(rule => keyOf(rule)));
    for (const rule of lastV3Rules(LAST_V3_TERRITORIES[agent] ?? [])) {
      if (known.has(keyOf(rule))) continue;
      known.add(keyOf(rule));
      rules.push(rule);
    }
    return [agent, rules] as const;
  }));

function sameRules(left: PermissionRule[], right: PermissionRule[]): boolean {
  if (left.length !== right.length) return false;
  return left.every((rule, index) => keyOf(rule) === keyOf(right[index]));
}

/** Split a canonical array into its non-secret prefix and final secret-edit tail. */
export function splitSecretTail(baseline: PermissionRule[]): {
  prefix: PermissionRule[];
  tail: PermissionRule[];
} {
  const tail: PermissionRule[] = SECRET_GLOBS.map(resource => ({ action: 'edit', resource, effect: 'deny' }));
  if (baseline.length >= tail.length && sameRules(baseline.slice(-tail.length), tail)) {
    return { prefix: baseline.slice(0, -tail.length), tail };
  }
  return { prefix: baseline, tail: [] };
}

/** Exact-tuple deduplication that keeps the first occurrence and tail order. */
export function stableCustoms(customs: PermissionRule[]): PermissionRule[] {
  const seen = new Set<string>();
  const result: PermissionRule[] = [];
  for (const rule of customs) {
    const key = keyOf(rule);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ ...rule });
  }
  return result;
}

/**
 * Classify ordered sources (discovered config files first, then the single
 * existing role markdown). Every tuple with a known default identity — the
 * role's recorded historical sequences or the fresh canonical baseline — is a
 * replaceable default regardless of author, position or surrounding
 * completeness. Every other tuple is a custom and is preserved for every
 * effect in encounter order.
 */
export function classifyPermissionSources(
  agent: string,
  baseline: PermissionRule[],
  sources: PermissionSource[],
): Classification {
  const known = new Set<string>();
  for (const rule of HISTORICAL_GENERATED_RULES[agent] ?? []) known.add(keyOf(rule));
  for (const rule of baseline) known.add(keyOf(rule));

  const entries: ClassifiedRule[] = [];
  const customRules: PermissionRule[] = [];
  for (const source of sources) {
    for (const rule of source.rules) {
      const kind: ClassifiedRule['kind'] = known.has(keyOf(rule)) ? 'generated' : 'custom';
      entries.push({ file: source.file, rule, kind });
      if (kind === 'custom') customRules.push(rule);
    }
  }

  return { entries, customs: stableCustoms(customRules) };
}
