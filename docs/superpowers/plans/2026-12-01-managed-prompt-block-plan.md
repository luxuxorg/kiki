# Managed Prompt Block Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make a single differing managed prompt section refresh automatically on `kiki update`, so future prompt tuning needs no per-change legacy migration, while duplicate managed headings still fail closed.

**Architecture:** Treat the two managed sections as generator-owned. A shared internal replacement helper finds one section heading, replaces only that section up to the next `## ` heading, and preserves surrounding text and the prompt's EOL convention. `withBaselineBehaviorPrompt` and `withPermissionRequestPrompt` use it when exactly one section differs; zero sections insert as today; more than one still throws. The prompt-refresh diff/keep/overwrite flow and the install transaction remain unchanged.

**Tech Stack:** TypeScript/Node ESM, Vitest, `tsc` (tracked `dist`), existing OpenCode prompt refresh and install transaction.

**Spec:** `docs/superpowers/specs/2026-12-01-managed-prompt-block-design.md` (read fully).

## Global Constraints

- Do **not** change the web/MCP role lines, the role matrix, or the managed section heading names/version.
- Do **not** run a live `kiki update`/install, write the installed global config, commit, push, tag, publish, or change dependencies.
- Preserve unrelated dirty and untracked files, including `opencode.jsonc` and existing registry edits.
- No hash, marker, sidecar state, or new persisted format. The only state is the prompt text itself.
- Exactly one differing managed section is replaced. Duplicate or more than one managed heading still throws.
- CRLF prompts stay CRLF; do not mix line endings.
- The consent line's existing exact `LEGACY_PERMISSION_BLOCK_PROMPT` replacement stays as-is.
- This change touches shared update/install infrastructure: run the focused tests first, then the full suite. Record exact commands and results, including skips.

## Review Focus

1. One managed section with custom text before and after it: the section is replaced, both surrounding texts survive, and exactly one heading remains.
2. Duplicate managed headings: hard stop before writes/backups, with the existing managed/conflict error.
3. CRLF prompt with an outdated managed section: replacement uses CRLF and leaves no mixed `\n`.
4. `keep` (TTY) and non-TTY refresh with an outdated managed section: custom body is kept, the managed section is updated, and non-TTY output stays status-only.
5. Legacy consent line plus an outdated managed block in the same prompt: consent migrates exactly once and the block is replaced without duplicate consent or duplicate headings.

---

### Task 1: Replace a single conflicting baseline-behavior section

**Files:**
- Modify: `src/cli/config.ts` (`withBaselineBehaviorPrompt`, add an internal `replaceManagedSection` helper)
- Test: `tests/cli/permission-baseline-simplification.test.ts`
- Test: `tests/cli/prompt-refresh.test.ts`
- Test: `tests/cli/install-transaction.test.ts`

**Interfaces:**
- Consumes: `withBaselineBehaviorPrompt(prompt: string, agent: string): string` (unchanged public signature).
- Produces: internal `replaceManagedSection(prompt: string, heading: string, section: string, eol: string): string`, used by both managed-section helpers. It replaces one heading slice up to the next `^## ` line, preserving text before/after and the trailing EOL convention.

- [ ] **Step 1: Write the failing unit test for replacement**

In `tests/cli/permission-baseline-simplification.test.ts`, extend the existing behavior test and add a CRLF replacement case:

```ts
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
  expect(replaced).not.toMatch(/[^\r]\n/);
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
```

In the existing `withBaselineBehaviorPrompt adds missing consent and refuses conflicting headings` test, replace the single-conflict `toThrow` assertion with the replacement assertions above; keep only the duplicate-heading `toThrow` assertion and rename the test so it says duplicates are refused, not all conflicts.

- [ ] **Step 2: Write the failing refresh tests**

In `tests/cli/prompt-refresh.test.ts`, replace `does_not_weaken_fail_closed_managed_section_guards` with:

```ts
it('reconciles_one_conflicting_managed_section', () => {
  const custom = `---
description: Custom reviewer
mode: subagent
---
# Custom reviewer

KEEP CUSTOM BODY

## Kiki baseline behavior (v1)

Old managed content.
`;
  const file = writeMd('kiki-reviewer', custom);
  const [result] = refreshInstalledAgentPrompts(
    [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
    { interactive: true, choose: () => 'keep', print: () => {} },
  );
  expect(result.outcome).toBe('kept');
  const { prompt } = parseAgent(result.content, 'kiki-reviewer');
  expect(prompt).toContain('KEEP CUSTOM BODY');
  expect(prompt).not.toContain('Old managed content.');
  expect(prompt.split('## Kiki baseline behavior (v1)').length - 1).toBe(1);
  expect(prompt).toContain('Verhaltensregel: Kein Web, kein MCP, keine Delegation, kein Code Mode.');
});

it('non_tty_reconciles_one_conflicting_managed_section_and_stays_status_only', () => {
  const custom = `---
description: Custom reviewer
mode: subagent
---
# Custom reviewer

NONTTY CUSTOM BODY

## Kiki baseline behavior (v1)

Old managed content.
`;
  const file = writeMd('kiki-reviewer', custom);
  const printed: string[] = [];
  const [result] = refreshInstalledAgentPrompts(
    [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
    { interactive: false, print: line => printed.push(line) },
  );
  expect(result.outcome).toBe('kept');
  const output = printed.join('\n');
  statusOnly(output, 'NONTTY CUSTOM BODY');
  const { prompt } = parseAgent(result.content, 'kiki-reviewer');
  expect(prompt).toContain('NONTTY CUSTOM BODY');
  expect(prompt).not.toContain('Old managed content.');
});
```

Keep one duplicate-heading refresh test that still expects `/managed|conflict|duplicate/i`.

- [ ] **Step 3: Write the failing install-transaction test**

In `tests/cli/install-transaction.test.ts`, replace `conflicting_or_duplicate_behavior_heading_no_writes` with a replacement test and a separate duplicate test:

```ts
it('conflicting_behavior_section_is_replaced', () => {
  installGlobalFiles(global);
  const reviewer = agentMarkdown(global, 'kiki-reviewer');
  writeFileSync(reviewer, `---
description: custom
mode: subagent
---
# Existing

## Kiki baseline behavior (v1)

Conflicting content.
`);
  installGlobalFiles(global, true);
  const text = readFileSync(reviewer, 'utf8');
  expect(text).toContain('# Existing');
  expect(text).not.toContain('Conflicting content.');
  expect(text).toContain('Die Regeln aus Main gelten auch im Worktree.');
  expect(text).toContain('Verhaltensregel: Kein Web, kein MCP, keine Delegation, kein Code Mode.');
  expect(text.split('## Kiki baseline behavior (v1)').length - 1).toBe(1);
});

it('duplicate_behavior_heading_no_writes', () => {
  installGlobalFiles(global);
  const reviewer = agentMarkdown(global, 'kiki-reviewer');
  writeFileSync(reviewer, `---
description: custom
mode: subagent
---
# Existing

## Kiki baseline behavior (v1)

First.

## Kiki baseline behavior (v1)

Second.
`);
  const before = snapshot([
    ...AGENTS.map(name => agentMarkdown(global, name)),
    configFile(global), join(global, 'kiki/agentic-workflow.md'),
  ]);
  const backups = backupCount(global);
  expect(() => installGlobalFiles(global, true)).toThrow(/managed|conflict|duplicate/i);
  expect(snapshot(Object.keys(before))).toEqual(before);
  expect(backupCount(global)).toBe(backups);
});
```

- [ ] **Step 4: Run the focused tests and confirm RED**

Run:

```bash
npx vitest run tests/cli/permission-baseline-simplification.test.ts tests/cli/prompt-refresh.test.ts tests/cli/install-transaction.test.ts
```

Expected: the replacement tests FAIL with the current `Conflicting managed behavior section` error; the duplicate tests pass.

- [ ] **Step 5: Implement the replacement helper and use it**

In `src/cli/config.ts`, add an internal helper near `withBaselineBehaviorPrompt`:

```ts
function replaceManagedSection(prompt: string, heading: string, section: string, eol: string): string {
  const start = prompt.search(new RegExp(`^${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'));
  if (start < 0) throw new Error(`Missing managed section: ${heading}`);
  const afterHeading = start + heading.length;
  const next = prompt.slice(afterHeading).search(/^## /m);
  const end = next < 0 ? prompt.length : afterHeading + next;
  const before = prompt.slice(0, start).replace(/(?:\r?\n)+$/, '');
  const after = prompt.slice(end).replace(/^(?:\r?\n)+/, '');
  const trailing = after === '' && prompt.endsWith(eol) ? eol : '';
  return `${before}${before ? `${eol}${eol}` : ''}${section}${trailing}${after ? `${eol}${eol}${after}` : ''}`;
}
```

In `withBaselineBehaviorPrompt`, keep the zero-heading insert and duplicate throw. In the one-heading branch, assign `result = replaceManagedSection(...)` when the normalized observed section differs from the normalized generated section; otherwise leave `result` unchanged, then continue to the consent migration/insertion below.

**Operation order matters:** reconcile/insert the baseline section *first*, then run the consent migration/insertion. If consent is inserted first at the end of a prompt that has no permission heading, it falls inside the replaced slice and is lost. Keep the existing exact legacy-consent replacement after the section is settled.

- [ ] **Step 6: Run the focused tests and confirm GREEN**

Run the same command from Step 4. Expected: all listed tests pass.

---

### Task 2: Replace a single conflicting permission-request section

**Files:**
- Modify: `src/cli/config.ts` (`withPermissionRequestPrompt`)
- Test: `tests/cli/loop-controls.test.ts`
- Test: `tests/cli/prompt-refresh.test.ts`
- Test: `tests/cli/install-transaction.test.ts`

**Interfaces:**
- Consumes: `replaceManagedSection(prompt, heading, section, eol)` from Task 1.
- Produces: `withPermissionRequestPrompt(prompt: string): string` (unchanged public signature).

- [ ] **Step 1: Write the failing unit test**

In `tests/cli/loop-controls.test.ts`, change the conflicting case to expect replacement:

```ts
const conflicting = `# Custom\n\n${HEADING}\n\nDifferent managed text.\n`;
const replaced = withPermissionRequestPrompt(conflicting);
expect(replaced).toContain('# Custom');
expect(replaced).not.toContain('Different managed text.');
expect(replaced.split(HEADING).length - 1).toBe(1);
expect(replaced.trimEnd().endsWith(PERMISSION_REQUEST_FRAGMENT.trimEnd())).toBe(true);
expect(withPermissionRequestPrompt(replaced)).toBe(replaced);

const withTail = `# Custom\n\n${HEADING}\n\nDifferent managed text.\n\n## Custom tail\n\nKeep me.\n`;
const tailReplaced = withPermissionRequestPrompt(withTail);
expect(tailReplaced).toContain('## Custom tail');
expect(tailReplaced).toContain('Keep me.');
expect(tailReplaced).not.toContain('Different managed text.');
```

Keep the duplicate case expecting `/duplicate|conflict|managed/i`. Add `PERMISSION_REQUEST_FRAGMENT` to the existing import from `../../src/cli/config` if it is not already imported.

- [ ] **Step 2: Write the failing refresh and install tests**

In `tests/cli/prompt-refresh.test.ts`, add:

```ts
it('reconciles_one_conflicting_permission_request_section', () => {
  const custom = `---
description: Custom reviewer
mode: subagent
---
# Custom reviewer

CUSTOM PERMISSION BODY

## Kiki managed permission requests (v1)

Different managed text.
`;
  const file = writeMd('kiki-reviewer', custom);
  const [result] = refreshInstalledAgentPrompts(
    [{ name: 'kiki-reviewer', file, text: readFileSync(file, 'utf8') }],
    { interactive: true, choose: () => 'keep', print: () => {} },
  );
  const { prompt } = parseAgent(result.content, 'kiki-reviewer');
  expect(prompt).toContain('CUSTOM PERMISSION BODY');
  expect(prompt).not.toContain('Different managed text.');
  expect(prompt.split('## Kiki managed permission requests (v1)').length - 1).toBe(1);
});
```

In `tests/cli/install-transaction.test.ts`, replace `conflicting_or_duplicate_heading_no_writes` with a replacement test and a separate duplicate test. The replacement test writes a custom body with one conflicting `## Kiki managed permission requests (v1)` section, calls `installGlobalFiles(global, true)`, and asserts the custom body survived, the old text is gone, and the heading appears once. The duplicate test keeps the existing no-write/no-backup assertions with two headings.

- [ ] **Step 3: Run the focused tests and confirm RED**

Run:

```bash
npx vitest run tests/cli/loop-controls.test.ts tests/cli/prompt-refresh.test.ts tests/cli/install-transaction.test.ts
```

Expected: the new replacement tests FAIL with the current conflict error; duplicate tests pass.

- [ ] **Step 4: Implement replacement in `withPermissionRequestPrompt`**

Keep the zero-heading append and duplicate throw. In the one-heading branch, keep the exact-match no-op; when the normalized tail differs, return `replaceManagedSection(prompt, PERMISSION_REQUEST_HEADING, fragment, eol)`. The helper must preserve the trailing EOL when the fragment is the last section, so the new replacement idempotence assertion holds.

- [ ] **Step 5: Run the focused tests and confirm GREEN**

Run the same command from Step 3. Expected: all listed tests pass.

---

### Task 3: Documentation and full verification

**Files:**
- Modify: `README.md` (prompt-refresh paragraph)
- Modify: `CHANGELOG.md` (Unreleased → Changed)
- Generated: `dist/` via `npm run build`

- [ ] **Step 1: Update README**

In the prompt-refresh paragraph, state that a single managed baseline-behavior or permission-request section that differs from the generator is replaced with the current generated section, surrounding custom prompt text is preserved, and duplicate managed headings still stop the update. Keep the existing statements about global prompt bodies, project config, backups and rollback.

- [ ] **Step 2: Update CHANGELOG**

Add one Unreleased → Changed bullet: a single differing managed prompt section is now replaced with the current generated section; surrounding prompt text is preserved; duplicate headings still fail closed; this removes the per-change legacy migration requirement for prompt tuning.

- [ ] **Step 3: Build and lint**

Run:

```bash
npm run build
npm run lint
```

Expected: both exit 0. `npm run build` updates tracked `dist/`; keep those generated changes with the task.

- [ ] **Step 4: Run the focused verification**

Run:

```bash
npx vitest run tests/cli/permission-baseline-simplification.test.ts tests/cli/loop-controls.test.ts tests/cli/prompt-refresh.test.ts tests/cli/install-transaction.test.ts
```

Expected: PASS.

- [ ] **Step 5: Run the full suite**

Run:

```bash
npm test
```

If parallel load causes environment-gated timeouts, rerun the affected file in isolation and report the exact distinction; never present a skipped or flaky test as a fresh PASS. Record pass/skip/fail counts and the command.

- [ ] **Step 6: Do not deliver**

Leave changes uncommitted. Do not run `kiki update`, install, commit, push, tag, publish, or write the live global config. Report the exact evidence and the files changed to the owner.
